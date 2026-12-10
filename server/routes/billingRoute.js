const express = require('express')
const router = express.Router()
const protect = require('../middleware/authMiddleware')
const { getConfig, createCheckout, verifyCheckout, getHistory } = require('../controllers/billingController')

router.get('/config', getConfig)
router.post('/checkout', protect, createCheckout)
router.get('/verify', protect, verifyCheckout)
router.get('/history', protect, getHistory)

module.exports = router
