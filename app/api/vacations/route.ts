// app/api/vacations/route.ts
import { randomUUID } from 'crypto';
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
  getDaysBetweenInclusive,
  getKyivTodayStr,
  isValidFullDateString,
  parsePureDate,
  formatUkDate,
} from '../../../lib/vacationRules';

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

function normalizeLeadEmails(leadEmails?: string[]): string[] {
  const set = new Set<string>([PROTECTED_LEAD_EMAIL]);
  for (const e of leadEmails || []) {
    if (e) set.add(e.trim().toLowerCase());
  }
  return Array.from(set);
}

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

function buildScopedPayload(
  data: PortalData,
  sessionUser: StoredUser,
  isLead: boolean
) {
  const sessionEmail = sessionUser.email.trim().toLowerCase();
  const allRequests = data.requests || [];

  if (isLead) {
    return {
      isLead: true,
      requests: allRequests,
      registeredUsers: (data.registeredUsers || []).map(sanitizeUser),
      leadEmails: normalizeLeadEmails(data.leadEmails),
      allowedEmails: getEffectiveAllowedEmails(data),
    };
  }

  const scopedRequests: VacationRequest[] = [];
  for (const req of allRequests) {
    const isMine = req.user_id.trim().toLowerCase() === sessionEmail;
    if (isMine) {
      scopedRequests.push(req);
    } else if (req.status !== 'rejected') {
      scopedRequests.push({
        id: req.id,
        user_id: 'colleague',
        user_email: '',
        user_name: '',
        start_date: req.start_date,
        end_date: req.end_date,
        days_count: req.days_count,
        status: req.status,
        is_first_week: req.is_first_week,
        is_second_person: req.is_second_person,
      });
    }
  }

  return {
    isLead: false,
    requests: scopedRequests,
    registeredUsers: [sanitizeUser(sessionUser)],
    leadEmails: [],
    allowedEmails: [],
  };
}

function checkApprovedSlotConflict(
  targetReq: VacationRequest,
  allRequests: VacationRequest[]
): string | null {
  const startTime = parsePureDate(targetReq.start_date);
  const endTime = parsePureDate(targetReq.end_date);
  if (Number.isNaN(startTime) || Number.isNaN(endTime) || endTime < startTime) {
    return 'Некоректний діапазон дат у заявці.';
  }

  const otherApproved = allRequests.filter(
    (r) => r.id !== targetReq.id && r.status === 'approved'
  );
  const cur = new Date(startTime);

  while (cur.getTime() <= endTime) {
    const day = cur.getDate();
    const curTime = cur.getTime();
    const approvedOnDay = otherApproved.filter((r) => {
      const rStart = parsePureDate(r.start_date);
      const rEnd = parsePureDate(r.end_date);
      return curTime >= rStart && curTime <= rEnd;
    }).length;

    const dateStr = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (day >= 1 && day <= 7 && approvedOnDay >= 1) {
      return `Неможливо погодити: на ${formatUkDate(dateStr)} (1–7 число) вже є погоджена відпустка.`;
    }
    if (day > 7 && approvedOnDay >= 2) {
      return `Неможливо погодити: на ${formatUkDate(dateStr)} (8–31 число) вже погоджено 2 відпустки.`;
    }

    cur.setDate(cur.getDate() + 1);
  }

  return null;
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
          isLead: false,
          requests: [],
          registeredUsers: [],
          leadEmails: [],
          allowedEmails: [],
        },
        { status: 401, headers: NO_STORE_HEADERS }
      );
      res.cookies.set(SESSION_COOKIE_NAME, '', { ...getSessionCookieOptions(), maxAge: 0 });
      return res;
    }

    const sessionEmail = auth.user.email.trim().toLowerCase();
    const isLead = normalizeLeadEmails(data.leadEmails).includes(sessionEmail);

    const url = new URL(request.url);
    if (url.searchParams.get('export') === 'backup') {
      if (!isLead) {
        return NextResponse.json(
          { error: 'Доступ заборонено.' },
          { status: 403, headers: NO_STORE_HEADERS }
        );
      }

      const backupPayload = {
        exportedAt: new Date().toISOString(),
        requests: data.requests || [],
        registeredUsers: (data.registeredUsers || []).map(sanitizeUser),
        leadEmails: normalizeLeadEmails(data.leadEmails),
        allowedEmails: getEffectiveAllowedEmails(data),
      };
      const filename = `vacations-backup-${getKyivTodayStr()}.json`;

      return new NextResponse(JSON.stringify(backupPayload, null, 2), {
        status: 200,
        headers: {
          ...NO_STORE_HEADERS,
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    return NextResponse.json(buildScopedPayload(data, auth.user, isLead), {
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    console.error('KV GET Error:', error);
    return NextResponse.json(
      { isLead: false, requests: [], registeredUsers: [], leadEmails: [], allowedEmails: [] },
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

    const result = await withDataLock(async () => {
      const currentData = (await kv.get<PortalData>(KV_KEY)) || DEFAULT_DATA;
      if (!Array.isArray(currentData.requests)) currentData.requests = [];
      if (!Array.isArray(currentData.registeredUsers)) currentData.registeredUsers = [];
      currentData.leadEmails = normalizeLeadEmails(currentData.leadEmails);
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
      const isLead = currentData.leadEmails.includes(sessionEmail);

      // 1. Подання нової заявки на відпустку
      if (action === 'add_request') {
        const startDateStr = asString(body.start_date).trim();
        const endDateStr = (asString(body.end_date) || startDateStr).trim();

        if (
          !isValidDateString(startDateStr) ||
          !isValidDateString(endDateStr) ||
          !isValidFullDateString(startDateStr) ||
          !isValidFullDateString(endDateStr)
        ) {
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

        // Роки незалежні: одна заявка може бути лише в межах одного календарного року
        if (sY !== eY) {
          return {
            ok: false as const,
            status: 400,
            error:
              'Роки незалежні: заявка має бути в межах одного календарного року. Оформіть періоди різних років окремими заявками.',
          };
        }

        const daysCount = getDaysBetweenInclusive(startDateStr, endDateStr);
        if (daysCount <= 0) {
          return { ok: false as const, status: 400, error: 'Некоректний діапазон дат.' };
        }

        // Валідація правил (зокрема блокування січня, дедлайн 20-го, 6 міс. стажу, накопичувальний ліміт і слоти)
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

        const myRequests = currentData.requests.filter(
          (r) => r.user_id.trim().toLowerCase() === sessionEmail
        );
        const yearBalance = calculateVacationBalances(
          sessionUser.hireDate,
          sY,
          myRequests
        );

        if (daysCount > yearBalance.remainingAnnual) {
          return {
            ok: false as const,
            status: 400,
            error: 'Перевищено річний баланс відпустки.',
          };
        }

        const autoApprove = !occupancy.isFirstWeek && !occupancy.isSecondPerson;

        const newReq: VacationRequest = {
          id: randomUUID(),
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
        const reqId = asString(body.id).trim();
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
          if (targetReq.locked_by_lead) {
            return {
              ok: false as const,
              status: 403,
              error: 'Цю відпустку вже зафіксовано Тімлідом — скасування неможливе.',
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
        const reqId = asString(body.id).trim();
        const targetReq = currentData.requests.find((r) => r.id === reqId);

        if (!targetReq) {
          return { ok: false as const, status: 404, error: 'Заявку не знайдено.' };
        }
        if (targetReq.status !== 'pending') {
          return {
            ok: false as const,
            status: 400,
            error: 'Погодити можна лише заявку, що очікує на розгляд.',
          };
        }

        const conflict = checkApprovedSlotConflict(targetReq, currentData.requests);
        if (conflict) {
          return { ok: false as const, status: 400, error: conflict };
        }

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
        const reqId = asString(body.id).trim();
        const targetReq = currentData.requests.find((r) => r.id === reqId);

        if (!targetReq) {
          return { ok: false as const, status: 404, error: 'Заявку не знайдено.' };
        }

        const comment = (asString(body.comment).trim() || 'Відхилено Тімлідом').slice(0, 200);
        currentData.requests = currentData.requests.map((r) =>
          r.id === reqId
            ? { ...r, status: 'rejected' as const, lead_comment: comment, locked_by_lead: false }
            : r
        );
        await kv.set(KV_KEY, currentData);
      }

      // 4.1. Блокування / розблокування скасування погодженої відпустки (тільки Тімлід)
      else if (action === 'toggle_lock_request') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const reqId = asString(body.id).trim();
        const locked = Boolean(body.locked);
        const targetReq = currentData.requests.find((r) => r.id === reqId);

        if (!targetReq) {
          return { ok: false as const, status: 404, error: 'Заявку не знайдено.' };
        }
        if (targetReq.status !== 'approved') {
          return {
            ok: false as const,
            status: 400,
            error: 'Заблокувати скасування можна лише для погодженої відпустки.',
          };
        }

        currentData.requests = currentData.requests.map((r) =>
          r.id === reqId ? { ...r, locked_by_lead: locked } : r
        );
        await kv.set(KV_KEY, currentData);
      }

      // 5. Надання прав Тімліда (тільки Тімлід)
      else if (action === 'grant_lead') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const targetEmail = asString(body.email).trim().toLowerCase();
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
        const targetEmail = asString(body.email).trim().toLowerCase();
        if (targetEmail === PROTECTED_LEAD_EMAIL) {
          return {
            ok: false as const,
            status: 403,
            error: 'Неможливо зняти права Тімліда із захищеного акаунту.',
          };
        }
        if (currentData.leadEmails.length <= 1) {
          return {
            ok: false as const,
            status: 400,
            error: 'Неможливо видалити єдиного Тімліда.',
          };
        }
        currentData.leadEmails = currentData.leadEmails.filter((e) => e !== targetEmail);
        await kv.set(KV_KEY, currentData);
      }

      // 7. Додавання email у білий список реєстрації (тільки Тімлід)
      else if (action === 'add_allowed_email') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const targetEmail = asString(body.email).trim().toLowerCase();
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
        const targetEmail = asString(body.email).trim().toLowerCase();
        if (targetEmail === PROTECTED_LEAD_EMAIL || currentData.leadEmails.includes(targetEmail)) {
          return {
            ok: false as const,
            status: 400,
            error: 'Неможливо видалити email активного Тімліда зі списку дозволених.',
          };
        }
        currentData.allowedEmails = currentData.allowedEmails.filter((e) => e !== targetEmail);
        await kv.set(KV_KEY, currentData);
      }

      // 9. Видалення акаунту користувача + видалення його pending, rejected і майбутніх/поточних approved відпусток
      else if (action === 'delete_user') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const targetEmail = asString(body.email).trim().toLowerCase();

        if (!isValidEmail(targetEmail)) {
          return { ok: false as const, status: 400, error: 'Некоректний email.' };
        }

        if (targetEmail === PROTECTED_LEAD_EMAIL) {
          return {
            ok: false as const,
            status: 403,
            error: 'Акаунт головного Тімліда захищено від видалення.',
          };
        }

        if (currentData.leadEmails.includes(targetEmail) && currentData.leadEmails.length <= 1) {
          return {
            ok: false as const,
            status: 400,
            error: 'Неможливо видалити єдиного Тімліда.',
          };
        }

        const existsInUsers = currentData.registeredUsers.some(
          (u) => u.email.trim().toLowerCase() === targetEmail
        );
        if (!existsInUsers) {
          return { ok: false as const, status: 404, error: 'Користувача не знайдено.' };
        }

        const todayStr = getKyivTodayStr();

        currentData.registeredUsers = currentData.registeredUsers.filter(
          (u) => u.email.trim().toLowerCase() !== targetEmail
        );
        currentData.leadEmails = currentData.leadEmails.filter((e) => e !== targetEmail);
        currentData.allowedEmails = currentData.allowedEmails.filter((e) => e !== targetEmail);
        currentData.requests = currentData.requests.filter((r) => {
          if (r.user_id.trim().toLowerCase() !== targetEmail) return true;
          if (r.status === 'pending' || r.status === 'rejected') return false;
          if (r.status === 'approved' && r.end_date >= todayStr) return false;
          return true;
        });
        await kv.set(KV_KEY, currentData);
      }

      // 10. Оновлення дати найму співробітника (тільки Тімлід)
      else if (action === 'update_hire_date') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const targetEmail = asString(body.email).trim().toLowerCase();
        const newHireDate = asString(body.hireDate).trim();

        if (!isValidDateString(newHireDate) || !isValidFullDateString(newHireDate)) {
          return { ok: false as const, status: 400, error: 'Некоректний формат дати найму.' };
        }

        const targetUser = currentData.registeredUsers.find(
          (u) => u.email.trim().toLowerCase() === targetEmail
        );
        if (!targetUser) {
          return { ok: false as const, status: 404, error: 'Користувача не знайдено.' };
        }

        if (currentData.leadEmails.includes(targetEmail)) {
          return {
            ok: false as const,
            status: 400,
            error: 'Зміна дати найму для Тімлідів заблокована.',
          };
        }

        if (targetUser.hireDateLocked) {
          return {
            ok: false as const,
            status: 400,
            error: 'Дату найму вже перевірено та зафіксовано. Спочатку розблокуйте її.',
          };
        }

        currentData.registeredUsers = currentData.registeredUsers.map((u) =>
          u.email.trim().toLowerCase() === targetEmail ? { ...u, hireDate: newHireDate } : u
        );
        await kv.set(KV_KEY, currentData);
      }

      // 10.1. Блокування / розблокування дати найму після перевірки (тільки Тімлід)
      else if (action === 'toggle_hire_date_lock') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const targetEmail = asString(body.email).trim().toLowerCase();
        const locked = Boolean(body.locked);

        if (!isValidEmail(targetEmail)) {
          return { ok: false as const, status: 400, error: 'Некоректний email.' };
        }

        const targetUser = currentData.registeredUsers.find(
          (u) => u.email.trim().toLowerCase() === targetEmail
        );
        if (!targetUser) {
          return { ok: false as const, status: 404, error: 'Користувача не знайдено.' };
        }

        if (currentData.leadEmails.includes(targetEmail)) {
          return {
            ok: false as const,
            status: 400,
            error: 'Дата найму для Тімлідів заблокована автоматично.',
          };
        }

        currentData.registeredUsers = currentData.registeredUsers.map((u) =>
          u.email.trim().toLowerCase() === targetEmail ? { ...u, hireDateLocked: locked } : u
        );
        await kv.set(KV_KEY, currentData);
      }

      // 11. Скидання пароля користувача Тімлідом + анулювання всіх його старих сесій
      else if (action === 'reset_user_password') {
        if (!isLead) {
          return { ok: false as const, status: 403, error: 'Доступ заборонено.' };
        }
        const targetEmail = asString(body.email).trim().toLowerCase();
        const newPassword = asString(body.newPassword);

        const strength = validatePasswordStrength(newPassword, targetEmail);
        if (!strength.valid) {
          return {
            ok: false as const,
            status: 400,
            error: strength.error || 'Ненадійний пароль.',
          };
        }

        const userExists = currentData.registeredUsers.some(
          (u) => u.email.trim().toLowerCase() === targetEmail
        );
        if (!userExists) {
          return { ok: false as const, status: 404, error: 'Користувача не знайдено.' };
        }

        const { hash, salt } = await hashPassword(newPassword);
        currentData.registeredUsers = currentData.registeredUsers.map((u) => {
          if (u.email.trim().toLowerCase() !== targetEmail) return u;
          return {
            email: u.email,
            fullName: u.fullName,
            hireDate: u.hireDate,
            hireDateLocked: Boolean(u.hireDateLocked),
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
        payload: buildScopedPayload(currentData, sessionUser, isLead),
      };
    });

    if (!result.ok) {
      const res = NextResponse.json(
        { success: false, error: result.error },
        { status: result.status, headers: NO_STORE_HEADERS }
      );
      if (result.clearCookie) {
        res.cookies.set(SESSION_COOKIE_NAME, '', { ...getSessionCookieOptions(), maxAge: 0 });
      }
      return res;
    }

    return NextResponse.json(
      {
        success: true,
        ...result.payload,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('KV POST Error:', error);
    const message =
      error instanceof Error && error.message.includes('тимчасово зайнятий')
        ? error.message
        : 'Помилка збереження даних.';
    return NextResponse.json(
      { success: false, error: message },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}