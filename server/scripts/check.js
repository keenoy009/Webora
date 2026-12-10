// CI smoke check: every module loads and the Express app answers basic requests,
// without a database or real API keys.
process.env.JWT_SECRET ||= 'ci-secret'
process.env.OPENROUTER_API_KEY ||= 'ci-key'

const app = require('../src/app')

const server = app.listen(0, async () => {
  const base = `http://127.0.0.1:${server.address().port}`
  const checks = [
    ['/api/health', 200],
    ['/api/config', 200],
    ['/api/billing/config', 200],
    ['/api/projects', 401],
    ['/api/does-not-exist', 404],
  ]
  let failed = 0
  for (const [path, expected] of checks) {
    const res = await fetch(base + path)
    const ok = res.status === expected
    if (!ok) failed++
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${path} -> ${res.status} (expected ${expected})`)
  }
  process.exitCode = failed ? 1 : 0
  server.closeAllConnections()
  server.close()
})
