// lib/serverSecurity.ts
import crypto from 'crypto';
import { kv } from '@vercel/kv';
import { VacationRequest } from './vacationRules';

export const SESSION_COOKIE_NAME = 'vacation_session';
export const PROTECTED_LEAD_EMAIL = 'oleksii.shalda@checkbox.ua';

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 днів

const LOCK_KEY = 'shifton_data_lock';
const LOCK_TTL_MS = 5000;

const RELEASE_LOCK_LUA = `
  if redis.call("get", KEYS[1]) == ARGV[1] then
    return redis.call("del", KEYS[1])
  else
    return 0
  end
`;

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const RATE_LIMIT_TTL_SECONDS = 8 * 24 * 60 * 60; // 8 діб

const MAX_EMAIL_ATTEMPTS = 5;
const MAX_IP_ATTEMPTS = 15;
const MAX_REGISTER_IP_ATTEMPTS = 10;

const DUMMY_SCRYPT_SALT = '00112233445566778899aabbccddeeff';

const WEAK_PASSWORDS = new Set([
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'qwertyui',
  'password',
  'password1',
  'password123',
  'admin123',
  '11111111',
  '00000000',
  'iloveyou',
  'ukraine1',
  'checkbox1',
]);

export interface StoredUser {
  email: string;
  fullName: string;
  hireDate: string;
  sessionVersion?: number;
  password?: string;
  passwordHash?: string;
  passwordSalt?: string;
}

export interface PublicUser {
  email: string;
  fullName: string;
  hireDate: string;
}

export interface PortalData {
  requests: VacationRequest[];
  registeredUsers: StoredUser[];
  leadEmails: string[];
  allowedEmails?: string[];
}

interface RateLimitRecord {
  attempts: number;
  lockoutCount: number;
  lockedUntil: number;
}

function getSecretKey(): string {
  const authSecret = process.env.AUTH_SECRET?.trim();
  if (authSecret) {
    return authSecret;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('Критична помилка конфігурації: змінна оточення AUTH_SECRET не задана.');
  }

  return process.env.KV_REST_API_TOKEN || 'local-dev-secret-key-change-in-prod';
}

function scryptAsync(password: string, salt: string, keylen = 64): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keylen, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

/**
 * Перевірка мінімальної складності пароля
 */
export function validatePasswordStrength(
  password: string,
  email?: string
): { valid: boolean; error?: string } {
  if (typeof password !== 'string' || password.length < 8) {
    return {
      valid: false,
      error: 'Пароль має містити щонайменше 8 символів.',
    };
  }

  if (password.length > 128) {
    return {
      valid: false,
      error: 'Пароль занадто довгий (максимум 128 символів).',
    };
  }

  const hasLetter = /[a-zA-Zа-яА-ЯіїєґІЇЄҐ]/.test(password);
  const hasDigit = /\d/.test(password);

  if (!hasLetter || !hasDigit) {
    return {
      valid: false,
      error: 'Пароль має містити хоча б одну літеру та одну цифру.',
    };
  }

  const lowerPass = password.trim().toLowerCase();
  if (WEAK_PASSWORDS.has(lowerPass)) {
    return {
      valid: false,
      error: 'Цей пароль занадто простий. Оберіть надійнішу комбінацію.',
    };
  }

  if (email) {
    const cleanEmail = email.trim().toLowerCase();
    const localPart = cleanEmail.split('@')[0] || '';
    if (
      lowerPass === cleanEmail ||
      (localPart.length >= 3 && lowerPass.includes(localPart))
    ) {
      return {
        valid: false,
        error: 'Пароль не повинен містити вашу електронну адресу.',
      };
    }
  }

  return { valid: true };
}

/**
 * Атомарне розподілене блокування Redis для захисту від одночасного перезапису даних
 */
export async function withDataLock<T>(fn: () => Promise<T>): Promise<T> {
  const lockToken = crypto.randomBytes(16).toString('hex');
  let acquired = false;

  for (let attempt = 0; attempt < 30; attempt++) {
    const res = await kv.set(LOCK_KEY, lockToken, { nx: true, px: LOCK_TTL_MS });
    if (res === 'OK') {
      acquired = true;
      break;
    }
    const delayMs = 70 + Math.floor(Math.random() * 60);
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  if (!acquired) {
    throw new Error('Сервер тимчасово зайнятий обробкою іншого запиту. Спробуйте ще раз.');
  }

  try {
    return await fn();
  } finally {
    try {
      await kv.eval(RELEASE_LOCK_LUA, [LOCK_KEY], [lockToken]);
    } catch (releaseErr) {
      console.error('Lock release error:', releaseErr);
    }
  }
}

/**
 * Перевіряє, що POST-запит надіслано саме з цього домену (захист від CSRF)
 */
export function verifySameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');

  if (!origin) {
    const fetchSite = request.headers.get('sec-fetch-site');
    if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
      return false;
    }
    return true;
  }

  if (!host) return false;

  try {
    const originHost = new URL(origin).host;
    return originHost.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

/**
 * Повертає актуальний список дозволених email для реєстрації
 */
export function getEffectiveAllowedEmails(data: PortalData): string[] {
  const result = new Set<string>([PROTECTED_LEAD_EMAIL]);

  for (const lead of data.leadEmails || []) {
    if (lead) result.add(lead.trim().toLowerCase());
  }

  if (Array.isArray(data.allowedEmails)) {
    for (const allowed of data.allowedEmails) {
      if (allowed) result.add(allowed.trim().toLowerCase());
    }
    return Array.from(result);
  }

  for (const u of data.registeredUsers || []) {
    if (u.email) result.add(u.email.trim().toLowerCase());
  }

  return Array.from(result);
}

/**
 * Перевіряє коректність формату email
 */
export function isValidEmail(email: string): boolean {
  if (!email || email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Сувора перевірка календарної дати у форматі YYYY-MM-DD
 */
export function isValidDateString(dateStr: string): boolean {
  if (typeof dateStr !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;

  const [y, m, d] = dateStr.split('-').map(Number);
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) {
    return false;
  }

  const dateObj = new Date(y, m - 1, d);
  return (
    dateObj.getFullYear() === y &&
    dateObj.getMonth() === m - 1 &&
    dateObj.getDate() === d
  );
}

/**
 * Отримує IP-адресу клієнта із заголовків запиту
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

function formatKyivDateTime(timestampMs: number): string {
  return new Date(timestampMs).toLocaleString('uk-UA', {
    timeZone: 'Europe/Kyiv',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getLockDurationLabel(lockoutCount: number): string {
  return lockoutCount <= 1 ? '1 добу' : '7 діб';
}

/**
 * Перевіряє блокування входу для email або IP
 */
export async function checkLoginRateLimit(
  email: string,
  ip: string
): Promise<{ blocked: boolean; error?: string }> {
  const now = Date.now();
  const emailKey = `shifton_rl:email:${email.trim().toLowerCase()}`;
  const ipKey = `shifton_rl:ip:${ip}`;

  const [emailRec, ipRec] = await Promise.all([
    kv.get<RateLimitRecord>(emailKey),
    ip !== 'unknown' ? kv.get<RateLimitRecord>(ipKey) : Promise.resolve(null),
  ]);

  if (emailRec && emailRec.lockedUntil > now) {
    const label = getLockDurationLabel(emailRec.lockoutCount);
    return {
      blocked: true,
      error: `Вхід для цього акаунту заблоковано на ${label} через перевищення кількості спроб (до ${formatKyivDateTime(emailRec.lockedUntil)}).`,
    };
  }

  if (ipRec && ipRec.lockedUntil > now) {
    const label = getLockDurationLabel(ipRec.lockoutCount);
    return {
      blocked: true,
      error: `З вашої мережі зафіксовано забагато невдалих спроб. Вхід заблоковано на ${label} (до ${formatKyivDateTime(ipRec.lockedUntil)}).`,
    };
  }

  return { blocked: false };
}

/**
 * Реєструє невдалу спробу входу (1-ше блокування — 1 доба, наступні — 7 діб)
 */
export async function recordFailedLogin(email: string, ip: string): Promise<string> {
  const now = Date.now();
  const emailKey = `shifton_rl:email:${email.trim().toLowerCase()}`;

  const currentEmailRec = (await kv.get<RateLimitRecord>(emailKey)) || {
    attempts: 0,
    lockoutCount: 0,
    lockedUntil: 0,
  };

  if (currentEmailRec.lockedUntil > 0 && currentEmailRec.lockedUntil <= now) {
    currentEmailRec.lockedUntil = 0;
  }

  currentEmailRec.attempts += 1;

  let responseError = 'Невірний email або пароль.';

  if (currentEmailRec.attempts >= MAX_EMAIL_ATTEMPTS) {
    currentEmailRec.lockoutCount += 1;
    currentEmailRec.attempts = 0;
    const duration = currentEmailRec.lockoutCount === 1 ? ONE_DAY_MS : SEVEN_DAYS_MS;
    currentEmailRec.lockedUntil = now + duration;

    const label = getLockDurationLabel(currentEmailRec.lockoutCount);
    responseError = `Забагато невдалих спроб входу. Доступ заблоковано на ${label} (до ${formatKyivDateTime(currentEmailRec.lockedUntil)}).`;
  } else {
    const remaining = MAX_EMAIL_ATTEMPTS - currentEmailRec.attempts;
    if (remaining <= 2) {
      responseError = `Невірний email або пароль. Залишилось спроб до блокування: ${remaining}.`;
    }
  }

  await kv.set(emailKey, currentEmailRec, { ex: RATE_LIMIT_TTL_SECONDS });

  if (ip !== 'unknown') {
    const ipKey = `shifton_rl:ip:${ip}`;
    const currentIpRec = (await kv.get<RateLimitRecord>(ipKey)) || {
      attempts: 0,
      lockoutCount: 0,
      lockedUntil: 0,
    };

    if (currentIpRec.lockedUntil > 0 && currentIpRec.lockedUntil <= now) {
      currentIpRec.lockedUntil = 0;
    }

    currentIpRec.attempts += 1;
    if (currentIpRec.attempts >= MAX_IP_ATTEMPTS) {
      currentIpRec.lockoutCount += 1;
      currentIpRec.attempts = 0;
      const duration = currentIpRec.lockoutCount === 1 ? ONE_DAY_MS : SEVEN_DAYS_MS;
      currentIpRec.lockedUntil = now + duration;
    }

    await kv.set(ipKey, currentIpRec, { ex: RATE_LIMIT_TTL_SECONDS });
  }

  return responseError;
}

/**
 * Перевіряє ліміт спроб реєстрації з одного IP
 */
export async function checkRegisterRateLimit(
  ip: string
): Promise<{ blocked: boolean; error?: string }> {
  if (ip === 'unknown') return { blocked: false };

  const now = Date.now();
  const regIpKey = `shifton_rl:reg_ip:${ip}`;
  const rec = await kv.get<RateLimitRecord>(regIpKey);

  if (rec && rec.lockedUntil > now) {
    const label = getLockDurationLabel(rec.lockoutCount);
    return {
      blocked: true,
      error: `Забагато спроб реєстрації з вашої мережі. Доступ заблоковано на ${label} (до ${formatKyivDateTime(rec.lockedUntil)}).`,
    };
  }

  return { blocked: false };
}

/**
 * Фіксує невдалу спробу реєстрації з IP
 */
export async function recordFailedRegister(ip: string): Promise<void> {
  if (ip === 'unknown') return;

  const now = Date.now();
  const regIpKey = `shifton_rl:reg_ip:${ip}`;
  const rec = (await kv.get<RateLimitRecord>(regIpKey)) || {
    attempts: 0,
    lockoutCount: 0,
    lockedUntil: 0,
  };

  if (rec.lockedUntil > 0 && rec.lockedUntil <= now) {
    rec.lockedUntil = 0;
  }

  rec.attempts += 1;
  if (rec.attempts >= MAX_REGISTER_IP_ATTEMPTS) {
    rec.lockoutCount += 1;
    rec.attempts = 0;
    const duration = rec.lockoutCount === 1 ? ONE_DAY_MS : SEVEN_DAYS_MS;
    rec.lockedUntil = now + duration;
  }

  await kv.set(regIpKey, rec, { ex: RATE_LIMIT_TTL_SECONDS });
}

/**
 * Скидає лічильник невдалих спроб після успішного входу або скидання пароля
 */
export async function clearLoginRateLimit(email: string, ip?: string): Promise<void> {
  const emailKey = `shifton_rl:email:${email.trim().toLowerCase()}`;
  const tasks: Promise<unknown>[] = [kv.del(emailKey)];
  if (ip && ip !== 'unknown') {
    tasks.push(kv.del(`shifton_rl:ip:${ip}`));
  }
  await Promise.all(tasks);
}

/**
 * Асинхронно створює криптографічний хеш пароля з унікальною сіллю (scrypt)
 */
export async function hashPassword(password: string): Promise<{ hash: string; salt: string }> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scryptAsync(password, salt, 64);
  return { hash: derived.toString('hex'), salt };
}

/**
 * Виконує фіктивну перевірку scrypt для неіснуючого email (захист від timing-атак)
 */
export async function performDummyPasswordCheck(password: string): Promise<void> {
  await scryptAsync(password, DUMMY_SCRYPT_SALT, 64);
}

/**
 * Асинхронно перевіряє пароль (підтримує як нові хеші, так і старі записи для міграції)
 */
export async function verifyPassword(
  password: string,
  user: StoredUser
): Promise<{ valid: boolean; needsMigration: boolean }> {
  if (user.passwordHash && user.passwordSalt) {
    const derived = await scryptAsync(password, user.passwordSalt, 64);
    const stored = Buffer.from(user.passwordHash, 'hex');
    if (derived.length !== stored.length) {
      return { valid: false, needsMigration: false };
    }
    return {
      valid: crypto.timingSafeEqual(derived, stored),
      needsMigration: false,
    };
  }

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
 * Генерує підписаний токен сесії з версією сесії користувача
 */
export function createSessionToken(email: string, sessionVersion = 1): string {
  const payload = {
    email: email.trim().toLowerCase(),
    v: sessionVersion,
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
 * Перевіряє підпис, термін дії та версію токена сесії
 */
export function verifySessionToken(
  token?: string | null
): { email: string; version: number } | null {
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
    return {
      email: String(parsed.email).trim().toLowerCase(),
      version: typeof parsed.v === 'number' ? parsed.v : 1,
    };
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