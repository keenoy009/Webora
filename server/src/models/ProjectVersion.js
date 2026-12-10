const mongoose = require('mongoose')

// Snapshot of a project's code each time it is saved.
const projectVersionSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, default: '' },
  code: { type: String, required: true },
  size: { type: Number, default: 0 }
}, { timestamps: true })

projectVersionSchema.index({ project: 1, createdAt: -1 })

module.exports = mongoose.model('ProjectVersion', projectVersionSchema)
