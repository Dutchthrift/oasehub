import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'oasehub-secret'

export interface AuthRequest extends Request {
    userId?: number
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization

    if (!authHeader?.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Niet geauthenticeerd' })
    }

    const token = authHeader.substring(7)

    try {
        const decoded = jwt.verify(token, JWT_SECRET) as { userId: number }
        req.userId = decoded.userId
        next()
    } catch {
        return res.status(401).json({ message: 'Ongeldige token' })
    }
}

// Alias for tasks.ts compatibility
export const authenticateToken = authMiddleware

export function generateToken(userId: number): string {
    return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' })
}
