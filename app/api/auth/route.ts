// app/api/auth/route.ts
import { NextResponse } from 'next/server';
import { kv } from '@vercel/kv';
import {
  SESSION_COOKIE_NAME,
  PROTECTED_LEAD_EMAIL,
  PortalData,
  StoredUser,
  validatePasswordStrength,
  withDataLock,
  verifySameOrigin,
  getEffectiveAllowedEmails,
  isValidEmail,
  isValidDateString,
  getClientIp,
  checkLoginRateLimit,
  recordFailedLogin,
  checkRegisterRateLimit,
  recordFailedRegister,
  clearLoginRateLimit,
  hashPassword,
  performDummyPasswordCheck,
  verifyPassword,
  sanitizeUser,
  createSessionToken,
  verifySessionToken,
  getCookieFromRequest,
  getSessionCookieOptions,
} from '../../../lib/serverSecurity';

const KV_KEY = 'shifton_vacation_data';
const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };

const DEFAULT_DATA: PortalData = {
  requests: [],
  registeredUsers: [],
  leadEmails: [PROTECTED_LEAD_EMAIL],
  allowedEmails: [PROTECTED_LEAD_EMAIL],
};

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function isUserLeadEmail(email: string, leadEmails: unknown): boolean {
  const clean = email.trim().toLowerCase();
  if (clean === PROTECTED_LEAD_EMAIL) return true;
  if (!Array.isArray(leadEmails)) return false;
  return leadEmails.some(
    (e) => typeof e === 'string' && e.trim().toLowerCase() === clean
  );
}

export async function GET(request: Request) {
  try {
    const token = getCookieFromRequest(request, SESSION_COOKIE_NAME);
    const session = verifySessionToken(token);

    if (!session) {
      return NextResponse.json(
        { authenticated: false, user: null, isLead: false },
        { headers: NO_STORE_HEADERS }
      );
    }

    const data = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
    const registeredUsers = Array.isArray(data.registeredUsers)
      ? data.registeredUsers
      : [];
    const foundUser = registeredUsers.find(
      (u) => u.email.trim().toLowerCase() === session.email
    );

    const currentVersion = foundUser?.sessionVersion ?? 1;

    if (!foundUser || session.version !== currentVersion) {
      const res = NextResponse.json(
        { authenticated: false, user: null, isLead: false },
        { headers: NO_STORE_HEADERS }
      );
      res.cookies.set(SESSION_COOKIE_NAME, '', {
        ...getSessionCookieOptions(),
        maxAge: 0,
      });
      return res;
    }

    const isLead = isUserLeadEmail(session.email, data.leadEmails);

    return NextResponse.json(
      { authenticated: true, user: sanitizeUser(foundUser), isLead },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Auth GET Error:', error);
    return NextResponse.json(
      { authenticated: false, user: null, isLead: false },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request: Request) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json(
        { success: false, error: 'Неприпустиме джерело запиту.' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    let body: Record<string, unknown>;
    try {
      const parsed = await request.json();
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return NextResponse.json(
          { success: false, error: 'Некоректний формат запиту.' },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { success: false, error: 'Некоректний формат JSON.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const action = asString(body.action);
    const clientIp = getClientIp(request);

    // 1. Вихід із поточного пристрою
    if (action === 'logout') {
      const res = NextResponse.json(
        { success: true },
        { headers: NO_STORE_HEADERS }
      );
      res.cookies.set(SESSION_COOKIE_NAME, '', {
        ...getSessionCookieOptions(),
        maxAge: 0,
      });
      return res;
    }

    // 2. Вихід з усіх пристроїв (інвалідація всіх активних токенів користувача)
    if (action === 'logout_all') {
      const token = getCookieFromRequest(request, SESSION_COOKIE_NAME);
      const session = verifySessionToken(token);

      if (session) {
        await withDataLock(async () => {
          const currentData = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
          if (!Array.isArray(currentData.registeredUsers)) return;

          let changed = false;
          currentData.registeredUsers = currentData.registeredUsers.map((u) => {
            if (u.email.trim().toLowerCase() !== session.email) return u;
            if ((u.sessionVersion ?? 1) !== session.version) return u;
            changed = true;
            return {
              ...u,
              sessionVersion: (u.sessionVersion ?? 1) + 1,
            };
          });

          if (changed) {
            await kv.set(KV_KEY, currentData);
          }
        });
      }

      const res = NextResponse.json(
        { success: true },
        { headers: NO_STORE_HEADERS }
      );
      res.cookies.set(SESSION_COOKIE_NAME, '', {
        ...getSessionCookieOptions(),
        maxAge: 0,
      });
      return res;
    }

    // 3. Самостійна зміна пароля авторизованим співробітником
    if (action === 'change_password') {
      const token = getCookieFromRequest(request, SESSION_COOKIE_NAME);
      const session = verifySessionToken(token);

      if (!session) {
        const res = NextResponse.json(
          { success: false, error: 'Необхідна авторизація.', sessionExpired: true },
          { status: 401, headers: NO_STORE_HEADERS }
        );
        res.cookies.set(SESSION_COOKIE_NAME, '', {
          ...getSessionCookieOptions(),
          maxAge: 0,
        });
        return res;
      }

      const rateCheck = await checkLoginRateLimit(session.email, clientIp);
      if (rateCheck.blocked) {
        return NextResponse.json(
          { success: false, error: rateCheck.error },
          { status: 429, headers: NO_STORE_HEADERS }
        );
      }

      const currentPassword = asString(body.currentPassword);
      const newPassword = asString(body.newPassword);

      if (!currentPassword || !newPassword) {
        return NextResponse.json(
          { success: false, error: 'Заповніть поточний і новий паролі.' },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      if (currentPassword.length > 128 || newPassword.length > 128) {
        return NextResponse.json(
          { success: false, error: 'Пароль занадто довгий.' },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      if (currentPassword === newPassword) {
        return NextResponse.json(
          { success: false, error: 'Новий пароль має відрізнятися від поточного.' },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const strength = validatePasswordStrength(newPassword, session.email);
      if (!strength.valid) {
        return NextResponse.json(
          { success: false, error: strength.error },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const lockResult = await withDataLock(async () => {
        const currentData = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
        if (!Array.isArray(currentData.registeredUsers)) {
          return {
            ok: false as const,
            status: 401,
            error: 'Сесія застаріла. Увійдіть у систему знову.',
            sessionExpired: true,
          };
        }

        const idx = currentData.registeredUsers.findIndex(
          (u) => u.email.trim().toLowerCase() === session.email
        );
        if (idx === -1) {
          return {
            ok: false as const,
            status: 401,
            error: 'Сесія застаріла. Увійдіть у систему знову.',
            sessionExpired: true,
          };
        }

        const userRecord = currentData.registeredUsers[idx];
        const currentVersion = userRecord.sessionVersion ?? 1;

        if (session.version !== currentVersion) {
          return {
            ok: false as const,
            status: 401,
            error: 'Сесія застаріла. Увійдіть у систему знову.',
            sessionExpired: true,
          };
        }

        const passCheck = await verifyPassword(currentPassword, userRecord);
        if (!passCheck.valid) {
          return {
            ok: false as const,
            status: 401,
            wrongCurrentPassword: true,
          };
        }

        const { hash, salt } = await hashPassword(newPassword);
        const nextVersion = currentVersion + 1;

        currentData.registeredUsers[idx] = {
          email: userRecord.email,
          fullName: userRecord.fullName,
          hireDate: userRecord.hireDate,
          hireDateLocked: Boolean(userRecord.hireDateLocked),
          sessionVersion: nextVersion,
          passwordHash: hash,
          passwordSalt: salt,
        };

        await kv.set(KV_KEY, currentData);
        return { ok: true as const, nextVersion };
      });

      if (!lockResult.ok) {
        if (
          'wrongCurrentPassword' in lockResult &&
          lockResult.wrongCurrentPassword
        ) {
          const failMsg = await recordFailedLogin(session.email, clientIp);
          return NextResponse.json(
            { success: false, error: `Невірний поточний пароль. ${failMsg}` },
            { status: 401, headers: NO_STORE_HEADERS }
          );
        }
        const sessionExpired =
          'sessionExpired' in lockResult && Boolean(lockResult.sessionExpired);
        const res = NextResponse.json(
          { success: false, error: lockResult.error, sessionExpired },
          { status: lockResult.status, headers: NO_STORE_HEADERS }
        );
        if (sessionExpired) {
          res.cookies.set(SESSION_COOKIE_NAME, '', {
            ...getSessionCookieOptions(),
            maxAge: 0,
          });
        }
        return res;
      }

      await clearLoginRateLimit(session.email);

      const newToken = createSessionToken(session.email, lockResult.nextVersion);
      const res = NextResponse.json(
        { success: true },
        { headers: NO_STORE_HEADERS }
      );
      res.cookies.set(SESSION_COOKIE_NAME, newToken, getSessionCookieOptions());
      return res;
    }

    const cleanEmail = asString(body.email).trim().toLowerCase();
    const password = asString(body.password);

    if (!cleanEmail || !password) {
      return NextResponse.json(
        { success: false, error: 'Вкажіть email та пароль.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (!isValidEmail(cleanEmail)) {
      return NextResponse.json(
        { success: false, error: 'Некоректний формат email.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (password.length > 128) {
      return NextResponse.json(
        { success: false, error: 'Пароль занадто довгий.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    // 4. Реєстрація нового співробітника (звичайні одруківки у формі не спалюють IP-ліміт)
    if (action === 'register') {
      const regRateCheck = await checkRegisterRateLimit(clientIp);
      if (regRateCheck.blocked) {
        return NextResponse.json(
          { success: false, error: regRateCheck.error },
          { status: 429, headers: NO_STORE_HEADERS }
        );
      }

      const strength = validatePasswordStrength(password, cleanEmail);
      if (!strength.valid) {
        return NextResponse.json(
          { success: false, error: strength.error },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const fullName = asString(body.fullName)
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 100);
      if (fullName.length < 2) {
        return NextResponse.json(
          { success: false, error: 'Вкажіть ваше ПІБ.' },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const hireDate = asString(body.hireDate).trim();
      if (!isValidDateString(hireDate)) {
        return NextResponse.json(
          { success: false, error: 'Некоректна дата початку роботи.' },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const lockResult = await withDataLock(async () => {
        const currentData = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
        if (!Array.isArray(currentData.registeredUsers)) {
          currentData.registeredUsers = [];
        }
        if (!Array.isArray(currentData.requests)) {
          currentData.requests = [];
        }
        if (!Array.isArray(currentData.leadEmails)) {
          currentData.leadEmails = [PROTECTED_LEAD_EMAIL];
        }

        const allowedList = getEffectiveAllowedEmails(currentData);
        if (!allowedList.includes(cleanEmail)) {
          return {
            ok: false as const,
            status: 403,
            error:
              'Реєстрацію для цієї пошти не дозволено. Зверніться до Тімліда для додавання вашого email до списку.',
          };
        }

        const existing = currentData.registeredUsers.find(
          (u) => u.email.trim().toLowerCase() === cleanEmail
        );
        if (existing) {
          return {
            ok: false as const,
            status: 400,
            error: 'Користувач із цією поштою вже зареєстрований!',
          };
        }

        const { hash, salt } = await hashPassword(password);
        const newUser: StoredUser = {
          email: cleanEmail,
          fullName,
          hireDate,
          hireDateLocked: false,
          sessionVersion: 1,
          passwordHash: hash,
          passwordSalt: salt,
        };

        currentData.allowedEmails = allowedList;
        currentData.registeredUsers.push(newUser);
        await kv.set(KV_KEY, currentData);

        const isLead = isUserLeadEmail(cleanEmail, currentData.leadEmails);

        return { ok: true as const, user: newUser, isLead };
      });

      if (!lockResult.ok) {
        await recordFailedRegister(clientIp);
        return NextResponse.json(
          { success: false, error: lockResult.error },
          { status: lockResult.status, headers: NO_STORE_HEADERS }
        );
      }

      await clearLoginRateLimit(cleanEmail);

      const token = createSessionToken(cleanEmail, 1);
      const res = NextResponse.json(
        {
          success: true,
          user: sanitizeUser(lockResult.user),
          isLead: lockResult.isLead,
        },
        { headers: NO_STORE_HEADERS }
      );
      res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
      return res;
    }

    // 5. Вхід у систему
    if (action === 'login') {
      const rateCheck = await checkLoginRateLimit(cleanEmail, clientIp);
      if (rateCheck.blocked) {
        return NextResponse.json(
          { success: false, error: rateCheck.error },
          { status: 429, headers: NO_STORE_HEADERS }
        );
      }

      const currentData = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
      const registeredUsers = Array.isArray(currentData.registeredUsers)
        ? currentData.registeredUsers
        : [];

      const userRecord = registeredUsers.find(
        (u) => u.email.trim().toLowerCase() === cleanEmail
      );

      if (!userRecord) {
        await performDummyPasswordCheck(password);
        const failMsg = await recordFailedLogin(cleanEmail, clientIp);
        return NextResponse.json(
          { success: false, error: failMsg },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }

      const check = await verifyPassword(password, userRecord);
      if (!check.valid) {
        const failMsg = await recordFailedLogin(cleanEmail, clientIp);
        return NextResponse.json(
          { success: false, error: failMsg },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }

      await clearLoginRateLimit(cleanEmail);

      const sessionVersion = userRecord.sessionVersion ?? 1;

      if (check.needsMigration) {
        const { hash, salt } = await hashPassword(password);
        await withDataLock(async () => {
          const freshData = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
          if (!Array.isArray(freshData.registeredUsers)) return;
          const idx = freshData.registeredUsers.findIndex(
            (u) => u.email.trim().toLowerCase() === cleanEmail
          );
          if (idx === -1) return;

          const target = freshData.registeredUsers[idx];
          if ((target.sessionVersion ?? 1) !== sessionVersion) return;
          if (
            target.passwordHash !== userRecord.passwordHash ||
            target.passwordSalt !== userRecord.passwordSalt
          ) {
            return;
          }

          freshData.registeredUsers[idx] = {
            email: target.email,
            fullName: target.fullName,
            hireDate: target.hireDate,
            hireDateLocked: Boolean(target.hireDateLocked),
            sessionVersion: target.sessionVersion ?? 1,
            passwordHash: hash,
            passwordSalt: salt,
          };
          await kv.set(KV_KEY, freshData);
        });
      }

      const isLead = isUserLeadEmail(cleanEmail, currentData.leadEmails);

      const token = createSessionToken(cleanEmail, sessionVersion);
      const res = NextResponse.json(
        {
          success: true,
          user: sanitizeUser(userRecord),
          isLead,
        },
        { headers: NO_STORE_HEADERS }
      );
      res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
      return res;
    }

    return NextResponse.json(
      { success: false, error: 'Невідома дія.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Auth POST Error:', error);
    const message =
      error instanceof Error && error.message.includes('тимчасово зайнятий')
        ? error.message
        : 'Помилка сервера при авторизації.';
    return NextResponse.json(
      { success: false, error: message },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}