import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import {
  User, CreditCard, ShieldCheck, Coins, Loader2, CheckCircle2, ArrowDownLeft, ArrowUpRight,
  Receipt, Gift, RotateCcw, Sparkles, AlertTriangle, Eye, EyeOff
} from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import CreditPacks from '../components/CreditPacks'
import api from '../lib/api'
import { formatMoney } from '../lib/billing'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'

const TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'billing', label: 'Billing & credits', icon: CreditCard },
  { id: 'security', label: 'Security', icon: ShieldCheck },
]

const TX_META = {
  signup_bonus: { label: 'Free trial credits', icon: Gift, color: 'text-emerald-300 bg-emerald-500/10' },
  purchase: { label: 'Credit purchase', icon: Receipt, color: 'text-blue-300 bg-blue-500/10' },
  refund: { label: 'Refund', icon: RotateCcw, color: 'text-amber-300 bg-amber-500/10' },
  generation: { label: 'AI generation', icon: Sparkles, color: 'text-violet-300 bg-violet-500/10' },
  adjustment: { label: 'Adjustment', icon: Coins, color: 'text-gray-300 bg-gray-500/10' },
}

const fmtDate = (d) => new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-gray-300">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="text-xs text-gray-500 mt-1 block">{hint}</span>}
    </label>
  )
}

const inputClass = 'w-full bg-gray-950 border border-gray-800 focus:border-blue-500/70 focus:ring-2 focus:ring-blue-500/15 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-gray-600'

function Card({ title, description, children, danger }) {
  return (
    <section className={`rounded-2xl border ${danger ? 'border-red-500/30 bg-red-500/[0.03]' : 'border-gray-800 bg-gray-900/50'} p-6`}>
      <h2 className={`text-base font-semibold ${danger ? 'text-red-300' : 'text-white'}`}>{title}</h2>
      {description && <p className="text-sm text-gray-400 mt-1">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function PasswordInput({ value, onChange, placeholder, autoComplete }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input type={show ? 'text' : 'password'} value={value} onChange={onChange} placeholder={placeholder}
        autoComplete={autoComplete} className={`${inputClass} pr-10`} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  )
}

function ProfileTab() {
  const { user, updateUser } = useAuth()
  const toast = useToast()
  const [name, setName] = useState(user.name || '')
  const [saving, setSaving] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { data } = await api.put('/auth/profile', { name })
      updateUser({ name: data.name })
      toast.success('Profile updated')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card title="Personal information" description="This is how you appear on published community sites.">
        <form onSubmit={save} className="space-y-4 max-w-md">
          <Field label="Display name">
            <input value={name} onChange={(e) => setName(e.target.value.slice(0, 60))} className={inputClass} required />
          </Field>
          <Field label="Email" hint="Email changes are not supported yet.">
            <input value={user.email} disabled className={`${inputClass} opacity-60 cursor-not-allowed`} />
          </Field>
          <button type="submit" disabled={saving || !name.trim() || name.trim() === user.name}
            className="flex items-center gap-2 bg-white text-gray-900 text-sm font-semibold px-4 py-2 rounded-lg hover:bg-gray-200 transition disabled:opacity-50">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save changes
          </button>
        </form>
      </Card>
      {user.createdAt && (
        <p className="text-xs text-gray-500">Member since {new Date(user.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}</p>
      )}
    </div>
  )
}

function BillingTab() {
  const { user } = useAuth()
  const [history, setHistory] = useState(null)

  useEffect(() => {
    api.get('/billing/history').then(({ data }) => setHistory(data)).catch(() => setHistory({ payments: [], transactions: [] }))
  }, [user.credits])

  const stats = useMemo(() => {
    if (!history) return null
    const used = history.transactions.filter((t) => t.type === 'generation').length
    const refunded = history.transactions.filter((t) => t.type === 'refund').length
    const spent = history.payments.reduce((sum, p) => sum + p.amount, 0)
    return { used: Math.max(used - refunded, 0), spent, currency: history.payments[0]?.currency || 'usd' }
  }, [history])

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-blue-500/30 bg-gradient-to-br from-blue-600/15 to-violet-600/10 p-5">
          <p className="text-xs font-medium text-blue-200/80 uppercase tracking-wide">Credit balance</p>
          <p className="text-3xl font-bold text-white mt-2 tabular-nums">{user.credits ?? 0}</p>
          <p className="text-xs text-gray-400 mt-1">1 credit = 1 AI generation or edit</p>
        </div>
        <div className="rounded-2xl border border-gray-800 bg-gray-900/50 p-5">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">Generations used</p>
          <p className="text-3xl font-bold text-white mt-2 tabular-nums">{stats ? stats.used : '—'}</p>
          <p className="text-xs text-gray-500 mt-1">Refunded attempts excluded</p>
        </div>
        <div className="rounded-2xl border border-gray-800 bg-gray-900/50 p-5">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">Total spent</p>
          <p className="text-3xl font-bold text-white mt-2 tabular-nums">{stats ? formatMoney(stats.spent, stats.currency) : '—'}</p>
          <p className="text-xs text-gray-500 mt-1">One-time purchases only</p>
        </div>
      </div>

      <Card title="Buy credits" description="One-time packs. No subscription, and credits never expire.">
        <CreditPacks compact />
      </Card>

      <Card title="Payment history">
        {!history ? (
          <div className="h-16 rounded-xl bg-gray-800/40 animate-pulse" />
        ) : history.payments.length === 0 ? (
          <p className="text-sm text-gray-500">No payments yet.</p>
        ) : (
          <div className="overflow-x-auto -mx-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500 uppercase tracking-wide">
                  <th className="px-2 py-2 font-medium">Date</th>
                  <th className="px-2 py-2 font-medium">Pack</th>
                  <th className="px-2 py-2 font-medium">Credits</th>
                  <th className="px-2 py-2 font-medium">Amount</th>
                  <th className="px-2 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/80">
                {history.payments.map((p) => (
                  <tr key={p._id}>
                    <td className="px-2 py-3 text-gray-400 whitespace-nowrap">{fmtDate(p.createdAt)}</td>
                    <td className="px-2 py-3 text-white capitalize">{p.packId}</td>
                    <td className="px-2 py-3 text-gray-300 tabular-nums">+{p.credits}</td>
                    <td className="px-2 py-3 text-gray-300 tabular-nums">{formatMoney(p.amount, p.currency)}</td>
                    <td className="px-2 py-3">
                      <span className="text-[11px] font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2 py-0.5 capitalize">{p.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Credit activity" description="Every credit added or spent on your account.">
        {!history ? (
          <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-12 rounded-xl bg-gray-800/40 animate-pulse" />)}</div>
        ) : history.transactions.length === 0 ? (
          <p className="text-sm text-gray-500">No activity yet.</p>
        ) : (
          <ul className="divide-y divide-gray-800/80 max-h-[420px] overflow-y-auto -mx-2">
            {history.transactions.map((t) => {
              const meta = TX_META[t.type] || TX_META.adjustment
              const Icon = meta.icon
              return (
                <li key={t._id} className="flex items-center gap-3 px-2 py-3">
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${meta.color}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{t.description || meta.label}</p>
                    <p className="text-xs text-gray-500">{fmtDate(t.createdAt)}</p>
                  </div>
                  <span className={`flex items-center gap-1 text-sm font-medium tabular-nums ${t.amount > 0 ? 'text-emerald-300' : 'text-gray-400'}`}>
                    {t.amount > 0 ? <ArrowDownLeft className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
                    {t.amount > 0 ? '+' : ''}{t.amount}
                  </span>
                  {typeof t.balanceAfter === 'number' && (
                    <span className="hidden sm:inline text-xs text-gray-600 w-16 text-right tabular-nums">bal {t.balanceAfter}</span>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}

function SecurityTab() {
  const { logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [saving, setSaving] = useState(false)
  const [deletePw, setDeletePw] = useState('')
  const [confirmText, setConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)

  const changePassword = async (e) => {
    e.preventDefault()
    if (pw.next !== pw.confirm) return toast.error('New passwords do not match')
    if (pw.next.length < 8) return toast.error('New password must be at least 8 characters')
    setSaving(true)
    try {
      await api.put('/auth/password', { currentPassword: pw.current, newPassword: pw.next })
      setPw({ current: '', next: '', confirm: '' })
      toast.success('Password updated')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update password')
    } finally {
      setSaving(false)
    }
  }

  const deleteAccount = async (e) => {
    e.preventDefault()
    setDeleting(true)
    try {
      await api.delete('/auth/account', { data: { password: deletePw } })
      logout()
      toast.success('Your account has been deleted')
      navigate('/')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not delete account')
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card title="Change password" description="Use at least 8 characters. A mix of letters, numbers and symbols is best.">
        <form onSubmit={changePassword} className="space-y-4 max-w-md">
          <Field label="Current password">
            <PasswordInput value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" />
          </Field>
          <Field label="New password">
            <PasswordInput value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" />
          </Field>
          <Field label="Confirm new password">
            <PasswordInput value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} autoComplete="new-password" />
          </Field>
          <button type="submit" disabled={saving || !pw.current || !pw.next}
            className="flex items-center gap-2 bg-white text-gray-900 text-sm font-semibold px-4 py-2 rounded-lg hover:bg-gray-200 transition disabled:opacity-50">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} Update password
          </button>
        </form>
      </Card>

      <Card danger title="Delete account" description="Permanently deletes your account, projects, published sites and version history. This cannot be undone.">
        <form onSubmit={deleteAccount} className="space-y-4 max-w-md">
          <Field label='Type "DELETE" to confirm'>
            <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Your password">
            <PasswordInput value={deletePw} onChange={(e) => setDeletePw(e.target.value)} autoComplete="current-password" />
          </Field>
          <button type="submit" disabled={deleting || confirmText !== 'DELETE' || !deletePw}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold px-4 py-2 rounded-lg transition disabled:opacity-40">
            {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <AlertTriangle className="w-4 h-4" />}
            Delete my account
          </button>
        </form>
      </Card>
    </div>
  )
}

function AccountPage() {
  const { user, token, updateUser } = useAuth()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'profile'
  const [verifying, setVerifying] = useState(false)
  const [purchase, setPurchase] = useState(null)
  const verifiedRef = useRef(false)

  // Returning from Stripe Checkout: confirm the payment and show the new balance.
  useEffect(() => {
    const sessionId = params.get('session_id')
    if (!sessionId || !token || verifiedRef.current) return
    verifiedRef.current = true

    let attempts = 0
    const verify = async () => {
      setVerifying(true)
      try {
        const { data } = await api.get('/billing/verify', { params: { session_id: sessionId } })
        if (data.status === 'paid') {
          updateUser({ credits: data.credits })
          setPurchase({ credits: data.packCredits })
          setVerifying(false)
          setParams({ tab: 'billing' }, { replace: true })
          return
        }
        if (++attempts < 6) return setTimeout(verify, 2000)
        toast.info('Your payment is still processing. Credits will appear shortly.')
      } catch (error) {
        toast.error(error.response?.data?.message || 'Could not confirm the payment')
      }
      setVerifying(false)
      setParams({ tab: 'billing' }, { replace: true })
    }
    verify()
  }, [params, token, setParams, updateUser, toast])

  if (!token) return <Navigate to="/auth" state={{ from: '/account', mode: 'login' }} replace />
  if (!user) return null

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-blue-900/40">
              {user.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">{user.name}</h1>
              <p className="text-sm text-gray-400">{user.email}</p>
            </div>
          </div>
          <Link to="/pricing" className="self-start sm:self-auto flex items-center gap-2 text-sm text-gray-300 bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-full px-3.5 py-1.5">
            <Coins className="w-4 h-4 text-amber-400" /> {user.credits ?? 0} credits
          </Link>
        </div>

        {(verifying || purchase) && (
          <div className={`mb-6 flex items-center gap-3 rounded-2xl border px-5 py-4 animate-fade-in ${
            purchase ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-blue-500/30 bg-blue-500/10'
          }`}>
            {purchase ? <CheckCircle2 className="w-5 h-5 text-emerald-300" /> : <Loader2 className="w-5 h-5 text-blue-300 animate-spin" />}
            <p className="text-sm text-white">
              {purchase
                ? <>Payment successful. <strong>{purchase.credits} credits</strong> have been added to your account.</>
                : 'Confirming your payment...'}
            </p>
            {purchase && (
              <Link to="/" className="ml-auto text-sm font-semibold text-emerald-200 hover:text-white">Start building →</Link>
            )}
          </div>
        )}

        <div className="grid lg:grid-cols-[220px_1fr] gap-8">
          <nav className="flex lg:flex-col gap-1 overflow-x-auto" aria-label="Account sections">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setParams({ tab: id })}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm whitespace-nowrap transition ${
                  tab === id ? 'bg-gray-800/80 text-white font-medium' : 'text-gray-400 hover:text-white hover:bg-gray-900'
                }`}
              >
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </nav>
          <div className="min-w-0 animate-fade-in" key={tab}>
            {tab === 'profile' && <ProfileTab />}
            {tab === 'billing' && <BillingTab />}
            {tab === 'security' && <SecurityTab />}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}

export default AccountPage
