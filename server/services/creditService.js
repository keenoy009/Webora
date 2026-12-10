const User = require('../models/User')
const CreditTransaction = require('../models/CreditTransaction')

const record = (userId, amount, type, description, balanceAfter, payment) =>
  CreditTransaction.create({ user: userId, amount, type, description, balanceAfter, payment })
    .catch((err) => console.error('Credit ledger write failed:', err.message))

/** Atomically spends credits. Returns the new balance, or null if the user can't afford it. */
async function spendCredits(userId, amount, description) {
  const user = await User.findOneAndUpdate(
    { _id: userId, credits: { $gte: amount } },
    { $inc: { credits: -amount } },
    { returnDocument: 'after', projection: { credits: 1 } }
  )
  if (!user) return null
  await record(userId, -amount, 'generation', description, user.credits)
  return user.credits
}

/** Adds credits (refunds, purchases, bonuses). Returns the new balance. */
async function addCredits(userId, amount, type, description, payment) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { credits: amount } },
    { returnDocument: 'after', projection: { credits: 1 } }
  )
  if (!user) return null
  await record(userId, amount, type, description, user.credits, payment)
  return user.credits
}

module.exports = { spendCredits, addCredits, recordCredit: record }
