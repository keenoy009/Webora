const Stripe = require('stripe')
const Payment = require('../models/Payment')
const { addCredits } = require('./creditService')

// Prices live on the server so the client can never choose its own price.
const CREDIT_PACKS = [
  { id: 'starter', name: 'Starter', credits: 100, amount: 500, currency: 'usd', blurb: 'For side projects and small sites.' },
  { id: 'pro', name: 'Pro', credits: 400, amount: 1900, currency: 'usd', blurb: 'For freelancers building client sites.', popular: true },
  { id: 'business', name: 'Business', credits: 1000, amount: 3900, currency: 'usd', blurb: 'For teams and agencies at scale.' },
]

const findPack = (id) => CREDIT_PACKS.find((p) => p.id === id)

let stripe = null
const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) return null
  if (!stripe) stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
  return stripe
}

const isEnabled = () => Boolean(process.env.STRIPE_SECRET_KEY)
const isTestMode = () => (process.env.STRIPE_SECRET_KEY || '').startsWith('sk_test_')

async function createCheckoutSession({ user, pack, origin }) {
  const client = getStripe()
  return client.checkout.sessions.create({
    mode: 'payment',
    customer_email: user.email,
    client_reference_id: String(user._id),
    line_items: [{
      quantity: 1,
      price_data: {
        currency: pack.currency,
        unit_amount: pack.amount,
        product_data: {
          name: `Webora ${pack.name} · ${pack.credits} credits`,
          description: `${pack.credits} AI website generations or edits`,
        },
      },
    }],
    metadata: { userId: String(user._id), packId: pack.id, credits: String(pack.credits) },
    success_url: `${origin}/account?tab=billing&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/pricing?checkout=cancelled`,
  })
}

/**
 * Grants the credits for a paid checkout session exactly once.
 * Safe to call from both the webhook and the success redirect.
 * Returns { fulfilled: boolean, alreadyFulfilled: boolean }.
 */
async function fulfillSession(session) {
  if (session.payment_status !== 'paid') return { fulfilled: false, alreadyFulfilled: false }

  const userId = session.metadata?.userId || session.client_reference_id
  const pack = findPack(session.metadata?.packId)
  if (!userId || !pack) throw new Error(`Checkout session ${session.id} has invalid metadata`)

  let payment
  try {
    payment = await Payment.create({
      user: userId,
      sessionId: session.id,
      packId: pack.id,
      credits: pack.credits,
      amount: session.amount_total ?? pack.amount,
      currency: session.currency || pack.currency,
      receiptEmail: session.customer_details?.email || session.customer_email || '',
    })
  } catch (err) {
    if (err.code === 11000) return { fulfilled: false, alreadyFulfilled: true }
    throw err
  }

  await addCredits(userId, pack.credits, 'purchase', `${pack.name} pack purchase`, payment._id)
  return { fulfilled: true, alreadyFulfilled: false }
}

module.exports = { CREDIT_PACKS, findPack, getStripe, isEnabled, isTestMode, createCheckoutSession, fulfillSession }
