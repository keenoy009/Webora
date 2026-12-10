// Loads .env (in development) and checks that required settings are present.
require('dotenv').config({ quiet: true })

const REQUIRED_ENV = ['MONGODB_URI', 'JWT_SECRET', 'OPENROUTER_API_KEY']

const validateEnv = () => {
  const missing = REQUIRED_ENV.filter((key) => !process.env[key])
  if (missing.length) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`)
    process.exit(1)
  }
}

module.exports = { validateEnv }
