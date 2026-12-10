const OpenAI = require('openai')
const { refundCredit } = require('../middleware/rateLimitMiddleware')

const MODEL = process.env.AI_MODEL || 'google/gemma-4-31b-it:free'

let client
const getClient = () => {
  if (!client) {
    client = new OpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: process.env.OPENROUTER_API_KEY,
    })
  }
  return client
}

const BASE_SYSTEM_PROMPT = `You are an expert web developer who creates stunning, modern, professional websites.
STRICT RULES:
- Return ONLY complete HTML code starting with <!DOCTYPE html> and ending with </html>
- Never return explanations or markdown
- Always use Tailwind CSS via CDN
- Always use Google Fonts
- Use modern design with gradients and glassmorphism
- Include smooth animations and hover effects
- Never truncate or cut off the code
- For ALL images, ONLY use https://images.unsplash.com URLs with proper query parameters like ?q=80&w=1000&auto=format&fit=crop, OR use https://picsum.photos/WIDTH/HEIGHT for generic placeholders
- Never invent or guess image URLs that may not exist
- CRITICAL RESPONSIVE RULE: For ALL large headings, ALWAYS use responsive Tailwind text size classes that scale down on smaller screens. Example: instead of "text-8xl" alone, use "text-3xl sm:text-5xl md:text-7xl lg:text-8xl". Never use a single large fixed text size without smaller breakpoint variants.
- Apply the same responsive scaling pattern to padding, margins, and grid columns (e.g. "grid-cols-1 md:grid-cols-3" not just "grid-cols-3")`

const EDIT_RULES = `
- You will be given EXISTING website code and a CHANGE REQUEST
- Apply ONLY the requested change to the existing code
- Keep everything else in the website exactly the same
- Return the FULL updated HTML code, not just the changed part`

const META_SYSTEM_PROMPT = `Return ONLY valid JSON in this exact format with no markdown, no explanation: {"title": "...", "description": "..."}
- title: 2-4 words, Title Case (capitalize each major word), no punctuation. Example: "Restaurant Website", "FlowSync Landing Page"
- description: one short sentence, 8-12 words, proper sentence case (capital first letter), describing what the website is for. Example: "A modern landing page for a restaurant booking service."`

// Models sometimes wrap the HTML in ```html fences or add chatter around it.
const extractHtml = (text = '') => {
  const cleaned = text.replace(/^\s*```(?:html)?\s*/i, '').replace(/\s*```\s*$/, '').trim()
  const start = cleaned.search(/<!DOCTYPE html>|<html[\s>]/i)
  const end = cleaned.toLowerCase().lastIndexOf('</html>')
  if (start !== -1 && end !== -1 && end > start) {
    return cleaned.slice(start, end + '</html>'.length)
  }
  return cleaned
}

const toTitleCase = (str) =>
  str.replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())

const generateMeta = async (prompt) => {
  const fallback = { title: 'My Website', description: 'A custom website' }
  try {
    const completion = await getClient().chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: META_SYSTEM_PROMPT },
        { role: 'user', content: `Generate a title and description for a website about: ${prompt}` }
      ],
      max_tokens: 60,
    })

    const metaText = completion.choices[0]?.message?.content?.trim() || ''
    const parsed = JSON.parse(metaText.replace(/```json|```/g, '').trim())
    const title = toTitleCase(parsed.title || fallback.title)
    const rawDescription = parsed.description || fallback.description
    const description = rawDescription.charAt(0).toUpperCase() + rawDescription.slice(1)
    return { title, description }
  } catch (err) {
    console.log('Title/description generation failed, using default:', err.message)
    return fallback
  }
}

const generateWebsite = async (req, res) => {
  const { prompt, existingCode, images } = req.body

  if (!prompt || !prompt.trim()) {
    await refundCredit(req.userId)
    return res.status(400).json({ message: 'Prompt is required' })
  }

  let systemPrompt = BASE_SYSTEM_PROMPT
  let userPrompt

  if (existingCode) {
    systemPrompt += EDIT_RULES
    userPrompt = `Here is the existing website code:

${existingCode}

Now apply this change: ${prompt}

Return the complete updated HTML code with this change applied.`
  } else {
    userPrompt = `Create a complete stunning website for: ${prompt}. Return ONLY complete HTML code.`
  }

  if (Array.isArray(images) && images.length > 0) {
    userPrompt += `

The user has uploaded these images, use them as actual <img> src values in the website where appropriate:
${images.map((img, i) => `Image ${i + 1} (${img.name}): ${img.url}`).join('\n')}`
  }

  try {
    // Title/description is generated in parallel so it doesn't add latency.
    const [completion, meta] = await Promise.all([
      getClient().chat.completions.create({
        model: MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: 8000,
      }),
      existingCode ? Promise.resolve(null) : generateMeta(prompt)
    ])

    const htmlCode = extractHtml(completion.choices[0]?.message?.content)
    if (!htmlCode) {
      throw new Error('Empty response from AI model')
    }

    res.json({
      code: htmlCode,
      ...(meta || {}),
      credits: req.updatedCredits
    })
  } catch (error) {
    console.error('Generation error:', error)
    await refundCredit(req.userId)
    res.status(500).json({ message: 'Error generating website. Your credit has been refunded.' })
  }
}

module.exports = { generateWebsite }
