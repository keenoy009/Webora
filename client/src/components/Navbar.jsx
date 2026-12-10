import { useState, useEffect, useRef } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Zap, LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const links = [
  { to: '/', label: 'Home' },
  { to: '/projects', label: 'My Projects' },
  { to: '/community', label: 'Community' },
  { to: '/pricing', label: 'Pricing' },
]

const linkClass = ({ isActive }) =>
  `transition ${isActive ? 'text-white' : 'text-gray-400 hover:text-white'}`

function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [showProfile, setShowProfile] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const profileRef = useRef(null)

  // Close the profile dropdown when clicking anywhere else.
  useEffect(() => {
    if (!showProfile) return
    const handleClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfile(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [showProfile])

  const handleLogout = () => {
    logout()
    setShowProfile(false)
    navigate('/')
  }

  const initial = user?.name?.[0]?.toUpperCase() || 'U'

  return (
    <nav className="w-full px-6 py-4 bg-gray-950 border-b border-gray-800 relative">
      <div className="flex justify-between items-center">
        <Link to="/" className="flex items-center gap-2">
          <Zap className="text-blue-500 w-6 h-6" />
          <span className="text-white font-bold text-xl">Webora</span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end className={linkClass}>
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                aria-label="Open profile menu"
                onClick={() => setShowProfile(!showProfile)}
                className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold"
              >
                {initial}
              </button>

              {showProfile && (
                <div className="absolute right-0 top-12 w-64 bg-gray-900 border border-gray-800 rounded-xl shadow-xl p-4 z-50">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <p className="text-white text-sm font-medium truncate">{user.name}</p>
                      <p className="text-gray-500 text-xs truncate">{user.email}</p>
                    </div>
                  </div>
                  <p className="text-gray-400 text-xs mb-4">
                    <span className="text-blue-500 font-semibold">{user.credits ?? 0}</span> credits remaining
                  </p>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 text-gray-400 hover:text-white transition text-sm px-3 py-2 rounded-lg hover:bg-gray-800"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/auth" className="hidden sm:inline text-gray-400 hover:text-white transition">Sign In</Link>
              <Link to="/auth" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition">Get Started</Link>
            </>
          )}

          <button
            type="button"
            aria-label="Toggle navigation"
            onClick={() => setShowMenu(!showMenu)}
            className="md:hidden text-gray-400 hover:text-white"
          >
            {showMenu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {showMenu && (
        <div className="md:hidden flex flex-col gap-4 pt-4">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end className={linkClass} onClick={() => setShowMenu(false)}>
              {link.label}
            </NavLink>
          ))}
        </div>
      )}
    </nav>
  )
}

export default Navbar
