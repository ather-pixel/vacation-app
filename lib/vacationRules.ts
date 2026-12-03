export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export function calculateVacationBalances(hireDateStr: string, usedDaysCount: number) {
  const hireDate = new Date(hireDateStr);
  const now = new Date();

  let monthsWorked = (now.getFullYear() - hireDate.getFullYear()) * 12 + (now.getMonth() - hireDate.getMonth());
  if (now.getDate() < hireDate.getDate()) {
    monthsWorked = Math.max(0, monthsWorked - 1);
  }

  const accruedTotal = Math.max(0, monthsWorked * 2);
  const availableAccrued = Math.max(0, accruedTotal - usedDaysCount);
  const pendingBufferDays = 2;

  return {
    accruedDays: availableAccrued,
    pendingDays: pendingBufferDays,
    totalAvailable: availableAccrued + pendingBufferDays,
  };
}

export function checkSubmissionDeadline(targetDate: Date, submissionDate: Date = new Date()): ValidationResult {
  const targetYear = targetDate.getFullYear();
  const targetMonth = targetDate.getMonth();

  const currentYear = submissionDate.getFullYear();
  const currentMonth = submissionDate.getMonth();
  const currentDay = submissionDate.getDate();

  const isNextMonth =
    (targetYear === currentYear && targetMonth === currentMonth + 1) ||
    (targetYear === currentYear + 1 && currentMonth === 11 && targetMonth === 0);

  if (isNextMonth && currentDay > 20) {
    return {
      isValid: false,
      error: 'Бронювання на наступний місяць закрито! Заявки приймаються суворо до 20-го числа включно.',
    };
  }

  if (targetYear < currentYear || (targetYear === currentYear && targetMonth < currentMonth)) {
    return { isValid: false, error: 'Неможливо забронювати дні у минулих періодах.' };
  }

  return { isValid: true };
}

export function validateOccupancy(
  startDate: Date,
  endDate: Date,
  existingRequests: Array<{ start_date: string; end_date: string; user_id: string; status: string }>,
  currentUserId: string
): ValidationResult {
  const activeBookings = existingRequests.filter(
    (req) => req.status !== 'rejected' && req.status !== 'cancelled' && req.user_id !== currentUserId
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
        error: `На дату ${cur.toLocaleDateString('uk-UA')} ліміт у 4 співробітники вже вичерпано.`,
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
        error: 'На перший тиждень місяця (1–7 число) вже є заявка від іншого колеги. Дозволено не більше 1 співробітника.',
      };
    }
  }

  return { isValid: true };
}