import { Link } from 'react-router-dom'
import { Zap } from 'lucide-react'

const COLUMNS = [
  {
    title: 'Product',
    links: [
      { to: '/', label: 'AI Builder' },
      { to: '/community', label: 'Community' },
      { to: '/pricing', label: 'Pricing' },
    ],
  },
  {
    title: 'Your work',
    links: [
      { to: '/projects', label: 'My Projects' },
      { to: '/editor', label: 'Open Editor' },
      { to: '/auth', label: 'Sign In' },
    ],
  },
]

function Footer() {
  return (
    <footer className="border-t border-gray-800/80 bg-gray-950">
      <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2">
          <Link to="/" className="flex items-center gap-2 mb-3">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </span>
            <span className="text-white font-bold text-lg">Webora</span>
          </Link>
          <p className="text-gray-500 text-sm max-w-sm">
            Build complete, responsive websites from a single sentence. Edit with AI, publish in one click, share anywhere.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h4 className="text-white text-sm font-semibold mb-3">{col.title}</h4>
            <ul className="flex flex-col gap-2">
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="text-gray-500 hover:text-white text-sm transition">{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-gray-800/80">
        <div className="max-w-6xl mx-auto px-6 py-5 flex flex-col sm:flex-row justify-between gap-2 text-xs text-gray-600">
          <span>© {new Date().getFullYear()} Webora. Built with the MERN stack.</span>
          <a href="https://github.com/keenoy009/Webora" target="_blank" rel="noreferrer" className="hover:text-gray-400">View source on GitHub</a>
        </div>
      </div>
    </footer>
  )
}

export default Footer
