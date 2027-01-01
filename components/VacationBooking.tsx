'use client';

import React, { useMemo, useState } from 'react';
import {
  calculateVacationBalances,
  validateOccupancy,
  getDayStatusColor,
  isMonthLocked,
  isRequestLocked,
  isShift2x2WorkDay,
  getKyivDateParts,
  getKyivTodayStr,
  VacationRequest,
} from '../lib/vacationRules';
import { useActiveSeason, type SeasonQuarter } from '../lib/seasonTheme';
import { SeasonCardOverlay } from './SeasonCardOverlay';
import { useFeedback } from './FeedbackProvider';

interface VacationBookingProps {
  user: { email: string; fullName: string; hireDate: string };
  requests: VacationRequest[];
  onAddRequest: (
    req: Omit<VacationRequest, 'id' | 'status'>
  ) => void | boolean | Promise<boolean | void>;
  onCancelRequest: (id: string) => void | boolean | Promise<boolean | void>;
  season?: SeasonQuarter | null;
}

const SEASON_RIGHT_ACCENT: Record<SeasonQuarter, string> = {
  q1: 'text-[#c7dff5]',
  q2: 'text-[#f0c0ce]',
  q3: 'text-[#b5dce1]',
  q4: 'text-[#eac4ab]',
};

const MONTHS = [
  'Січень',
  'Лютий',
  'Березень',
  'Квітень',
  'Травень',
  'Червень',
  'Липень',
  'Серпень',
  'Вересень',
  'Жовтень',
  'Листопад',
  'Грудень',
];

function parseLocalDate(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (
    dt.getFullYear() !== y ||
    dt.getMonth() !== m - 1 ||
    dt.getDate() !== d
  ) {
    return null;
  }
  return dt;
}

function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatUkDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return dt ? dt.toLocaleDateString('uk-UA') : dateStr;
}

function diffCalendarDaysInclusive(start: Date, end: Date): number {
  const utcStart = Date.UTC(
    start.getFullYear(),
    start.getMonth(),
    start.getDate()
  );
  const utcEnd = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((utcEnd - utcStart) / 86400000) + 1;
}

function rangeIncludesJanuary(start: Date, end: Date): boolean {
  const cursor = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate()
  );
  const endTime = new Date(
    end.getFullYear(),
    end.getMonth(),
    end.getDate()
  ).getTime();
  let guard = 0;
  while (cursor.getTime() <= endTime && guard < 400) {
    if (cursor.getMonth() === 0) return true;
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }
  return false;
}

function LockIcon({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="5" y="10.5" width="14" height="10" rx="2.2" />
      <path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7" />
    </svg>
  );
}

function CalendarMiniIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
    </svg>
  );
}

export default function VacationBooking({
  user,
  requests,
  onAddRequest,
  onCancelRequest,
  season,
}: VacationBookingProps) {
  const { toast, confirm } = useFeedback();
  const contextSeason = useActiveSeason();
  const activeSeason: SeasonQuarter | null =
    season !== undefined ? season : contextSeason;
  const rightAccentText = activeSeason
    ? SEASON_RIGHT_ACCENT[activeSeason]
    : 'text-[#c7dff5]';

  const availableYears = useMemo(() => {
    const kyiv = getKyivDateParts();
    const baseYear = kyiv.month === 12 ? kyiv.year + 1 : kyiv.year;
    return [baseYear, baseYear + 1, baseYear + 2];
  }, []);

  const [selectedYear, setSelectedYear] = useState<number>(availableYears[0]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [isRequestsExpanded, setIsRequestsExpanded] = useState(false);

  const normalizedUserEmail = user.email.trim().toLowerCase();

  const myRequests = useMemo(
    () =>
      requests.filter(
        (r) => (r.user_id || '').trim().toLowerCase() === normalizedUserEmail
      ),
    [requests, normalizedUserEmail]
  );

  const balances = useMemo(
    () => calculateVacationBalances(user.hireDate, selectedYear, myRequests),
    [user.hireDate, selectedYear, myRequests]
  );

  const todayStr = getKyivTodayStr();

  // Кешуємо лише ВЛАСНІ минулі відпустки для закреслення в календарі
  const pastVacationDates = useMemo(() => {
    const set = new Set<string>();
    for (const r of myRequests) {
      if (r.status === 'rejected') continue;
      if (r.start_date >= todayStr) continue;
      const start = parseLocalDate(r.start_date);
      const end = parseLocalDate(r.end_date);
      if (!start || !end || end < start) continue;
      const cursor = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate()
      );
      const limit = end.getTime();
      let guard = 0;
      while (cursor.getTime() <= limit && guard < 400) {
        const key = formatDateKey(cursor);
        if (key >= todayStr) break;
        set.add(key);
        cursor.setDate(cursor.getDate() + 1);
        guard += 1;
      }
    }
    return set;
  }, [myRequests, todayStr]);

  // Кешуємо кількість активних бронювань по днях вибраного року (у UTC без DST-зсувів)
  const activeBookingCounts = useMemo(() => {
    const counts = new Map<string, number>();
    const yearStartUtc = Date.UTC(selectedYear, 0, 1);
    const yearEndUtc = Date.UTC(selectedYear, 11, 31);

    for (const r of requests) {
      if (r.status === 'rejected') continue;
      const rStart = parseLocalDate(r.start_date);
      const rEnd = parseLocalDate(r.end_date);
      if (!rStart || !rEnd || rEnd < rStart) continue;

      const startUtc = Math.max(
        Date.UTC(rStart.getFullYear(), rStart.getMonth(), rStart.getDate()),
        yearStartUtc
      );
      const endUtc = Math.min(
        Date.UTC(rEnd.getFullYear(), rEnd.getMonth(), rEnd.getDate()),
        yearEndUtc
      );
      if (startUtc > endUtc) continue;

      const cursor = new Date(startUtc);
      let guard = 0;
      while (cursor.getTime() <= endUtc && guard < 400) {
        const key = `${cursor.getUTCFullYear()}-${String(
          cursor.getUTCMonth() + 1
        ).padStart(2, '0')}-${String(cursor.getUTCDate()).padStart(2, '0')}`;
        counts.set(key, (counts.get(key) || 0) + 1);
        cursor.setUTCDate(cursor.getUTCDate() + 1);
        guard += 1;
      }
    }

    return counts;
  }, [requests, selectedYear]);

  const handleDateClick = (dateStr: string, isLocked: boolean) => {
    const [, m] = dateStr.split('-').map(Number);

    if (m === 1) {
      setErrorMessage('Бронювання відпустки на січень заблоковано!');
      setSuccessMessage(null);
      return;
    }

    if (isLocked) {
      setErrorMessage(
        'Заявки на цей місяць заблоковано (дедлайн — 20 число попереднього місяця)!'
      );
      setSuccessMessage(null);
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);

    if (!startDate || (startDate && endDate)) {
      setStartDate(dateStr);
      setEndDate('');
    } else if (dateStr < startDate) {
      setStartDate(dateStr);
      setEndDate('');
    } else {
      setEndDate(dateStr);
    }
  };

  let daysRequested = 0;
  let selectedMonthInfo: {
    monthName: string;
    year: number;
    monthCap: number;
    usedUpToMonth: number;
    available: number;
  } | null = null;

  const parsedStart = startDate ? parseLocalDate(startDate) : null;
  const actualEndStr = endDate || startDate;
  const parsedEnd = actualEndStr ? parseLocalDate(actualEndStr) : null;

  if (parsedStart && parsedEnd && parsedEnd >= parsedStart) {
    daysRequested = diffCalendarDaysInclusive(parsedStart, parsedEnd);
  }

  if (parsedStart) {
    const sY = parsedStart.getFullYear();
    const sM = parsedStart.getMonth() + 1;
    const monthBalances =
      sY === selectedYear
        ? balances
        : calculateVacationBalances(user.hireDate, sY, myRequests);
    const info = monthBalances.getAvailableForMonth(sM);
    selectedMonthInfo = {
      monthName: MONTHS[sM - 1],
      year: sY,
      ...info,
    };
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    if (!startDate) {
      setErrorMessage('Оберіть дату початку відпустки.');
      return;
    }

    const start = parseLocalDate(startDate);
    const end = parseLocalDate(endDate || startDate);
    const normalizedEndStr = endDate || startDate;

    if (!start || !end) {
      setErrorMessage('Некоректний формат дати.');
      return;
    }

    if (end < start) {
      setErrorMessage('Дата завершення не може бути раніше дати початку.');
      return;
    }

    if (start.getFullYear() !== end.getFullYear()) {
      setErrorMessage(
        'Роки незалежні: заявка має бути в межах одного календарного року. Оформіть періоди різних років окремими заявками.'
      );
      return;
    }

    if (rangeIncludesJanuary(start, end)) {
      setErrorMessage('Бронювання відпустки на січень заблоковано!');
      return;
    }

    if (isRequestLocked(startDate, normalizedEndStr)) {
      setErrorMessage(
        'Заявки на цей місяць заблоковано (дедлайн — 20 число попереднього місяця)!'
      );
      return;
    }

    const totalDays = diffCalendarDaysInclusive(start, end);
    const requestYear = start.getFullYear();
    const yearBalance =
      requestYear === selectedYear
        ? balances
        : calculateVacationBalances(user.hireDate, requestYear, myRequests);
    if (totalDays > yearBalance.remainingAnnual) {
      setErrorMessage(
        `Перевищено річний баланс за ${requestYear} рік! Запитано: ${totalDays} дн., залишок на рік: ${yearBalance.remainingAnnual} дн.`
      );
      return;
    }

    const occupancyCheck = validateOccupancy(
      start,
      end,
      requests,
      user.email,
      user.hireDate
    );
    if (!occupancyCheck.isValid) {
      setErrorMessage(occupancyCheck.error || 'Дата недоступна.');
      return;
    }

    const requiresApproval = Boolean(
      occupancyCheck.isFirstWeek || occupancyCheck.isSecondPerson
    );

    setIsSubmitting(true);
    try {
      const result = await onAddRequest({
        user_id: user.email,
        user_email: user.email,
        user_name: user.fullName,
        start_date: startDate,
        end_date: normalizedEndStr,
        days_count: totalDays,
        is_first_week: occupancyCheck.isFirstWeek || false,
        is_second_person: occupancyCheck.isSecondPerson || false,
      });

      if (result === false) {
        return;
      }

      setSuccessMessage(
        requiresApproval
          ? 'Заявку надіслано на погодження Тімліду.'
          : 'Відпустку успішно подано та підтверджено!'
      );

      setStartDate('');
      setEndDate('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeMyRequests = myRequests.filter((r) => r.status !== 'rejected');
  const rejectedMyRequests = myRequests
    .filter((r) => r.status === 'rejected')
    .sort(
      (a, b) =>
        b.start_date.localeCompare(a.start_date) ||
        b.end_date.localeCompare(a.end_date)
    );

  // Актуальні (майбутні та поточні): від найближчої дати до більш дальньої
  const upcomingMyRequests = activeMyRequests
    .filter((r) => r.end_date >= todayStr)
    .sort(
      (a, b) =>
        a.start_date.localeCompare(b.start_date) ||
        a.end_date.localeCompare(b.end_date)
    );

  // Відгуляні: залишаються доступними лише у розгорнутому банері 2 (свіжіші зверху)
  const pastMyRequests = activeMyRequests
    .filter((r) => r.end_date < todayStr)
    .sort(
      (a, b) =>
        b.start_date.localeCompare(a.start_date) ||
        b.end_date.localeCompare(a.end_date)
    );

  const sidebarRequests = upcomingMyRequests.slice(0, 3);
  const canExpandRequests =
    upcomingMyRequests.length > 3 ||
    pastMyRequests.length > 0 ||
    rejectedMyRequests.length > 0;
  const totalMyRequests = activeMyRequests.length + rejectedMyRequests.length;
  const showSidebarBanner = !isRequestsExpanded && totalMyRequests > 0;
  const hiddenCount =
    Math.max(0, upcomingMyRequests.length - 3) +
    pastMyRequests.length +
    rejectedMyRequests.length;

  const handleCancelClick = async (req: VacationRequest) => {
    if (cancellingId === req.id) return;

    if (req.locked_by_lead) {
      const msg =
        'Цю відпустку вже зафіксовано Тімлідом — скасування неможливе.';
      setErrorMessage(msg);
      toast.warning(msg);
      return;
    }
    if (isRequestLocked(req.start_date, req.end_date)) {
      const msg =
        'Термін скасування цієї відпустки вже минув (після 20-го числа попереднього місяця).';
      setErrorMessage(msg);
      toast.warning(msg);
      return;
    }

    const confirmed = await confirm({
      title: 'Скасувати відпустку?',
      description: `Період ${formatUkDate(req.start_date)} — ${formatUkDate(
        req.end_date
      )} (${req.days_count} дн.) буде видалено.`,
      confirmText: 'Так, скасувати',
      cancelText: 'Залишити',
      danger: true,
    });
    if (!confirmed) return;

    setCancellingId(req.id);
    try {
      await onCancelRequest(req.id);
    } finally {
      setCancellingId(null);
    }
  };

  const renderRequestItem = (req: VacationRequest, wrapperClassName = '') => {
    const isRejected = req.status === 'rejected';
    const isPast = !isRejected && req.end_date < todayStr;
    const isOngoing = !isRejected && !isPast && req.start_date <= todayStr;
    const isLockedByLead = Boolean(req.locked_by_lead);
    const isLockedByDeadline = isRequestLocked(req.start_date, req.end_date);
    const isCancelLocked = isPast || isLockedByLead || isLockedByDeadline;
    const isCancelling = cancellingId === req.id;

    return (
      <div
        key={req.id}
        className={`p-3 border rounded-xl text-xs flex flex-col gap-2 transition ${
          isRejected
            ? 'bg-[#2a141d]/45 border-[#7c3448]/60'
            : isPast
              ? 'bg-[#0d121f]/45 border-[#222b40]/55 opacity-60'
              : 'bg-[#131929]/80 border-[#2a3348]'
        } ${wrapperClassName}`}
      >
        <div className="flex justify-between items-center gap-2">
          <span
            className={`font-semibold whitespace-nowrap text-[11px] ${
              isPast ? 'text-slate-500 line-through' : 'text-slate-100'
            }`}
          >
            {formatUkDate(req.start_date)} — {formatUkDate(req.end_date)}
          </span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap flex-shrink-0 ${
              isRejected
                ? 'bg-[#9e3f5b]/35 text-[#f0b4c2] border border-[#c85a7f]/45'
                : isPast
                  ? 'bg-slate-800/60 text-slate-400 border border-slate-700/60'
                  : req.status === 'approved'
                    ? 'bg-[#122622]/80 text-[#8fd3c2] border border-[#2f6b5f]/70'
                    : 'bg-[#2b2014]/80 text-[#e7c48e] border border-[#7c582b]/70'
            }`}
          >
            {isRejected
              ? 'Відхилено'
              : isPast
                ? 'Відгуляно'
                : isOngoing
                  ? 'Триває'
                  : req.status === 'approved'
                    ? 'Схвалено'
                    : 'На погодженні'}
          </span>
        </div>

        {isRejected && req.lead_comment && (
          <p className="text-[11px] text-[#f1a9ba] bg-[#1a0d13]/60 border border-[#7c3448]/40 rounded-lg px-2.5 py-1.5 leading-snug">
            Причина: {req.lead_comment}
          </p>
        )}

        <div
          className={`flex justify-between items-center pt-1.5 border-t ${
            isRejected
              ? 'border-[#7c3448]/35'
              : isPast
                ? 'border-[#222b40]/40'
                : 'border-[#232c42]/70'
          }`}
        >
          <span
            className={`text-[11px] font-medium ${
              isPast ? 'text-slate-500' : 'text-[#9aa4b8]'
            }`}
          >
            {req.days_count} дн.
          </span>

          {isRejected ? (
            <span className="text-[10px] font-medium text-[#e59aab]">
              Потребує нових дат
            </span>
          ) : isCancelLocked ? (
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-medium whitespace-nowrap ${
                isPast
                  ? 'text-slate-500'
                  : isLockedByLead
                    ? 'text-[#e7c48e]'
                    : 'text-[#8b95a8]'
              }`}
            >
              <LockIcon className="w-3 h-3 shrink-0" />
              <span>
                {isPast
                  ? 'Завершено'
                  : isLockedByLead
                    ? 'Зафіксовано Тімлідом'
                    : 'Скасування закрито'}
              </span>
            </span>
          ) : (
            <button
              type="button"
              disabled={isCancelling}
              onClick={() => handleCancelClick(req)}
              className="px-2.5 py-1 bg-[#27141f]/90 hover:bg-[#351a2a] disabled:opacity-50 text-[#e7a6b6] border border-[#7c3d52]/75 rounded-lg font-medium text-[10px] transition"
            >
              {isCancelling ? 'Скасування...' : 'Скасувати відпустку'}
            </button>
          )}
        </div>
      </div>
    );
  };

  const rangeExceedsSelectedBalance =
    parsedStart &&
    parsedStart.getFullYear() === selectedYear &&
    daysRequested > balances.remainingAnnual;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="relative p-4 sm:p-5 bg-[#0f1523]/75 backdrop-blur-md border border-[#2a3348] rounded-2xl shadow-xl">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-[#cbb07b]/35 to-transparent"
          />
          {activeSeason && (
            <SeasonCardOverlay season={activeSeason} variant="balanceLeft" />
          )}
          <div className="relative z-10">
            <div className="text-2xl font-extrabold text-[#cbb07b] mb-0.5 tracking-tight">
              {balances.remainingAnnual}{' '}
              <span className="text-sm font-normal text-[#8b95a8]">
                / {balances.annualCap} дн.
              </span>
            </div>
            <div className="text-xs font-semibold uppercase text-slate-200 tracking-wider">
              Річний баланс відпустки
            </div>
            <div className="text-[11px] text-[#8b95a8] mt-1">
              Використано за {selectedYear} рік:{' '}
              <span className="text-slate-100 font-semibold">
                {balances.usedDays} дн.
              </span>
            </div>
          </div>
        </div>

        <div className="relative p-4 sm:p-5 bg-[#0f1523]/75 backdrop-blur-md border border-[#2a3348] rounded-2xl shadow-xl">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-[#c97874]/35 to-transparent"
          />
          {activeSeason && (
            <SeasonCardOverlay season={activeSeason} variant="balanceRight" />
          )}
          <div className="relative z-10">
            {selectedMonthInfo ? (
              <>
                <div
                  className={`text-2xl font-extrabold ${rightAccentText} mb-0.5 tracking-tight`}
                >
                  {selectedMonthInfo.available} дн.{' '}
                  <span className="text-sm font-normal text-[#8b95a8]">
                    / {selectedMonthInfo.monthCap} дн.
                  </span>
                </div>
                <div className="text-xs font-semibold uppercase text-slate-200 tracking-wider">
                  Доступно для бронювання ({selectedMonthInfo.monthName}
                  {selectedMonthInfo.year !== selectedYear
                    ? ` ${selectedMonthInfo.year}`
                    : ''}
                  )
                </div>
                <div className="text-[11px] text-[#8b95a8] mt-1">
                  Накопичено до кінця місяця: {selectedMonthInfo.monthCap} дн.
                  (вже використано: {selectedMonthInfo.usedUpToMonth} дн.)
                </div>
              </>
            ) : (
              <>
                <div
                  className={`text-2xl font-extrabold ${rightAccentText} mb-0.5 tracking-tight`}
                >
                  +2 дн. / міс.
                </div>
                <div className="text-xs font-semibold uppercase text-slate-200 tracking-wider">
                  Накопичення днів відпустки
                </div>
                <div className="text-[11px] text-[#8b95a8] mt-1">
                  Оберіть дату в календарі, щоб побачити доступний залишок
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* xl:items-start прибирає порожню "діру" під календарем; у розгорнутому стані банер 2 йде нижче на всю ширину */}
      <div className="flex flex-col xl:flex-row gap-4 xl:items-start">
        <div className="flex-1 min-w-0 w-full flex flex-col gap-4">
          <div className="relative z-10 w-full bg-[#0f1523]/75 backdrop-blur-md border border-[#2a3348] rounded-2xl p-5 shadow-xl space-y-4">
            {activeSeason && (
              <SeasonCardOverlay season={activeSeason} variant="calendar" />
            )}
            <div className="relative z-10 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3 border-b border-[#232c42]/70 pb-3">
              <div className="flex items-center gap-3">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Календар відпусток
                </h3>
                <select
                  value={selectedYear}
                  onChange={(e) => {
                    setSelectedYear(Number(e.target.value));
                    setStartDate('');
                    setEndDate('');
                    setErrorMessage(null);
                    setSuccessMessage(null);
                  }}
                  aria-label="Оберіть рік"
                  className={`h-[32px] px-3 bg-[#141a2a]/80 border border-[#2d364d] rounded-xl text-xs font-semibold ${rightAccentText} outline-none focus:border-[#c97874]/75 transition cursor-pointer [color-scheme:dark]`}
                >
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      {y} рік
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="px-3 py-1 bg-purple-500/15 text-purple-200 border border-purple-400/35 font-medium rounded-full">
                  1-7 дні: макс. 1 (за погодженням)
                </span>
                <span className="px-3 py-1 bg-teal-500/20 text-[#9ad5c8] border border-teal-400/35 font-medium rounded-full">
                  8-31 дні: макс. 2 (2-га за погодженням)
                </span>
                <span className="px-3 py-1 bg-[#9e3f5b]/35 text-[#f0b4c2] border border-[#c85a7f]/45 font-medium rounded-full">
                  Зайнято
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#141a2a]/80 text-[#e6cf9f] border border-[#cbb07b]/40 font-medium rounded-full">
                  <span
                    aria-hidden="true"
                    className="relative inline-block w-3.5 h-3.5 rounded bg-[#141a2a] border border-[#2b344b] shrink-0"
                  >
                    <span className="absolute left-[2px] right-[2px] bottom-[2px] h-[2px] rounded-full bg-[#cbb07b]" />
                  </span>
                  <span>Робочий (2/2)</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#141a2a]/60 text-[#8b95a8] border border-[#2b344b]/80 font-medium rounded-full">
                  <span
                    aria-hidden="true"
                    className="inline-block w-3.5 h-3.5 rounded bg-[#141a2a]/80 border border-[#2b344b] opacity-50 shrink-0"
                  />
                  <span>Вихідний (2/2)</span>
                </span>
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {MONTHS.map((mName, mIdx) => {
                const isLocked = isMonthLocked(selectedYear, mIdx + 1);
                const isJanuary = mIdx === 0;
                const daysInMonth = new Date(
                  selectedYear,
                  mIdx + 1,
                  0
                ).getDate();

                const rawFirstDay = new Date(selectedYear, mIdx, 1).getDay();
                const firstDayOffset = rawFirstDay === 0 ? 6 : rawFirstDay - 1;

                const minS =
                  startDate && endDate
                    ? startDate < endDate
                      ? startDate
                      : endDate
                    : '';
                const maxS =
                  startDate && endDate
                    ? startDate > endDate
                      ? startDate
                      : endDate
                    : '';

                return (
                  <div
                    key={mIdx}
                    className={`p-2.5 border rounded-xl transition ${
                      isLocked
                        ? 'bg-[#0b0f19]/45 border-[#20293d]/55 opacity-60'
                        : 'bg-[#121928]/70 border-[#263047] hover:border-[#34415e]'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1.5 px-0.5">
                      <span className="text-xs font-semibold text-slate-100">
                        {mName}
                      </span>
                      {isLocked ? (
                        <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-[#e59aab]">
                          <LockIcon className="w-2.5 h-2.5 shrink-0" />
                          <span>Закрито</span>
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono text-[#7c879c]">
                          до {(mIdx + 1) * 2} дн.
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-7 gap-0.5 text-[9px] text-[#7c879c] text-center font-semibold mb-1">
                      <span>Пн</span>
                      <span>Вт</span>
                      <span>Ср</span>
                      <span>Чт</span>
                      <span>Пт</span>
                      <span>Сб</span>
                      <span>Нд</span>
                    </div>

                    <div className="grid grid-cols-7 gap-0.5 text-[10px] text-center">
                      {Array.from({ length: firstDayOffset }, (_, emptyIdx) => (
                        <div key={`empty-${emptyIdx}`} className="py-0.5" />
                      ))}

                      {Array.from({ length: daysInMonth }, (_, i) => {
                        const dayNum = i + 1;
                        const dateObj = new Date(selectedYear, mIdx, dayNum);
                        const formattedStr = `${selectedYear}-${String(
                          mIdx + 1
                        ).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

                        const isStart = startDate === formattedStr;
                        const isEnd = endDate === formattedStr;
                        const isSelected = isStart || isEnd;
                        const isInRange = Boolean(
                          minS &&
                            maxS &&
                            formattedStr > minS &&
                            formattedStr < maxS
                        );

                        const isPastVacationDay =
                          pastVacationDates.has(formattedStr);
                        const isWorkDay = isShift2x2WorkDay(
                          selectedYear,
                          mIdx,
                          dayNum
                        );
                        const bookedCount =
                          activeBookingCounts.get(formattedStr) || 0;
                        const shiftText = isWorkDay
                          ? 'Робочий день (2/2)'
                          : 'Вихідний (2/2)';

                        const colorClass = isPastVacationDay
                          ? 'bg-[#1a2234]/50 text-slate-500 border-[#252f44]/50 opacity-60 line-through rounded-lg'
                          : getDayStatusColor(
                              dateObj,
                              requests,
                              isSelected,
                              isInRange
                            );

                        const offDayDimClass =
                          !isWorkDay &&
                          !isSelected &&
                          !isInRange &&
                          !isPastVacationDay &&
                          !isLocked
                            ? bookedCount > 0
                              ? 'opacity-80 hover:opacity-100'
                              : 'opacity-50 hover:opacity-100'
                            : '';

                        const workBarColorClass = isPastVacationDay
                          ? 'bg-[#cbb07b]/40'
                          : isLocked
                            ? 'bg-[#cbb07b]/45'
                            : isSelected
                              ? 'bg-[#1b1416]/75'
                              : 'bg-[#cbb07b]';

                        return (
                          <button
                            key={dayNum}
                            type="button"
                            aria-label={`${dayNum} ${mName} ${selectedYear}, ${shiftText.toLowerCase()}${
                              isPastVacationDay
                                ? ' (відгуляна відпустка)'
                                : isLocked || isJanuary
                                  ? ' (заблоковано)'
                                  : ''
                            }`}
                            aria-pressed={isSelected}
                            aria-disabled={isLocked || isJanuary}
                            title={
                              isPastVacationDay
                                ? `Відгуляна відпустка · ${shiftText}`
                                : shiftText
                            }
                            className={`relative w-full pt-0.5 pb-[6px] rounded border transition focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#cbb07b] ${
                              isLocked || isJanuary
                                ? 'cursor-not-allowed'
                                : 'cursor-pointer'
                            } ${colorClass} ${offDayDimClass}`}
                            onClick={() =>
                              handleDateClick(formattedStr, isLocked)
                            }
                          >
                            <span>{dayNum}</span>
                            {isWorkDay && (
                              <span
                                aria-hidden="true"
                                className={`pointer-events-none absolute left-1.5 right-1.5 bottom-[3px] h-[2px] rounded-full ${workBarColorClass}`}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="w-full xl:w-[340px] flex-shrink-0 flex flex-col gap-4">
          <div className="relative z-10 bg-[#0f1523]/75 backdrop-blur-md border border-[#2a3348] rounded-2xl p-5 shadow-xl">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-[#c97874]/45 to-transparent"
            />
            {activeSeason && (
              <SeasonCardOverlay
                season={activeSeason}
                variant="form"
                hangBottom={!showSidebarBanner}
              />
            )}
            <div className="relative z-10">
              <h3 className="text-sm font-bold text-white mb-3.5 tracking-tight">
                Обраний період відпустки
              </h3>

              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#9aa4b8] mb-1.5">
                    Початок
                  </label>
                  <input
                    type="date"
                    min={`${selectedYear}-01-01`}
                    max={`${selectedYear}-12-31`}
                    value={startDate}
                    onChange={(e) => {
                      const next = e.target.value;
                      setStartDate(next);
                      setErrorMessage(null);
                      setSuccessMessage(null);
                      const dt = parseLocalDate(next);
                      if (dt) {
                        const y = dt.getFullYear();
                        if (availableYears.includes(y)) {
                          setSelectedYear(y);
                        }
                      }
                    }}
                    className="w-full h-[40px] px-3.5 bg-[#141a2a]/80 border border-[#2d364d] rounded-xl text-xs text-slate-100 focus:border-[#c97874]/75 outline-none transition [color-scheme:dark]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#9aa4b8] mb-1.5">
                    Кінець
                  </label>
                  <input
                    type="date"
                    min={startDate || `${selectedYear}-01-01`}
                    max={`${selectedYear}-12-31`}
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setErrorMessage(null);
                      setSuccessMessage(null);
                    }}
                    className="w-full h-[40px] px-3.5 bg-[#141a2a]/80 border border-[#2d364d] rounded-xl text-xs text-slate-100 focus:border-[#c97874]/75 outline-none transition [color-scheme:dark]"
                  />
                </div>

                {daysRequested > 0 && (
                  <div className="px-3.5 py-2.5 bg-[#131929]/80 border border-[#2c354c] rounded-xl text-[11px] text-[#c5ccd9] flex justify-between items-center">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarMiniIcon className="w-3.5 h-3.5 text-[#cbb07b] shrink-0" />
                      <span>Обрано днів:</span>
                    </span>
                    <span
                      className={`font-bold ${
                        rangeExceedsSelectedBalance
                          ? 'text-[#f1a9ba]'
                          : rightAccentText
                      }`}
                    >
                      {daysRequested} дн.
                    </span>
                  </div>
                )}

                {errorMessage && (
                  <div className="p-3 bg-[#2a141d]/80 border border-[#7c3448]/70 text-[#f1a9ba] text-[11px] rounded-xl font-medium">
                    {errorMessage}
                  </div>
                )}

                {successMessage && (
                  <div className="p-3 bg-[#122622]/80 border border-[#2f6b5f]/70 text-[#8fd3c2] text-[11px] rounded-xl font-medium">
                    {successMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting || balances.remainingAnnual === 0}
                  className={`w-full h-[40px] font-semibold text-xs rounded-full transition duration-150 ${
                    isSubmitting || balances.remainingAnnual === 0
                      ? 'bg-[#1a2234]/75 text-slate-500 border border-[#2a3348] cursor-not-allowed'
                      : 'bg-gradient-to-r from-[#c85a7f] via-[#ce7f72] to-[#cfb077] hover:brightness-105 active:scale-[0.99] text-[#1b1416] shadow-[0_4px_16px_rgba(201,120,116,0.22)]'
                  }`}
                >
                  {isSubmitting
                    ? 'Надсилання...'
                    : balances.remainingAnnual === 0
                      ? 'Річний ліміт днів вичерпано'
                      : 'Подати'}
                </button>
              </form>
            </div>
          </div>

          <div
            className={`grid transition-[grid-template-rows,opacity,transform] duration-300 ease-out ${
              showSidebarBanner
                ? 'grid-rows-[1fr] opacity-100 translate-y-0'
                : 'grid-rows-[0fr] opacity-0 -translate-y-2 pointer-events-none'
            }`}
          >
            <div className={showSidebarBanner ? '' : 'overflow-hidden'}>
              {totalMyRequests > 0 && (
                <div className="relative z-10 bg-[#0f1523]/75 backdrop-blur-md border border-[#2a3348] rounded-2xl p-5 shadow-xl space-y-3">
                  {activeSeason && (
                    <SeasonCardOverlay
                      season={activeSeason}
                      variant="myRequests"
                      hangBottom
                    />
                  )}
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                      Мої відпустки
                    </h4>
                    {canExpandRequests && (
                      <span className="px-2 py-0.5 rounded-full bg-[#c85a7f]/15 border border-[#c85a7f]/35 text-[10px] font-bold text-[#e6a4b4]">
                        +{hiddenCount}
                      </span>
                    )}
                  </div>

                  <div className="relative z-10 space-y-2">
                    {sidebarRequests.length > 0 ? (
                      sidebarRequests.map((req) => renderRequestItem(req))
                    ) : (
                      <div className="p-3 bg-[#131929]/55 border border-[#263047]/60 rounded-xl text-[11px] text-[#8b95a8] text-center">
                        Актуальних запланованих відпусток немає
                      </div>
                    )}
                  </div>

                  {canExpandRequests && (
                    <button
                      type="button"
                      onClick={() => setIsRequestsExpanded(true)}
                      className="relative z-10 w-full py-2 flex items-center justify-center gap-1.5 bg-[#141a2a]/80 hover:bg-[#1e263b] border border-[#2d364d] rounded-xl text-[11px] font-medium text-[#cbb07b] transition"
                      title="Розгорнути всі відпустки"
                      aria-expanded={false}
                    >
                      <span>
                        {upcomingMyRequests.length > 3
                          ? `Показати всі (${totalMyRequests})`
                          : rejectedMyRequests.length > 0 &&
                              pastMyRequests.length === 0
                            ? `Показати відхилені (${rejectedMyRequests.length})`
                            : `Показати історію (${pastMyRequests.length + rejectedMyRequests.length})`}
                      </span>
                      <svg
                        className="w-3.5 h-3.5"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Банер 2 на всю ширину: плавне розгортання */}
      <div
        className={`grid transition-[grid-template-rows,opacity,transform] duration-300 ease-out ${
          isRequestsExpanded && totalMyRequests > 0
            ? 'grid-rows-[1fr] opacity-100 translate-y-0 mt-0'
            : 'grid-rows-[0fr] opacity-0 translate-y-3 pointer-events-none !mt-0'
        }`}
      >
        <div
          className={
            isRequestsExpanded && totalMyRequests > 0
              ? ''
              : 'overflow-hidden'
          }
        >
          {totalMyRequests > 0 && (
            <div className="relative z-10 w-full bg-[#0f1523]/75 backdrop-blur-md border border-[#2a3348] rounded-2xl p-5 shadow-xl space-y-4">
              {activeSeason && (
                <SeasonCardOverlay
                  season={activeSeason}
                  variant="overflowRequests"
                  hangBottom
                />
              )}
              <div className="relative z-10 flex items-center justify-between gap-3 border-b border-[#232c42]/70 pb-3">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    Мої відпустки
                  </h4>
                  <span className="px-2 py-0.5 rounded-full bg-[#141a2a]/80 border border-[#2d364d] text-[10px] font-bold text-[#cbb07b]">
                    {totalMyRequests}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRequestsExpanded(false)}
                  className="px-3 py-1.5 flex items-center gap-1.5 bg-[#141a2a]/80 hover:bg-[#1e263b] border border-[#2d364d] rounded-xl text-[11px] font-medium text-[#cbb07b] transition"
                  aria-expanded={true}
                >
                  <span>Згорнути</span>
                  <svg
                    className="w-3.5 h-3.5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M14.77 12.79a.75.75 0 01-1.06-.02L10 8.832l-3.71 3.938a.75.75 0 11-1.08-1.04l4.25-4.5a.75.75 0 011.08 0l4.25 4.5a.75.75 0 01-.02 1.06z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </div>

              {upcomingMyRequests.length > 0 && (
                <div className="relative z-10 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#9aa4b8]">
                    Заплановані ({upcomingMyRequests.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                    {upcomingMyRequests.map((req) => renderRequestItem(req))}
                  </div>
                </div>
              )}

              {rejectedMyRequests.length > 0 && (
                <div className="relative z-10 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#e59aab]">
                    Відхилені ({rejectedMyRequests.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                    {rejectedMyRequests.map((req) => renderRequestItem(req))}
                  </div>
                </div>
              )}

              {pastMyRequests.length > 0 && (
                <div className="relative z-10 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#7c879c]">
                    Відгуляні ({pastMyRequests.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                    {pastMyRequests.map((req) => renderRequestItem(req))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}