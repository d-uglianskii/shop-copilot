import jwt from 'jsonwebtoken'
import type { VercelRequest, VercelResponse } from '@vercel/node'

const SECRET = process.env.JWT_SECRET ?? 'shopcopliot-dev-secret-change-in-prod'

export interface JwtPayload {
  userId: string
  email: string
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: '30d' })
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, SECRET) as JwtPayload
}

export function getUser(req: VercelRequest): JwtPayload | null {
  try {
    const auth = req.headers.authorization ?? ''
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : ''
    if (!token) return null
    return verifyToken(token)
  } catch {
    return null
  }
}

export function requireUser(req: VercelRequest, res: VercelResponse): JwtPayload | null {
  const user = getUser(req)
  if (!user) {
    res.status(401).json({ error: 'Необходима авторизация' })
    return null
  }
  return user
}

export function cors(res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
}
