const mongoose = require('mongoose')

// Keeps retrying in the background, so a slow or briefly unreachable
// database never crashes the service.
const connectDatabase = (uri, retryMs = 10_000) => {
  mongoose.connection.on('connected', () => console.log('MongoDB connected successfully!'))
  mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'))

  const connect = () => {
    mongoose.connect(uri).catch((err) => {
      console.error(`MongoDB connection error, retrying in ${retryMs / 1000}s:`, err.message)
      setTimeout(connect, retryMs)
    })
  }
  connect()
}

const closeDatabase = () => mongoose.connection.close(false)

module.exports = { connectDatabase, closeDatabase }
