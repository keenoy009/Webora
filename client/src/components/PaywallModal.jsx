import { useEffect } from 'react'
import { X, Coins } from 'lucide-react'
import CreditPacks from './CreditPacks'

/** Shown when a user runs out of credits. */
function PaywallModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="paywall-title">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="relative w-full max-w-3xl bg-gray-950 border border-gray-800 rounded-3xl shadow-2xl p-6 sm:p-8 animate-fade-in max-h-[90vh] overflow-y-auto">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute top-4 right-4 text-gray-500 hover:text-white">
          <X className="w-5 h-5" />
        </button>
        <div className="flex flex-col items-center text-center mb-8">
          <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400/20 to-orange-500/20 border border-amber-400/30 flex items-center justify-center mb-4">
            <Coins className="w-6 h-6 text-amber-300" />
          </span>
          <h2 id="paywall-title" className="text-2xl font-bold text-white tracking-tight">Your free trial credits are used up</h2>
          <p className="text-gray-400 mt-2 max-w-md">
            Top up to keep generating and editing with AI. Your projects, published sites and history are all safe.
          </p>
        </div>
        <CreditPacks compact />
      </div>
    </div>
  )
}

export default PaywallModal
