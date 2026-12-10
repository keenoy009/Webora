const express = require('express')
const router = express.Router()
const { generateWebsite, validateGeneration } = require('../controllers/generateController')
const protect = require('../middleware/authMiddleware')
const checkUsageLimit = require('../middleware/rateLimitMiddleware')
const requestLimiter = require('../middleware/requestLimiter')

// Generous per-IP cap on top of credits, to stop scripted abuse of the AI provider.
const generateLimiter = requestLimiter({
  windowMs: 10 * 60 * 1000,
  max: 40,
  message: 'You are generating very quickly. Please wait a few minutes and try again.'
})

router.post('/generate', protect, generateLimiter, validateGeneration, checkUsageLimit, generateWebsite)

module.exports = router
