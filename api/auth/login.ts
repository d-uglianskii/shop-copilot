import type { VercelRequest, VercelResponse } from '@vercel/node'
import bcrypt from 'bcryptjs'
import { sql, initDb } from '../_db'
import { signToken, cors } from '../_auth'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'POST') return res.status(405).end()
  await initDb()

  const { email, password } = req.body as Record<string, string>
  if (!email || !password) return res.status(400).json({ error: 'Заполните все поля' })

  const rows = await sql`SELECT * FROM users WHERE email = lower(${email})`
  if (!rows.length) return res.status(401).json({ error: 'Пользователь не найден' })

  const u = rows[0] as { id: string; name: string; email: string; password_hash: string; created_at: string }
  if (!(await bcrypt.compare(password, u.password_hash))) return res.status(401).json({ error: 'Неверный пароль' })

  const user = { id: u.id, name: u.name, email: u.email, createdAt: Number(u.created_at) }
  res.status(200).json({ user, token: signToken({ userId: u.id, email: u.email }) })
}
