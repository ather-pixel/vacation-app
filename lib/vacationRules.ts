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
  uses_advance: boolean;
  lead_comment?: string;
}

const MAX_CAP = 24;

export function isMonthLocked(targetYear: number, targetMonth: number, now: Date = new Date()): boolean {
  const deadline = new Date(targetYear, targetMonth - 1, 20, 23, 59, 59);
  return now > deadline;
}

export function calculateVacationBalances(
  hireDateStr: string,
  selectedYear: number,
  userRequests: VacationRequest[] = []
) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  let baseActualDays = 0;
  let baseAdvanceDays = 0;

  if (selectedYear < currentYear) {
    baseActualDays = 0;
    baseAdvanceDays = 0;
  } else if (selectedYear === currentYear) {
    baseActualDays = currentMonth * 2;
    baseAdvanceDays = 2;
  } else {
    baseActualDays = 22;
    baseAdvanceDays = 2;
  }

  const usedDays = userRequests
    .filter((r) => r.status !== 'rejected' && new Date(r.start_date).getFullYear() === selectedYear)
    .reduce((sum, r) => sum + r.days_count, 0);

  const remainingActual = Math.max(0, baseActualDays - usedDays);
  const overflow = Math.max(0, usedDays - baseActualDays);
  const remainingAdvance = Math.max(0, baseAdvanceDays - overflow);
  const totalAvailable = remainingActual + remainingAdvance;

  return {
    actualDays: remainingActual,
    advanceDays: remainingAdvance,
    totalAvailable,
    usedDays,
    maxCap: MAX_CAP,
  };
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
 * Оновлено пріоритет:
 * Спочатку перевіряємо наявність БРОНЮВАННЯ на дату, а вже потім — тимчасове виділення у формі.
 * Це гарантує, що перша дата заброньованого періоду одразу стає зеленою (або відповідною за заповненістю).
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
    return 'bg-[#0B0F19]/70 text-slate-600 border-[#1E2A45]/30 cursor-not-allowed';
  }

  const day = date.getDate();
  const time = date.getTime();
  const activeBookings = requests.filter((r) => r.status !== 'rejected');

  const count = activeBookings.filter((req) => {
    const rStart = new Date(req.start_date).getTime();
    const rEnd = new Date(req.end_date).getTime();
    return time >= rStart && time <= rEnd;
  }).length;

  // 1. Якщо дата заповнена повністю (4/4)
  if (count >= 4) {
    return 'bg-rose-600/80 text-white border-rose-500 font-bold cursor-not-allowed rounded-lg';
  }

  // 2. Якщо залишилося 1 місце (3/4)
  if (count === 3) {
    return 'bg-amber-500/80 text-slate-950 border-amber-400 font-bold rounded-lg';
  }

  // 3. Якщо дату вже підтверджено/заброньовано (1-2 людини) — ВОНА ЗАВЖДИ ЗЕЛЕНА (включаючи першу дату періоду)
  if (count > 0 && count < 3) {
    return 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold rounded-lg shadow-sm';
  }

  // 4. Тимчасове виділення вибору у формі (поточний вибір юзера)
  if (isSelected || isInRange) {
    return 'bg-amber-400 text-slate-950 border-amber-300 font-black shadow-md shadow-amber-400/30 rounded-lg scale-105 z-10';
  }

  // 5. Перший тиждень місяця (якщо ще вільний)
  if (day >= 1 && day <= 7) {
    return 'bg-purple-900/40 text-purple-200 border-purple-700/60 hover:bg-purple-800/60 rounded-lg';
  }

  // 6. Звичайний вільний день
  return 'bg-[#0B0F19] text-slate-300 border-[#1E2A45] hover:border-cyan-500/60 rounded-lg';
}