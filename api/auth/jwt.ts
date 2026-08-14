import jwt from 'jsonwebtoken';
import { parseCookie, stringifySetCookie } from 'cookie';
import type { VercelRequest, VercelResponse } from '../types';

const TOKEN_NAME = 'auth_token';
const configuredJwtSecret = process.env.JWT_SECRET;

if (!configuredJwtSecret || Buffer.byteLength(configuredJwtSecret, 'utf8') < 32) {
  throw new Error('JWT_SECRET is required and must contain at least 32 bytes');
}
const JWT_SECRET: string = configuredJwtSecret;

export interface TokenPayload {
  userId: string;
  email: string;
  name: string;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h', algorithm: 'HS256' });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    if (
      typeof decoded === 'string' ||
      typeof decoded.userId !== 'string' ||
      typeof decoded.email !== 'string' ||
      typeof decoded.name !== 'string'
    ) {
      return null;
    }
    return { userId: decoded.userId, email: decoded.email, name: decoded.name };
  } catch {
    return null;
  }
}

export function setAuthCookie(res: VercelResponse, token: string): void {
  res.setHeader('Set-Cookie', stringifySetCookie({
    name: TOKEN_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24,
    path: '/',
  }));
}

export function clearAuthCookie(res: VercelResponse): void {
  res.setHeader('Set-Cookie', stringifySetCookie({
    name: TOKEN_NAME,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    expires: new Date(0),
    path: '/',
  }));
}

export function getUserFromRequest(req: VercelRequest): TokenPayload | null {
  const authorization = req.headers.authorization;
  if (authorization?.startsWith('Bearer ')) {
    const decoded = verifyToken(authorization.slice(7));
    if (decoded) return decoded;
  }

  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const token = parseCookie(cookieHeader)[TOKEN_NAME];
  return token ? verifyToken(token) : null;
}
