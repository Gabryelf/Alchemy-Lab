// packages/server/src/auth.ts
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { prisma } from './db.js';
import type { AuthUser } from '@antiyoy/shared';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is required. Set it in docker-compose.yml or .env');
}

const JWT_EXPIRES_IN = '7d';

export interface TokenPayload {
  sub: string;
  email: string;
  name: string;
  rating: number;
}

export async function registerUser(
  email: string,
  password: string,
  name: string,
): Promise<{ user: AuthUser; token: string } | { error: string }> {
  const normalized = email.trim().toLowerCase();
  if (!normalized.includes('@')) return { error: 'invalid email' };
  if (password.length < 6) return { error: 'password too short (min 6)' };
  if (!name.trim()) return { error: 'name is required' };

  const existing = await prisma.user.findUnique({ where: { email: normalized } });
  if (existing) return { error: 'email already registered' };

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });

  const user = await prisma.user.create({
    data: {
      email: normalized,
      passwordHash,
      name: name.trim(),
      rating: 1,
    },
  });

  const token = signToken(user);
  return {
    user: { id: user.id, email: user.email, name: user.name, rating: user.rating },
    token,
  };
}

export async function loginUser(
  email: string,
  password: string,
): Promise<{ user: AuthUser; token: string } | { error: string }> {
  const normalized = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: normalized } });
  if (!user) return { error: 'invalid email or password' };

  const valid = await argon2.verify(user.passwordHash, password);
  if (!valid) return { error: 'invalid email or password' };

  const token = signToken(user);
  return {
    user: { id: user.id, email: user.email, name: user.name, rating: user.rating },
    token,
  };
}

function signToken(user: { id: string; email: string; name: string; rating: number }): string {
  const payload: TokenPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    rating: user.rating,
  };
  // Теперь JWT_SECRET гарантированно string, поэтому ошибка перегрузки исчезнет
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    // Убираем прямое приведение к TokenPayload: jwt.verify возвращает JwtPayload,
    // а мы явно проверяем наличие нужных полей и формируем свой тип.
    const payload = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload;
    if (!payload.sub || !payload.email || !payload.name || typeof payload.rating !== 'number') {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
      rating: payload.rating,
    };
  } catch {
    return null;
  }
}
