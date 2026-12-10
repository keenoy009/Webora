const User = require('../models/User')

const CREDITS_PER_GENERATION = 1

// Atomically deducts credits so parallel requests can't overspend.
const checkUsageLimit = async (req, res, next) => {
  try {
    const user = await User.findOneAndUpdate(
      { _id: req.userId, credits: { $gte: CREDITS_PER_GENERATION } },
      { $inc: { credits: -CREDITS_PER_GENERATION } },
      { returnDocument: 'after' }
    )

    if (!user) {
      const exists = await User.exists({ _id: req.userId })
      if (!exists) {
        return res.status(404).json({ message: 'User not found' })
      }
      return res.status(429).json({
        message: 'You have run out of credits. Please upgrade your plan to continue.'
      })
    }

    req.updatedCredits = user.credits
    next()
  } catch (error) {
    console.error('Usage limit check error:', error)
    res.status(500).json({ message: 'Could not verify credits' })
  }
}

// Gives the credit back when a generation fails.
const refundCredit = async (userId) => {
  try {
    await User.updateOne({ _id: userId }, { $inc: { credits: CREDITS_PER_GENERATION } })
  } catch (error) {
    console.error('Credit refund error:', error)
  }
}

module.exports = checkUsageLimit
module.exports.refundCredit = refundCredit
