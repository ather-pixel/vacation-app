// lib/serverSecurity.ts
import crypto from 'crypto';

export const SESSION_COOKIE_NAME = 'vacation_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 днів

export interface StoredUser {
  email: string;
  fullName: string;
  hireDate: string;
  password?: string; // для автоматичної міграції старих записів
  passwordHash?: string;
  passwordSalt?: string;
}

export interface PublicUser {
  email: string;
  fullName: string;
  hireDate: string;
}

function getSecretKey(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.KV_REST_API_TOKEN ||
    'local-dev-secret-key-change-in-prod'
  );
}

/**
 * Створює криптографічний хеш пароля з унікальною сіллю (scrypt)
 */
export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

/**
 * Перевіряє пароль (підтримує як нові хеші, так і старі записи для міграції)
 */
export function verifyPassword(
  password: string,
  user: StoredUser
): { valid: boolean; needsMigration: boolean } {
  if (user.passwordHash && user.passwordSalt) {
    const derived = crypto.scryptSync(password, user.passwordSalt, 64);
    const stored = Buffer.from(user.passwordHash, 'hex');
    if (derived.length !== stored.length) {
      return { valid: false, needsMigration: false };
    }
    return {
      valid: crypto.timingSafeEqual(derived, stored),
      needsMigration: false,
    };
  }

  // Підтримка старих записів із відкритим паролем для одноразової міграції при вході
  if (typeof user.password === 'string') {
    const inputBuf = Buffer.from(password, 'utf8');
    const storedBuf = Buffer.from(user.password, 'utf8');
    if (inputBuf.length !== storedBuf.length) {
      return { valid: false, needsMigration: false };
    }
    const isMatch = crypto.timingSafeEqual(inputBuf, storedBuf);
    return {
      valid: isMatch,
      needsMigration: isMatch,
    };
  }

  return { valid: false, needsMigration: false };
}

/**
 * Видаляє будь-які поля паролів перед відправкою списку користувачів на клієнт
 */
export function sanitizeUser(user: StoredUser): PublicUser {
  return {
    email: user.email,
    fullName: user.fullName,
    hireDate: user.hireDate,
  };
}

/**
 * Генерує підписаний токен сесії для HttpOnly-куки
 */
export function createSessionToken(email: string): string {
  const payload = {
    email: email.trim().toLowerCase(),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSecretKey())
    .update(payloadB64)
    .digest('base64url');

  return `${payloadB64}.${signature}`;
}

/**
 * Перевіряє підпис та термін дії токена сесії
 */
export function verifySessionToken(token?: string | null): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSecretKey())
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed.email || typeof parsed.exp !== 'number') return null;
    if (Math.floor(Date.now() / 1000) > parsed.exp) return null;
    return String(parsed.email).trim().toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Зчитує конкретну куку із заголовка Cookie запиту
 */
export function getCookieFromRequest(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(';');
  for (const item of cookies) {
    const [rawKey, ...rawVal] = item.trim().split('=');
    if (rawKey === name) {
      return decodeURIComponent(rawVal.join('='));
    }
  }
  return null;
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  };
}