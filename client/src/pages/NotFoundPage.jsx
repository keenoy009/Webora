import { Link } from 'react-router-dom'
import { Home, Compass } from 'lucide-react'
import Navbar from '../components/Navbar'

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <Navbar />
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
        <p className="text-8xl font-bold bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent mb-4">404</p>
        <h1 className="text-2xl font-bold text-white mb-2">This page doesn't exist</h1>
        <p className="text-gray-400 mb-8">The link may be broken, or the page may have moved.</p>
        <div className="flex gap-3">
          <Link to="/" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition">
            <Home className="w-4 h-4" /> Go home
          </Link>
          <Link to="/community" className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition">
            <Compass className="w-4 h-4" /> Explore community
          </Link>
        </div>
      </div>
    </div>
  )
}

export default NotFoundPage
