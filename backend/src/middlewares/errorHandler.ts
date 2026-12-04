import type { ErrorRequestHandler } from 'express'
import { ApiError } from '../errors/ApiError.js'

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error)
  let failure = error instanceof ApiError ? error : new ApiError(500, 'INTERNAL_SERVER_ERROR', 'Internal server error')
  if (error?.type === 'entity.too.large') failure = new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Payload too large')
  if (error?.type === 'entity.parse.failed') failure = new ApiError(400, 'VALIDATION_ERROR', 'Malformed JSON')
  res.status(failure.status).json({ success: false, error: { code: failure.code, message: failure.message } })
}
