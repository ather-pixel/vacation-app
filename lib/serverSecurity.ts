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

const RECORD_RATE_LIMIT_LUA = `
  local key = KEYS[1]
  local now = tonumber(ARGV[1])
  local maxAttempts = tonumber(ARGV[2])
  local firstLockMs = tonumber(ARGV[3])
  local secondLockMs = tonumber(ARGV[4])
  local thirdLockMs = tonumber(ARGV[5])
  local ttlSeconds = ARGV[6]

  local attempts = 0
  local lockoutCount = 0
  local lockedUntil = 0

  local raw = redis.call("GET", key)
  if raw then
    local ok, rec = pcall(cjson.decode, raw)
    if ok and type(rec) == "table" then
      attempts = tonumber(rec.attempts) or 0
      lockoutCount = tonumber(rec.lockoutCount) or 0
      lockedUntil = tonumber(rec.lockedUntil) or 0
    end
  end

  if lockedUntil > 0 and lockedUntil <= now then
    lockedUntil = 0
  end

  if lockedUntil > now then
    return { attempts, lockoutCount, lockedUntil, 1 }
  end

  attempts = attempts + 1
  local isLocked = 0

  if attempts >= maxAttempts then
    lockoutCount = lockoutCount + 1
    attempts = 0
    local duration = firstLockMs
    if lockoutCount == 2 then
      duration = secondLockMs
    elseif lockoutCount >= 3 then
      duration = thirdLockMs
    end
    lockedUntil = now + duration
    isLocked = 1
  end

  local payload = cjson.encode({
    attempts = attempts,
    lockoutCount = lockoutCount,
    lockedUntil = lockedUntil
  })

  redis.call("SET", key, payload, "EX", ttlSeconds)
  return { attempts, lockoutCount, lockedUntil, isLocked }
`;

const FIRST_LOCK_MS = 15 * 60 * 1000; // 15 хвилин
const SECOND_LOCK_MS = 60 * 60 * 1000; // 1 година
const THIRD_LOCK_MS = 24 * 60 * 60 * 1000; // 1 доба
const RATE_LIMIT_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 діб (пам'ять ескалації)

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
  hireDateLocked?: boolean;
  sessionVersion?: number;
  password?: string;
  passwordHash?: string;
  passwordSalt?: string;
}

export interface PublicUser {
  email: string;
  fullName: string;
  hireDate: string;
  hireDateLocked?: boolean;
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

interface RateLimitStepResult {
  attempts: number;
  lockoutCount: number;
  lockedUntil: number;
  isLocked: boolean;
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
  const rawHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const host = rawHost ? rawHost.split(',')[0]?.trim() : '';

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
 * Сувора перевірка календарної дати у форматі YYYY-MM-DD (синхронізовано з lib/vacationRules.ts: 1950..2100)
 */
export function isValidDateString(dateStr: string): boolean {
  if (typeof dateStr !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;

  const [y, m, d] = dateStr.split('-').map(Number);
  if (y < 1950 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) {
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
 * Отримує IP-адресу клієнта із заголовків запиту (пріоритет x-real-ip)
 */
export function getClientIp(request: Request): string {
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;

  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return 'unknown';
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
  if (lockoutCount <= 1) return '15 хвилин';
  if (lockoutCount === 2) return '1 годину';
  return '1 добу';
}

async function recordRateLimitAttempt(
  key: string,
  maxAttempts: number,
  now: number
): Promise<RateLimitStepResult> {
  const rawRes = (await kv.eval(RECORD_RATE_LIMIT_LUA, [key], [
    String(now),
    String(maxAttempts),
    String(FIRST_LOCK_MS),
    String(SECOND_LOCK_MS),
    String(THIRD_LOCK_MS),
    String(RATE_LIMIT_TTL_SECONDS),
  ])) as (number | string)[];

  return {
    attempts: Number(rawRes?.[0] ?? 0),
    lockoutCount: Number(rawRes?.[1] ?? 0),
    lockedUntil: Number(rawRes?.[2] ?? 0),
    isLocked: Number(rawRes?.[3] ?? 0) === 1,
  };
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
 * Атомарно реєструє невдалу спробу входу (15 хв -> 1 год -> 1 доба)
 */
export async function recordFailedLogin(email: string, ip: string): Promise<string> {
  const now = Date.now();
  const emailKey = `shifton_rl:email:${email.trim().toLowerCase()}`;

  const [emailRes, ipRes] = await Promise.all([
    recordRateLimitAttempt(emailKey, MAX_EMAIL_ATTEMPTS, now),
    ip !== 'unknown'
      ? recordRateLimitAttempt(`shifton_rl:ip:${ip}`, MAX_IP_ATTEMPTS, now)
      : Promise.resolve(null),
  ]);

  if (emailRes.isLocked) {
    const label = getLockDurationLabel(emailRes.lockoutCount);
    return `Забагато невдалих спроб входу. Доступ заблоковано на ${label} (до ${formatKyivDateTime(emailRes.lockedUntil)}).`;
  }

  if (ipRes?.isLocked) {
    const label = getLockDurationLabel(ipRes.lockoutCount);
    return `З вашої мережі зафіксовано забагато невдалих спроб. Вхід заблоковано на ${label} (до ${formatKyivDateTime(ipRes.lockedUntil)}).`;
  }

  const remaining = MAX_EMAIL_ATTEMPTS - emailRes.attempts;
  if (remaining <= 2 && remaining > 0) {
    return `Невірний email або пароль. Залишилось спроб до блокування: ${remaining}.`;
  }

  return 'Невірний email або пароль.';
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
 * Атомарно фіксує невдалу спробу реєстрації з IP
 */
export async function recordFailedRegister(ip: string): Promise<void> {
  if (ip === 'unknown') return;
  await recordRateLimitAttempt(`shifton_rl:reg_ip:${ip}`, MAX_REGISTER_IP_ATTEMPTS, Date.now());
}

/**
 * Скидає лічильник невдалих спроб лише для конкретного email (не чіпає спільний IP)
 */
export async function clearLoginRateLimit(email: string): Promise<void> {
  const emailKey = `shifton_rl:email:${email.trim().toLowerCase()}`;
  await kv.del(emailKey);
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
    hireDateLocked: Boolean(user.hireDateLocked),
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
 * Зчитує конкретну куку із заголовка Cookie запиту (безпечно до битого URL-кодування)
 */
export function getCookieFromRequest(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(';');
  for (const item of cookies) {
    const [rawKey, ...rawVal] = item.trim().split('=');
    if (rawKey === name) {
      try {
        return decodeURIComponent(rawVal.join('='));
      } catch {
        return null;
      }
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