const API_BASE = `${import.meta.env.VITE_API_URL || ''}/api`

/**
 * Streams a website generation from the server (server-sent events over POST).
 * Handlers: onStart(model), onRetry(model), onDelta(text), onDone(result).
 * Throws an Error (with .status) on failure; abort with the given signal.
 */
export async function streamGeneration(body, { signal, onStart, onRetry, onDelta, onDone }) {
  const token = localStorage.getItem('webora_token')
  const response = await fetch(`${API_BASE}/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
    signal,
  })

  if (!response.ok || !response.body) {
    let message = 'Something went wrong. Please try again.'
    try {
      message = (await response.json()).message || message
    } catch {
      // keep the default message
    }
    const error = new Error(message)
    error.status = response.status
    throw error
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  let result = null

  const handleEvent = (raw) => {
    let event = 'message'
    let data = ''
    for (const line of raw.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim()
      else if (line.startsWith('data:')) data += line.slice(5).trim()
    }
    if (!data) return
    const payload = JSON.parse(data)
    if (event === 'start') onStart?.(payload.model)
    else if (event === 'retry') onRetry?.(payload.model)
    else if (event === 'delta') onDelta?.(payload.text)
    else if (event === 'done') {
      result = payload
      onDone?.(payload)
    } else if (event === 'error') {
      throw new Error(payload.message)
    }
  }

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += value
    let index
    while ((index = buffer.indexOf('\n\n')) !== -1) {
      const raw = buffer.slice(0, index)
      buffer = buffer.slice(index + 2)
      handleEvent(raw)
    }
  }

  if (!result) throw new Error('The connection closed before the website was finished. Please try again.')
  return result
}
