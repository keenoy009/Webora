const mongoose = require('mongoose')

const projectSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  prompt: {
    type: String,
    required: true
  },
  code: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  isPublished: {
    type: Boolean,
    default: false
  },
  views: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
})

projectSchema.index({ user: 1, createdAt: -1 })
projectSchema.index({ isPublished: 1, createdAt: -1 })

module.exports = mongoose.model('Project', projectSchema)
