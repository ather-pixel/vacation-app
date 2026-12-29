'use client';

import React, { useState } from 'react';
import {
  calculateVacationBalances,
  validateOccupancy,
  getDayStatusColor,
  isMonthLocked,
  isRequestLocked,
  VacationRequest,
} from '../lib/vacationRules';
import { useActiveSeason, type SeasonQuarter } from '../lib/seasonTheme';
import { SeasonCardOverlay } from './SeasonCardOverlay';

interface VacationBookingProps {
  user: { email: string; fullName: string; hireDate: string };
  requests: VacationRequest[];
  onAddRequest: (req: Omit<VacationRequest, 'id' | 'status'>) => void;
  onCancelRequest: (id: string) => void;
  season?: SeasonQuarter | null;
}

export default function VacationBooking({
  user,
  requests,
  onAddRequest,
  onCancelRequest,
  season,
}: VacationBookingProps) {
  const contextSeason = useActiveSeason();
  const activeSeason: SeasonQuarter | null =
    season !== undefined ? season : contextSeason;

  const [selectedYear, setSelectedYear] = useState(2027);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isRequestsExpanded, setIsRequestsExpanded] = useState(false);

  const myRequests = requests.filter((r) => r.user_id === user.email);
  const balances = calculateVacationBalances(user.hireDate, selectedYear, myRequests);

  const months = [
    'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
    'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
  ];

  const handleDateClick = (dateStr: string, isLocked: boolean) => {
    const [, m] = dateStr.split('-').map(Number);

    if (m === 1) {
      setErrorMessage('Бронювання відпустки на січень заблоковано!');
      setSuccessMessage(null);
      return;
    }

    if (isLocked) {
      setErrorMessage('Заявки на цей місяць заблоковано (дедлайн — 20 число попереднього місяця)!');
      setSuccessMessage(null);
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);

    if (!startDate || (startDate && endDate)) {
      setStartDate(dateStr);
      setEndDate('');
    } else {
      if (new Date(dateStr) < new Date(startDate)) {
        setStartDate(dateStr);
        setEndDate('');
      } else {
        setEndDate(dateStr);
      }
    }
  };

  let daysRequested = 0;
  let selectedMonthInfo: { monthName: string; monthCap: number; usedUpToMonth: number; available: number } | null = null;

  if (startDate) {
    const [sY, sM, sD] = startDate.split('-').map(Number);
    const start = new Date(sY, sM - 1, sD);
    const actualEndStr = endDate || startDate;
    const [eY, eM, eD] = actualEndStr.split('-').map(Number);
    const end = new Date(eY, eM - 1, eD);

    if (end >= start) {
      const diffTime = Math.abs(end.getTime() - start.getTime());
      daysRequested = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    }

    if (sY === selectedYear) {
      const info = balances.getAvailableForMonth(sM);
      selectedMonthInfo = {
        monthName: months[sM - 1],
        ...info,
      };
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const actualEnd = endDate || startDate;

    if (!startDate) {
      setErrorMessage('Оберіть дату початку відпустки.');
      return;
    }

    const [sY, sM, sD] = startDate.split('-').map(Number);
    const [eY, eM, eD] = actualEnd.split('-').map(Number);
    const start = new Date(sY, sM - 1, sD);
    const end = new Date(eY, eM - 1, eD);

    if (end < start) {
      setErrorMessage('Дата завершення не може бути раніше дати початку.');
      return;
    }

    if (sM === 1 || eM === 1) {
      setErrorMessage('Бронювання відпустки на січень заблоковано!');
      return;
    }

    if (isRequestLocked(startDate, actualEnd)) {
      setErrorMessage('Заявки на цей місяць заблоковано (дедлайн — 20 число попереднього місяця)!');
      return;
    }

    if (daysRequested > balances.remainingAnnual) {
      setErrorMessage(`Перевищено річний баланс! Запитано: ${daysRequested} дн., залишок на рік: ${balances.remainingAnnual} дн.`);
      return;
    }

    const occupancyCheck = validateOccupancy(start, end, requests, user.email, user.hireDate);
    if (!occupancyCheck.isValid) {
      setErrorMessage(occupancyCheck.error || 'Дата недоступна.');
      return;
    }

    const requiresApproval = Boolean(occupancyCheck.isFirstWeek || occupancyCheck.isSecondPerson);

    onAddRequest({
      user_id: user.email,
      user_email: user.email,
      user_name: user.fullName,
      start_date: startDate,
      end_date: actualEnd,
      days_count: daysRequested,
      is_first_week: occupancyCheck.isFirstWeek || false,
      is_second_person: occupancyCheck.isSecondPerson || false,
    });

    setSuccessMessage(
      requiresApproval
        ? 'Заявку надіслано на погодження Тімліду.'
        : 'Відпустку успішно подано та підтверджено!'
    );

    setStartDate('');
    setEndDate('');
  };

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const formatUkDate = (dateStr: string) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('uk-UA');
  };

  const isDateInPastVacation = (dateStr: string) => {
    if (dateStr >= todayStr) return false;
    return requests.some(
      (r) => r.status !== 'rejected' && r.start_date <= dateStr && r.end_date >= dateStr
    );
  };

  const activeMyRequests = myRequests.filter((r) => r.status !== 'rejected');

  // Актуальні (майбутні та поточні): від найближчої дати до більш дальньої
  const upcomingMyRequests = activeMyRequests
    .filter((r) => r.end_date >= todayStr)
    .sort((a, b) => a.start_date.localeCompare(b.start_date) || a.end_date.localeCompare(b.end_date));

  // Відгуляні: залишаються доступними лише у розгорнутому банері 2 (свіжіші зверху)
  const pastMyRequests = activeMyRequests
    .filter((r) => r.end_date < todayStr)
    .sort((a, b) => b.start_date.localeCompare(a.start_date) || b.end_date.localeCompare(a.end_date));

  const sidebarRequests = upcomingMyRequests.slice(0, 3);
  const canExpandRequests = upcomingMyRequests.length > 3 || pastMyRequests.length > 0;
  const showSidebarBanner = !isRequestsExpanded && activeMyRequests.length > 0;
  const hiddenCount = Math.max(0, upcomingMyRequests.length - 3) + pastMyRequests.length;

  const renderRequestItem = (req: VacationRequest, wrapperClassName = '') => {
    const isPast = req.end_date < todayStr;
    const isOngoing = !isPast && req.start_date <= todayStr;
    const isLockedByLead = Boolean(req.locked_by_lead);
    const isLockedByDeadline = isRequestLocked(req.start_date, req.end_date);
    const isCancelLocked = isPast || isLockedByLead || isLockedByDeadline;

    return (
      <div
        key={req.id}
        className={`p-3 border rounded-xl text-xs flex flex-col gap-2 transition ${
          isPast
            ? 'bg-[#0B0F19]/40 border-[#1E2A45]/50 opacity-60'
            : 'bg-[#0B0F19] border-[#1E2A45]'
        } ${wrapperClassName}`}
      >
        <div className="flex justify-between items-center gap-2">
          <span
            className={`font-bold whitespace-nowrap text-[11px] ${
              isPast ? 'text-slate-500 line-through' : 'text-slate-200'
            }`}
          >
            {formatUkDate(req.start_date)} — {formatUkDate(req.end_date)}
          </span>
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap flex-shrink-0 ${
              isPast
                ? 'bg-slate-800/70 text-slate-400 border border-slate-700/70'
                : req.status === 'approved'
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  : 'bg-amber-950 text-amber-400 border border-amber-800'
            }`}
          >
            {isPast
              ? 'Відгуляно'
              : isOngoing
                ? 'Триває'
                : req.status === 'approved'
                  ? 'Схвалено'
                  : 'На погодженні'}
          </span>
        </div>
        <div
          className={`flex justify-between items-center pt-1.5 border-t ${
            isPast ? 'border-[#1E2A45]/40' : 'border-[#1E2A45]/60'
          }`}
        >
          <span className={`text-[11px] font-medium ${isPast ? 'text-slate-500' : 'text-slate-400'}`}>
            {req.days_count} дн.
          </span>
          {isCancelLocked ? (
            <span
              className={`text-[10px] font-semibold whitespace-nowrap ${
                isPast
                  ? 'text-slate-500'
                  : isLockedByLead
                    ? 'text-amber-400'
                    : 'text-slate-500'
              }`}
            >
              {isPast
                ? '🔒 Завершено'
                : isLockedByLead
                  ? '🔒 Зафіксовано Тімлідом'
                  : '🔒 Скасування закрито'}
            </span>
          ) : (
            <button
              onClick={() => {
                if (req.locked_by_lead) {
                  setErrorMessage('Цю відпустку вже зафіксовано Тімлідом — скасування неможливе.');
                  return;
                }
                if (isRequestLocked(req.start_date, req.end_date)) {
                  setErrorMessage('Термін скасування цієї відпустки вже минув (після 20-го числа попереднього місяця).');
                  return;
                }
                if (confirm('Ви впевнені, що хочете скасувати та видалити цю відпустку?')) {
                  onCancelRequest(req.id);
                }
              }}
              className="px-2.5 py-1 bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/80 rounded-lg font-semibold text-[10px] transition"
            >
              Скасувати відпустку
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="relative p-4 bg-[#101726] border border-[#1E2A45] rounded-2xl shadow-xl">
          {activeSeason && <SeasonCardOverlay season={activeSeason} variant="balanceLeft" />}
          <div className="relative z-10">
            <div className="text-2xl font-black text-indigo-400 mb-0.5">
              {balances.remainingAnnual} <span className="text-sm font-normal text-slate-400">/ {balances.annualCap} дн.</span>
            </div>
            <div className="text-xs font-semibold uppercase text-slate-300 tracking-wider">Річний баланс відпустки</div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Використано за {selectedYear} рік: <span className="text-slate-200 font-semibold">{balances.usedDays} дн.</span>
            </div>
          </div>
        </div>

        <div className="relative p-4 bg-[#101726] border border-[#1E2A45] rounded-2xl shadow-xl">
          {activeSeason && <SeasonCardOverlay season={activeSeason} variant="balanceRight" />}
          <div className="relative z-10">
            {selectedMonthInfo ? (
              <>
                <div className="text-2xl font-black text-cyan-400 mb-0.5">
                  {selectedMonthInfo.available} дн. <span className="text-sm font-normal text-slate-400">/ {selectedMonthInfo.monthCap} дн.</span>
                </div>
                <div className="text-xs font-semibold uppercase text-slate-300 tracking-wider">
                  Доступно для бронювання ({selectedMonthInfo.monthName})
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Накопичено до кінця місяця: {selectedMonthInfo.monthCap} дн. (вже використано: {selectedMonthInfo.usedUpToMonth} дн.)
                </div>
              </>
            ) : (
              <>
                <div className="text-2xl font-black text-cyan-400 mb-0.5">+2 дн. / міс.</div>
                <div className="text-xs font-semibold uppercase text-slate-300 tracking-wider">Накопичення днів відпустки</div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* xl:items-start прибирає порожню "діру" під календарем; у розгорнутому стані банер 2 йде нижче на всю ширину */}
      <div className="flex flex-col xl:flex-row gap-4 xl:items-start">
        <div className="flex-1 min-w-0 w-full flex flex-col gap-4">
          <div className="relative z-10 w-full bg-[#101726] border border-[#1E2A45] rounded-2xl p-5 shadow-xl space-y-4">
            {activeSeason && <SeasonCardOverlay season={activeSeason} variant="calendar" />}
            <div className="relative z-10 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3 border-b border-[#1E2A45] pb-3">
              <div className="flex items-center gap-3">
                <h3 className="text-base font-extrabold text-white">Календар відпусток</h3>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="px-3 py-1 bg-[#0B0F19] border border-[#1E2A45] rounded-xl text-xs font-bold text-cyan-400 outline-none focus:border-cyan-400"
                >
                  <option value={2027}>2027 рік</option>
                  <option value={2028}>2028 рік</option>
                  <option value={2029}>2029 рік</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="px-3 py-1 bg-purple-900/60 text-purple-200 border border-purple-700/60 font-bold rounded-full">
                  1-7 дні: макс. 1 (за погодженням)
                </span>
                <span className="px-3 py-1 bg-emerald-500 text-slate-950 font-bold rounded-full">
                  8-31 дні: макс. 2 (2-га за погодженням)
                </span>
                <span className="px-3 py-1 bg-rose-600 text-white font-bold rounded-full">
                  Зайнято
                </span>
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {months.map((mName, mIdx) => {
                const isLocked = isMonthLocked(selectedYear, mIdx + 1);
                const daysInMonth = new Date(selectedYear, mIdx + 1, 0).getDate();

                const rawFirstDay = new Date(selectedYear, mIdx, 1).getDay();
                const firstDayOffset = rawFirstDay === 0 ? 6 : rawFirstDay - 1;

                return (
                  <div
                    key={mIdx}
                    className={`p-2.5 border rounded-xl transition ${
                      isLocked ? 'bg-[#0B0F19]/40 border-[#1E2A45]/50 opacity-60' : 'bg-[#0B0F19] border-[#1E2A45]'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1.5 px-0.5">
                      <span className="text-xs font-bold text-slate-200">{mName}</span>
                      {isLocked ? (
                        <span className="text-[9px] font-bold text-rose-400">Закрито</span>
                      ) : (
                        <span className="text-[9px] font-mono text-slate-500">до {(mIdx + 1) * 2} дн.</span>
                      )}
                    </div>

                    <div className="grid grid-cols-7 gap-0.5 text-[9px] text-slate-500 text-center font-bold mb-1">
                      <span>Пн</span><span>Вт</span><span>Ср</span><span>Чт</span><span>Пт</span><span>Сб</span><span>Нд</span>
                    </div>

                    <div className="grid grid-cols-7 gap-0.5 text-[10px] text-center">
                      {Array.from({ length: firstDayOffset }, (_, emptyIdx) => (
                        <div key={`empty-${emptyIdx}`} className="py-0.5" />
                      ))}

                      {Array.from({ length: daysInMonth }, (_, i) => {
                        const dayNum = i + 1;
                        const dateObj = new Date(selectedYear, mIdx, dayNum);
                        const formattedStr = `${selectedYear}-${String(mIdx + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

                        const isStart = startDate === formattedStr;
                        const isEnd = endDate === formattedStr;
                        const isSelected = isStart || isEnd;

                        let isInRange = false;
                        if (startDate && endDate) {
                          const tCur = new Date(formattedStr).getTime();
                          const tStart = new Date(startDate).getTime();
                          const tEnd = new Date(endDate).getTime();
                          const minT = Math.min(tStart, tEnd);
                          const maxT = Math.max(tStart, tEnd);
                          isInRange = tCur > minT && tCur < maxT;
                        }

                        const isPastVacationDay = isDateInPastVacation(formattedStr);
                        const colorClass = isPastVacationDay
                          ? 'bg-slate-800/50 text-slate-500 border-[#1E2A45]/50 opacity-60 line-through'
                          : getDayStatusColor(dateObj, requests, isSelected, isInRange);

                        return (
                          <div
                            key={i}
                            title={isPastVacationDay ? 'Відгуляна відпустка' : undefined}
                            className={`py-0.5 rounded border transition cursor-pointer ${colorClass}`}
                            onClick={() => handleDateClick(formattedStr, isLocked)}
                          >
                            {dayNum}
                          </div>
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
          <div className="relative z-10 bg-[#101726] border border-[#1E2A45] rounded-2xl p-5 shadow-xl">
            {activeSeason && (
              <SeasonCardOverlay
                season={activeSeason}
                variant="form"
                hangBottom={!showSidebarBanner}
              />
            )}
            <div className="relative z-10">
              <h3 className="text-sm font-bold text-white mb-3">Обраний період відпустки</h3>

              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Початок</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0B0F19] border border-[#1E2A45] rounded-xl text-xs text-slate-200 focus:border-cyan-400 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Кінець</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0B0F19] border border-[#1E2A45] rounded-xl text-xs text-slate-200 focus:border-cyan-400 outline-none"
                  />
                </div>

                {daysRequested > 0 && (
                  <div className="px-3 py-2 bg-[#0B0F19] border border-[#1E2A45] rounded-xl text-[11px] text-slate-300 flex justify-between items-center">
                    <span>Обрано днів:</span>
                    <span className="font-bold text-cyan-400">{daysRequested} дн.</span>
                  </div>
                )}

                {errorMessage && (
                  <div className="p-3 bg-rose-950/60 border border-rose-800/80 text-rose-300 text-[11px] rounded-xl font-medium">
                    {errorMessage}
                  </div>
                )}

                {successMessage && (
                  <div className="p-3 bg-emerald-950/60 border border-emerald-800/80 text-emerald-300 text-[11px] rounded-xl font-medium">
                    {successMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={balances.remainingAnnual === 0}
                  className={`w-full py-2.5 font-bold text-xs rounded-xl border transition duration-150 ${
                    balances.remainingAnnual === 0
                      ? 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                      : 'bg-[#1E2A45] hover:bg-slate-700 text-white border-slate-600/50'
                  }`}
                >
                  {balances.remainingAnnual === 0 ? 'Річний ліміт днів вичерпано' : 'Подати'}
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
              {activeMyRequests.length > 0 && (
                <div className="relative z-10 bg-[#101726] border border-[#1E2A45] rounded-2xl p-5 shadow-xl space-y-3">
                  {activeSeason && (
                    <SeasonCardOverlay season={activeSeason} variant="myRequests" hangBottom />
                  )}
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                      Мої відпустки
                    </h4>
                    {canExpandRequests && (
                      <span className="px-2 py-0.5 rounded-full bg-[#0B0F19] border border-[#1E2A45] text-[10px] font-bold text-cyan-300">
                        {upcomingMyRequests.length > 0 ? `+${hiddenCount}` : pastMyRequests.length}
                      </span>
                    )}
                  </div>

                  <div className="relative z-10 space-y-2">
                    {sidebarRequests.length > 0 ? (
                      sidebarRequests.map((req) => renderRequestItem(req))
                    ) : (
                      <div className="p-3 bg-[#0B0F19]/40 border border-[#1E2A45]/50 rounded-xl text-[11px] text-slate-400 text-center">
                        Актуальних запланованих відпусток немає
                      </div>
                    )}
                  </div>

                  {canExpandRequests && (
                    <button
                      type="button"
                      onClick={() => setIsRequestsExpanded(true)}
                      className="relative z-10 w-full py-1.5 flex items-center justify-center gap-1.5 bg-[#0B0F19] hover:bg-[#1E2A45] border border-[#1E2A45] rounded-xl text-[11px] font-semibold text-cyan-300 transition"
                      title="Розгорнути всі відпустки"
                      aria-expanded={false}
                    >
                      <span>
                        {upcomingMyRequests.length > 3
                          ? `Показати всі (${activeMyRequests.length})`
                          : `Показати відгуляні (${pastMyRequests.length})`}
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
          isRequestsExpanded && activeMyRequests.length > 0
            ? 'grid-rows-[1fr] opacity-100 translate-y-0 mt-0'
            : 'grid-rows-[0fr] opacity-0 translate-y-3 pointer-events-none !mt-0'
        }`}
      >
        <div className={isRequestsExpanded && activeMyRequests.length > 0 ? '' : 'overflow-hidden'}>
          {activeMyRequests.length > 0 && (
            <div className="relative z-10 w-full bg-[#101726] border border-[#1E2A45] rounded-2xl p-5 shadow-xl space-y-4">
              {activeSeason && (
                <SeasonCardOverlay season={activeSeason} variant="overflowRequests" hangBottom />
              )}
              <div className="relative z-10 flex items-center justify-between gap-3 border-b border-[#1E2A45]/70 pb-3">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    Мої відпустки
                  </h4>
                  <span className="px-2 py-0.5 rounded-full bg-[#0B0F19] border border-[#1E2A45] text-[10px] font-bold text-cyan-300">
                    {activeMyRequests.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRequestsExpanded(false)}
                  className="px-3 py-1 flex items-center gap-1.5 bg-[#0B0F19] hover:bg-[#1E2A45] border border-[#1E2A45] rounded-xl text-[11px] font-semibold text-cyan-300 transition"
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
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Заплановані ({upcomingMyRequests.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                    {upcomingMyRequests.map((req) => renderRequestItem(req))}
                  </div>
                </div>
              )}

              {pastMyRequests.length > 0 && (
                <div className="relative z-10 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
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
