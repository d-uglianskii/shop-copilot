import { neon } from '@neondatabase/serverless'
import bcrypt from 'bcryptjs'
import type { VercelRequest, VercelResponse } from '@vercel/node'

const sql = () => neon(process.env.DATABASE_URL!)

function id() {
  return `u_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.status(200).end()

  const db = sql()
  const { action } = req.query as Record<string, string>

  try {
    // POST /api/auth?action=register
    if (req.method === 'POST' && action === 'register') {
      const { name, email, password } = req.body as Record<string, string>
      if (!name || !email || !password) return res.status(400).json({ error: 'Заполните все поля' })

      const existing = await db`SELECT id FROM users WHERE email = ${email.toLowerCase()} LIMIT 1`
      if (existing.length) return res.status(409).json({ error: 'Email уже зарегистрирован' })

      const hash = await bcrypt.hash(password, 10)
      const userId = id()
      const createdAt = Date.now()

      await db`
        INSERT INTO users (id, name, email, password, created_at)
        VALUES (${userId}, ${name.trim()}, ${email.toLowerCase()}, ${hash}, ${createdAt})
      `
      return res.status(201).json({ id: userId, name: name.trim(), email: email.toLowerCase(), createdAt })
    }

    // POST /api/auth?action=login
    if (req.method === 'POST' && action === 'login') {
      const { email, password } = req.body as Record<string, string>
      if (!email || !password) return res.status(400).json({ error: 'Заполните все поля' })

      const rows = await db`SELECT * FROM users WHERE email = ${email.toLowerCase()} LIMIT 1`
      if (!rows.length) return res.status(401).json({ error: 'Пользователь не найден' })

      const user = rows[0]
      const ok = await bcrypt.compare(password, user.password as string)
      if (!ok) return res.status(401).json({ error: 'Неверный пароль' })

      return res.status(200).json({
        id: user.id, name: user.name,
        email: user.email, createdAt: user.created_at,
      })
    }

    return res.status(400).json({ error: 'Unknown action' })
  } catch (e) {
    console.error(e)
    return res.status(500).json({ error: 'Ошибка сервера' })
  }
}
