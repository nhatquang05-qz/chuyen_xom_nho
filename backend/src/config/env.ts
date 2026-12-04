import 'dotenv/config'

function port(name: string, fallback: number) {
  const value = Number(process.env[name] ?? fallback)
  if (!Number.isInteger(value) || value < 1 || value > 65535) throw new Error(`Invalid ${name}`)
  return value
}

export const env = {
  port: port('PORT', 3001),
  origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
}

export function mysqlOptions() {
  return {
    host: process.env.MYSQL_HOST ?? 'localhost',
    port: port('MYSQL_PORT', 3306),
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    connectionLimit: 5,
  }
}
