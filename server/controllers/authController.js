const User = require('../models/User')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' })

const toPublicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  credits: user.credits
})

const signup = async (req, res) => {
  const name = req.body.name?.trim()
  const email = req.body.email?.trim().toLowerCase()
  const { password } = req.body

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email and password are required' })
  }
  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: 'Please enter a valid email address' })
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' })
  }

  try {
    const existingUser = await User.exists({ email })
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' })
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    const newUser = await User.create({ name, email, password: hashedPassword })

    res.status(201).json({ token: signToken(newUser._id), user: toPublicUser(newUser) })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Server error' })
  }
}

const login = async (req, res) => {
  const rawEmail = req.body.email?.trim()
  const { password } = req.body

  if (!rawEmail || !password) {
    return res.status(400).json({ message: 'Email and password are required' })
  }

  try {
    // Older accounts may have been stored with their original casing.
    const user = await User.findOne({ email: { $in: [rawEmail.toLowerCase(), rawEmail] } })
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ message: 'Invalid email or password' })
    }

    res.json({ token: signToken(user._id), user: toPublicUser(user) })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Server error' })
  }
}

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password').lean()
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    res.json({ ...user, id: user._id })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Server error' })
  }
}

module.exports = {
  signup,
  login,
  getMe
}
