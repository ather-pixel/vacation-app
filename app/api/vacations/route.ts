// app/api/vacations/route.ts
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
  hashPassword,
  clearLoginRateLimit,
  sanitizeUser,
  verifySessionToken,
  getCookieFromRequest,
  getSessionCookieOptions,
} from '../../../lib/serverSecurity';
import {
  VacationRequest,
  validateOccupancy,
  isRequestLocked,
  calculateVacationBalances,
} from '../../../lib/vacationRules';

const KV_KEY = 'shifton_vacation_data';

const DEFAULT_DATA: PortalData = {
  requests: [],
  registeredUsers: [],
  leadEmails: ['oleksii.shalda@checkbox.ua'],
  allowedEmails: ['oleksii.shalda@checkbox.ua'],
};

function resolveSessionUser(
  request: Request,
  data: PortalData
): { user: StoredUser } | null {
  const token = getCookieFromRequest(request, SESSION_COOKIE_NAME);
  const session = verifySessionToken(token);
  if (!session) return null;

  const user = (data.registeredUsers || []).find(
    (u) => u.email.trim().toLowerCase() === session.email
  );
  if (!user) return null;

  const currentVersion = user.sessionVersion ?? 1;
  if (session.version !== currentVersion) return null;

  return { user };
}

export async function GET(request: Request) {
  try {
    let data = await kv.get<PortalData>(KV_KEY);
    if (!data) {
      data = DEFAULT_DATA;
      await kv.set(KV_KEY, DEFAULT_DATA);
    }

    const auth = resolveSessionUser(request, data);
    if (!auth) {
      const res = NextResponse.json(
        {
          error: 'Необхідна авторизація',
          requests: [],
          registeredUsers: [],
          leadEmails: [],
          allowedEmails: [],
        },
        { status: 401, headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
      res.cookies.set(SESSION_COOKIE_NAME, '', { ...getSessionCookieOptions(), maxAge: 0 });
      return res;
    }

    const allowedEmails = getEffectiveAllowedEmails(data);

    return NextResponse.json(
      {
        requests: data.requests || [],
        registeredUsers: (data.registeredUsers || []).map(sanitizeUser),
        leadEmails: data.leadEmails || [],
        allowedEmails,
      },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('KV GET Error:', error);
    return NextResponse.json(DEFAULT_DATA, { status: 500 });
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
    const action = String(body?.action || '');

    const result = await withDataLock(async () => {
      const currentData = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
      if (!Array.isArray(currentData.requests)) currentData.requests = [];
      if (!Array.isArray(currentData.registeredUsers)) currentData.registeredUsers = [];
      if (!Array.isArray(currentData.leadEmails)) currentData.leadEmails = DEFAULT_DATA.leadEmails;
      currentData.allowedEmails = getEffectiveAllowedEmails(currentData);

      const auth = resolveSessionUser(request, currentData);
      if (!auth) {
        return {
          ok: false as const,
          status: 401,
          error: 'Сесія недійсна або застаріла. Увійдіть знову.',
          clearCookie: true,
        };
      }

      const sessionUser = auth.user;
      const sessionEmail = sessionUser.email.trim().toLowerCase();
      const isLead = currentData.leadEmails
        .map((e) => e.trim().toLowerCase())
        .includes(sessionEmail);

      // 1. Подання нової заявки на відпустку
      if (action === 'add_request') {
        const startDateStr = String(body?.start_date || '').trim();
        const endDateStr = String(body?.end_date || startDateStr).trim();

        if (!isValidDateString(startDateStr) || !isValidDateString(endDateStr)) {
          return {
            ok: false as const,
            status: 400,
            error: 'Некоректний формат дати (очікується YYYY-MM-DD).',
          };
        }

        const [sY, sM, sD] = startDateStr.split('-').map(Number);
        const [eY, eM, eD] = endDateStr.split('-').map(Number);
        const start = new Date(sY, sM - 1, sD);
        const end = new Date(eY, eM - 1, eD);

        if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
          return { ok: false as const, status: 400, error: 'Некоректний діапазон дат.' };
        }

        const daysCount =
          Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        const myRequests = currentData.requests.filter(
          (r) => r.user_id.trim().toLowerCase() === sessionEmail
        );
        const balances = calculateVacationBalances(sessionUser.hireDate, sY, myRequests);

        if (daysCount > balances.remainingAnnual) {
          return {
            ok: false as const,
            status: 400,
            error: 'Перевищено річний баланс відпустки.',
          };
        }

        const occupancy = validateOccupancy(
          start,
          end,
          currentData.requests,
          sessionUser.email,
          sessionUser.hireDate
        );

        if (!occupancy.isValid) {
          return {
            ok: false as const,
            status: 400,
            error: occupancy.error || 'Дата недоступна.',
          };
        }

        const autoApprove = !occupancy.isFirstWeek && !occupancy.isSecondPerson;

        const newReq: VacationRequest = {
          id: String(Date.now()),
          user_id: sessionUser.email,
          user_email: sessionUser.email,
          user_name: sessionUser.fullName,
          start_date: startDateStr,
          end_date: endDateStr,
          days_count: daysCount,
          status: autoApprove ? 'approved' : 'pending',
          is_first_week: Boolean(occupancy.isFirstWeek),
          is_second_person: Boolean(occupancy.isSecondPerson),
        };

        currentData.requests.push(newReq);
        await kv.set(KV_KEY, currentData);
      }

      // 2. Скасування / видалення заявки
      else if (action === 'cancel_request') {
        const reqId = String(body?.id || '').trim();
        const targetReq = currentData.requests.find((r) => r.id === reqId);

        if (!targetReq) {
          return { ok: false as const, status: 404, error: 'Заявку не знайдено.' };
        }

        if (!isLead) {
          if (targetReq.user_id.trim().toLowerCase() !== sessionEmail) {
            return {
              ok: false as const,
              status: 403,
              error: 'Ви можете скасовувати лише власні відпустки.',
            };
          }
          if (isRequestLocked(targetReq.start_date, targetReq.end_date)) {
            return {
              ok: false as const,
              status: 400,
              error: 'Термін скасування цієї відпустки вже минув.',
            };
          }
        }

        currentData.requests = currentData.requests.filter((r) => r.id !== reqId);
        await kv.set(KV_KEY, currentData);
      }

      // 3. Погодження заявки (тільки Тімлід)
      else if (action === 'approve_request') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const reqId = String(body?.id || '').trim();
        currentData.requests = currentData.requests.map((r) =>
          r.id === reqId ? { ...r, status: 'approved' as const } : r
        );
        await kv.set(KV_KEY, currentData);
      }

      // 4. Відхилення заявки (тільки Тімлід)
      else if (action === 'reject_request') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const reqId = String(body?.id || '').trim();
        const comment = String(body?.comment || 'Відхилено Тімлідом').trim().slice(0, 200);
        currentData.requests = currentData.requests.map((r) =>
          r.id === reqId ? { ...r, status: 'rejected' as const, lead_comment: comment } : r
        );
        await kv.set(KV_KEY, currentData);
      }

      // 5. Надання прав Тімліда (тільки Тімлід)
      else if (action === 'grant_lead') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const targetEmail = String(body?.email || '').trim().toLowerCase();
        if (!isValidEmail(targetEmail)) {
          return { ok: false as const, status: 400, error: 'Некоректний email.' };
        }
        if (!currentData.leadEmails.includes(targetEmail)) {
          currentData.leadEmails.push(targetEmail);
        }
        if (!currentData.allowedEmails.includes(targetEmail)) {
          currentData.allowedEmails.push(targetEmail);
        }
        await kv.set(KV_KEY, currentData);
      }

      // 6. Зняття прав Тімліда (тільки Тімлід)
      else if (action === 'remove_lead') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const targetEmail = String(body?.email || '').trim().toLowerCase();
        if (currentData.leadEmails.length <= 1) {
          return {
            ok: false as const,
            status: 400,
            error: 'Неможливо видалити єдиного Тімліда.',
          };
        }
        currentData.leadEmails = currentData.leadEmails.filter(
          (e) => e.trim().toLowerCase() !== targetEmail
        );
        await kv.set(KV_KEY, currentData);
      }

      // 7. Додавання email у білий список реєстрації (тільки Тімлід)
      else if (action === 'add_allowed_email') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const targetEmail = String(body?.email || '').trim().toLowerCase();
        if (!isValidEmail(targetEmail)) {
          return { ok: false as const, status: 400, error: 'Некоректний формат email.' };
        }
        if (!currentData.allowedEmails.includes(targetEmail)) {
          currentData.allowedEmails.push(targetEmail);
          await kv.set(KV_KEY, currentData);
        }
      }

      // 8. Видалення email зі списку дозволених для реєстрації (тільки Тімлід)
      else if (action === 'remove_allowed_email') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const targetEmail = String(body?.email || '').trim().toLowerCase();
        if (currentData.leadEmails.map((e) => e.trim().toLowerCase()).includes(targetEmail)) {
          return {
            ok: false as const,
            status: 400,
            error: 'Неможливо видалити email активного Тімліда зі списку дозволених.',
          };
        }
        currentData.allowedEmails = currentData.allowedEmails.filter(
          (e) => e.trim().toLowerCase() !== targetEmail
        );
        await kv.set(KV_KEY, currentData);
      }

      // 9. Видалення акаунту користувача (тільки Тімлід)
      else if (action === 'delete_user') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const targetEmail = String(body?.email || '').trim().toLowerCase();
        currentData.registeredUsers = currentData.registeredUsers.filter(
          (u) => u.email.trim().toLowerCase() !== targetEmail
        );
        currentData.leadEmails = currentData.leadEmails.filter(
          (e) => e.trim().toLowerCase() !== targetEmail
        );
        await kv.set(KV_KEY, currentData);
      }

      // 10. Оновлення дати найму співробітника (тільки Тімлід)
      else if (action === 'update_hire_date') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const targetEmail = String(body?.email || '').trim().toLowerCase();
        const newHireDate = String(body?.hireDate || '').trim();

        if (!isValidDateString(newHireDate)) {
          return { ok: false as const, status: 400, error: 'Некоректний формат дати найму.' };
        }

        if (currentData.leadEmails.map((e) => e.trim().toLowerCase()).includes(targetEmail)) {
          return {
            ok: false as const,
            status: 400,
            error: 'Зміна дати найму для Тімлідів заблокована.',
          };
        }

        currentData.registeredUsers = currentData.registeredUsers.map((u) =>
          u.email.trim().toLowerCase() === targetEmail ? { ...u, hireDate: newHireDate } : u
        );
        await kv.set(KV_KEY, currentData);
      }

      // 11. Скидання пароля користувача Тімлідом + анулювання всіх його старих сесій
      else if (action === 'reset_user_password') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const targetEmail = String(body?.email || '').trim().toLowerCase();
        const newPassword = String(body?.newPassword || '');

        if (newPassword.length < 6 || newPassword.length > 128) {
          return {
            ok: false as const,
            status: 400,
            error: 'Новий пароль має містити від 6 до 128 символів.',
          };
        }

        const userExists = currentData.registeredUsers.some(
          (u) => u.email.trim().toLowerCase() === targetEmail
        );
        if (!userExists) {
          return { ok: false as const, status: 404, error: 'Користувача не знайдено.' };
        }

        const { hash, salt } = hashPassword(newPassword);
        currentData.registeredUsers = currentData.registeredUsers.map((u) => {
          if (u.email.trim().toLowerCase() !== targetEmail) return u;
          return {
            email: u.email,
            fullName: u.fullName,
            hireDate: u.hireDate,
            sessionVersion: (u.sessionVersion ?? 1) + 1,
            passwordHash: hash,
            passwordSalt: salt,
          };
        });

        await kv.set(KV_KEY, currentData);
        await clearLoginRateLimit(targetEmail);
      } else {
        return { ok: false as const, status: 400, error: 'Невідома дія.' };
      }

      return {
        ok: true as const,
        requests: currentData.requests,
        registeredUsers: currentData.registeredUsers.map(sanitizeUser),
        leadEmails: currentData.leadEmails,
        allowedEmails: currentData.allowedEmails,
      };
    });

    if (!result.ok) {
      const res = NextResponse.json(
        { success: false, error: result.error },
        { status: result.status }
      );
      if (result.clearCookie) {
        res.cookies.set(SESSION_COOKIE_NAME, '', { ...getSessionCookieOptions(), maxAge: 0 });
      }
      return res;
    }

    return NextResponse.json({
      success: true,
      requests: result.requests,
      registeredUsers: result.registeredUsers,
      leadEmails: result.leadEmails,
      allowedEmails: result.allowedEmails,
    });
  } catch (error) {
    console.error('KV POST Error:', error);
    const message =
      error instanceof Error && error.message.includes('тимчасово зайнятий')
        ? error.message
        : 'Помилка збереження даних.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}