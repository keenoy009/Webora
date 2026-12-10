const OpenAI = require('openai')

// Free OpenRouter models, tried in order. A model that is rate-limited, errors,
// or returns an incomplete page is skipped and the next one is used.
// Override with a comma-separated AI_MODELS env var.
const DEFAULT_MODELS = [
  'meta/muse-ember-1.1:free',
  'nvidia/nemotron-3.5-super-vl:free',
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'google/gemma-4-31b-it:free',
  'google/gemma-4-26b-a4b-it:free',
  'nvidia/nemotron-3.5-lightning:free',
]

const MODELS = (process.env.AI_MODELS || process.env.AI_MODEL || '')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean)
const MODEL_CHAIN = MODELS.length ? MODELS : DEFAULT_MODELS

// Abort an attempt if the model goes quiet for this long.
const IDLE_TIMEOUT_MS = 60_000

let client
const getClient = () => {
  if (!client) {
    client = new OpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: process.env.OPENROUTER_API_KEY,
      maxRetries: 0,
      defaultHeaders: {
        'HTTP-Referer': process.env.APP_URL || 'https://github.com/keenoy009/Webora',
        'X-Title': 'Webora',
      },
    })
  }
  return client
}

// Keep reasoning short so the token budget goes to the page itself.
const REASONING = { effort: 'low', exclude: true }

const isCompleteHtml = (html) => /<\/html>\s*$/i.test(html.trim())

// Models sometimes wrap the HTML in ```html fences or add chatter around it.
const extractHtml = (text = '') => {
  // Remove any code-fence markers (they can also appear between continuation passes).
  const cleaned = text.replace(/```(?:html)?/gi, '').trim()
  const start = cleaned.search(/<!DOCTYPE html>|<html[\s>]/i)
  const end = cleaned.toLowerCase().lastIndexOf('</html>')
  if (start !== -1 && end !== -1 && end > start) {
    return cleaned.slice(start, end + '</html>'.length)
  }
  return start !== -1 ? cleaned.slice(start) : cleaned
}

const describeError = (err) => {
  const status = err?.status || err?.code
  const raw = err?.error?.metadata?.raw || err?.error?.message || err?.message || 'Unknown error'
  return `${status ? `${status} ` : ''}${String(raw).slice(0, 200)}`
}

// Streams one completion from one model; resolves with { text, finishReason }.
async function streamOnce({ model, messages, maxTokens, signal, onDelta }) {
  const stream = await getClient().chat.completions.create(
    { model, messages, max_tokens: maxTokens, stream: true, reasoning: REASONING },
    { signal }
  )
  let text = ''
  let finishReason = null
  for await (const chunk of stream) {
    const choice = chunk.choices?.[0]
    const delta = choice?.delta?.content
    if (delta) {
      text += delta
      onDelta?.(delta)
    }
    if (choice?.finish_reason) finishReason = choice.finish_reason
  }
  return { text, finishReason }
}

const MAX_CONTINUATIONS = 3

/**
 * Streams a completion, falling back through the model chain.
 * If a model runs out of output tokens mid-page, it is asked to continue
 * from where it stopped (up to MAX_CONTINUATIONS times).
 * Calls onDelta(text) for each chunk and onAttempt(model, index) when a model starts.
 * Resolves with { html, model } or throws if every model fails.
 */
async function streamWithFallback({ messages, maxTokens = 32000, signal, onDelta, onAttempt }) {
  const errors = []

  for (let i = 0; i < MODEL_CHAIN.length; i++) {
    const model = MODEL_CHAIN[i]
    if (signal?.aborted) throw new Error('Aborted')

    const attempt = new AbortController()
    const abortAttempt = () => attempt.abort()
    signal?.addEventListener('abort', abortAttempt)
    let idleTimer
    const resetIdle = () => {
      clearTimeout(idleTimer)
      idleTimer = setTimeout(() => attempt.abort(), IDLE_TIMEOUT_MS)
    }

    try {
      onAttempt?.(model, i)
      let text = ''
      let conversation = messages

      for (let pass = 0; pass <= MAX_CONTINUATIONS; pass++) {
        resetIdle()
        const result = await streamOnce({
          model,
          messages: conversation,
          maxTokens,
          signal: attempt.signal,
          onDelta: (delta) => {
            resetIdle()
            onDelta?.(delta)
          },
        })
        text += result.text

        if (isCompleteHtml(extractHtml(text))) break
        // Only continue when the model was cut off and actually produced something.
        if (!result.text || (result.finishReason && result.finishReason !== 'length')) break

        console.log(`[ai] ${model} hit its output limit at ${text.length} chars, continuing (pass ${pass + 1})`)
        conversation = [
          ...messages,
          { role: 'assistant', content: text },
          { role: 'user', content: 'Your previous reply was cut off. Continue EXACTLY where it stopped, with no repetition, no explanation and no code fences, until </html>.' },
        ]
      }

      const html = extractHtml(text)
      if (!isCompleteHtml(html)) {
        throw new Error(`Incomplete page from model (${html.length} chars)`)
      }
      return { html, model }
    } catch (err) {
      if (signal?.aborted) throw new Error('Aborted')
      const message = describeError(err)
      console.warn(`[ai] ${model} failed: ${message}`)
      errors.push(`${model}: ${message}`)
    } finally {
      clearTimeout(idleTimer)
      signal?.removeEventListener('abort', abortAttempt)
    }
  }

  const error = new Error('All AI models failed')
  error.details = errors
  throw error
}

/** Short non-streaming completion (used for titles), with fallback. */
async function completeWithFallback({ messages, maxTokens = 2000, timeoutMs = 30_000 }) {
  for (const model of MODEL_CHAIN) {
    try {
      const completion = await getClient().chat.completions.create(
        { model, messages, max_tokens: maxTokens, reasoning: REASONING },
        { signal: AbortSignal.timeout(timeoutMs) }
      )
      const text = completion.choices?.[0]?.message?.content?.trim()
      if (text) return text
    } catch (err) {
      console.warn(`[ai] meta ${model} failed: ${describeError(err)}`)
    }
  }
  return null
}

module.exports = { streamWithFallback, completeWithFallback, MODEL_CHAIN }
