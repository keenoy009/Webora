const jwt = require('jsonwebtoken')

const readUserId = (req) => {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null
  try {
    return jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET).id
  } catch {
    return undefined
  }
}

const protect = (req, res, next) => {
  const userId = readUserId(req)
  if (userId === null) {
    return res.status(401).json({ message: 'No token provided' })
  }
  if (!userId) {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }
  req.userId = userId
  next()
}

// Attaches req.userId when a valid token is present, but never blocks.
const optionalAuth = (req, res, next) => {
  req.userId = readUserId(req) || null
  next()
}

module.exports = protect
module.exports.optionalAuth = optionalAuth
