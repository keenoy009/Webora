const mongoose = require('mongoose')

// Append-only ledger of every credit change, so balances are auditable.
const creditTransactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  amount: { type: Number, required: true },
  type: {
    type: String,
    enum: ['signup_bonus', 'generation', 'refund', 'purchase', 'adjustment'],
    required: true
  },
  description: { type: String, default: '' },
  balanceAfter: { type: Number },
  payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' }
}, { timestamps: true })

creditTransactionSchema.index({ user: 1, createdAt: -1 })

module.exports = mongoose.model('CreditTransaction', creditTransactionSchema)
