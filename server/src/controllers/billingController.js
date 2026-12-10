const User = require('../models/User')
const Payment = require('../models/Payment')
const CreditTransaction = require('../models/CreditTransaction')
const billing = require('../services/billingService')

// Where Stripe should send the user back to.
const appOrigin = (req) => {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '')
  return `${req.protocol}://${req.get('host')}`
}

const getConfig = (req, res) => {
  res.json({
    enabled: billing.isEnabled(),
    testMode: billing.isTestMode(),
    packs: billing.CREDIT_PACKS,
  })
}

const createCheckout = async (req, res) => {
  if (!billing.isEnabled()) {
    return res.status(503).json({ message: 'Payments are not configured yet. Please try again later.' })
  }
  const pack = billing.findPack(req.body?.packId)
  if (!pack) return res.status(400).json({ message: 'Unknown credit pack' })

  try {
    const user = await User.findById(req.userId).select('email name').lean()
    if (!user) return res.status(404).json({ message: 'User not found' })

    const session = await billing.createCheckoutSession({ user, pack, origin: appOrigin(req) })
    res.json({ url: session.url })
  } catch (error) {
    console.error('Checkout error:', error.message)
    res.status(502).json({ message: 'Could not start checkout. Please try again.' })
  }
}

// Called after the Stripe redirect so credits appear instantly even if the webhook is slow.
const verifyCheckout = async (req, res) => {
  if (!billing.isEnabled()) return res.status(503).json({ message: 'Payments are not configured' })
  const sessionId = String(req.query.session_id || '')
  if (!sessionId.startsWith('cs_')) return res.status(400).json({ message: 'Invalid session' })

  try {
    const session = await billing.getStripe().checkout.sessions.retrieve(sessionId)
    const owner = session.metadata?.userId || session.client_reference_id
    if (String(owner) !== String(req.userId)) {
      return res.status(403).json({ message: 'This payment belongs to another account' })
    }
    if (session.payment_status !== 'paid') {
      return res.json({ status: 'pending' })
    }
    const result = await billing.fulfillSession(session)
    const user = await User.findById(req.userId).select('credits').lean()
    res.json({ status: 'paid', ...result, credits: user?.credits, packCredits: Number(session.metadata?.credits) })
  } catch (error) {
    console.error('Verify checkout error:', error.message)
    res.status(502).json({ message: 'Could not verify the payment' })
  }
}

// Stripe webhook (raw body). Configure in Stripe: event checkout.session.completed.
const handleWebhook = async (req, res) => {
  const stripe = billing.getStripe()
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!stripe || !secret) return res.status(503).send('Webhooks not configured')

  let event
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], secret)
  } catch (err) {
    console.warn('Webhook signature verification failed:', err.message)
    return res.status(400).send('Invalid signature')
  }

  try {
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      await billing.fulfillSession(event.data.object)
    }
    res.json({ received: true })
  } catch (error) {
    console.error('Webhook handling error:', error.message)
    res.status(500).send('Webhook handler failed')
  }
}

const getHistory = async (req, res) => {
  try {
    const [payments, transactions] = await Promise.all([
      Payment.find({ user: req.userId }).sort({ createdAt: -1 }).limit(50).lean(),
      CreditTransaction.find({ user: req.userId }).sort({ createdAt: -1 }).limit(100).lean(),
    ])
    res.json({ payments, transactions })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Could not load billing history' })
  }
}

module.exports = { getConfig, createCheckout, verifyCheckout, handleWebhook, getHistory }
