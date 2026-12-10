const User = require('../models/User')
const { spendCredits, addCredits } = require('../services/creditService')

const CREDITS_PER_GENERATION = 1

// Atomically deducts credits so parallel requests can't overspend.
const checkUsageLimit = async (req, res, next) => {
  try {
    const label = req.body?.existingCode ? 'AI edit' : 'Website generation'
    const balance = await spendCredits(req.userId, CREDITS_PER_GENERATION, label)

    if (balance === null) {
      const exists = await User.exists({ _id: req.userId })
      if (!exists) {
        return res.status(404).json({ message: 'User not found' })
      }
      return res.status(402).json({
        code: 'OUT_OF_CREDITS',
        message: 'You have used all your credits. Buy a credit pack to keep building.'
      })
    }

    req.updatedCredits = balance
    next()
  } catch (error) {
    console.error('Usage limit check error:', error)
    res.status(500).json({ message: 'Could not verify credits' })
  }
}

// Gives the credit back when a generation fails or is stopped.
const refundCredit = async (userId, reason = 'Refund for failed or stopped generation') => {
  try {
    await addCredits(userId, CREDITS_PER_GENERATION, 'refund', reason)
  } catch (error) {
    console.error('Credit refund error:', error)
  }
}

module.exports = checkUsageLimit
module.exports.refundCredit = refundCredit
module.exports.CREDITS_PER_GENERATION = CREDITS_PER_GENERATION
