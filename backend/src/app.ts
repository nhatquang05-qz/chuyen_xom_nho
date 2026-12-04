import express from 'express'
import cors from 'cors'
import { randomUUID } from 'node:crypto'
import { env } from './config/env.js'
import { getPool } from './config/database.js'
import { health } from './routes/health.js'
import { errorHandler } from './middlewares/errorHandler.js'
import { ApiError } from './errors/ApiError.js'

export function createApp(ready = async () => { await getPool().query('SELECT 1') }) {
  const app = express()
  app.disable('x-powered-by')
  app.use((_req, res, next) => { res.setHeader('X-Request-ID', randomUUID()); next() })
  app.use(cors({ origin: env.origin }))
  app.use((req, _res, next) => {
    if (['POST', 'PUT', 'PATCH'].includes(req.method) && !req.is('application/json')) {
      next(new ApiError(415, 'VALIDATION_ERROR', 'Content-Type must be application/json')); return
    }
    next()
  })
  app.use(express.json({ limit: env.bodyLimit }))
  app.use('/api', health)
  app.get('/api/ready', async (_req, res, next) => {
    try { await ready(); res.json({ success: true, data: { database: 'ready' } }) }
    catch { next(new ApiError(503, 'DATABASE_UNAVAILABLE', 'Database is unavailable')) }
  })
  // Authentication must supply a trusted principal before mounting save handlers.
  app.use('/api/v1/saves', (_req, _res, next) => next(new ApiError(401, 'AUTHENTICATION_REQUIRED', 'Authentication required')))
  app.use((_req, _res, next) => next(new ApiError(404, 'NOT_FOUND', 'Not found')))
  app.use(errorHandler)
  return app
}
