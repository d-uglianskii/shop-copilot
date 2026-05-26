import { neon } from '@neondatabase/serverless'
import type { VercelRequest, VercelResponse } from '@vercel/node'

const sql = () => neon(process.env.DATABASE_URL!)

const FREQ_DAYS: Record<string, number> = {
  weekly: 7, biweekly: 14, monthly: 30, quarterly: 90,
}

function calcNextDue(frequency: string, lastBought: number | null): number {
  const from = lastBought ?? Date.now()
  return from + (FREQ_DAYS[frequency] ?? 30) * 24 * 60 * 60 * 1000
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.status(200).end()

  const db = sql()
  const { userId, action } = req.query as Record<string, string>
  if (!userId) return res.status(400).json({ error: 'userId required' })

  try {
    // GET — все регулярные покупки
    if (req.method === 'GET') {
      const rows = await db`
        SELECT * FROM recurring WHERE user_id = ${userId} ORDER BY next_due ASC
      `
      return res.json(rows.map(r => ({
        id: r.id, name: r.name, query: r.query,
        frequency: r.frequency, lastBought: r.last_bought,
        nextDue: r.next_due, emoji: r.emoji, note: r.note,
      })))
    }

    // POST — добавить
    if (req.method === 'POST' && !action) {
      const { name, query, frequency, emoji, note } = req.body as Record<string, string>
      const itemId = `rec_${Date.now()}`
      const nextDue = calcNextDue(frequency, null)
      await db`
        INSERT INTO recurring (id, user_id, name, query, frequency, last_bought, next_due, emoji, note)
        VALUES (${itemId}, ${userId}, ${name}, ${query}, ${frequency}, NULL, ${nextDue}, ${emoji ?? '🛒'}, ${note ?? ''})
      `
      return res.status(201).json({ id: itemId, name, query, frequency, lastBought: null, nextDue, emoji, note })
    }

    // PATCH — отметить купленным
    if (req.method === 'PATCH' && action === 'bought') {
      const { id } = req.query as Record<string, string>
      const rows = await db`SELECT frequency FROM recurring WHERE id = ${id} AND user_id = ${userId}`
      if (!rows.length) return res.status(404).json({ error: 'Not found' })
      const now = Date.now()
      const nextDue = calcNextDue(rows[0].frequency as string, now)
      await db`
        UPDATE recurring SET last_bought = ${now}, next_due = ${nextDue}
        WHERE id = ${id} AND user_id = ${userId}
      `
      return res.json({ ok: true, lastBought: now, nextDue })
    }

    // DELETE
    if (req.method === 'DELETE') {
      const { id } = req.query as Record<string, string>
      await db`DELETE FROM recurring WHERE id = ${id} AND user_id = ${userId}`
      return res.json({ ok: true })
    }

    return res.status(405).end()
  } catch (e) {
    console.error(e)
    return res.status(500).json({ error: 'Ошибка сервера' })
  }
}
