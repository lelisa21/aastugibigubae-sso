import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request { authUserId?: string }

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.header('authorization');
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, message: 'Bearer token is required.' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'local-development-secret') as jwt.JwtPayload;
    if (typeof payload.sub !== 'string') throw new Error('Invalid token subject');
    req.authUserId = payload.sub;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Token is invalid or expired.' });
  }
}
