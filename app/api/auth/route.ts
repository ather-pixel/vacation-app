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

const DEFAULT_DATA: PortalData = {
  requests: [],
  registeredUsers: [],
  leadEmails: [PROTECTED_LEAD_EMAIL],
  allowedEmails: [PROTECTED_LEAD_EMAIL],
};

export async function GET(request: Request) {
  try {
    const token = getCookieFromRequest(request, SESSION_COOKIE_NAME);
    const session = verifySessionToken(token);

    if (!session) {
      return NextResponse.json(
        { authenticated: false, user: null, isLead: false },
        { headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
    }

    const data = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
    const foundUser = (data.registeredUsers || []).find(
      (u) => u.email.trim().toLowerCase() === session.email
    );

    const currentVersion = foundUser?.sessionVersion ?? 1;

    if (!foundUser || session.version !== currentVersion) {
      const res = NextResponse.json({ authenticated: false, user: null, isLead: false });
      res.cookies.set(SESSION_COOKIE_NAME, '', { ...getSessionCookieOptions(), maxAge: 0 });
      return res;
    }

    const isLead =
      session.email === PROTECTED_LEAD_EMAIL ||
      (data.leadEmails || []).map((e) => e.trim().toLowerCase()).includes(session.email);

    return NextResponse.json(
      { authenticated: true, user: sanitizeUser(foundUser), isLead },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('Auth GET Error:', error);
    return NextResponse.json({ authenticated: false, user: null, isLead: false }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json(
        { success: false, error: 'Неприпустиме джерело запиту.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const action = body?.action;
    const clientIp = getClientIp(request);

    // 1. Вихід із поточного пристрою
    if (action === 'logout') {
      const res = NextResponse.json({ success: true });
      res.cookies.set(SESSION_COOKIE_NAME, '', { ...getSessionCookieOptions(), maxAge: 0 });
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

          currentData.registeredUsers = currentData.registeredUsers.map((u) => {
            if (u.email.trim().toLowerCase() !== session.email) return u;
            return {
              ...u,
              sessionVersion: (u.sessionVersion ?? 1) + 1,
            };
          });

          await kv.set(KV_KEY, currentData);
        });
      }

      const res = NextResponse.json({ success: true });
      res.cookies.set(SESSION_COOKIE_NAME, '', { ...getSessionCookieOptions(), maxAge: 0 });
      return res;
    }

    // 3. Самостійна зміна пароля авторизованим співробітником
    if (action === 'change_password') {
      const token = getCookieFromRequest(request, SESSION_COOKIE_NAME);
      const session = verifySessionToken(token);

      if (!session) {
        return NextResponse.json(
          { success: false, error: 'Необхідна авторизація.' },
          { status: 401 }
        );
      }

      const rateCheck = await checkLoginRateLimit(session.email, clientIp);
      if (rateCheck.blocked) {
        return NextResponse.json(
          { success: false, error: rateCheck.error },
          { status: 429 }
        );
      }

      const currentPassword = String(body?.currentPassword || '');
      const newPassword = String(body?.newPassword || '');

      if (!currentPassword || !newPassword) {
        return NextResponse.json(
          { success: false, error: 'Заповніть поточний і новий паролі.' },
          { status: 400 }
        );
      }

      if (currentPassword === newPassword) {
        return NextResponse.json(
          { success: false, error: 'Новий пароль має відрізнятися від поточного.' },
          { status: 400 }
        );
      }

      const strength = validatePasswordStrength(newPassword, session.email);
      if (!strength.valid) {
        return NextResponse.json(
          { success: false, error: strength.error },
          { status: 400 }
        );
      }

      const lockResult = await withDataLock(async () => {
        const currentData = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
        if (!Array.isArray(currentData.registeredUsers)) {
          return { ok: false as const, status: 404, error: 'Користувача не знайдено.' };
        }

        const idx = currentData.registeredUsers.findIndex(
          (u) => u.email.trim().toLowerCase() === session.email
        );
        if (idx === -1) {
          return { ok: false as const, status: 404, error: 'Користувача не знайдено.' };
        }

        const userRecord = currentData.registeredUsers[idx];
        const currentVersion = userRecord.sessionVersion ?? 1;

        if (session.version !== currentVersion) {
          return {
            ok: false as const,
            status: 401,
            error: 'Сесія застаріла. Увійдіть у систему знову.',
          };
        }

        const passCheck = await verifyPassword(currentPassword, userRecord);
        if (!passCheck.valid) {
          return { ok: false as const, status: 401, wrongCurrentPassword: true };
        }

        const { hash, salt } = await hashPassword(newPassword);
        const nextVersion = currentVersion + 1;

        currentData.registeredUsers[idx] = {
          email: userRecord.email,
          fullName: userRecord.fullName,
          hireDate: userRecord.hireDate,
          sessionVersion: nextVersion,
          passwordHash: hash,
          passwordSalt: salt,
        };

        await kv.set(KV_KEY, currentData);
        return { ok: true as const, nextVersion };
      });

      if (!lockResult.ok) {
        if ('wrongCurrentPassword' in lockResult && lockResult.wrongCurrentPassword) {
          const failMsg = await recordFailedLogin(session.email, clientIp);
          return NextResponse.json(
            { success: false, error: `Невірний поточний пароль. ${failMsg}` },
            { status: 401 }
          );
        }
        return NextResponse.json(
          { success: false, error: lockResult.error },
          { status: lockResult.status }
        );
      }

      await clearLoginRateLimit(session.email, clientIp);

      const newToken = createSessionToken(session.email, lockResult.nextVersion);
      const res = NextResponse.json({ success: true });
      res.cookies.set(SESSION_COOKIE_NAME, newToken, getSessionCookieOptions());
      return res;
    }

    const cleanEmail = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!cleanEmail || !password) {
      return NextResponse.json(
        { success: false, error: 'Вкажіть email та пароль.' },
        { status: 400 }
      );
    }

    if (!isValidEmail(cleanEmail)) {
      return NextResponse.json(
        { success: false, error: 'Некоректний формат email.' },
        { status: 400 }
      );
    }

    if (password.length > 128) {
      return NextResponse.json(
        { success: false, error: 'Пароль занадто довгий.' },
        { status: 400 }
      );
    }

    // 4. Реєстрація нового співробітника
    if (action === 'register') {
      const regRateCheck = await checkRegisterRateLimit(clientIp);
      if (regRateCheck.blocked) {
        return NextResponse.json(
          { success: false, error: regRateCheck.error },
          { status: 429 }
        );
      }

      const strength = validatePasswordStrength(password, cleanEmail);
      if (!strength.valid) {
        await recordFailedRegister(clientIp);
        return NextResponse.json(
          { success: false, error: strength.error },
          { status: 400 }
        );
      }

      const fullName = String(body?.fullName || '').trim().slice(0, 100);
      if (!fullName) {
        await recordFailedRegister(clientIp);
        return NextResponse.json(
          { success: false, error: 'Вкажіть ваше ПІБ.' },
          { status: 400 }
        );
      }

      const hireDate = String(body?.hireDate || '').trim();
      if (!isValidDateString(hireDate)) {
        await recordFailedRegister(clientIp);
        return NextResponse.json(
          { success: false, error: 'Некоректна дата початку роботи.' },
          { status: 400 }
        );
      }

      const lockResult = await withDataLock(async () => {
        const currentData = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
        if (!Array.isArray(currentData.registeredUsers)) currentData.registeredUsers = [];
        if (!Array.isArray(currentData.requests)) currentData.requests = [];
        if (!Array.isArray(currentData.leadEmails)) currentData.leadEmails = [PROTECTED_LEAD_EMAIL];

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
          sessionVersion: 1,
          passwordHash: hash,
          passwordSalt: salt,
        };

        currentData.allowedEmails = allowedList;
        currentData.registeredUsers.push(newUser);
        await kv.set(KV_KEY, currentData);

        const isLead =
          cleanEmail === PROTECTED_LEAD_EMAIL ||
          currentData.leadEmails.map((e) => e.trim().toLowerCase()).includes(cleanEmail);

        return { ok: true as const, user: newUser, isLead };
      });

      if (!lockResult.ok) {
        await recordFailedRegister(clientIp);
        return NextResponse.json(
          { success: false, error: lockResult.error },
          { status: lockResult.status }
        );
      }

      await clearLoginRateLimit(cleanEmail, clientIp);

      const token = createSessionToken(cleanEmail, 1);
      const res = NextResponse.json({
        success: true,
        user: sanitizeUser(lockResult.user),
        isLead: lockResult.isLead,
      });
      res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
      return res;
    }

    // 5. Вхід у систему
    if (action === 'login') {
      const rateCheck = await checkLoginRateLimit(cleanEmail, clientIp);
      if (rateCheck.blocked) {
        return NextResponse.json(
          { success: false, error: rateCheck.error },
          { status: 429 }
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
        return NextResponse.json({ success: false, error: failMsg }, { status: 401 });
      }

      const check = await verifyPassword(password, userRecord);
      if (!check.valid) {
        const failMsg = await recordFailedLogin(cleanEmail, clientIp);
        return NextResponse.json({ success: false, error: failMsg }, { status: 401 });
      }

      await clearLoginRateLimit(cleanEmail, clientIp);

      const sessionVersion = userRecord.sessionVersion ?? 1;

      if (check.needsMigration) {
        const { hash, salt } = await hashPassword(password);
        await withDataLock(async () => {
          const freshData = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
          if (!Array.isArray(freshData.registeredUsers)) return;
          const idx = freshData.registeredUsers.findIndex(
            (u) => u.email.trim().toLowerCase() === cleanEmail
          );
          if (idx !== -1) {
            const target = freshData.registeredUsers[idx];
            freshData.registeredUsers[idx] = {
              email: target.email,
              fullName: target.fullName,
              hireDate: target.hireDate,
              sessionVersion: target.sessionVersion ?? 1,
              passwordHash: hash,
              passwordSalt: salt,
            };
            await kv.set(KV_KEY, freshData);
          }
        });
      }

      const isLead =
        cleanEmail === PROTECTED_LEAD_EMAIL ||
        (currentData.leadEmails || []).map((e) => e.trim().toLowerCase()).includes(cleanEmail);

      const token = createSessionToken(cleanEmail, sessionVersion);
      const res = NextResponse.json({
        success: true,
        user: sanitizeUser(userRecord),
        isLead,
      });
      res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
      return res;
    }

    return NextResponse.json({ success: false, error: 'Невідома дія.' }, { status: 400 });
  } catch (error) {
    console.error('Auth POST Error:', error);
    const message =
      error instanceof Error && error.message.includes('тимчасово зайнятий')
        ? error.message
        : 'Помилка сервера при авторизації.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}