const express = require('express')
const router = express.Router()
const { signup, login, getMe, updateProfile, changePassword, deleteAccount } = require('../controllers/authController')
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
router.put('/profile', protect, updateProfile)
router.put('/password', protect, authLimiter, changePassword)
router.delete('/account', protect, authLimiter, deleteAccount)

module.exports = router
