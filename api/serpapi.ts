import type { VercelRequest, VercelResponse } from '@vercel/node'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const key = process.env.SERPAPI_KEY
  if (!key) {
    res.status(500).json({ error: 'SERPAPI_KEY not configured' })
    return
  }

  // Берём все query-параметры из запроса и добавляем api_key
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(req.query)) {
    if (Array.isArray(v)) params.set(k, v[0])
    else if (v) params.set(k, v)
  }
  params.set('api_key', key)

  const upstream = await fetch(`https://serpapi.com/search.json?${params}`)
  const data = await upstream.json()

  res.setHeader('Access-Control-Allow-Origin', '*')
  res.status(upstream.status).json(data)
}
