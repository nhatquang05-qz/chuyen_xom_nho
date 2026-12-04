import type { SaveRepository } from '../repositories/GameSaveRepository.js'
import { validateSnapshot } from '../validators/save.js'
import { ApiError } from '../errors/ApiError.js'
function integer(value: number, min = 0) {
  if (!Number.isSafeInteger(value) || value < min) throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid identifier or version')
}
export class GameSaveService {
  constructor(private repository: SaveRepository) {}
  private owner(userId: number, slot = 0) { integer(userId, 1); integer(slot) }
  list(userId: number) { this.owner(userId); return this.repository.list(userId) }
  async get(userId: number, slot: number) {
    this.owner(userId, slot)
    const save = await this.repository.find(userId, slot)
    if (!save) throw new ApiError(404, 'SAVE_NOT_FOUND', 'Save not found')
    return save
  }
  put(userId: number, slot: number, expected: number, input: unknown) {
    this.owner(userId, slot); integer(expected)
    return this.repository.write(userId, slot, expected, validateSnapshot(input))
  }
  backups(userId: number, slot: number) { this.owner(userId, slot); return this.repository.backups(userId, slot) }
  restore(userId: number, slot: number, expected: number, backupId: number) {
    this.owner(userId, slot); integer(expected); integer(backupId, 1)
    return this.repository.write(userId, slot, expected, undefined, backupId)
  }
}
