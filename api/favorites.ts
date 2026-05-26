import { neon } from '@neondatabase/serverless'
import type { VercelRequest, VercelResponse } from '@vercel/node'

const sql = () => neon(process.env.DATABASE_URL!)

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.status(200).end()

  const db = sql()
  const { userId } = req.query as Record<string, string>
  if (!userId) return res.status(400).json({ error: 'userId required' })

  try {
    // GET — список избранного
    if (req.method === 'GET') {
      const rows = await db`
        SELECT id, product, added_at FROM favorites
        WHERE user_id = ${userId} ORDER BY added_at DESC
      `
      return res.json(rows.map(r => ({ id: r.id, product: r.product, addedAt: r.added_at })))
    }

    // POST — добавить/убрать (toggle)
    if (req.method === 'POST') {
      const { product } = req.body as { product: Record<string, unknown> }
      if (!product?.id) return res.status(400).json({ error: 'product.id required' })

      const existing = await db`
        SELECT id FROM favorites WHERE user_id = ${userId} AND product->>'id' = ${product.id as string} LIMIT 1
      `
      if (existing.length) {
        await db`DELETE FROM favorites WHERE id = ${existing[0].id as string}`
        return res.json({ action: 'removed' })
      } else {
        const favId = `fav_${Date.now()}`
        const now = Date.now()
        await db`
          INSERT INTO favorites (id, user_id, product, added_at)
          VALUES (${favId}, ${userId}, ${JSON.stringify(product)}, ${now})
        `
        return res.json({ action: 'added', id: favId, addedAt: now })
      }
    }

    // DELETE — удалить конкретный
    if (req.method === 'DELETE') {
      const { productId } = req.query as Record<string, string>
      await db`DELETE FROM favorites WHERE user_id = ${userId} AND product->>'id' = ${productId}`
      return res.json({ ok: true })
    }

    return res.status(405).end()
  } catch (e) {
    console.error(e)
    return res.status(500).json({ error: 'Ошибка сервера' })
  }
}
