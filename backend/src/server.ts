import { createApp } from './app.js'
import { env } from './config/env.js'
import { closePool } from './config/database.js'

const server = createApp().listen(env.port, () => console.log(`API listening on port ${env.port}`))
let stopping = false
function shutdown() {
  if (stopping) return
  stopping = true
  server.close(() => { void closePool().then(() => process.exit(0)) })
  setTimeout(() => process.exit(1), 10000).unref()
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
