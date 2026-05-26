import type { VercelRequest, VercelResponse } from '@vercel/node'
import { sql, initDb } from '../_db'
import { requireUser, cors } from '../_auth'

const FREQ_DAYS: Record<string, number> = {
  weekly: 7, biweekly: 14, monthly: 30, quarterly: 90,
}

function calcNextDue(frequency: string, lastBought: number | null): number {
  return (lastBought ?? Date.now()) + (FREQ_DAYS[frequency] ?? 30) * 86400000
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  await initDb()
  const user = requireUser(req, res)
  if (!user) return

  if (req.method === 'GET') {
    const rows = await sql`
      SELECT * FROM recurring_items WHERE user_id = ${user.userId} ORDER BY next_due ASC`
    return res.json(rows.map(r => ({
      id: r.id, name: r.name, query: r.query, frequency: r.frequency,
      lastBought: r.last_bought ? Number(r.last_bought) : null,
      nextDue: Number(r.next_due), emoji: r.emoji, note: r.note,
    })))
  }

  if (req.method === 'POST') {
    const { name, query, frequency, emoji, note } = req.body as Record<string, string>
    if (!name) return res.status(400).json({ error: 'name required' })
    const id = `rec_${Date.now()}`
    const nextDue = calcNextDue(frequency, null)
    await sql`INSERT INTO recurring_items (id, user_id, name, query, frequency, next_due, emoji, note)
      VALUES (${id}, ${user.userId}, ${name}, ${query ?? name}, ${frequency ?? 'monthly'}, ${nextDue}, ${emoji ?? '🛒'}, ${note ?? ''})`
    return res.status(201).json({ id, name, query, frequency, lastBought: null, nextDue, emoji, note })
  }

  res.status(405).end()
}
