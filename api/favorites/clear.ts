import type { VercelRequest, VercelResponse } from '@vercel/node'
import { sql } from '../_db'
import { requireUser, cors } from '../_auth'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'DELETE') return res.status(405).end()
  const user = requireUser(req, res)
  if (!user) return
  await sql`DELETE FROM favorites WHERE user_id = ${user.userId}`
  res.json({ ok: true })
}
