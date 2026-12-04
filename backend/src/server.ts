import express from 'express'
import cors from 'cors'
import { env } from './config/env.js'
import { health } from './routes/health.js'
import { errorHandler } from './middlewares/errorHandler.js'

const app = express()
app.disable('x-powered-by')
app.use(cors({ origin: env.origin }))
app.use('/api', health)
app.use((_req, res) => res.status(404).json({ error: 'Not found' }))
app.use(errorHandler)
app.listen(env.port, () => console.log(`API listening on port ${env.port}`))
