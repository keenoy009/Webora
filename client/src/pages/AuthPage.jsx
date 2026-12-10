import { useMemo, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  Zap, Eye, EyeOff, Loader2, Mail, Lock, User, ArrowRight, Sparkles, ShieldCheck,
  Gift, AlertCircle, Check, Star
} from 'lucide-react'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'

const MIN_PASSWORD = 8

const CODE_LINES = [
  ['text-violet-300', '<section', ' class="hero min-h-screen">'],
  ['text-blue-300', '  <h1', '>Fresh coffee, slow mornings</h1>'],
  ['text-emerald-300', '  <a', ' class="btn">Order online</a>'],
  ['text-amber-300', '</section>', ''],
]

function scorePassword(pw) {
  let score = 0
  if (pw.length >= MIN_PASSWORD) score++
  if (pw.length >= 12) score++
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++
  if (/\d/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  return Math.min(score, 4)
}

const STRENGTH = [
  { label: 'Too short', color: 'bg-red-500' },
  { label: 'Weak', color: 'bg-orange-500' },
  { label: 'Fair', color: 'bg-amber-400' },
  { label: 'Good', color: 'bg-lime-400' },
  { label: 'Strong', color: 'bg-emerald-400' },
]

function InputShell({ icon: Icon, children }) {
  return (
    <div className="group relative flex items-center rounded-xl border border-gray-800 bg-gray-900/60 focus-within:border-blue-500/70 focus-within:bg-gray-900 focus-within:ring-4 focus-within:ring-blue-500/10 transition">
      <Icon className="absolute left-3.5 w-4 h-4 text-gray-500 group-focus-within:text-blue-400 transition" />
      {children}
    </div>
  )
}

const inputClass = 'w-full bg-transparent text-white text-sm rounded-xl pl-10 pr-3.5 py-3 outline-none placeholder:text-gray-600'

function ProductPreview() {
  return (
    <div className="relative w-full max-w-md">
      <div className="absolute -inset-6 bg-gradient-to-tr from-blue-500/20 via-violet-500/20 to-fuchsia-500/10 blur-2xl rounded-[2rem]" />
      <div className="relative rounded-2xl border border-white/10 bg-gray-950/80 backdrop-blur-xl shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2 px-4 h-9 border-b border-white/5 bg-white/[0.02]">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
          <span className="ml-3 text-[11px] text-gray-500 flex items-center gap-1.5">
            <Loader2 className="w-3 h-3 animate-spin text-blue-400" /> Writing index.html
          </span>
        </div>
        <div className="grid grid-cols-5">
          <div className="col-span-3 p-4 font-mono text-[11px] leading-6 border-r border-white/5">
            {CODE_LINES.map(([color, tag, rest], i) => (
              <div key={i} className="auth-type-line whitespace-nowrap overflow-hidden" style={{ animationDelay: `${i * 0.6}s` }}>
                <span className="text-gray-600 select-none mr-3">{i + 1}</span>
                <span className={color}>{tag}</span>
                <span className="text-gray-400">{rest}</span>
              </div>
            ))}
            <span className="inline-block w-1.5 h-3.5 bg-emerald-400 animate-pulse ml-6 align-middle" />
          </div>
          <div className="col-span-2 p-3 bg-gradient-to-b from-amber-50 to-orange-100">
            <div className="h-1.5 w-10 rounded bg-stone-800/70" />
            <div className="mt-4 h-3 w-full rounded bg-stone-900" />
            <div className="mt-1.5 h-3 w-3/4 rounded bg-stone-900" />
            <div className="mt-3 h-1.5 w-full rounded bg-stone-400/60" />
            <div className="mt-1 h-1.5 w-5/6 rounded bg-stone-400/60" />
            <div className="mt-3 h-5 w-16 rounded-full bg-orange-600" />
            <div className="mt-4 grid grid-cols-2 gap-1.5">
              <div className="h-10 rounded bg-orange-200" />
              <div className="h-10 rounded bg-amber-200" />
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -left-8 -bottom-6 flex items-center gap-2 rounded-xl border border-white/10 bg-gray-900/90 backdrop-blur px-3 py-2 shadow-xl auth-float">
        <span className="w-7 h-7 rounded-lg bg-emerald-500/15 flex items-center justify-center"><Check className="w-4 h-4 text-emerald-300" /></span>
        <div>
          <p className="text-[11px] text-white font-medium">Site published</p>
          <p className="text-[10px] text-gray-500">webora.app/s/brew-house</p>
        </div>
      </div>
      <div className="absolute -right-6 -top-5 flex items-center gap-2 rounded-xl border border-white/10 bg-gray-900/90 backdrop-blur px-3 py-2 shadow-xl auth-float" style={{ animationDelay: '1.5s' }}>
        <Sparkles className="w-4 h-4 text-violet-300" />
        <p className="text-[11px] text-white font-medium">Generated in 42s</p>
      </div>
    </div>
  )
}

function AuthPage() {
  const location = useLocation()
  const [isLogin, setIsLogin] = useState(location.state?.mode === 'login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [capsLock, setCapsLock] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const redirectTo = location.state?.from || '/'

  const strength = useMemo(() => scorePassword(password), [password])
  const strengthInfo = password.length < MIN_PASSWORD ? STRENGTH[0] : STRENGTH[strength]

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!isLogin && password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters`)
      return
    }
    setLoading(true)

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/signup'
      const payload = isLogin ? { email, password } : { name, email, password }
      const response = await api.post(endpoint, payload)

      login(response.data.user, response.data.token)
      toast.success(isLogin ? `Welcome back, ${response.data.user.name.split(' ')[0]}!` : 'Account created. You have 15 free credits!')
      navigate(redirectTo, { replace: true })
    } catch (err) {
      const status = err.response?.status
      setError(err.response?.data?.message || (status === 429
        ? 'Too many attempts. Please wait a few minutes.'
        : 'Something went wrong. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  const switchMode = (login) => {
    setIsLogin(login)
    setError('')
  }

  const onKey = (e) => setCapsLock(e.getModifierState?.('CapsLock') || false)

  return (
    <div className="min-h-screen bg-gray-950 grid lg:grid-cols-[1.1fr_1fr]">

      {/* Brand / product panel */}
      <div className="hidden lg:flex relative overflow-hidden flex-col justify-between p-12 border-r border-gray-800/60">
        <div className="absolute inset-0 bg-dots opacity-60" />
        <div className="auth-aurora absolute -top-1/3 -left-1/4 w-[80%] h-[80%] rounded-full bg-blue-600/25 blur-[120px]" />
        <div className="auth-aurora absolute bottom-[-30%] right-[-20%] w-[70%] h-[70%] rounded-full bg-violet-600/25 blur-[120px]" style={{ animationDelay: '-6s' }} />

        <Link to="/" className="relative flex items-center gap-2 w-fit">
          <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Zap className="w-5 h-5 text-white" />
          </span>
          <span className="text-white font-bold text-xl tracking-tight">Webora</span>
        </Link>

        <div className="relative">
          <span className="inline-flex items-center gap-2 text-xs font-medium text-blue-200 bg-blue-500/10 border border-blue-400/20 rounded-full px-3 py-1">
            <Sparkles className="w-3.5 h-3.5" /> AI website builder
          </span>
          <h2 className="mt-5 text-4xl xl:text-5xl font-bold text-white leading-[1.1] tracking-tight">
            Describe it.<br />
            <span className="bg-gradient-to-r from-blue-400 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent">Watch it build itself.</span>
          </h2>
          <p className="mt-4 text-gray-400 max-w-md">
            Production-ready, responsive websites streamed live from a single prompt. Refine in chat, edit inline, publish in one click.
          </p>
          <div className="mt-12 pl-8">
            <ProductPreview />
          </div>
        </div>

        <div className="relative flex items-center justify-between gap-6 pt-10">
          <figure className="max-w-sm">
            <div className="flex gap-0.5 mb-2">
              {[0, 1, 2, 3, 4].map((i) => <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />)}
            </div>
            <blockquote className="text-sm text-gray-300">
              “I went from a blank page to a client-ready landing page during a single coffee break.”
            </blockquote>
            <figcaption className="text-xs text-gray-500 mt-1.5">Freelance designer</figcaption>
          </figure>
          <div className="flex gap-6 text-right">
            <div><p className="text-2xl font-bold text-white">~60s</p><p className="text-[11px] text-gray-500">to a full site</p></div>
            <div><p className="text-2xl font-bold text-white">6</p><p className="text-[11px] text-gray-500">design styles</p></div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="relative flex flex-col items-center justify-center px-6 py-12">
        <div className="lg:hidden absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.15),transparent_60%)]" />
        <Link to="/" className="lg:hidden relative flex items-center gap-2 mb-10">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </span>
          <span className="text-white font-bold text-xl">Webora</span>
        </Link>

        <div className="relative w-full max-w-[400px]">
          <div className="grid grid-cols-2 p-1 rounded-xl bg-gray-900 border border-gray-800 mb-8" role="tablist">
            {[['Sign in', true], ['Create account', false]].map(([label, mode]) => (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={isLogin === mode}
                onClick={() => switchMode(mode)}
                className={`py-2 text-sm font-medium rounded-lg transition ${
                  isLogin === mode ? 'bg-gray-800 text-white shadow' : 'text-gray-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <h1 className="text-3xl font-bold text-white tracking-tight">
            {isLogin ? 'Welcome back' : 'Start building for free'}
          </h1>
          <p className="text-gray-400 text-sm mt-2 mb-7">
            {isLogin ? 'Sign in to pick up where you left off.' : 'Create your account and get 15 free credits instantly.'}
          </p>

          {!isLogin && (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] px-4 py-3 mb-6 animate-fade-in">
              <Gift className="w-5 h-5 text-emerald-300 flex-shrink-0" />
              <p className="text-sm text-emerald-100/90">15 free AI generations. No credit card required.</p>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 text-red-300 text-sm px-4 py-3 rounded-xl mb-5 animate-fade-in" role="alert">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" >
            {!isLogin && (
              <div className="animate-fade-in">
                <label htmlFor="name" className="text-gray-300 text-sm font-medium mb-1.5 block">Full name</label>
                <InputShell icon={User}>
                  <input id="name" type="text" required maxLength={60} autoComplete="name" placeholder="Jane Doe"
                    value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
                </InputShell>
              </div>
            )}

            <div>
              <label htmlFor="email" className="text-gray-300 text-sm font-medium mb-1.5 block">Email</label>
              <InputShell icon={Mail}>
                <input id="email" type="email" required autoComplete="email" placeholder="you@example.com"
                  value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
              </InputShell>
            </div>

            <div>
              <label htmlFor="password" className="text-gray-300 text-sm font-medium mb-1.5 block">Password</label>
              <InputShell icon={Lock}>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  placeholder={isLogin ? 'Your password' : `At least ${MIN_PASSWORD} characters`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyUp={onKey}
                  onKeyDown={onKey}
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 text-gray-500 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </InputShell>
              {capsLock && <p className="text-xs text-amber-300 mt-1.5">Caps Lock is on</p>}
              {!isLogin && password && (
                <div className="mt-2.5 animate-fade-in">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((i) => (
                      <span key={i} className={`h-1 rounded-full transition-colors ${
                        password.length >= MIN_PASSWORD && strength >= i ? strengthInfo.color : 'bg-gray-800'
                      }`} />
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-1.5">
                    Password strength: <span className="text-gray-300">{strengthInfo.label}</span>
                  </p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white py-3 rounded-xl transition font-semibold mt-2 shadow-lg shadow-blue-600/20 disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {loading ? 'Please wait...' : isLogin ? 'Sign in' : 'Create free account'}
              {!loading && <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />}
            </button>
          </form>

          {!isLogin && (
            <p className="text-xs text-gray-500 text-center mt-4">
              By creating an account you agree to use Webora responsibly and not to publish harmful content.
            </p>
          )}

          <p className="text-gray-400 text-sm text-center mt-8">
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
            <button type="button" onClick={() => switchMode(!isLogin)} className="text-blue-400 hover:text-blue-300 font-medium transition">
              {isLogin ? 'Create one free' : 'Sign in'}
            </button>
          </p>

          <div className="mt-10 flex items-center justify-center gap-2 text-xs text-gray-600">
            <ShieldCheck className="w-3.5 h-3.5" />
            Passwords are hashed with bcrypt · sessions use signed tokens
          </div>
        </div>
      </div>
    </div>
  )
}

export default AuthPage
