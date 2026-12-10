import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  Sparkles, Zap, Wand2, Globe, Code2, MousePointerClick, ImagePlus, Smartphone,
  Download, Undo2, ArrowRight, ChevronDown, MessageSquare, Eye
} from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { STYLE_PRESETS, PROMPT_IDEAS } from '../lib/constants'

const STEPS = [
  { icon: MessageSquare, title: 'Describe it', text: 'Tell Webora what you need in plain English and pick a visual style.' },
  { icon: Code2, title: 'Watch it build', text: 'The AI streams a complete, responsive site live in front of you.' },
  { icon: Globe, title: 'Refine & publish', text: 'Ask for changes, edit text in place, then publish with a share link.' },
]

const FEATURES = [
  { icon: Wand2, title: 'Six style presets', text: 'Modern, minimal, bold, elegant, playful or corporate. Each one shapes colours, type and layout.' },
  { icon: Code2, title: 'Live code streaming', text: 'See every line of HTML as it is written, and stop at any moment.' },
  { icon: MousePointerClick, title: 'Click-to-edit text', text: 'Switch on edit mode and change any heading or paragraph directly.' },
  { icon: ImagePlus, title: 'Your own images', text: 'Upload logos and photos. Webora optimises them and places them in the design.' },
  { icon: Smartphone, title: 'Responsive previews', text: 'Check desktop, tablet and mobile layouts with one click.' },
  { icon: Undo2, title: 'Undo & version history', text: 'Every AI change and manual edit is tracked, so you can step back anytime.' },
  { icon: Globe, title: 'One-click publishing', text: 'Published sites get their own public URL and appear in the community.' },
  { icon: Download, title: 'Export anywhere', text: 'Download clean, single-file HTML and host it wherever you like.' },
]

const FAQS = [
  { q: 'Do I need to know how to code?', a: 'No. Describe what you want and Webora writes the whole site. You can still view and copy the code if you like.' },
  { q: 'How do credits work?', a: 'Every new account gets 15 free credits. Each generation or AI edit uses 1 credit, and failed or stopped generations are refunded automatically.' },
  { q: 'Can I use my own images?', a: 'Yes. Attach up to six images in the editor. They are compressed in your browser and placed into the design by the AI.' },
  { q: 'Where is my website hosted?', a: 'Publishing gives you a public link served by Webora. You can also download the HTML and host it anywhere.' },
  { q: 'Which AI models power Webora?', a: 'Webora uses several models through OpenRouter and automatically falls back to another one if a model is busy.' },
]

function Home() {
  const [prompt, setPrompt] = useState('')
  const [style, setStyle] = useState('modern')
  const [showcase, setShowcase] = useState([])
  const [openFaq, setOpenFaq] = useState(0)
  const navigate = useNavigate()
  const { user, refreshUser } = useAuth()

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  useEffect(() => {
    api.get('/community', { params: { sort: 'popular' } })
      .then(({ data }) => setShowcase(data.slice(0, 3)))
      .catch(() => {})
  }, [])

  const handleGenerate = () => {
    if (!prompt.trim()) return
    localStorage.removeItem('webora_draft')
    navigate('/editor', { state: { prompt: prompt.trim(), style, autoStart: Date.now() } })
  }

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <Navbar />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-48 left-1/2 -translate-x-1/2 w-[1000px] h-[700px] rounded-full bg-gradient-to-br from-blue-600/25 via-violet-600/15 to-transparent blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />

        <div className="relative max-w-6xl mx-auto px-6 pt-20 pb-24 flex flex-col items-center text-center">
          <div className="bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs px-4 py-1.5 rounded-full mb-6 flex items-center gap-2">
            <Zap className="w-3 h-3" /> {user ? `${user.credits} credits available` : '15 free credits on signup · no card required'}
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold text-white leading-[1.05] tracking-tight mb-6 max-w-4xl">
            Turn thoughts into
            <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-violet-400 bg-clip-text text-transparent"> websites </span>
            instantly.
          </h1>

          <p className="text-gray-400 text-base sm:text-lg mb-10 max-w-2xl">
            Describe your idea, choose a style, and watch AI build a complete, responsive website in real time.
            Refine it in chat, edit text in place, and publish in one click.
          </p>

          <div className="w-full max-w-2xl rounded-2xl p-[1px] bg-gradient-to-br from-blue-500/50 via-gray-800 to-violet-500/50 shadow-2xl shadow-blue-900/20">
            <div className="bg-gray-900/95 backdrop-blur rounded-2xl p-4 text-left">
              <textarea
                className="w-full bg-transparent text-white placeholder-gray-500 outline-none resize-none text-sm sm:text-base h-28"
                placeholder="Describe your website... e.g. a modern bakery with an online menu, opening hours and a contact form"
                value={prompt}
                maxLength={2000}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleGenerate()
                  }
                }}
              />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-2 pt-3 border-t border-gray-800">
                <div className="flex flex-wrap gap-1">
                  {STYLE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setStyle(preset.id)}
                      className={`text-xs px-3 py-1 rounded-full border transition ${
                        style === preset.id
                          ? 'bg-blue-600 border-blue-500 text-white'
                          : 'border-gray-700 text-gray-400 hover:text-white hover:border-gray-600'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={!prompt.trim()}
                  className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-50 text-white font-medium px-5 py-2.5 rounded-lg transition"
                >
                  <Sparkles className="w-4 h-4" />
                  Create with AI
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 max-w-3xl">
            <p className="text-gray-500 text-xs mb-3">Need inspiration? Try one of these:</p>
            <div className="flex flex-wrap justify-center gap-2">
              {PROMPT_IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setPrompt(idea)}
                  className="text-xs text-gray-300 bg-gray-900/80 hover:bg-gray-800 border border-gray-800 rounded-full px-3 py-1.5 transition"
                >
                  {idea}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SHOWCASE */}
      {showcase.length > 0 && (
        <section className="max-w-6xl mx-auto px-6 pb-24 w-full">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-blue-400 text-sm font-medium mb-2">Made with Webora</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">Fresh from the community</h2>
            </div>
            <Link to="/community" className="hidden sm:flex items-center gap-1 text-sm text-gray-400 hover:text-white">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {showcase.map((project) => (
              <a
                key={project._id}
                href={`/s/${project._id}`}
                target="_blank"
                rel="noreferrer"
                className="group rounded-2xl overflow-hidden border border-gray-800 hover:border-blue-500/60 bg-gray-900 transition"
              >
                <div className="h-48 bg-white overflow-hidden">
                  <iframe
                    srcDoc={project.code}
                    sandbox="allow-scripts"
                    loading="lazy"
                    tabIndex={-1}
                    title={project.title}
                    className="w-[400%] h-[400%] scale-[0.25] origin-top-left pointer-events-none group-hover:scale-[0.26] transition-transform duration-500"
                  />
                </div>
                <div className="p-4 flex items-center justify-between gap-2">
                  <span className="text-white text-sm font-medium truncate">{project.title}</span>
                  <span className="flex items-center gap-1 text-xs text-gray-500"><Eye className="w-3 h-3" /> {project.views || 0}</span>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* HOW IT WORKS */}
      <section className="border-y border-gray-800/80 bg-gray-900/30">
        <div className="max-w-6xl mx-auto px-6 py-24">
          <div className="text-center mb-14">
            <p className="text-blue-400 text-sm font-medium mb-2">How it works</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white">Three steps to a live website</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <div key={title} className="relative rounded-2xl border border-gray-800 bg-gray-950 p-8">
                <span className="absolute top-6 right-6 text-5xl font-bold text-gray-800/80">{i + 1}</span>
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 border border-blue-500/20 flex items-center justify-center mb-5">
                  <Icon className="w-5 h-5 text-blue-400" />
                </div>
                <h3 className="text-white font-semibold text-lg mb-2">{title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="max-w-6xl mx-auto px-6 py-24 w-full">
        <div className="text-center mb-14">
          <p className="text-blue-400 text-sm font-medium mb-2">Features</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">Everything you need to ship a site</h2>
          <p className="text-gray-400 max-w-xl mx-auto">A full AI design studio in your browser, from first draft to published page.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-gray-800 bg-gray-900/40 p-6 hover:border-gray-700 hover:bg-gray-900/70 transition">
              <Icon className="w-5 h-5 text-blue-400 mb-4" />
              <h3 className="text-white font-semibold mb-1.5">{title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-6 pb-24 w-full">
        <h2 className="text-3xl font-bold text-white text-center mb-10">Frequently asked questions</h2>
        <div className="flex flex-col gap-3">
          {FAQS.map((item, i) => (
            <div key={item.q} className="rounded-xl border border-gray-800 bg-gray-900/40">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                className="w-full flex items-center justify-between gap-4 text-left px-5 py-4"
                aria-expanded={openFaq === i}
              >
                <span className="text-white font-medium">{item.q}</span>
                <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${openFaq === i ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === i && <p className="px-5 pb-4 text-gray-400 text-sm leading-relaxed">{item.a}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-6 pb-24 w-full">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 px-8 py-16 text-center">
          <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-white/10 blur-3xl" />
          <h2 className="relative text-3xl sm:text-4xl font-bold text-white mb-4">Your next website is one sentence away.</h2>
          <p className="relative text-blue-100 mb-8 max-w-xl mx-auto">Start with 15 free credits. No credit card, no templates, no code.</p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="relative inline-flex items-center gap-2 bg-white text-gray-900 font-semibold px-6 py-3 rounded-xl hover:bg-blue-50 transition"
          >
            <Sparkles className="w-4 h-4" /> Start building
          </button>
        </div>
      </section>

      <Footer />
    </div>
  )
}

export default Home
