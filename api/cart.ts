import { neon } from '@neondatabase/serverless'
import type { VercelRequest, VercelResponse } from '@vercel/node'

const sql = () => neon(process.env.DATABASE_URL!)

async function ensureUser(db: ReturnType<typeof neon>, userId: string) {
  const existing = await db`SELECT id FROM users WHERE id = ${userId} LIMIT 1`
  if (!existing.length) {
    // Создаём placeholder-юзера если его нет в БД (legacy localStorage сессия)
    await db`
      INSERT INTO users (id, name, email, password, created_at)
      VALUES (${userId}, 'Пользователь', ${userId + '@legacy.local'}, 'legacy', ${Date.now()})
      ON CONFLICT (id) DO NOTHING
    `
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.status(200).end()

  const db = sql()
  const { userId, id, all } = req.query as Record<string, string>
  if (!userId) return res.status(400).json({ error: 'userId required' })

  try {
    if (req.method === 'GET') {
      const rows = await db`
        SELECT id, product, quantity, added_at FROM cart
        WHERE user_id = ${userId} ORDER BY added_at DESC
      `
      return res.json(rows.map(r => ({
        id: r.id, product: r.product, quantity: r.quantity, addedAt: r.added_at,
      })))
    }

    if (req.method === 'POST') {
      let body = req.body
      if (typeof body === 'string') { try { body = JSON.parse(body) } catch { /**/ } }
      const product = (body as Record<string, unknown>)?.product as Record<string, unknown> | undefined
      if (!product?.id) return res.status(400).json({ error: 'product.id required' })

      await ensureUser(db, userId)

      const productId = product.id as string
      const existing = await db`
        SELECT id, quantity FROM cart
        WHERE user_id = ${userId} AND product->>'id' = ${productId} LIMIT 1
      `
      if (existing.length) {
        const newQty = (existing[0].quantity as number) + 1
        await db`UPDATE cart SET quantity = ${newQty} WHERE id = ${existing[0].id as string}`
        return res.json({ action: 'updated', id: existing[0].id, quantity: newQty })
      }
      const cartId = `cart_${Date.now()}_${Math.random().toString(36).slice(2)}`
      const now = Date.now()
      await db`
        INSERT INTO cart (id, user_id, product, quantity, added_at)
        VALUES (${cartId}, ${userId}, ${JSON.stringify(product)}, 1, ${now})
      `
      return res.json({ action: 'added', id: cartId, quantity: 1, addedAt: now })
    }

    if (req.method === 'PATCH') {
      let body = req.body
      if (typeof body === 'string') { try { body = JSON.parse(body) } catch { /**/ } }
      const quantity = (body as Record<string, unknown>)?.quantity as number
      if (!id) return res.status(400).json({ error: 'id required' })
      if (quantity < 1) {
        await db`DELETE FROM cart WHERE id = ${id} AND user_id = ${userId}`
        return res.json({ action: 'removed' })
      }
      await db`UPDATE cart SET quantity = ${quantity} WHERE id = ${id} AND user_id = ${userId}`
      return res.json({ action: 'updated', quantity })
    }

    if (req.method === 'DELETE') {
      if (all === 'true') {
        await db`DELETE FROM cart WHERE user_id = ${userId}`
      } else if (id) {
        await db`DELETE FROM cart WHERE id = ${id} AND user_id = ${userId}`
      }
      return res.json({ ok: true })
    }

    return res.status(405).end()
  } catch (e) {
    console.error('[cart]', e)
    return res.status(500).json({ error: 'Ошибка сервера', detail: e instanceof Error ? e.message : String(e) })
  }
}
