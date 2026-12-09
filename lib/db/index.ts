import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from './schema'

const databaseConnectionString =
  process.env.DATABASE_URL || process.env.NEON_DATABASE_URL || process.env.NEON_POSTGRES_URL

if (!databaseConnectionString) {
  throw new Error('Database connection is not configured. Set DATABASE_URL or NEON_DATABASE_URL.')
}

const databaseUrl = new URL(databaseConnectionString)
if (databaseUrl.protocol !== 'postgres:' && databaseUrl.protocol !== 'postgresql:') {
  throw new Error('The database connection URL must use the postgres:// or postgresql:// protocol.')
}

if (databaseUrl.searchParams.get('sslmode') === 'require') {
  databaseUrl.searchParams.set('sslmode', 'verify-full')
}

export const pool = new Pool({
  connectionString: databaseUrl.toString(),
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
})

export const db = drizzle(pool, { schema })
