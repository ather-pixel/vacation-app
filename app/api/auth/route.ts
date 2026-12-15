// app/api/auth/route.ts
import { NextResponse } from 'next/server';
import { kv } from '@vercel/kv';
import {
  SESSION_COOKIE_NAME,
  PortalData,
  StoredUser,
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
  leadEmails: ['oleksii.shalda@checkbox.ua'],
  allowedEmails: ['oleksii.shalda@checkbox.ua'],
};

export async function GET(request: Request) {
  try {
    const token = getCookieFromRequest(request, SESSION_COOKIE_NAME);
    const session = verifySessionToken(token);

    if (!session) {
      return NextResponse.json(
        { authenticated: false, user: null },
        { headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
    }

    const data = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
    const foundUser = data.registeredUsers.find(
      (u) => u.email.trim().toLowerCase() === session.email
    );

    const currentVersion = foundUser?.sessionVersion ?? 1;

    if (!foundUser || session.version !== currentVersion) {
      const res = NextResponse.json({ authenticated: false, user: null });
      res.cookies.set(SESSION_COOKIE_NAME, '', { ...getSessionCookieOptions(), maxAge: 0 });
      return res;
    }

    return NextResponse.json(
      { authenticated: true, user: sanitizeUser(foundUser) },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('Auth GET Error:', error);
    return NextResponse.json({ authenticated: false, user: null }, { status: 500 });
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

    if (action === 'logout') {
      const res = NextResponse.json({ success: true });
      res.cookies.set(SESSION_COOKIE_NAME, '', { ...getSessionCookieOptions(), maxAge: 0 });
      return res;
    }

    const cleanEmail = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');
    const clientIp = getClientIp(request);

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

    if (action === 'register') {
      const regRateCheck = await checkRegisterRateLimit(clientIp);
      if (regRateCheck.blocked) {
        return NextResponse.json(
          { success: false, error: regRateCheck.error },
          { status: 429 }
        );
      }

      if (password.length < 6) {
        await recordFailedRegister(clientIp);
        return NextResponse.json(
          { success: false, error: 'Пароль має містити щонайменше 6 символів.' },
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
        if (!Array.isArray(currentData.leadEmails)) currentData.leadEmails = DEFAULT_DATA.leadEmails;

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

        const { hash, salt } = hashPassword(password);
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

        return { ok: true as const, user: newUser };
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
      const res = NextResponse.json({ success: true, user: sanitizeUser(lockResult.user) });
      res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
      return res;
    }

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
        const failMsg = await recordFailedLogin(cleanEmail, clientIp);
        return NextResponse.json({ success: false, error: failMsg }, { status: 401 });
      }

      const check = verifyPassword(password, userRecord);
      if (!check.valid) {
        const failMsg = await recordFailedLogin(cleanEmail, clientIp);
        return NextResponse.json({ success: false, error: failMsg }, { status: 401 });
      }

      await clearLoginRateLimit(cleanEmail, clientIp);

      const sessionVersion = userRecord.sessionVersion ?? 1;

      if (check.needsMigration) {
        const { hash, salt } = hashPassword(password);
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

      const token = createSessionToken(cleanEmail, sessionVersion);
      const res = NextResponse.json({ success: true, user: sanitizeUser(userRecord) });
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