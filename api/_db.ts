import { neon } from '@neondatabase/serverless'

export const sql = neon(process.env.DATABASE_URL!)

export async function initDb() {
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      email       TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at  BIGINT NOT NULL
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS favorites (
      id         TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product    JSONB NOT NULL,
      added_at   BIGINT NOT NULL
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS recurring_items (
      id          TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name        TEXT NOT NULL,
      query       TEXT NOT NULL,
      frequency   TEXT NOT NULL,
      last_bought BIGINT,
      next_due    BIGINT NOT NULL,
      emoji       TEXT NOT NULL DEFAULT '🛒',
      note        TEXT NOT NULL DEFAULT '',
      created_at  BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000
    )
  `
}
