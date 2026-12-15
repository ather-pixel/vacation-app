// app/api/auth/route.ts
import { NextResponse } from 'next/server';
import { kv } from '@vercel/kv';
import {
  SESSION_COOKIE_NAME,
  PortalData,
  StoredUser,
  getEffectiveAllowedEmails,
  isValidEmail,
  isValidDateString,
  getClientIp,
  checkLoginRateLimit,
  recordFailedLogin,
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
    const sessionEmail = verifySessionToken(token);

    if (!sessionEmail) {
      return NextResponse.json(
        { authenticated: false, user: null },
        { headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
    }

    const data = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
    const foundUser = data.registeredUsers.find(
      (u) => u.email.trim().toLowerCase() === sessionEmail
    );

    if (!foundUser) {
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

    const currentData = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
    if (!Array.isArray(currentData.registeredUsers)) currentData.registeredUsers = [];
    if (!Array.isArray(currentData.requests)) currentData.requests = [];
    if (!Array.isArray(currentData.leadEmails)) currentData.leadEmails = DEFAULT_DATA.leadEmails;

    if (action === 'register') {
      const allowedList = getEffectiveAllowedEmails(currentData);
      if (!allowedList.includes(cleanEmail)) {
        return NextResponse.json(
          {
            success: false,
            error: 'Реєстрацію для цієї пошти не дозволено. Зверніться до Тімліда для додавання вашого email до списку.',
          },
          { status: 403 }
        );
      }

      if (password.length < 6) {
        return NextResponse.json(
          { success: false, error: 'Пароль має містити щонайменше 6 символів.' },
          { status: 400 }
        );
      }

      const existing = currentData.registeredUsers.find(
        (u) => u.email.trim().toLowerCase() === cleanEmail
      );
      if (existing) {
        return NextResponse.json(
          { success: false, error: 'Користувач із цією поштою вже зареєстрований!' },
          { status: 400 }
        );
      }

      const fullName = String(body?.fullName || '').trim().slice(0, 100);
      if (!fullName) {
        return NextResponse.json(
          { success: false, error: 'Вкажіть ваше ПІБ.' },
          { status: 400 }
        );
      }

      const hireDate = String(body?.hireDate || '').trim();
      if (!isValidDateString(hireDate)) {
        return NextResponse.json(
          { success: false, error: 'Некоректна дата початку роботи.' },
          { status: 400 }
        );
      }

      const { hash, salt } = hashPassword(password);

      const newUser: StoredUser = {
        email: cleanEmail,
        fullName,
        hireDate,
        passwordHash: hash,
        passwordSalt: salt,
      };

      currentData.allowedEmails = allowedList;
      currentData.registeredUsers.push(newUser);
      await kv.set(KV_KEY, currentData);

      await clearLoginRateLimit(cleanEmail, clientIp);

      const token = createSessionToken(cleanEmail);
      const res = NextResponse.json({ success: true, user: sanitizeUser(newUser) });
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

      const userIndex = currentData.registeredUsers.findIndex(
        (u) => u.email.trim().toLowerCase() === cleanEmail
      );

      if (userIndex === -1) {
        const failMsg = await recordFailedLogin(cleanEmail, clientIp);
        return NextResponse.json(
          { success: false, error: failMsg },
          { status: 401 }
        );
      }

      const userRecord = currentData.registeredUsers[userIndex];
      const check = verifyPassword(password, userRecord);

      if (!check.valid) {
        const failMsg = await recordFailedLogin(cleanEmail, clientIp);
        return NextResponse.json(
          { success: false, error: failMsg },
          { status: 401 }
        );
      }

      await clearLoginRateLimit(cleanEmail, clientIp);

      if (check.needsMigration) {
        const { hash, salt } = hashPassword(password);
        const migratedUser: StoredUser = {
          email: userRecord.email,
          fullName: userRecord.fullName,
          hireDate: userRecord.hireDate,
          passwordHash: hash,
          passwordSalt: salt,
        };
        currentData.registeredUsers[userIndex] = migratedUser;
        await kv.set(KV_KEY, currentData);
      }

      const token = createSessionToken(cleanEmail);
      const res = NextResponse.json({ success: true, user: sanitizeUser(userRecord) });
      res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
      return res;
    }

    return NextResponse.json({ success: false, error: 'Невідома дія.' }, { status: 400 });
  } catch (error) {
    console.error('Auth POST Error:', error);
    return NextResponse.json(
      { success: false, error: 'Помилка сервера при авторизації.' },
      { status: 500 }
    );
  }
}