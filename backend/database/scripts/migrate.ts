import { readdir, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { getPool, closePool } from '../../src/config/database.js'
import { env } from '../../src/config/env.js'
import type { RowDataPacket } from 'mysql2'
if (env.mode === 'production') throw Error('Run migrations in production only through an explicitly approved release procedure')
const connection = await getPool().getConnection()
try {
  const [locks] = await connection.query<RowDataPacket[]>("SELECT GET_LOCK('cxn_migrations', 10) AS acquired")
  if (locks[0].acquired !== 1) throw Error('Migration lock unavailable')
  await connection.query("SET time_zone = '+00:00'")
  await connection.query('CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(191) PRIMARY KEY, checksum CHAR(64) NOT NULL, completed BOOLEAN NOT NULL DEFAULT FALSE, applied_at DATETIME(3) NULL)')
  const files = (await readdir(new URL('../migrations/', import.meta.url))).filter(f => /^\d+.*\.sql$/.test(f)).sort()
  for (const name of files) {
    const sql = await readFile(new URL('../migrations/' + name, import.meta.url), 'utf8')
    const checksum = createHash('sha256').update(sql).digest('hex')
    const [rows] = await connection.execute<RowDataPacket[]>('SELECT * FROM schema_migrations WHERE name=?', [name])
    const previous = rows[0]
    if (previous && previous.checksum !== checksum) throw Error('Migration checksum changed: ' + name)
    if (process.argv.includes('--status')) { console.log(name, previous?.completed ? 'applied' : previous ? 'incomplete' : 'pending'); continue }
    if (previous?.completed) continue
    if (previous) throw Error('Incomplete DDL migration requires manual inspection: ' + name)
    await connection.execute('INSERT INTO schema_migrations (name,checksum) VALUES (?,?)', [name, checksum])
    await connection.query(sql)
    await connection.execute('UPDATE schema_migrations SET completed=TRUE, applied_at=UTC_TIMESTAMP(3) WHERE name=?', [name])
    console.log('Applied', name)
  }
} finally {
  await connection.query("SELECT RELEASE_LOCK('cxn_migrations')").catch(() => {})
  connection.release()
  await closePool()
}
