import { neon } from '@neondatabase/serverless'
import type { VercelRequest, VercelResponse } from '@vercel/node'

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const sql = neon(process.env.DATABASE_URL!)

  await sql`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL, created_at BIGINT NOT NULL
  )`
  await sql`CREATE TABLE IF NOT EXISTS favorites (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product JSONB NOT NULL, added_at BIGINT NOT NULL
  )`
  await sql`CREATE TABLE IF NOT EXISTS recurring (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL, query TEXT NOT NULL, frequency TEXT NOT NULL,
    last_bought BIGINT, next_due BIGINT NOT NULL,
    emoji TEXT NOT NULL DEFAULT '🛒', note TEXT NOT NULL DEFAULT ''
  )`
  await sql`CREATE TABLE IF NOT EXISTS cart (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product JSONB NOT NULL, quantity INT NOT NULL DEFAULT 1, added_at BIGINT NOT NULL
  )`

  await sql`CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id)`
  await sql`CREATE INDEX IF NOT EXISTS idx_recurring_user ON recurring(user_id)`
  await sql`CREATE INDEX IF NOT EXISTS idx_cart_user ON cart(user_id)`

  res.status(200).json({ ok: true, message: 'All tables ready' })
}
