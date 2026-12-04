import 'dotenv/config'
function port(name: string, fallback: number) {
  const value = Number(process.env[name] ?? fallback)
  if (!Number.isInteger(value) || value < 1 || value > 65535) throw Error(`Invalid ${name}`)
  return value
}
const mode = process.env.NODE_ENV ?? 'development'
if (!['development', 'test', 'production'].includes(mode)) throw Error('Invalid NODE_ENV')
export const env = {
  port: port('PORT', 3001), origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  bodyLimit: port('BODY_LIMIT_KB', 1024) * 1024, mode,
}
export function mysqlOptions() {
  return {
    host: process.env.MYSQL_HOST ?? 'localhost', port: port('MYSQL_PORT', 3306),
    user: process.env.MYSQL_USER, password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE, connectionLimit: 5,
    charset: 'utf8mb4', timezone: 'Z', connectTimeout: 3000,
  }
}
