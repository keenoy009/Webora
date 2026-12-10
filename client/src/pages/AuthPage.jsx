import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Zap, Check, Eye, EyeOff, Loader2 } from 'lucide-react'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'

const PERKS = [
  '15 free credits to start building today',
  'Watch AI write your site live, then refine it in chat',
  'Edit any text directly on the page',
  'Publish with a shareable link in one click',
]

const inputClass =
  'w-full bg-gray-900 border border-gray-800 text-white rounded-lg px-4 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition placeholder-gray-600'

function AuthPage() {
  const location = useLocation()
  const [isLogin, setIsLogin] = useState(location.state?.mode === 'login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const redirectTo = location.state?.from || '/'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/signup'
      const payload = isLogin ? { email, password } : { name, email, password }
      const response = await api.post(endpoint, payload)

      login(response.data.user, response.data.token)
      toast.success(isLogin ? `Welcome back, ${response.data.user.name.split(' ')[0]}!` : 'Account created. You have 15 free credits!')
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const switchMode = () => {
    setIsLogin(!isLogin)
    setError('')
  }

  return (
    <div className="min-h-screen bg-gray-950 grid lg:grid-cols-2">

      {/* Brand panel */}
      <div className="hidden lg:flex relative overflow-hidden flex-col justify-between p-12 bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-0 -left-24 w-96 h-96 rounded-full bg-black/20 blur-3xl" />

        <Link to="/" className="relative flex items-center gap-2">
          <span className="w-9 h-9 rounded-lg bg-white/15 backdrop-blur flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </span>
          <span className="text-white font-bold text-xl">Webora</span>
        </Link>

        <div className="relative">
          <h2 className="text-4xl font-bold text-white leading-tight mb-6">
            From idea to live website<br />in under a minute.
          </h2>
          <ul className="flex flex-col gap-3">
            {PERKS.map((perk) => (
              <li key={perk} className="flex items-center gap-3 text-blue-50">
                <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                  <Check className="w-3 h-3 text-white" />
                </span>
                {perk}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-blue-100/70 text-sm">AI website builder · MERN stack</p>
      </div>

      {/* Form */}
      <div className="flex flex-col items-center justify-center px-6 py-12">
        <Link to="/" className="lg:hidden flex items-center gap-2 mb-10">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </span>
          <span className="text-white font-bold text-xl">Webora</span>
        </Link>

        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-bold text-white mb-1">
            {isLogin ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="text-gray-400 text-sm mb-8">
            {isLogin ? 'Sign in to continue building.' : 'Start building websites with AI for free.'}
          </p>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-2.5 rounded-lg mb-5" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {!isLogin && (
              <div>
                <label htmlFor="name" className="text-gray-300 text-sm mb-1.5 block">Full name</label>
                <input id="name" type="text" required autoComplete="name" placeholder="Jane Doe"
                  value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
              </div>
            )}

            <div>
              <label htmlFor="email" className="text-gray-300 text-sm mb-1.5 block">Email</label>
              <input id="email" type="email" required autoComplete="email" placeholder="you@example.com"
                value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </div>

            <div>
              <label htmlFor="password" className="text-gray-300 text-sm mb-1.5 block">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  placeholder={isLogin ? '••••••••' : 'At least 6 characters'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg transition font-medium mt-2 disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Please wait...' : isLogin ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="text-gray-400 text-sm text-center mt-8">
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
            <button type="button" onClick={switchMode} className="text-blue-400 hover:text-blue-300 font-medium transition">
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}

export default AuthPage
