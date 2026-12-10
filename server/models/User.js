const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  credits: {
    type: Number,
    default: 15,
    min: 0
  },
  lastLoginAt: {
    type: Date
  }
}, { 
  timestamps: true
})

module.exports = mongoose.model('User', userSchema)
