import test from 'node:test'
import assert from 'node:assert/strict'
import { GameSaveService } from '../src/services/GameSaveService.js'
import { GameSaveRepository, type SaveRepository, type StoredSave } from '../src/repositories/GameSaveRepository.js'
import { newSnapshot } from '../../frontend/src/game/state/schema.js'
import { validateSnapshot } from '../src/validators/save.js'
import { ApiError } from '../src/errors/ApiError.js'
import type { Pool } from 'mysql2/promise'

test('shared validator rejects schema and value errors', () => {
  const s = newSnapshot()
  assert.deepEqual(validateSnapshot(s), s)
  for (const input of [{}, { ...s, metadata: { ...s.metadata, schemaVersion: 99 } },
    { ...s, player: { ...s.player, money: -1 } }, { ...s, player: { ...s.player, energy: Infinity } }]) {
    assert.throws(() => validateSnapshot(input), ApiError)
  }
})
test('service fixture preserves owner scope and rejects stale concurrent versions', async () => {
  let saved: StoredSave | undefined
  const fixture: SaveRepository = {
    async list(user) { return saved?.user_id === user ? [saved] : [] },
    async find(user, slot) { return saved?.user_id === user && saved.slot_number === slot ? saved : undefined },
    async backups() { return [] },
    async write(user, slot, expected, snapshot) {
      if ((saved?.server_version ?? 0) !== expected) throw new ApiError(409, 'SAVE_CONFLICT', 'Conflict')
      saved = { id: 1, user_id: user, slot_number: slot, save_id: snapshot!.metadata.saveId,
        revision: snapshot!.metadata.revision, snapshot: snapshot!, server_version: expected + 1 }
      return saved
    },
  }
  const service = new GameSaveService(fixture)
  const snapshot = newSnapshot()
  await service.put(1, 0, 0, snapshot)
  await assert.rejects(service.get(2, 0), { code: 'SAVE_NOT_FOUND' })
  const results = await Promise.allSettled([service.put(1, 0, 1, snapshot), service.put(1, 0, 1, snapshot)])
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1)
  await assert.rejects(service.put(1, 0, 0, snapshot), { code: 'SAVE_CONFLICT' })
})
test('repository rolls back and releases connection if backup write fails', async () => {
  const calls: string[] = []
  const c = {
    async beginTransaction() { calls.push('begin') },
    async execute(sql: string) {
      calls.push(sql)
      if (sql.startsWith('SELECT id FROM users')) return [[{ id: 1 }]]
      if (sql.includes('FOR UPDATE')) return [[{ id: 1, server_version: 1, save_id: 'old', revision: 0 }]]
      if (sql.startsWith('INSERT INTO game_save_backups')) throw Error('disk full')
      return [[]]
    },
    async commit() { calls.push('commit') }, async rollback() { calls.push('rollback') }, release() { calls.push('release') },
  }
  const repository = new GameSaveRepository({ getConnection: async () => c } as unknown as Pool)
  await assert.rejects(repository.write(1, 0, 1, newSnapshot()), /disk full/)
  assert(!calls.includes('commit')); assert.deepEqual(calls.slice(-2), ['rollback', 'release'])
})
