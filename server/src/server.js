// Entry point: validates config, starts the HTTP server and connects to MongoDB.
const { validateEnv } = require('./config/env')

validateEnv()

const app = require('./app')
const { connectDatabase, closeDatabase } = require('./config/db')

const PORT = process.env.PORT || 5000

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})

// Serve straight away; the database connects (and reconnects) in the background.
connectDatabase(process.env.MONGODB_URI)

// Graceful shutdown so deploys don't cut off in-flight requests abruptly.
const shutdown = (signal) => {
  console.log(`${signal} received, shutting down`)
  server.close(() => {
    closeDatabase().finally(() => process.exit(0))
  })
  setTimeout(() => process.exit(0), 10_000).unref()
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
