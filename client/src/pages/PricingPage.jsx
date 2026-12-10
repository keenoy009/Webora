import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Gift, Check, Minus, ChevronDown, ArrowRight } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import CreditPacks from '../components/CreditPacks'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'

const COMPARISON = [
  ['AI website generations & edits', '15 credits', 'From 100 credits'],
  ['Six design style presets', true, true],
  ['Live streaming generation', true, true],
  ['Image uploads', true, true],
  ['Publish with a share link', true, true],
  ['Version history & restore', true, true],
  ['HTML download', true, true],
  ['Credits never expire', true, true],
  ['Remix community sites', true, true],
  ['Lower price per credit on bigger packs', false, true],
]

const FAQ = [
  ['What is a credit?', 'One credit is one AI generation or one AI edit of your site. Editing text by hand, saving, publishing and downloading are always free.'],
  ['What happens when my free trial runs out?', 'Your projects and published sites stay online. To keep generating with AI, buy any credit pack. Credits are added to your account instantly.'],
  ['Is this a subscription?', 'No. Credit packs are one-time purchases with no recurring charges, and credits never expire.'],
  ['Do I get my credit back if a generation fails?', 'Yes. If the AI fails or you press Stop, the credit is refunded automatically. Every change is listed in your billing history.'],
  ['How are payments processed?', 'Payments are handled by Stripe, a PCI-DSS Level 1 certified provider. Your card details never touch our servers.'],
]

function Cell({ value }) {
  if (value === true) return <Check className="w-4 h-4 text-blue-400 mx-auto" />
  if (value === false) return <Minus className="w-4 h-4 text-gray-700 mx-auto" />
  return <span className="text-sm text-gray-300">{value}</span>
}

function PricingPage() {
  const { user } = useAuth()
  const toast = useToast()
  const [params] = useSearchParams()
  const [open, setOpen] = useState(0)

  useEffect(() => {
    if (params.get('checkout') === 'cancelled') toast.info('Checkout cancelled. You have not been charged.')
  }, [params, toast])

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.15),transparent_60%)]" />
        <div className="relative max-w-6xl mx-auto px-6 pt-20 pb-10 text-center">
          <p className="text-blue-400 text-sm font-semibold tracking-wide uppercase">Pricing</p>
          <h1 className="text-4xl sm:text-5xl font-bold text-white tracking-tight mt-3">
            Start free. Pay only for what you build.
          </h1>
          <p className="text-gray-400 mt-4 max-w-xl mx-auto text-lg">
            Every account starts with 15 free credits. When your trial runs out, top up with a one-time credit pack. No subscriptions.
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-gray-800 bg-gray-900/60 px-6 py-5 mb-12">
          <div className="flex items-center gap-4">
            <span className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Gift className="w-5 h-5 text-emerald-300" />
            </span>
            <div>
              <p className="text-white font-semibold">Free trial · 15 credits</p>
              <p className="text-gray-400 text-sm">Every feature included. No card required.</p>
            </div>
          </div>
          {user ? (
            <p className="text-sm text-gray-300">
              You have <span className="text-white font-semibold">{user.credits ?? 0}</span> credits left
            </p>
          ) : (
            <Link to="/auth" state={{ mode: 'signup' }} className="flex items-center gap-1.5 text-sm font-semibold bg-white text-gray-900 hover:bg-gray-200 px-4 py-2 rounded-lg transition">
              Start free <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>

        <CreditPacks />
      </section>

      <section className="max-w-4xl mx-auto px-6 mt-24">
        <h2 className="text-2xl font-bold text-white text-center tracking-tight">Compare plans</h2>
        <div className="mt-8 overflow-hidden rounded-2xl border border-gray-800">
          <table className="w-full text-left">
            <thead className="bg-gray-900/80">
              <tr>
                <th className="px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">Feature</th>
                <th className="px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide text-center">Free trial</th>
                <th className="px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide text-center">Credit packs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/80">
              {COMPARISON.map(([label, free, paid]) => (
                <tr key={label} className="hover:bg-gray-900/40">
                  <td className="px-5 py-3 text-sm text-gray-300">{label}</td>
                  <td className="px-5 py-3 text-center"><Cell value={free} /></td>
                  <td className="px-5 py-3 text-center"><Cell value={paid} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-6 mt-24 mb-24">
        <h2 className="text-2xl font-bold text-white text-center tracking-tight">Billing questions</h2>
        <div className="mt-8 divide-y divide-gray-800 border-y border-gray-800">
          {FAQ.map(([q, a], i) => (
            <div key={q}>
              <button
                type="button"
                onClick={() => setOpen(open === i ? -1 : i)}
                aria-expanded={open === i}
                className="w-full flex items-center justify-between gap-4 py-4 text-left text-white font-medium"
              >
                {q}
                <ChevronDown className={`w-4 h-4 text-gray-500 transition ${open === i ? 'rotate-180' : ''}`} />
              </button>
              {open === i && <p className="pb-4 text-gray-400 text-sm leading-relaxed animate-fade-in">{a}</p>}
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  )
}

export default PricingPage
