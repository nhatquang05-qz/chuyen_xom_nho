import type { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise'
import type { Snapshot } from '../../../shared/schema.js'
import { ApiError } from '../errors/ApiError.js'
import { getPool } from '../config/database.js'
import { validateSnapshot } from '../validators/save.js'

export interface StoredSave extends RowDataPacket {
  id: number; user_id: number; slot_number: number; save_id: string
  server_version: number; revision: number; snapshot: Snapshot
}
export interface SaveRepository {
  find(userId: number, slot: number): Promise<StoredSave | undefined>
  list(userId: number): Promise<StoredSave[]>
  backups(userId: number, slot: number): Promise<RowDataPacket[]>
  write(userId: number, slot: number, expected: number, snapshot?: Snapshot, backupId?: number): Promise<StoredSave>
}
export class GameSaveRepository implements SaveRepository {
  constructor(private pool: Pool = getPool()) {}
  async find(userId: number, slot: number) {
    const [rows] = await this.pool.execute<StoredSave[]>('SELECT * FROM game_saves WHERE user_id=? AND slot_number=?', [userId, slot])
    return rows[0]
  }
  async list(userId: number) {
    const [rows] = await this.pool.execute<StoredSave[]>('SELECT id,user_id,slot_number,save_id,schema_version,revision,server_version,created_at,updated_at FROM game_saves WHERE user_id=? ORDER BY slot_number', [userId])
    return rows
  }
  async backups(userId: number, slot: number) {
    const [rows] = await this.pool.execute<RowDataPacket[]>('SELECT b.id,b.schema_version,b.revision,b.server_version,b.created_at FROM game_save_backups b JOIN game_saves s ON b.game_save_id=s.id WHERE s.user_id=? AND s.slot_number=? ORDER BY b.server_version DESC', [userId, slot])
    return rows
  }
  private async backup(c: PoolConnection, row: StoredSave) {
    await c.execute('INSERT INTO game_save_backups (game_save_id,schema_version,revision,server_version,snapshot) SELECT id,schema_version,revision,server_version,snapshot FROM game_saves WHERE id=?', [row.id])
    const [old] = await c.execute<RowDataPacket[]>('SELECT id FROM game_save_backups WHERE game_save_id=? ORDER BY server_version DESC,id DESC LIMIT 3,18446744073709551615', [row.id])
    for (const entry of old) await c.execute('DELETE FROM game_save_backups WHERE id=? AND game_save_id=?', [entry.id, row.id])
  }
  async write(userId: number, slot: number, expected: number, snapshot?: Snapshot, backupId?: number) {
    const c = await this.pool.getConnection()
    try {
      await c.beginTransaction()
      // Lock the owner first so concurrent creation of an empty slot is serialized.
      const [owners] = await c.execute<RowDataPacket[]>('SELECT id FROM users WHERE id=? FOR UPDATE', [userId])
      if (!owners.length) throw new ApiError(404, 'SAVE_NOT_FOUND', 'Owner not found')
      const [rows] = await c.execute<StoredSave[]>('SELECT * FROM game_saves WHERE user_id=? AND slot_number=? FOR UPDATE', [userId, slot])
      const row = rows[0]
      if ((row?.server_version ?? 0) !== expected) throw new ApiError(409, 'SAVE_CONFLICT', 'Save version conflict')
      if (backupId !== undefined) {
        if (!row) throw new ApiError(404, 'SAVE_NOT_FOUND', 'Save not found')
        const [backups] = await c.execute<RowDataPacket[]>('SELECT snapshot FROM game_save_backups WHERE id=? AND game_save_id=?', [backupId, row.id])
        if (!backups.length) throw new ApiError(404, 'SAVE_NOT_FOUND', 'Backup not found')
        snapshot = validateSnapshot(backups[0].snapshot)
      }
      if (!snapshot) throw new ApiError(400, 'VALIDATION_ERROR', 'Snapshot required')
      if (row && backupId === undefined && row.save_id === snapshot.metadata.saveId && snapshot.metadata.revision < row.revision) {
        throw new ApiError(409, 'SAVE_CONFLICT', 'Stale local revision')
      }
      if (row) {
        await this.backup(c, row)
        await c.execute('UPDATE game_saves SET save_id=?,schema_version=?,revision=?,server_version=server_version+1,snapshot=?,updated_at=UTC_TIMESTAMP(3) WHERE id=?', [snapshot.metadata.saveId, snapshot.metadata.schemaVersion, snapshot.metadata.revision, JSON.stringify(snapshot), row.id])
      } else {
        await c.execute<ResultSetHeader>('INSERT INTO game_saves (user_id,slot_number,save_id,schema_version,revision,snapshot) VALUES (?,?,?,?,?,?)', [userId, slot, snapshot.metadata.saveId, snapshot.metadata.schemaVersion, snapshot.metadata.revision, JSON.stringify(snapshot)])
      }
      const [saved] = await c.execute<StoredSave[]>('SELECT * FROM game_saves WHERE user_id=? AND slot_number=?', [userId, slot])
      await c.commit()
      return saved[0]
    } catch (error) { await c.rollback(); throw error }
    finally { c.release() }
  }
}
