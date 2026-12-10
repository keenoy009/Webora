export const STYLE_PRESETS = [
  { id: 'modern', label: 'Modern' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'bold', label: 'Bold' },
  { id: 'elegant', label: 'Elegant' },
  { id: 'playful', label: 'Playful' },
  { id: 'corporate', label: 'Corporate' },
]

export const PROMPT_IDEAS = [
  'A cosy Italian restaurant with a menu, chef story and table booking form',
  'A SaaS landing page for an AI note-taking app with pricing and FAQ',
  'A personal portfolio for a UX designer with case studies and contact form',
  'A fitness gym with class schedule, trainers and membership plans',
  'A travel agency showcasing tropical destinations and holiday packages',
  'A coffee shop with seasonal drinks, location map and loyalty program',
]

export const shareUrl = (id) => `${window.location.origin}/s/${id}`
