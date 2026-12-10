import { useState, useEffect, useRef } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Zap, LogOut, Menu, X, Coins, FolderOpen, Plus, Settings, CreditCard } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const links = [
  { to: '/', label: 'Home' },
  { to: '/projects', label: 'My Projects' },
  { to: '/community', label: 'Community' },
  { to: '/pricing', label: 'Pricing' },
]

const linkClass = ({ isActive }) =>
  `text-sm transition ${isActive ? 'text-white' : 'text-gray-400 hover:text-white'}`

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
      if (profileRef.current && !profileRef.current.contains(e.target)) setShowProfile(false)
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
    <nav className="sticky top-0 z-40 w-full border-b border-gray-800/80 bg-gray-950/70 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-6 h-16 flex justify-between items-center">
        <Link to="/" className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Zap className="w-4 h-4 text-white" />
          </span>
          <span className="text-white font-bold text-lg tracking-tight">Webora</span>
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
            <>
              <Link
                to="/pricing"
                className={`hidden sm:flex items-center gap-1.5 text-xs rounded-full px-3 py-1.5 border transition ${
                  (user.credits ?? 0) <= 3
                    ? 'text-amber-200 bg-amber-500/10 border-amber-500/30 hover:border-amber-400/60'
                    : 'text-gray-300 bg-gray-900 border-gray-800 hover:border-gray-700'
                }`}
                title={(user.credits ?? 0) <= 3 ? 'Running low: buy more credits' : 'Credits remaining'}
              >
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                {user.credits ?? 0} credits
              </Link>
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  aria-label="Open profile menu"
                  onClick={() => setShowProfile(!showProfile)}
                  className="w-9 h-9 bg-gradient-to-br from-blue-500 to-violet-600 rounded-full flex items-center justify-center text-white text-sm font-bold ring-2 ring-transparent hover:ring-blue-500/40 transition"
                >
                  {initial}
                </button>

                {showProfile && (
                  <div className="absolute right-0 top-12 w-64 bg-gray-900 border border-gray-800 rounded-xl shadow-2xl p-2 z-50">
                    <div className="flex items-center gap-3 p-2 mb-1">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-violet-600 rounded-full flex items-center justify-center text-white font-bold">
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <p className="text-white text-sm font-medium truncate">{user.name}</p>
                        <p className="text-gray-500 text-xs truncate">{user.email}</p>
                      </div>
                    </div>
                    <div className="mx-2 mb-2 rounded-lg bg-gray-800/60 px-3 py-2.5">
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <span>Credits</span>
                        <span className="text-white font-semibold">{user.credits ?? 0}</span>
                      </div>
                      <Link to="/pricing" onClick={() => setShowProfile(false)}
                        className="mt-2 block text-center text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 rounded-md py-1.5">
                        Buy more credits
                      </Link>
                    </div>
                    {[
                      { to: '/', icon: Plus, label: 'New website' },
                      { to: '/projects', icon: FolderOpen, label: 'My projects' },
                      { to: '/account?tab=billing', icon: CreditCard, label: 'Billing' },
                      { to: '/account', icon: Settings, label: 'Account settings' },
                    ].map(({ to, icon: Icon, label }) => (
                      <Link
                        key={label}
                        to={to}
                        onClick={() => setShowProfile(false)}
                        className="flex items-center gap-2 text-gray-400 hover:text-white text-sm px-3 py-2 rounded-lg hover:bg-gray-800"
                      >
                        <Icon className="w-4 h-4" /> {label}
                      </Link>
                    ))}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 text-gray-400 hover:text-red-400 transition text-sm px-3 py-2 rounded-lg hover:bg-gray-800"
                    >
                      <LogOut className="w-4 h-4" />
                      Log out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/auth" state={{ mode: 'login' }} className="hidden sm:inline text-sm text-gray-400 hover:text-white transition">Sign in</Link>
              <Link to="/auth" className="text-sm bg-white text-gray-900 font-medium hover:bg-gray-200 px-4 py-2 rounded-lg transition">Get started</Link>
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
        <div className="md:hidden flex flex-col gap-4 px-6 pb-4">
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
