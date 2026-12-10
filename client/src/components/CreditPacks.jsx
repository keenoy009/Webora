import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Check, Loader2, Sparkles, ShieldCheck, Lock } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from './Toast'
import { getBillingConfig, startCheckout, formatMoney, perCredit } from '../lib/billing'

const PACK_FEATURES = {
  starter: ['100 AI generations or edits', 'Unlimited projects & publishing', 'Version history', 'Credits never expire'],
  pro: ['400 AI generations or edits', 'Everything in Starter', '5% cheaper per credit', 'Great for client work'],
  business: ['1,000 AI generations or edits', 'Everything in Pro', 'Lowest price per credit', 'Ideal for agencies & teams'],
}

/**
 * Grid of purchasable credit packs. `compact` renders a tighter version for modals.
 */
function CreditPacks({ compact = false }) {
  const { token } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [config, setConfig] = useState(null)
  const [loadingPack, setLoadingPack] = useState(null)

  useEffect(() => {
    getBillingConfig().then(setConfig).catch(() => setConfig({ enabled: false, packs: [] }))
  }, [])

  const buy = async (pack) => {
    if (!token) {
      navigate('/auth', { state: { from: location.pathname, mode: 'signup' } })
      return
    }
    if (!config?.enabled) {
      toast.info('Payments are being set up. Please check back soon.')
      return
    }
    setLoadingPack(pack.id)
    try {
      await startCheckout(pack.id)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not start checkout')
      setLoadingPack(null)
    }
  }

  if (!config) {
    return (
      <div className={`grid gap-4 ${compact ? 'sm:grid-cols-3' : 'md:grid-cols-3'}`}>
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${compact ? 'h-40' : 'h-96'} rounded-2xl bg-gray-900/60 border border-gray-800 animate-pulse`} />
        ))}
      </div>
    )
  }

  const best = Math.min(...config.packs.map((p) => p.amount / p.credits))

  return (
    <div>
      <div className={`grid gap-4 ${compact ? 'sm:grid-cols-3' : 'md:grid-cols-3'}`}>
        {config.packs.map((pack) => {
          const featured = pack.popular
          const unit = pack.amount / pack.credits
          return (
            <div
              key={pack.id}
              className={`relative flex flex-col rounded-2xl border transition ${compact ? 'p-4' : 'p-6'} ${
                featured
                  ? 'border-blue-500/60 bg-gradient-to-b from-blue-500/10 to-violet-500/5 shadow-2xl shadow-blue-900/30'
                  : 'border-gray-800 bg-gray-900/60 hover:border-gray-700'
              }`}
            >
              {featured && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 flex items-center gap-1 text-[11px] font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 px-3 py-1 rounded-full shadow-lg">
                  <Sparkles className="w-3 h-3" /> Most popular
                </span>
              )}
              <p className="text-white font-semibold">{pack.name}</p>
              {!compact && <p className="text-gray-500 text-sm mt-1">{pack.blurb}</p>}
              <div className={`flex items-baseline gap-1 ${compact ? 'mt-2' : 'mt-5'}`}>
                <span className={`${compact ? 'text-2xl' : 'text-4xl'} font-bold text-white tracking-tight`}>
                  {formatMoney(pack.amount, pack.currency)}
                </span>
                <span className="text-gray-500 text-sm">one-time</span>
              </div>
              <p className="text-sm text-gray-400 mt-1">
                <span className="text-white font-medium">{pack.credits.toLocaleString()}</span> credits
                <span className="text-gray-600"> · {perCredit(pack)}/credit</span>
              </p>
              {unit === best && config.packs.length > 1 && (
                <span className="mt-2 self-start text-[11px] font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2 py-0.5">
                  Best value
                </span>
              )}
              {!compact && (
                <ul className="mt-6 space-y-2.5 flex-1">
                  {(PACK_FEATURES[pack.id] || []).map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-gray-300">
                      <Check className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
              )}
              {compact && <div className="flex-1" />}
              <button
                type="button"
                onClick={() => buy(pack)}
                disabled={loadingPack !== null}
                className={`${compact ? 'mt-4' : 'mt-8'} w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition disabled:opacity-60 ${
                  featured
                    ? 'bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white shadow-lg shadow-blue-600/25'
                    : 'bg-white text-gray-900 hover:bg-gray-200'
                }`}
              >
                {loadingPack === pack.id ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {loadingPack === pack.id ? 'Redirecting...' : `Buy ${pack.name}`}
              </button>
            </div>
          )
        })}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-gray-500">
        <span className="flex items-center gap-1.5"><Lock className="w-3.5 h-3.5" /> Secure checkout by Stripe</span>
        <span className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" /> We never see your card details</span>
        {config.testMode && (
          <span className="text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-full px-2 py-0.5">
            Test mode · use card 4242 4242 4242 4242
          </span>
        )}
        {!config.enabled && (
          <span className="text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-full px-2 py-0.5">
            Payments launching soon
          </span>
        )}
      </div>
    </div>
  )
}

export default CreditPacks
