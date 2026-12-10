const User = require('../models/User')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const Project = require('../models/Project')
const ProjectVersion = require('../models/ProjectVersion')
const CreditTransaction = require('../models/CreditTransaction')
const { recordCredit } = require('../services/creditService')

const MIN_PASSWORD = 8

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' })

const toPublicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  credits: user.credits,
  createdAt: user.createdAt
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
  if (name.length > 60) {
    return res.status(400).json({ message: 'Name must be 60 characters or fewer' })
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
    return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD} characters` })
  }

  try {
    const existingUser = await User.exists({ email })
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' })
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    const newUser = await User.create({ name, email, password: hashedPassword })
    await recordCredit(newUser._id, newUser.credits, 'signup_bonus', 'Free trial credits', newUser.credits)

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

    User.updateOne({ _id: user._id }, { lastLoginAt: new Date() }).catch(() => {})
    res.json({ token: signToken(user._id), user: toPublicUser(user) })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Server error' })
  }
}

const updateProfile = async (req, res) => {
  const name = String(req.body.name || '').trim()
  if (!name || name.length > 60) {
    return res.status(400).json({ message: 'Name must be between 1 and 60 characters' })
  }
  try {
    const user = await User.findByIdAndUpdate(req.userId, { name }, { returnDocument: 'after' }).lean()
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json(toPublicUser(user))
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Server error' })
  }
}

const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body
  if (!currentPassword || typeof newPassword !== 'string' || newPassword.length < MIN_PASSWORD) {
    return res.status(400).json({ message: `New password must be at least ${MIN_PASSWORD} characters` })
  }
  try {
    const user = await User.findById(req.userId)
    if (!user) return res.status(404).json({ message: 'User not found' })
    if (!(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(400).json({ message: 'Your current password is incorrect' })
    }
    user.password = await bcrypt.hash(newPassword, 10)
    await user.save()
    res.json({ message: 'Password updated' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Server error' })
  }
}

// Permanently deletes the account and its projects. Payment records are kept for accounting.
const deleteAccount = async (req, res) => {
  const { password } = req.body
  if (!password) return res.status(400).json({ message: 'Please confirm with your password' })
  try {
    const user = await User.findById(req.userId)
    if (!user) return res.status(404).json({ message: 'User not found' })
    if (!(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ message: 'Password is incorrect' })
    }
    await Promise.all([
      Project.deleteMany({ user: user._id }),
      ProjectVersion.deleteMany({ user: user._id }),
      CreditTransaction.deleteMany({ user: user._id }),
    ])
    await user.deleteOne()
    res.json({ message: 'Account deleted' })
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
  getMe,
  updateProfile,
  changePassword,
  deleteAccount
}
