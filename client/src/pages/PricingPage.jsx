import { useNavigate } from 'react-router-dom'
import { Check, Sparkles } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'

const plans = [
  {
    name: 'Free',
    price: '$0',
    credits: '15 credits',
    blurb: 'Everything you need to try Webora.',
    features: ['15 AI generations or edits', 'All six style presets', 'Publish with a share link', 'HTML download'],
    cta: 'Start for free',
    free: true,
  },
  {
    name: 'Basic',
    price: '$5',
    credits: '100 credits',
    blurb: 'For side projects and small sites.',
    features: ['100 AI generations or edits', 'Image uploads', 'Unlimited saved projects', 'Email support'],
  },
  {
    name: 'Pro',
    price: '$19',
    credits: '400 credits',
    blurb: 'For freelancers building client sites.',
    features: ['400 AI generations or edits', 'Priority model access', 'Unlimited publishing', 'Priority support'],
    highlighted: true,
  },
  {
    name: 'Enterprise',
    price: '$49',
    credits: '1000 credits',
    blurb: 'For teams and agencies at scale.',
    features: ['1000 AI generations or edits', 'Everything in Pro', 'Email + chat support', 'Early access to new features'],
  },
]

function PricingPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const toast = useToast()

  const handleClick = (plan) => {
    if (plan.free) {
      navigate(user ? '/' : '/auth')
      return
    }
    toast.info(`${plan.name} plan checkout is coming soon. Enjoy your free credits in the meantime!`)
  }

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <Navbar />

      <div className="relative flex-1">
        <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full bg-blue-600/15 blur-3xl" />

        <div className="relative max-w-6xl mx-auto px-6 py-20 w-full">
          <div className="text-center mb-14">
            <p className="text-blue-400 text-sm font-medium mb-2">Pricing</p>
            <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4">Simple, credit-based pricing</h1>
            <p className="text-gray-400 max-w-xl mx-auto">
              One credit = one AI generation or edit. Failed or stopped generations are refunded automatically.
            </p>
            {user && (
              <p className="mt-4 inline-flex items-center gap-2 text-sm text-gray-300 bg-gray-900 border border-gray-800 rounded-full px-4 py-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" /> You have {user.credits} credits
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`relative rounded-2xl p-7 border flex flex-col gap-6 ${
                  plan.highlighted
                    ? 'bg-gradient-to-b from-blue-600 to-indigo-700 border-blue-500 shadow-2xl shadow-blue-900/40 lg:-translate-y-2'
                    : 'bg-gray-900/60 border-gray-800'
                }`}
              >
                {plan.highlighted && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-semibold bg-white text-blue-700 px-3 py-1 rounded-full">
                    Most popular
                  </span>
                )}
                <div>
                  <h2 className="text-white font-semibold text-lg">{plan.name}</h2>
                  <p className={`text-sm mt-1 ${plan.highlighted ? 'text-blue-100' : 'text-gray-500'}`}>{plan.blurb}</p>
                  <div className="flex items-end gap-2 mt-5">
                    <span className="text-4xl font-bold text-white">{plan.price}</span>
                    <span className={`text-sm mb-1 ${plan.highlighted ? 'text-blue-200' : 'text-gray-400'}`}>/ {plan.credits}</span>
                  </div>
                </div>

                <ul className="flex flex-col gap-3 flex-1">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className={`w-4 h-4 mt-0.5 flex-shrink-0 ${plan.highlighted ? 'text-white' : 'text-blue-400'}`} />
                      <span className={`text-sm ${plan.highlighted ? 'text-white' : 'text-gray-300'}`}>{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => handleClick(plan)}
                  className={`w-full py-2.5 rounded-lg font-medium transition ${
                    plan.highlighted
                      ? 'bg-white text-blue-700 hover:bg-blue-50'
                      : plan.free
                        ? 'bg-gray-800 hover:bg-gray-700 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {plan.free ? plan.cta : 'Coming soon'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  )
}

export default PricingPage
