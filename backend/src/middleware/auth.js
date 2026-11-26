import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/env.js';

/**
 * Create a signed JWT token for a logged-in user (valid for 30 days).
 */
export function signAuthToken(userId, email) {
  return jwt.sign({ userId, email }, JWT_SECRET, { expiresIn: '30d' });
}

/**
 * Read and verify the "Authorization: Bearer <token>" header.
 * Returns the decoded payload ({ userId, email }) or null if invalid/missing.
 */
export function verifyToken(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return null;

  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

/**
 * Express middleware that protects private routes (like /api/watchlist and /api/auth/me).
 * If the JWT is valid, it attaches req.user and calls next().
 * Otherwise, it stops the request and returns 401 Unauthorized.
 */
export function requireAuth(req, res, next) {
  const decoded = verifyToken(req);
  if (!decoded) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  req.user = decoded;
  return next();
}
