// lib/vacationRules.ts

export interface VacationRequest {
  id: string;
  user_id: string;
  user_email: string;
  user_name: string;
  start_date: string;
  end_date: string;
  days_count: number;
  status: 'pending' | 'approved' | 'rejected';
  is_first_week: boolean;
  lead_comment?: string;
}

const MAX_CAP = 24;

/**
 * Перевірка заблокованості місяця (правило 20-го числа)
 */
export function isMonthLocked(targetYear: number, targetMonth: number, now: Date = new Date()): boolean {
  const deadline = new Date(targetYear, targetMonth - 1, 20, 23, 59, 59);
  return now > deadline;
}

/**
 * Розрахунок балансу відпустки з лімітом 24 дні
 */
export function calculateVacationBalances(hireDateStr: string, usedDaysCount: number = 0) {
  if (!hireDateStr) return { accruedDays: 0, pendingDays: 0, totalAvailable: 0, maxCap: MAX_CAP };

  const hireDate = new Date(hireDateStr);
  const now = new Date();

  let monthsWorked = (now.getFullYear() - hireDate.getFullYear()) * 12 + (now.getMonth() - hireDate.getMonth());
  if (now.getDate() < hireDate.getDate()) {
    monthsWorked = Math.max(0, monthsWorked - 1);
  }

  const rawAccrued = Math.max(0, monthsWorked * 2);
  const accruedDays = Math.min(MAX_CAP, Math.max(0, rawAccrued - usedDaysCount));
  const pendingDays = 2;

  const totalAvailable = Math.min(MAX_CAP, accruedDays + pendingDays);

  return { accruedDays, pendingDays, totalAvailable, maxCap: MAX_CAP };
}

/**
 * Валідація лімітів: 4 людини на день + 1 людина на 1-й тиждень
 */
export function validateOccupancy(
  startDate: Date,
  endDate: Date,
  existingRequests: VacationRequest[],
  currentUserId: string
) {
  const activeBookings = existingRequests.filter(
    (r) => r.status !== 'rejected' && r.user_id !== currentUserId
  );

  const cur = new Date(startDate);
  let touchesFirstWeek = false;

  while (cur <= endDate) {
    const day = cur.getDate();
    const curTime = cur.getTime();

    if (day >= 1 && day <= 7) {
      touchesFirstWeek = true;
    }

    const peopleOnDay = activeBookings.filter((req) => {
      const rStart = new Date(req.start_date).getTime();
      const rEnd = new Date(req.end_date).getTime();
      return curTime >= rStart && curTime <= rEnd;
    });

    if (peopleOnDay.length >= 4) {
      return {
        isValid: false,
        error: `На дату ${cur.toLocaleDateString('uk-UA')} вже є 4 людини у відпустці. Ліміт вичерпано!`,
      };
    }

    cur.setDate(cur.getDate() + 1);
  }

  if (touchesFirstWeek) {
    const hasFirstWeekBooking = activeBookings.some((req) => {
      const rStart = new Date(req.start_date);
      const rEnd = new Date(req.end_date);
      return (
        rStart.getFullYear() === startDate.getFullYear() &&
        rStart.getMonth() === startDate.getMonth() &&
        ((rStart.getDate() >= 1 && rStart.getDate() <= 7) || (rEnd.getDate() >= 1 && rEnd.getDate() <= 7))
      );
    });

    if (hasFirstWeekBooking) {
      return {
        isValid: false,
        error: 'На перший тиждень місяця (1–7 число) вже є бронювання від іншого співробітника. Ліміт — 1 людина.',
      };
    }
  }

  return { isValid: true, isFirstWeek: touchesFirstWeek };
}

/**
 * Стилізація комірки календаря (з чітким підсвічуванням всього діапазону)
 */
export function getDayStatusColor(
  date: Date,
  requests: VacationRequest[],
  isSelected: boolean,
  isInRange: boolean
) {
  const year = date.getFullYear();
  const month = date.getMonth();

  // 1. Блокування місяця після 20-го числа
  if (isMonthLocked(year, month)) {
    return 'bg-slate-200 text-slate-400 border-slate-300 cursor-not-allowed';
  }

  // 2. Підсвітка обраних дат (Початок / Кінець)
  if (isSelected) {
    return 'bg-indigo-600 text-white border-indigo-700 font-bold shadow-md scale-105 z-10';
  }

  // 3. Підсвітка всіх днів УСЕРЕДИНІ ДІАПАЗОНУ
  if (isInRange) {
    return 'bg-indigo-200 text-indigo-950 border-indigo-400 font-bold';
  }

  // 4. Статуси зайнятості та першого тижня
  const day = date.getDate();
  const time = date.getTime();
  const activeBookings = requests.filter((r) => r.status !== 'rejected');

  const count = activeBookings.filter((req) => {
    const rStart = new Date(req.start_date).getTime();
    const rEnd = new Date(req.end_date).getTime();
    return time >= rStart && time <= rEnd;
  }).length;

  if (day >= 1 && day <= 7) return 'bg-purple-100 text-purple-900 border-purple-300 hover:bg-purple-200';
  if (count >= 4) return 'bg-rose-200 text-rose-900 border-rose-300 font-bold cursor-not-allowed';
  if (count === 3) return 'bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200';
  return 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100';
}