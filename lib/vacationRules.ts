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

export function isMonthLocked(targetYear: number, targetMonth: number, now: Date = new Date()): boolean {
  const deadline = new Date(targetYear, targetMonth - 1, 20, 23, 59, 59);
  return now > deadline;
}

export function calculateVacationBalances(hireDateStr: string, selectedYear: number, usedDaysCount: number = 0) {
  if (!hireDateStr) return { accruedDays: 0, pendingDays: 0, totalAvailable: 0, maxCap: MAX_CAP };

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  let accruedDays = 0;
  let pendingDays = 0;

  if (selectedYear > currentYear) {
    accruedDays = 0;
    pendingDays = 0;
  } else if (selectedYear === currentYear) {
    const completedMonthsInYear = currentMonth;
    const rawAccrued = completedMonthsInYear * 2;
    accruedDays = Math.max(0, rawAccrued - usedDaysCount);
    pendingDays = 2;
  } else {
    accruedDays = MAX_CAP;
    pendingDays = 0;
  }

  const totalAvailable = Math.min(MAX_CAP, accruedDays + pendingDays);

  return { accruedDays, pendingDays, totalAvailable, maxCap: MAX_CAP };
}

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
 * Стилізація комірки для темної теми
 */
export function getDayStatusColor(
  date: Date,
  requests: VacationRequest[],
  isSelected: boolean,
  isInRange: boolean
) {
  const year = date.getFullYear();
  const month = date.getMonth();

  if (isMonthLocked(year, month)) {
    return 'bg-slate-900/60 text-slate-600 border-slate-800 cursor-not-allowed';
  }

  if (isSelected) {
    return 'bg-amber-400 text-slate-950 border-amber-300 font-extrabold shadow-lg shadow-amber-500/20 scale-105 z-10';
  }

  if (isInRange) {
    return 'bg-amber-400/20 text-amber-300 border-amber-500/40 font-bold';
  }

  const day = date.getDate();
  const time = date.getTime();
  const activeBookings = requests.filter((r) => r.status !== 'rejected');

  const count = activeBookings.filter((req) => {
    const rStart = new Date(req.start_date).getTime();
    const rEnd = new Date(req.end_date).getTime();
    return time >= rStart && time <= rEnd;
  }).length;

  if (day >= 1 && day <= 7) return 'bg-purple-950/50 text-purple-300 border-purple-800/60 hover:bg-purple-900/60';
  if (count >= 4) return 'bg-rose-950/60 text-rose-400 border-rose-800/60 font-bold cursor-not-allowed';
  if (count === 3) return 'bg-amber-950/50 text-amber-300 border-amber-800/50 hover:bg-amber-900/50';
  return 'bg-emerald-950/40 text-emerald-300 border-emerald-800/40 hover:bg-emerald-900/40';
}