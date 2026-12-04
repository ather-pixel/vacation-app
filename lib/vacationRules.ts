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
 * Точний розрахунок кольору комірки відповідно до легенди
 */
export function getDayStatusColor(
  date: Date,
  requests: VacationRequest[],
  isSelected: boolean,
  isInRange: boolean
) {
  const year = date.getFullYear();
  const month = date.getMonth();

  // Заблокований місяць
  if (isMonthLocked(year, month)) {
    return 'bg-[#0B0F19]/70 text-slate-600 border-[#1E2A45]/30 cursor-not-allowed';
  }

  // Обрана конкретна дата
  if (isSelected) {
    return 'bg-[#FACC15] text-slate-950 border-yellow-300 font-extrabold shadow-md shadow-yellow-500/20 scale-105 z-10 rounded-full';
  }

  // Входить у діапазон вибору
  if (isInRange) {
    return 'bg-indigo-600/40 text-indigo-100 border-indigo-500/60 font-bold rounded-lg';
  }

  const day = date.getDate();
  const time = date.getTime();
  const activeBookings = requests.filter((r) => r.status !== 'rejected');

  const count = activeBookings.filter((req) => {
    const rStart = new Date(req.start_date).getTime();
    const rEnd = new Date(req.end_date).getTime();
    return time >= rStart && time <= rEnd;
  }).length;

  // 1. Чернетка / Занято 4/4 (Червоний)
  if (count >= 4) {
    return 'bg-rose-600/80 text-white border-rose-500 font-bold cursor-not-allowed rounded-lg';
  }
  
  // 2. Перенесено / Залишилось 1 місце (Жовтий)
  if (count === 3) {
    return 'bg-amber-400 text-slate-950 border-amber-300 font-bold rounded-lg';
  }

  // 3. Згідно з планом (Зелений - активне бронювання)
  if (count > 0 && count < 3) {
    return 'bg-emerald-500/40 text-emerald-200 border-emerald-500/60 hover:bg-emerald-500/60 rounded-lg';
  }

  // 4. 1-й тиждень місяця 1-7 число (Фіолетовий)
  if (day >= 1 && day <= 7) {
    return 'bg-purple-900/40 text-purple-200 border-purple-700/60 hover:bg-purple-800/60 rounded-lg';
  }

  // 5. Звичайний вільний день
  return 'bg-[#0B0F19] text-slate-300 border-[#1E2A45] hover:border-cyan-500/60 rounded-lg';
}