// app/api/vacations/route.ts
import { NextResponse } from 'next/server';
import { kv } from '@vercel/kv';
import {
  SESSION_COOKIE_NAME,
  PortalData,
  getEffectiveAllowedEmails,
  isValidEmail,
  isValidDateString,
  hashPassword,
  clearLoginRateLimit,
  sanitizeUser,
  verifySessionToken,
  getCookieFromRequest,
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

function getAuthenticatedEmail(request: Request): string | null {
  const token = getCookieFromRequest(request, SESSION_COOKIE_NAME);
  return verifySessionToken(token);
}

export async function GET(request: Request) {
  try {
    const sessionEmail = getAuthenticatedEmail(request);
    if (!sessionEmail) {
      return NextResponse.json(
        {
          error: 'Необхідна авторизація',
          requests: [],
          registeredUsers: [],
          leadEmails: [],
          allowedEmails: [],
        },
        { status: 401, headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
    }

    let data = await kv.get<PortalData>(KV_KEY);
    if (!data) {
      data = DEFAULT_DATA;
      await kv.set(KV_KEY, DEFAULT_DATA);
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
    const sessionEmail = getAuthenticatedEmail(request);
    if (!sessionEmail) {
      return NextResponse.json(
        { success: false, error: 'Необхідна авторизація.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const action = String(body?.action || '');

    const currentData = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
    if (!Array.isArray(currentData.requests)) currentData.requests = [];
    if (!Array.isArray(currentData.registeredUsers)) currentData.registeredUsers = [];
    if (!Array.isArray(currentData.leadEmails)) currentData.leadEmails = DEFAULT_DATA.leadEmails;
    currentData.allowedEmails = getEffectiveAllowedEmails(currentData);

    const sessionUser = currentData.registeredUsers.find(
      (u) => u.email.trim().toLowerCase() === sessionEmail
    );
    if (!sessionUser) {
      return NextResponse.json(
        { success: false, error: 'Користувача не знайдено.' },
        { status: 401 }
      );
    }

    const isLead = currentData.leadEmails
      .map((e) => e.trim().toLowerCase())
      .includes(sessionEmail);

    // 1. Подання нової заявки на відпустку
    if (action === 'add_request') {
      const startDateStr = String(body?.start_date || '').trim();
      const endDateStr = String(body?.end_date || startDateStr).trim();

      if (!isValidDateString(startDateStr) || !isValidDateString(endDateStr)) {
        return NextResponse.json(
          { success: false, error: 'Некоректний формат дати (очікується YYYY-MM-DD).' },
          { status: 400 }
        );
      }

      const [sY, sM, sD] = startDateStr.split('-').map(Number);
      const [eY, eM, eD] = endDateStr.split('-').map(Number);
      const start = new Date(sY, sM - 1, sD);
      const end = new Date(eY, eM - 1, eD);

      if (end < start) {
        return NextResponse.json({ success: false, error: 'Некоректний діапазон дат.' }, { status: 400 });
      }

      const daysCount = Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      const myRequests = currentData.requests.filter(
        (r) => r.user_id.trim().toLowerCase() === sessionEmail
      );
      const balances = calculateVacationBalances(sessionUser.hireDate, sY, myRequests);

      if (daysCount > balances.remainingAnnual) {
        return NextResponse.json(
          { success: false, error: 'Перевищено річний баланс відпустки.' },
          { status: 400 }
        );
      }

      const occupancy = validateOccupancy(
        start,
        end,
        currentData.requests,
        sessionUser.email,
        sessionUser.hireDate
      );

      if (!occupancy.isValid) {
        return NextResponse.json(
          { success: false, error: occupancy.error || 'Дата недоступна.' },
          { status: 400 }
        );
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
        return NextResponse.json({ success: false, error: 'Заявку не знайдено.' }, { status: 404 });
      }

      if (!isLead) {
        if (targetReq.user_id.trim().toLowerCase() !== sessionEmail) {
          return NextResponse.json(
            { success: false, error: 'Ви можете скасовувати лише власні відпустки.' },
            { status: 403 }
          );
        }
        if (isRequestLocked(targetReq.start_date, targetReq.end_date)) {
          return NextResponse.json(
            { success: false, error: 'Термін скасування цієї відпустки вже минув.' },
            { status: 400 }
          );
        }
      }

      currentData.requests = currentData.requests.filter((r) => r.id !== reqId);
      await kv.set(KV_KEY, currentData);
    }

    // 3. Погодження заявки (тільки Тімлід)
    else if (action === 'approve_request') {
      if (!isLead) {
        return NextResponse.json({ success: false, error: 'Доступ заборонено.' }, { status: 403 });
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
        return NextResponse.json({ success: false, error: 'Доступ заборонено.' }, { status: 403 });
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
        return NextResponse.json({ success: false, error: 'Доступ заборонено.' }, { status: 403 });
      }
      const targetEmail = String(body?.email || '').trim().toLowerCase();
      if (!isValidEmail(targetEmail)) {
        return NextResponse.json({ success: false, error: 'Некоректний email.' }, { status: 400 });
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
        return NextResponse.json({ success: false, error: 'Доступ заборонено.' }, { status: 403 });
      }
      const targetEmail = String(body?.email || '').trim().toLowerCase();
      if (currentData.leadEmails.length <= 1) {
        return NextResponse.json(
          { success: false, error: 'Неможливо видалити єдиного Тімліда.' },
          { status: 400 }
        );
      }
      currentData.leadEmails = currentData.leadEmails.filter(
        (e) => e.trim().toLowerCase() !== targetEmail
      );
      await kv.set(KV_KEY, currentData);
    }

    // 7. Додавання email у білий список реєстрації (тільки Тімлід)
    else if (action === 'add_allowed_email') {
      if (!isLead) {
        return NextResponse.json({ success: false, error: 'Доступ заборонено.' }, { status: 403 });
      }
      const targetEmail = String(body?.email || '').trim().toLowerCase();
      if (!isValidEmail(targetEmail)) {
        return NextResponse.json({ success: false, error: 'Некоректний формат email.' }, { status: 400 });
      }
      if (!currentData.allowedEmails.includes(targetEmail)) {
        currentData.allowedEmails.push(targetEmail);
        await kv.set(KV_KEY, currentData);
      }
    }

    // 8. Видалення email зі списку дозволених для реєстрації (тільки Тімлід)
    else if (action === 'remove_allowed_email') {
      if (!isLead) {
        return NextResponse.json({ success: false, error: 'Доступ заборонено.' }, { status: 403 });
      }
      const targetEmail = String(body?.email || '').trim().toLowerCase();
      if (currentData.leadEmails.map((e) => e.trim().toLowerCase()).includes(targetEmail)) {
        return NextResponse.json(
          { success: false, error: 'Неможливо видалити email активного Тімліда зі списку дозволених.' },
          { status: 400 }
        );
      }
      currentData.allowedEmails = currentData.allowedEmails.filter(
        (e) => e.trim().toLowerCase() !== targetEmail
      );
      await kv.set(KV_KEY, currentData);
    }

    // 9. Видалення акаунту користувача (тільки Тімлід)
    else if (action === 'delete_user') {
      if (!isLead) {
        return NextResponse.json({ success: false, error: 'Доступ заборонено.' }, { status: 403 });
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
        return NextResponse.json({ success: false, error: 'Доступ заборонено.' }, { status: 403 });
      }
      const targetEmail = String(body?.email || '').trim().toLowerCase();
      const newHireDate = String(body?.hireDate || '').trim();

      if (!isValidDateString(newHireDate)) {
        return NextResponse.json(
          { success: false, error: 'Некоректний формат дати найму.' },
          { status: 400 }
        );
      }

      if (currentData.leadEmails.map((e) => e.trim().toLowerCase()).includes(targetEmail)) {
        return NextResponse.json(
          { success: false, error: 'Зміна дати найму для Тімлідів заблокована.' },
          { status: 400 }
        );
      }

      currentData.registeredUsers = currentData.registeredUsers.map((u) =>
        u.email.trim().toLowerCase() === targetEmail ? { ...u, hireDate: newHireDate } : u
      );
      await kv.set(KV_KEY, currentData);
    }

    // 11. Скидання пароля користувача Тімлідом
    else if (action === 'reset_user_password') {
      if (!isLead) {
        return NextResponse.json({ success: false, error: 'Доступ заборонено.' }, { status: 403 });
      }
      const targetEmail = String(body?.email || '').trim().toLowerCase();
      const newPassword = String(body?.newPassword || '');

      if (newPassword.length < 6 || newPassword.length > 128) {
        return NextResponse.json(
          { success: false, error: 'Новий пароль має містити від 6 до 128 символів.' },
          { status: 400 }
        );
      }

      const userExists = currentData.registeredUsers.some(
        (u) => u.email.trim().toLowerCase() === targetEmail
      );
      if (!userExists) {
        return NextResponse.json(
          { success: false, error: 'Користувача не знайдено.' },
          { status: 404 }
        );
      }

      const { hash, salt } = hashPassword(newPassword);
      currentData.registeredUsers = currentData.registeredUsers.map((u) => {
        if (u.email.trim().toLowerCase() !== targetEmail) return u;
        return {
          email: u.email,
          fullName: u.fullName,
          hireDate: u.hireDate,
          passwordHash: hash,
          passwordSalt: salt,
        };
      });

      await kv.set(KV_KEY, currentData);
      await clearLoginRateLimit(targetEmail);
    } else {
      return NextResponse.json({ success: false, error: 'Невідома дія.' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      requests: currentData.requests,
      registeredUsers: currentData.registeredUsers.map(sanitizeUser),
      leadEmails: currentData.leadEmails,
      allowedEmails: currentData.allowedEmails,
    });
  } catch (error) {
    console.error('KV POST Error:', error);
    return NextResponse.json({ success: false, error: 'Помилка збереження даних.' }, { status: 500 });
  }
}