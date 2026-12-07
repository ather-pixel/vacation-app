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

export function parsePureDate(dateStr: string): number {
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).getTime();
  }
  return new Date(dateStr).getTime();
}

export function isMonthLocked(targetYear: number, targetMonth: number, now: Date = new Date()): boolean {
  const deadline = new Date(targetYear, targetMonth - 1, 20, 23, 59, 59);
  return now > deadline;
}

/**
 * Обчислює дату, з якої можна РОЗПОЧАТИ відпустку (після 6 повністю відпрацьованих місяців)
 */
export function getVacationEligibilityDate(hireDateStr: string): Date {
  const [y, m, d] = hireDateStr.split('-').map(Number);

  if (d === 1) {
    // З 1-го числа: 6 повних місяців (наприклад, 01.01 -> з 01.07)
    return new Date(y, m - 1 + 6, 1);
  } else {
    // З 2-го по 31-ше число: першим повним місяцем є наступний (наприклад, 11.05 -> з 01.12)
    return new Date(y, m - 1 + 7, 1);
  }
}

export function calculateVacationBalances(
  hireDateStr: string,
  selectedYear: number,
  userRequests: VacationRequest[] = []
) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const [hYear, hMonth, hDay] = hireDateStr.split('-').map(Number);

  let baseActualDays = 0;
  let baseAdvanceDays = 2;

  if (selectedYear < currentYear) {
    baseActualDays = 0;
    baseAdvanceDays = 0;
  } else {
    if (selectedYear === hYear) {
      // Якщо 1-ше число -> нараховуємо +2 за місяць найму (12 - hMonth + 1)
      // Якщо 2..31 число -> не нараховуємо за місяць найму (12 - hMonth)
      const monthsWorkedWithAccrual = hDay === 1 ? (12 - hMonth + 1) : Math.max(0, 12 - hMonth);
      baseActualDays = monthsWorkedWithAccrual * 2;
    } else if (selectedYear > hYear) {
      baseActualDays = 24;
    } else {
      baseActualDays = 0;
    }
  }

  const usedDays = userRequests
    .filter((r) => r.status !== 'rejected' && new Date(parsePureDate(r.start_date)).getFullYear() === selectedYear)
    .reduce((sum, r) => sum + r.days_count, 0);

  const remainingActual = Math.max(0, baseActualDays - usedDays);
  const overflow = Math.max(0, usedDays - baseActualDays);
  const remainingAdvance = Math.max(0, baseAdvanceDays - overflow);
  const totalAvailable = remainingActual + remainingAdvance;

  const eligibilityDate = getVacationEligibilityDate(hireDateStr);

  return {
    actualDays: remainingActual,
    advanceDays: remainingAdvance,
    totalAvailable,
    usedDays,
    maxCap: MAX_CAP,
    eligibilityDate,
  };
}

export function validateOccupancy(
  startDate: Date,
  endDate: Date,
  existingRequests: VacationRequest[],
  currentUserId: string,
  hireDateStr?: string
) {
  // Перевірка 6 повністю відпрацьованих місяців
  if (hireDateStr) {
    const eligibilityDate = getVacationEligibilityDate(hireDateStr);
    const startCompare = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    
    if (startCompare < eligibilityDate) {
      return {
        isValid: false,
        error: `Початок відпустки можливий лише після 6 повністю відпрацьованих місяців (з ${eligibilityDate.toLocaleDateString('uk-UA')}).`,
      };
    }
  }

  const activeBookings = existingRequests.filter(
    (r) => r.status !== 'rejected' && r.user_id !== currentUserId
  );

  const cur = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const endTimestamp = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()).getTime();
  let touchesFirstWeek = false;

  while (cur.getTime() <= endTimestamp) {
    const day = cur.getDate();
    const curTime = cur.getTime();

    if (day >= 1 && day <= 7) {
      touchesFirstWeek = true;
    }

    const peopleOnDay = activeBookings.filter((req) => {
      const rStart = parsePureDate(req.start_date);
      const rEnd = parsePureDate(req.end_date);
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
      const rStart = new Date(parsePureDate(req.start_date));
      const rEnd = new Date(parsePureDate(req.end_date));
      return (
        rStart.getFullYear() === startDate.getFullYear() &&
        rStart.getMonth() === startDate.getMonth() &&
        ((rStart.getDate() >= 1 && rStart.getDate() <= 7) || (rEnd.getDate() >= 1 && rEnd.getDate() <= 7))
      );
    });

    if (hasFirstWeekBooking) {
      return {
        isValid: false,
        error: 'На перший тиждень місяця (1–7 число) вже є бронювання від іншого співробітника. Ліміт — 1 людина!',
      };
    }
  }

  return { isValid: true, isFirstWeek: touchesFirstWeek };
}

export function getDayStatusColor(
  date: Date,
  requests: VacationRequest[],
  isSelected: boolean,
  isInRange: boolean
) {
  const year = date.getFullYear();
  const month = date.getMonth();

  if (isMonthLocked(year, month + 1)) {
    return 'bg-[#0B0F19]/70 text-slate-600 border-[#1E2A45]/30 cursor-not-allowed';
  }

  if (isSelected || isInRange) {
    return 'bg-amber-400 text-slate-950 border-amber-300 font-black shadow-md shadow-amber-400/30 rounded-lg scale-105 z-10';
  }

  const day = date.getDate();
  const time = new Date(year, month, day).getTime();
  const activeBookings = requests.filter((r) => r.status !== 'rejected');

  const count = activeBookings.filter((req) => {
    const rStart = parsePureDate(req.start_date);
    const rEnd = parsePureDate(req.end_date);
    return time >= rStart && time <= rEnd;
  }).length;

  const isFirstWeek = day >= 1 && day <= 7;

  if (isFirstWeek && count >= 1) {
    return 'bg-rose-600/90 text-white border-rose-500 font-bold rounded-lg shadow-sm';
  }

  if (!isFirstWeek && count >= 4) {
    return 'bg-rose-600/90 text-white border-rose-500 font-bold rounded-lg shadow-sm';
  }

  if (!isFirstWeek && count === 3) {
    return 'bg-amber-500 text-slate-950 border-amber-400 font-bold rounded-lg shadow-sm';
  }

  if (!isFirstWeek && count > 0 && count < 3) {
    return 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold rounded-lg shadow-sm';
  }

  if (isFirstWeek && count === 0) {
    return 'bg-purple-900/40 text-purple-200 border-purple-700/60 hover:bg-purple-800/60 rounded-lg';
  }

  return 'bg-[#0B0F19] text-slate-300 border-[#1E2A45] hover:border-cyan-500/60 rounded-lg';
}