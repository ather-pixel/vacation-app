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
const KYIV_TIME_ZONE = 'Europe/Kyiv';
const MS_PER_DAY = 24 * 60 * 60 * 1000;
// Опорна дата: 04.01.2027 — 1-й робочий день циклу 2/2
// (відповідно 01.01.2027 — 2-й робочий, 02–03.01.2027 — вихідні)
const SHIFT_2X2_ANCHOR_UTC = Date.UTC(2027, 0, 4);

const MONTH_NAMES = [
  'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
  'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
];

export interface KyivDateParts {
  year: number;
  month: number; // 1..12
  day: number;   // 1..31
  hour: number;  // 0..23
  minute: number;
  second: number;
}

/**
 * Повертає фазу дня у змінному графіку 2/2 (monthIndex: 0..11):
 * 0 — робочий (1-й), 1 — робочий (2-й), 2 — вихідний (1-й), 3 — вихідний (2-й).
 */
export function getShift2x2Phase(
  year: number,
  monthIndex: number,
  day: number
): 0 | 1 | 2 | 3 {
  const targetUtc = Date.UTC(year, monthIndex, day);
  const diffDays = Math.round((targetUtc - SHIFT_2X2_ANCHOR_UTC) / MS_PER_DAY);
  return (((diffDays % 4) + 4) % 4) as 0 | 1 | 2 | 3;
}

/**
 * Чи є день робочим за спільним графіком 2/2 (monthIndex: 0..11).
 */
export function isShift2x2WorkDay(
  year: number,
  monthIndex: number,
  day: number
): boolean {
  const phase = getShift2x2Phase(year, monthIndex, day);
  return phase === 0 || phase === 1;
}

/**
 * Повертає поточну дату/час у часовому поясі Europe/Kyiv незалежно від поясу сервера (Vercel UTC) чи браузера.
 */
export function getKyivDateParts(now: Date = new Date()): KyivDateParts {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: KYIV_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  const parts = formatter.formatToParts(now);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value || 0);

  const rawHour = pick('hour');
  return {
    year: pick('year'),
    month: pick('month'),
    day: pick('day'),
    hour: rawHour === 24 ? 0 : rawHour,
    minute: pick('minute'),
    second: pick('second'),
  };
}

/**
 * Поточна дата в Києві у форматі YYYY-MM-DD.
 */
export function getKyivTodayStr(now: Date = new Date()): string {
  const p = getKyivDateParts(now);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

export function isValidFullDateString(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (y < 1950 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return (
    dt.getFullYear() === y &&
    dt.getMonth() === m - 1 &&
    dt.getDate() === d
  );
}

export function formatUkDate(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const [y, m, d] = parts;
    if (y.length === 4 && !Number.isNaN(Number(y)) && !Number.isNaN(Number(m)) && !Number.isNaN(Number(d))) {
      return `${d.padStart(2, '0')}.${m.padStart(2, '0')}.${y}`;
    }
  }
  return dateStr;
}

function formatDateObjUk(date: Date): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}.${m}.${y}`;
}

export function validatePasswordClient(password: string): { valid: boolean; error?: string } {
  if (password.length < 8) {
    return {
      valid: false,
      error: 'Пароль має містити щонайменше 8 символів (літери та цифри).',
    };
  }
  if (password.length > 128) {
    return {
      valid: false,
      error: 'Пароль занадто довгий (максимум 128 символів).',
    };
  }
  const hasLetter = /[a-zA-Zа-яА-ЯіІїЇєЄґҐ]/.test(password);
  const hasDigit = /\d/.test(password);
  if (!hasLetter || !hasDigit) {
    return {
      valid: false,
      error: 'Пароль має містити і літери, і цифри.',
    };
  }
  return { valid: true };
}

export function parsePureDate(dateStr: string): number {
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).getTime();
  }
  return new Date(dateStr).getTime();
}

function parsePureDateUTC(dateStr: string): number {
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }
  const d = new Date(dateStr);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Безпечний підрахунок кількості календарних днів включно (не залежить від переходу на літній/зимовий час).
 */
export function getDaysBetweenInclusive(startStr: string, endStr: string): number {
  const startUtc = parsePureDateUTC(startStr);
  const endUtc = parsePureDateUTC(endStr);
  if (Number.isNaN(startUtc) || Number.isNaN(endUtc) || endUtc < startUtc) return 0;
  return Math.round((endUtc - startUtc) / MS_PER_DAY) + 1;
}

/**
 * Перевіряє, чи потрапляє хоча б один день діапазону на січень (включно з переходами через рік).
 */
export function hasJanuaryOverlap(startDateStr: string, endDateStr: string): boolean {
  const startUtc = parsePureDateUTC(startDateStr);
  const endUtc = parsePureDateUTC(endDateStr);
  if (Number.isNaN(startUtc) || Number.isNaN(endUtc) || endUtc < startUtc) return false;

  const cur = new Date(startUtc);
  while (cur.getTime() <= endUtc) {
    if (cur.getUTCMonth() === 0) return true;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return false;
}

/**
 * Перевіряє, чи заблокований місяць (targetMonth: 1..12) для бронювання або скасування (за часом Europe/Kyiv):
 * 1. Січень (1) заблокований завжди.
 * 2. Будь-який інший місяць блокується після 20-го числа ПОПЕРЕДНЬОГО місяця (з 21-го числа 00:00:00 за Києвом).
 *    Наприклад, для лютого (targetMonth = 2) дедлайн — 20.01 о 23:59:59 Europe/Kyiv; 21.01 вже заблоковано.
 */
export function isMonthLocked(targetYear: number, targetMonth: number, now: Date = new Date()): boolean {
  if (targetMonth === 1) {
    return true;
  }
  const deadlineYear = targetYear;
  const deadlineMonth = targetMonth - 1; // 1..11 (оскільки targetMonth 2..12)
  const kyiv = getKyivDateParts(now);

  const kyivNowAsUtc = Date.UTC(
    kyiv.year,
    kyiv.month - 1,
    kyiv.day,
    kyiv.hour,
    kyiv.minute,
    kyiv.second
  );
  const deadlineAsUtc = Date.UTC(deadlineYear, deadlineMonth - 1, 20, 23, 59, 59);
  return kyivNowAsUtc > deadlineAsUtc;
}

/**
 * Перевіряє, чи заблокована конкретна заявка для скасування/зміни
 * (якщо хоча б один день відпустки припадає на заблокований місяць).
 */
export function isRequestLocked(startDateStr: string, endDateStr?: string, now: Date = new Date()): boolean {
  const startMs = parsePureDate(startDateStr);
  const endTime = parsePureDate(endDateStr || startDateStr);
  if (Number.isNaN(startMs) || Number.isNaN(endTime)) return false;

  const cur = new Date(startMs);
  const limit = endTime >= startMs ? endTime : startMs;

  while (cur.getTime() <= limit) {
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
 * Перевірка лімітів днів, дедлайнів (Europe/Kyiv) та зайнятості слотів.
 */
export function validateOccupancy(
  startDate: Date,
  endDate: Date,
  existingRequests: VacationRequest[],
  currentUserId: string,
  hireDateStr?: string,
  now: Date = new Date()
) {
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return {
      isValid: false,
      error: 'Некоректна дата відпустки.',
    };
  }

  const reqStartTime = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()).getTime();
  const reqEndTime = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()).getTime();

  if (reqEndTime < reqStartTime) {
    return {
      isValid: false,
      error: 'Дата завершення не може бути раніше дати початку.',
    };
  }

  if (startDate.getFullYear() !== endDate.getFullYear()) {
    return {
      isValid: false,
      error: 'Період відпустки має бути в межах одного календарного року. Оформіть різні роки окремими заявками.',
    };
  }

  const selectedYear = startDate.getFullYear();
  const normalizedUserId = currentUserId.trim().toLowerCase();

  // 0. Перевірка блокування січня та дедлайну 20-го числа попереднього місяця (Europe/Kyiv)
  const lockCheckCur = new Date(reqStartTime);
  while (lockCheckCur.getTime() <= reqEndTime) {
    const m = lockCheckCur.getMonth() + 1;
    if (m === 1) {
      return {
        isValid: false,
        error: 'Бронювання відпустки на січень заблоковано!',
      };
    }
    if (isMonthLocked(lockCheckCur.getFullYear(), m, now)) {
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
        error: `Початок відпустки можливий лише після 6 повністю відпрацьованих місяців (з ${formatDateObjUk(eligibilityDate)}).`,
      };
    }
  }

  // 2. Перевірка персонального перекриття дат
  const myOverlap = existingRequests.some((r) => {
    if (r.status === 'rejected') return false;
    if (r.user_id.trim().toLowerCase() !== normalizedUserId) return false;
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
      (r) => r.status !== 'rejected' && r.user_id.trim().toLowerCase() === normalizedUserId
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
          error: `На дату ${formatDateObjUk(cur)} (1–7 число місяця) вже є бронювання. Ліміт — 1 людина!`,
        };
      }
    } else {
      if (peopleOnDay.length >= 2) {
        return {
          isValid: false,
          error: `На дату ${formatDateObjUk(cur)} (8–31 число місяця) вже є 2 людини у відпустці. Ліміт вичерпано!`,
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
  isInRange: boolean,
  now: Date = new Date()
) {
  const year = date.getFullYear();
  const month = date.getMonth();

  if (isMonthLocked(year, month + 1, now)) {
    return 'bg-[#0b0f19]/50 text-slate-600 border-[#20293d]/40 cursor-not-allowed';
  }

  if (isSelected) {
    return 'bg-[#cfb077] text-[#1b1416] border-[#e6cf9f] font-bold shadow-sm shadow-[#cfb077]/25 rounded-lg scale-105 z-10';
  }

  if (isInRange) {
    return 'bg-[#cfb077]/30 text-[#f5ead4] border-[#cfb077]/55 font-semibold rounded-lg';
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
    return 'bg-[#9e3f5b]/35 text-[#f0b4c2] border-[#c85a7f]/45 font-semibold rounded-lg';
  }

  if (!isFirstWeek && count >= 2) {
    return 'bg-[#9e3f5b]/35 text-[#f0b4c2] border-[#c85a7f]/45 font-semibold rounded-lg';
  }

  if (!isFirstWeek && count === 1) {
    return 'bg-teal-500/20 text-[#9ad5c8] border-teal-400/35 font-semibold rounded-lg';
  }

  if (isFirstWeek && count === 0) {
    return 'bg-purple-500/15 text-purple-200 border-purple-400/35 hover:bg-purple-500/25 rounded-lg';
  }

  return 'bg-[#141a2a]/80 text-slate-300 border-[#2b344b] hover:border-[#c97874]/60 rounded-lg';
}