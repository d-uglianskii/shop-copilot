import type { VercelRequest, VercelResponse } from '@vercel/node'
import bcrypt from 'bcryptjs'
import { sql, initDb } from '../_db'
import { signToken, cors } from '../_auth'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'POST') return res.status(405).end()
  await initDb()

  const { name, email, password } = req.body as Record<string, string>
  if (!name || !email || !password) return res.status(400).json({ error: 'Заполните все поля' })
  if (password.length < 6) return res.status(400).json({ error: 'Пароль минимум 6 символов' })

  const existing = await sql`SELECT id FROM users WHERE email = lower(${email})`
  if (existing.length > 0) return res.status(409).json({ error: 'Пользователь с таким email уже существует' })

  const id = `u_${Date.now()}_${Math.random().toString(36).slice(2)}`
  const passwordHash = await bcrypt.hash(password, 10)
  const createdAt = Date.now()

  await sql`INSERT INTO users (id, name, email, password_hash, created_at)
    VALUES (${id}, ${name.trim()}, ${email.toLowerCase().trim()}, ${passwordHash}, ${createdAt})`

  const user = { id, name: name.trim(), email: email.toLowerCase().trim(), createdAt }
  res.status(201).json({ user, token: signToken({ userId: id, email: user.email }) })
}
