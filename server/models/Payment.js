const mongoose = require('mongoose')

const paymentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  provider: { type: String, default: 'stripe' },
  // Unique so a checkout session can never be fulfilled twice (webhook + redirect race).
  sessionId: { type: String, required: true, unique: true },
  packId: { type: String, required: true },
  credits: { type: Number, required: true },
  amount: { type: Number, required: true }, // in the smallest currency unit (cents)
  currency: { type: String, default: 'usd' },
  status: { type: String, enum: ['paid', 'refunded'], default: 'paid' },
  receiptEmail: { type: String, default: '' }
}, { timestamps: true })

module.exports = mongoose.model('Payment', paymentSchema)
