const { streamWithFallback, completeWithFallback } = require('../services/aiService')
const { refundCredit } = require('../middleware/rateLimitMiddleware')

const STYLE_GUIDES = {
  modern: 'Modern and clean: generous whitespace, soft gradients, rounded corners, subtle glassmorphism.',
  minimal: 'Minimalist: monochrome palette with one accent colour, lots of whitespace, thin lines, elegant typography.',
  bold: 'Bold and vibrant: saturated colours, oversized typography, strong contrast, playful shapes.',
  elegant: 'Elegant and luxurious: dark or cream backgrounds, serif display fonts, gold or muted accents, refined spacing.',
  playful: 'Playful and friendly: bright pastel colours, rounded shapes, emoji-friendly copy, bouncy hover animations.',
  corporate: 'Professional corporate: trustworthy blues/greys, structured grid layout, clear hierarchy, testimonials and stats.',
}

const BASE_SYSTEM_PROMPT = `You are an expert web designer and front-end developer who builds stunning, modern, production-quality websites.

OUTPUT RULES:
- Return ONLY one complete HTML document, starting with <!DOCTYPE html> and ending with </html>
- No explanations, no markdown, no code fences
- Never truncate or leave placeholders like "..." or "content here"

TECH:
- Use Tailwind CSS via <script src="https://cdn.tailwindcss.com"></script>
- Use Google Fonts that suit the brand
- Icons: use inline SVG (no icon fonts)
- Vanilla JavaScript only, inside a <script> at the end of <body>

DESIGN:
- Include a sticky navbar with a working mobile menu, a striking hero, several rich content sections, a call to action, and a footer
- Write realistic, specific copy for the business (no lorem ipsum)
- Add smooth scrolling, hover effects and tasteful entrance animations (IntersectionObserver)
- Every navbar link must point to a real section id on the page
- Accessibility: text must always have strong contrast with its background (never white or pale text on light backgrounds, never dark text on dark backgrounds); buttons need clearly visible labels

RESPONSIVE (critical):
- Mobile-first. Large headings must scale, e.g. "text-4xl sm:text-5xl md:text-7xl"
- Grids must collapse, e.g. "grid-cols-1 md:grid-cols-3"; scale padding and margins too

IMAGES:
- Only use https://images.unsplash.com photo URLs with ?q=80&w=1200&auto=format&fit=crop, or https://picsum.photos/WIDTH/HEIGHT
- Always set alt text and object-cover`

const EDIT_RULES = `

EDITING:
- You will receive the EXISTING website code and a CHANGE REQUEST
- Apply ONLY the requested change; keep everything else exactly the same
- Return the FULL updated HTML document`

const META_SYSTEM_PROMPT = `Return ONLY valid JSON, no markdown: {"title": "...", "description": "..."}
- title: 2-4 words, Title Case, no punctuation. Example: "Restaurant Website"
- description: one sentence, 8-12 words. Example: "A modern landing page for a restaurant booking service."`

// Inline images (data URLs) are huge; swap them for short tokens before
// sending code to the model and restore them afterwards.
const ASSET_RE = /data:image\/[a-z+.-]+;base64,[A-Za-z0-9+/=]+/g

const tokeniseAssets = (code, assets) =>
  code.replace(ASSET_RE, (match) => {
    let index = assets.indexOf(match)
    if (index === -1) index = assets.push(match) - 1
    return `{{ASSET_${index + 1}}}`
  })

const restoreAssets = (code, assets) =>
  code.replace(/\{\{\s*ASSET_(\d+)\s*\}\}/g, (match, n) => assets[Number(n) - 1] || match)

const toTitleCase = (str) =>
  str.replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())

const fallbackTitle = (prompt) =>
  toTitleCase(prompt.replace(/[^\w\s]/g, ' ').trim().split(/\s+/).slice(0, 4).join(' ')) || 'My Website'

const generateMeta = async (prompt) => {
  const fallback = { title: fallbackTitle(prompt), description: 'A custom website built with Webora.' }
  const text = await completeWithFallback({
    messages: [
      { role: 'system', content: META_SYSTEM_PROMPT },
      { role: 'user', content: `Website about: ${prompt}` },
    ],
  })
  if (!text) return fallback
  try {
    const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)
    const parsed = JSON.parse(json)
    const title = toTitleCase(String(parsed.title || fallback.title)).slice(0, 60)
    const raw = String(parsed.description || fallback.description).slice(0, 200)
    return { title, description: raw.charAt(0).toUpperCase() + raw.slice(1) }
  } catch {
    return fallback
  }
}

// One generation per user at a time.
const activeUsers = new Set()

// Runs before credits are charged, so bad requests never touch the ledger.
const validateGeneration = (req, res, next) => {
  const { prompt, images } = req.body || {}
  if (typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ message: 'Prompt is required' })
  }
  if (prompt.length > 4000) {
    return res.status(400).json({ message: 'Prompt is too long (4,000 characters max)' })
  }
  if (images !== undefined && (!Array.isArray(images) || images.length > 6)) {
    return res.status(400).json({ message: 'You can attach up to 6 images' })
  }
  if (activeUsers.has(String(req.userId))) {
    return res.status(409).json({ message: 'A generation is already running. Please wait for it to finish.' })
  }
  next()
}

const generateWebsite = async (req, res) => {
  const { prompt, existingCode, images, style } = req.body
  const userId = String(req.userId)

  if (activeUsers.has(userId)) {
    await refundCredit(req.userId)
    return res.status(409).json({ message: 'A generation is already running. Please wait for it to finish.' })
  }
  activeUsers.add(userId)

  // Build the prompt.
  const assets = []
  let systemPrompt = BASE_SYSTEM_PROMPT
  let userPrompt

  if (existingCode) {
    systemPrompt += EDIT_RULES
    userPrompt = `EXISTING WEBSITE CODE:\n\n${tokeniseAssets(existingCode, assets)}\n\nCHANGE REQUEST: ${prompt}\n\nReturn the complete updated HTML document.`
  } else {
    const styleGuide = STYLE_GUIDES[style] ? `\n\nVISUAL STYLE: ${STYLE_GUIDES[style]}` : ''
    userPrompt = `Create a complete, stunning, multi-section website for: ${prompt}${styleGuide}\n\nReturn ONLY the HTML document.`
  }

  if (Array.isArray(images) && images.length > 0) {
    const tokens = images
      .filter((img) => typeof img?.url === 'string' && img.url.startsWith('data:image/'))
      .slice(0, 6)
      .map((img) => {
        const index = assets.push(img.url) - 1
        return `- {{ASSET_${index + 1}}}: ${String(img.name || 'image').slice(0, 80)}`
      })
    if (tokens.length) {
      userPrompt += `\n\nThe user uploaded these images. Use these exact tokens as <img src="..."> values where they fit best (e.g. logo, hero, gallery):\n${tokens.join('\n')}`
    }
  }

  // Stream progress to the client as server-sent events.
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache, no-transform')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')
  res.flushHeaders()

  const send = (event, data) => {
    if (!res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
  }
  const heartbeat = setInterval(() => !res.writableEnded && res.write(': ping\n\n'), 15_000)

  const controller = new AbortController()
  let finished = false
  res.on('close', () => {
    if (!finished) controller.abort()
  })

  // Batch tiny deltas so we don't flood the connection.
  let pending = ''
  let flushTimer = null
  const flushDelta = () => {
    flushTimer = null
    if (pending) {
      send('delta', { text: pending })
      pending = ''
    }
  }

  try {
    const metaPromise = existingCode ? Promise.resolve(null) : generateMeta(prompt)

    const { html, model } = await streamWithFallback({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      signal: controller.signal,
      onAttempt: (modelName, index) => {
        flushDelta()
        send(index === 0 ? 'start' : 'retry', { model: modelName })
      },
      onDelta: (text) => {
        pending += text
        if (!flushTimer) flushTimer = setTimeout(flushDelta, 80)
      },
    })

    clearTimeout(flushTimer)
    flushDelta()
    const meta = await metaPromise
    finished = true
    send('done', {
      code: restoreAssets(html, assets),
      model,
      credits: req.updatedCredits,
      ...(meta || {}),
    })
  } catch (error) {
    finished = true
    clearTimeout(flushTimer)
    await refundCredit(req.userId)
    if (error.message !== 'Aborted') {
      console.error('Generation error:', error.message, error.details || '')
      send('error', {
        message: 'All AI models are busy right now. Your credit has been refunded. Please try again in a minute.',
      })
    }
  } finally {
    clearInterval(heartbeat)
    activeUsers.delete(userId)
    if (!res.writableEnded) res.end()
  }
}

module.exports = { generateWebsite, validateGeneration, STYLE_GUIDES }
