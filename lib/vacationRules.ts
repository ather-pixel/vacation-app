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
  is_second_person?: boolean;
  uses_advance?: boolean;
  lead_comment?: string;
  locked_by_lead?: boolean;
}

const MAX_CAP = 24;

const MONTH_NAMES = [
  'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
  'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
];

export function parsePureDate(dateStr: string): number {
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).getTime();
  }
  return new Date(dateStr).getTime();
}

/**
 * Перевіряє, чи заблокований місяць (targetMonth: 1..12) для бронювання або скасування:
 * 1. Січень (1) заблокований завжди.
 * 2. Будь-який інший місяць блокується після 20-го числа ПОПЕРЕДНЬОГО місяця (з 21-го числа).
 *    Наприклад, для лютого (targetMonth = 2) дедлайн — 20.01 о 23:59:59; 21.01 вже заблоковано.
 */
export function isMonthLocked(targetYear: number, targetMonth: number, now: Date = new Date()): boolean {
  if (targetMonth === 1) {
    return true;
  }
  const deadline = new Date(targetYear, targetMonth - 2, 20, 23, 59, 59);
  return now > deadline;
}

/**
 * Перевіряє, чи заблокована конкретна заявка для скасування/зміни
 * (якщо хоча б один день відпустки припадає на заблокований місяць).
 */
export function isRequestLocked(startDateStr: string, endDateStr?: string, now: Date = new Date()): boolean {
  const cur = new Date(parsePureDate(startDateStr));
  const endTime = parsePureDate(endDateStr || startDateStr);

  while (cur.getTime() <= endTime) {
    if (isMonthLocked(cur.getFullYear(), cur.getMonth() + 1, now)) {
      return true;
    }
    cur.setDate(cur.getDate() + 1);
  }

  return false;
}

/**
 * Дата, з якої можна розпочати відпустку (після 6 повністю відпрацьованих місяців).
 */
export function getVacationEligibilityDate(hireDateStr: string): Date {
  const [y, m, d] = hireDateStr.split('-').map(Number);

  if (d === 1) {
    return new Date(y, m - 1 + 6, 1);
  } else {
    return new Date(y, m - 1 + 7, 1);
  }
}

/**
 * Накопичений ліміт днів відпустки до кінця вказаного місяця (targetMonth: 1..12) у selectedYear.
 * 1 міс. = 2 дн., 2 міс. = 4 дн., ..., 12 міс. = 24 дн. (з урахуванням дати найму).
 */
export function getCumulativeCapForMonth(
  hireDateStr: string,
  selectedYear: number,
  targetMonth: number
): number {
  const [hYear, hMonth, hDay] = hireDateStr.split('-').map(Number);

  if (selectedYear < hYear) return 0;

  let eligibleMonths = 0;
  if (selectedYear > hYear) {
    eligibleMonths = targetMonth;
  } else {
    const firstAccrualMonth = hDay === 1 ? hMonth : hMonth + 1;
    eligibleMonths = Math.max(0, targetMonth - firstAccrualMonth + 1);
  }

  return Math.min(MAX_CAP, eligibleMonths * 2);
}

/**
 * Підраховує кількість заброньованих днів у кожному місяці (1..12) для selectedYear.
 */
function getMonthlyBookedCounts(requests: VacationRequest[], selectedYear: number): number[] {
  const counts = Array(13).fill(0);

  for (const req of requests) {
    if (req.status === 'rejected') continue;
    const cur = new Date(parsePureDate(req.start_date));
    const endTime = parsePureDate(req.end_date);

    while (cur.getTime() <= endTime) {
      if (cur.getFullYear() === selectedYear) {
        counts[cur.getMonth() + 1] += 1;
      }
      cur.setDate(cur.getDate() + 1);
    }
  }

  return counts;
}

/**
 * Розрахунок річного балансу та доступних днів для конкретного місяця.
 */
export function calculateVacationBalances(
  hireDateStr: string,
  selectedYear: number,
  userRequests: VacationRequest[] = []
) {
  const annualCap = getCumulativeCapForMonth(hireDateStr, selectedYear, 12);
  const monthlyUsed = getMonthlyBookedCounts(userRequests, selectedYear);

  let usedDays = 0;
  for (let m = 1; m <= 12; m++) {
    usedDays += monthlyUsed[m];
  }

  const remainingAnnual = Math.max(0, annualCap - usedDays);
  const eligibilityDate = getVacationEligibilityDate(hireDateStr);

  const getAvailableForMonth = (targetMonth: number) => {
    const monthCap = getCumulativeCapForMonth(hireDateStr, selectedYear, targetMonth);
    let usedUpToMonth = 0;
    for (let m = 1; m <= targetMonth; m++) {
      usedUpToMonth += monthlyUsed[m];
    }
    const availableByMonth = Math.max(0, monthCap - usedUpToMonth);
    return {
      monthCap,
      usedUpToMonth,
      available: Math.min(remainingAnnual, availableByMonth),
    };
  };

  return {
    remainingAnnual,
    annualCap,
    usedDays,
    maxCap: MAX_CAP,
    eligibilityDate,
    getAvailableForMonth,
  };
}

/**
 * Перевірка лімітів днів, дедлайнів та зайнятості слотів.
 */
export function validateOccupancy(
  startDate: Date,
  endDate: Date,
  existingRequests: VacationRequest[],
  currentUserId: string,
  hireDateStr?: string
) {
  if (startDate.getFullYear() !== endDate.getFullYear()) {
    return {
      isValid: false,
      error: 'Період відпустки має бути в межах одного календарного року. Оформіть різні роки окремими заявками.',
    };
  }

  const selectedYear = startDate.getFullYear();
  const reqStartTime = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()).getTime();
  const reqEndTime = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()).getTime();

  // 0. Перевірка блокування січня та дедлайну 20-го числа попереднього місяця
  const lockCheckCur = new Date(reqStartTime);
  while (lockCheckCur.getTime() <= reqEndTime) {
    const m = lockCheckCur.getMonth() + 1;
    if (m === 1) {
      return {
        isValid: false,
        error: 'Бронювання відпустки на січень заблоковано!',
      };
    }
    if (isMonthLocked(lockCheckCur.getFullYear(), m)) {
      return {
        isValid: false,
        error: `Бронювання на місяць "${MONTH_NAMES[m - 1]}" закрито (дедлайн — 20 число попереднього місяця)!`,
      };
    }
    lockCheckCur.setDate(lockCheckCur.getDate() + 1);
  }

  // 1. Перевірка 6 повністю відпрацьованих місяців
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

  // 2. Перевірка персонального перекриття дат
  const myOverlap = existingRequests.some((r) => {
    if (r.status === 'rejected') return false;
    if (r.user_id.toLowerCase() !== currentUserId.toLowerCase()) return false;
    const rStart = parsePureDate(r.start_date);
    const rEnd = parsePureDate(r.end_date);
    return Math.max(rStart, reqStartTime) <= Math.min(rEnd, reqEndTime);
  });

  if (myOverlap) {
    return {
      isValid: false,
      error: 'Ви вже маєте подану або погоджену відпустку на ці дати (або їх частину)!',
    };
  }

  // 3. Перевірка накопичувального ліміту днів по місяцях (2 дн./міс., макс. 24 дн./рік)
  if (hireDateStr) {
    const myYearRequests = existingRequests.filter(
      (r) => r.status !== 'rejected' && r.user_id.toLowerCase() === currentUserId.toLowerCase()
    );
    const existingMonthly = getMonthlyBookedCounts(myYearRequests, selectedYear);

    const newMonthly = Array(13).fill(0);
    const tempCur = new Date(reqStartTime);
    while (tempCur.getTime() <= reqEndTime) {
      newMonthly[tempCur.getMonth() + 1] += 1;
      tempCur.setDate(tempCur.getDate() + 1);
    }

    let cumExisting = 0;
    let cumTotal = 0;
    for (let m = 1; m <= 12; m++) {
      cumExisting += existingMonthly[m];
      cumTotal += existingMonthly[m] + newMonthly[m];
      const capForMonth = getCumulativeCapForMonth(hireDateStr, selectedYear, m);

      if (cumTotal > capForMonth) {
        const availableForMonth = Math.max(0, capForMonth - cumExisting);
        return {
          isValid: false,
          error: `Перевищено ліміт для місяця "${MONTH_NAMES[m - 1]}"! Максимально доступно до цього місяця: ${capForMonth} дн., вже використано: ${cumExisting} дн., доступний залишок: ${availableForMonth} дн.`,
        };
      }
    }
  }

  // 4. Перевірка зайнятості слотів:
  // 1–7 число: максимум 1 людина
  // 8–31 число: 1 людина вільно, 2-га людина під апрув Тімліда, 3+ заблоковано
  const activeBookings = existingRequests.filter((r) => r.status !== 'rejected');
  const cur = new Date(reqStartTime);

  let touchesFirstWeek = false;
  let isSecondPerson = false;

  while (cur.getTime() <= reqEndTime) {
    const day = cur.getDate();
    const curTime = cur.getTime();

    const peopleOnDay = activeBookings.filter((req) => {
      const rStart = parsePureDate(req.start_date);
      const rEnd = parsePureDate(req.end_date);
      return curTime >= rStart && curTime <= rEnd;
    });

    if (day >= 1 && day <= 7) {
      touchesFirstWeek = true;
      if (peopleOnDay.length >= 1) {
        return {
          isValid: false,
          error: `На дату ${cur.toLocaleDateString('uk-UA')} (1–7 число місяця) вже є бронювання. Ліміт — 1 людина!`,
        };
      }
    } else {
      if (peopleOnDay.length >= 2) {
        return {
          isValid: false,
          error: `На дату ${cur.toLocaleDateString('uk-UA')} (8–31 число місяця) вже є 2 людини у відпустці. Ліміт вичерпано!`,
        };
      }
      if (peopleOnDay.length === 1) {
        isSecondPerson = true;
      }
    }

    cur.setDate(cur.getDate() + 1);
  }

  return {
    isValid: true,
    isFirstWeek: touchesFirstWeek,
    isSecondPerson,
  };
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

  if (!isFirstWeek && count >= 2) {
    return 'bg-rose-600/90 text-white border-rose-500 font-bold rounded-lg shadow-sm';
  }

  if (!isFirstWeek && count === 1) {
    return 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold rounded-lg shadow-sm';
  }

  if (isFirstWeek && count === 0) {
    return 'bg-purple-900/40 text-purple-200 border-purple-700/60 hover:bg-purple-800/60 rounded-lg';
  }

  return 'bg-[#0B0F19] text-slate-300 border-[#1E2A45] hover:border-cyan-500/60 rounded-lg';
}