import { createPool, type Pool } from 'mysql2/promise'
import { mysqlOptions } from './env.js'
let pool: Pool | undefined
export function getPool() { return pool ??= createPool(mysqlOptions()) }
export async function closePool() {
  const current = pool
  pool = undefined
  await current?.end()
}
