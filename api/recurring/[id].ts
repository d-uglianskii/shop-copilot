import type { VercelRequest, VercelResponse } from '@vercel/node'
import { sql } from '../_db'
import { requireUser, cors } from '../_auth'

const FREQ_DAYS: Record<string, number> = {
  weekly: 7, biweekly: 14, monthly: 30, quarterly: 90,
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  const user = requireUser(req, res)
  if (!user) return
  const id = req.query.id as string

  // PATCH — markBought или updateFrequency
  if (req.method === 'PATCH') {
    const { action, frequency } = req.body as { action?: string; frequency?: string }

    if (action === 'bought') {
      const now = Date.now()
      const rows = await sql`SELECT frequency FROM recurring_items WHERE id = ${id} AND user_id = ${user.userId}`
      if (!rows.length) return res.status(404).end()
      const freq = rows[0].frequency as string
      const nextDue = now + (FREQ_DAYS[freq] ?? 30) * 86400000
      await sql`UPDATE recurring_items SET last_bought = ${now}, next_due = ${nextDue}
        WHERE id = ${id} AND user_id = ${user.userId}`
      return res.json({ lastBought: now, nextDue })
    }

    if (action === 'frequency' && frequency) {
      const rows = await sql`SELECT last_bought FROM recurring_items WHERE id = ${id} AND user_id = ${user.userId}`
      if (!rows.length) return res.status(404).end()
      const lastBought = rows[0].last_bought ? Number(rows[0].last_bought) : null
      const nextDue = (lastBought ?? Date.now()) + (FREQ_DAYS[frequency] ?? 30) * 86400000
      await sql`UPDATE recurring_items SET frequency = ${frequency}, next_due = ${nextDue}
        WHERE id = ${id} AND user_id = ${user.userId}`
      return res.json({ frequency, nextDue })
    }

    return res.status(400).json({ error: 'unknown action' })
  }

  if (req.method === 'DELETE') {
    await sql`DELETE FROM recurring_items WHERE id = ${id} AND user_id = ${user.userId}`
    return res.json({ ok: true })
  }

  res.status(405).end()
}
