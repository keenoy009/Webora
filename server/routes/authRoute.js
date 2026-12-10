const express = require('express')
const router = express.Router()
const { signup, login, getMe } = require('../controllers/authController')
const protect = require('../middleware/authMiddleware')
const requestLimiter = require('../middleware/requestLimiter')

const authLimiter = requestLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many attempts. Please try again in a few minutes.'
})

router.post('/signup', authLimiter, signup)
router.post('/login', authLimiter, login)
router.get('/me', protect, getMe)

module.exports = router
