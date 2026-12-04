import { readSnapshot } from '../../../shared/snapshot.js'
import { ApiError } from '../errors/ApiError.js'
export function validateSnapshot(input: unknown) {
  try { return readSnapshot(input) }
  catch (error) {
    const version = error instanceof Error && error.message === 'Unsupported snapshot version'
    throw new ApiError(400, version ? 'UNSUPPORTED_SCHEMA_VERSION' : 'VALIDATION_ERROR', 'Invalid game snapshot')
  }
}
