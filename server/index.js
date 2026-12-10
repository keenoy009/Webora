const path = require('path')
const fs = require('fs')
const express = require('express')
const compression = require('compression')
const cors = require('cors')
const dotenv = require('dotenv')
const mongoose = require('mongoose')

dotenv.config()

const generateRoute = require('./routes/generateRoute')
const authRoute = require('./routes/authRoute')
const projectRoute = require('./routes/projectRoute')
const { getPublishedProjects, servePublishedSite } = require('./controllers/projectController')
const { STYLE_GUIDES } = require('./controllers/generateController')
const { MODEL_CHAIN } = require('./services/aiService')

const REQUIRED_ENV = ['MONGODB_URI', 'JWT_SECRET', 'OPENROUTER_API_KEY']
const missing = REQUIRED_ENV.filter((key) => !process.env[key])
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`)
  process.exit(1)
}

const app = express()

// Render sits behind a proxy; trust it so req.ip is the real client address.
app.set('trust proxy', 1)
app.disable('x-powered-by')

// Gzip responses, except the live generation stream (it must flush immediately).
app.use(compression({
  filter: (req, res) => req.path !== '/api/generate' && compression.filter(req, res)
}))

// Allow the configured client origin(s); in production the client is served
// from this same server, so CORS only matters for local development.
const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((o) => o.trim())
  : true
app.use(cors({ origin: allowedOrigins }))

// Uploaded images are sent as base64 data URLs, so allow larger bodies.
app.use(express.json({ limit: '15mb' }))

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' })
})

app.use('/api', generateRoute)
app.use('/api/auth', authRoute)
app.use('/api/projects', projectRoute)
app.get('/api/community', getPublishedProjects)
app.get('/api/config', (req, res) => {
  res.json({ styles: Object.keys(STYLE_GUIDES), models: MODEL_CHAIN })
})

// Public, shareable URL for published sites.
app.get('/s/:id', servePublishedSite)

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Route not found' })
})

// Serve the built React client in production (single-service deploy).
const clientDist = path.join(__dirname, '..', 'client', 'dist')
if (fs.existsSync(clientDist)) {
  // Hashed assets are cached long-term; index.html must always be revalidated.
  app.use(express.static(clientDist, {
    index: false,
    maxAge: '1y',
    immutable: true,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache')
    }
  }))
  app.get('/{*splat}', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache')
    res.sendFile(path.join(clientDist, 'index.html'))
  })
} else {
  app.get('/', (req, res) => {
    res.send('Webora API is running!')
  })
}

const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})

// Start serving straight away and keep retrying the database in the background,
// so a slow or briefly unreachable database doesn't crash the service.
mongoose.connection.on('connected', () => console.log('MongoDB connected successfully!'))
mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'))

const connectWithRetry = () => {
  mongoose.connect(process.env.MONGODB_URI).catch((err) => {
    console.error('MongoDB connection error, retrying in 10s:', err.message)
    setTimeout(connectWithRetry, 10_000)
  })
}
connectWithRetry()
