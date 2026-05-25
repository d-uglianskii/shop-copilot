import type { VercelRequest, VercelResponse } from '@vercel/node'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const params = new URLSearchParams(req.query as Record<string, string>)
  params.set('api_key', process.env.SERPAPI_KEY ?? '')

  const upstream = await fetch(`https://serpapi.com/search.json?${params}`)
  const data = await upstream.json()

  res.status(upstream.status).json(data)
}
