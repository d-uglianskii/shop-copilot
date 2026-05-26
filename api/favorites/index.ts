import type { VercelRequest, VercelResponse } from '@vercel/node'
import { sql, initDb } from '../_db'
import { requireUser, cors } from '../_auth'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  await initDb()

  const user = requireUser(req, res)
  if (!user) return

  // GET — загрузить избранное
  if (req.method === 'GET') {
    const rows = await sql`
      SELECT id, product, added_at FROM favorites
      WHERE user_id = ${user.userId}
      ORDER BY added_at DESC`
    return res.json(rows.map(r => ({ id: r.id, product: r.product, addedAt: Number(r.added_at) })))
  }

  // POST — добавить
  if (req.method === 'POST') {
    const { product } = req.body as { product: Record<string, unknown> }
    if (!product) return res.status(400).json({ error: 'product required' })

    // Проверяем нет ли уже
    const existing = await sql`
      SELECT id FROM favorites WHERE user_id = ${user.userId} AND product->>'id' = ${String(product.id)}`
    if (existing.length > 0) {
      // Уже есть — удаляем (toggle)
      await sql`DELETE FROM favorites WHERE id = ${existing[0].id}`
      return res.json({ action: 'removed' })
    }

    const id = `fav_${Date.now()}`
    const addedAt = Date.now()
    await sql`INSERT INTO favorites (id, user_id, product, added_at)
      VALUES (${id}, ${user.userId}, ${JSON.stringify(product)}, ${addedAt})`
    return res.status(201).json({ id, product, addedAt, action: 'added' })
  }

  // DELETE — удалить по productId
  if (req.method === 'DELETE') {
    const productId = req.query.productId as string
    await sql`DELETE FROM favorites WHERE user_id = ${user.userId} AND product->>'id' = ${productId}`
    return res.json({ ok: true })
  }

  res.status(405).end()
}
