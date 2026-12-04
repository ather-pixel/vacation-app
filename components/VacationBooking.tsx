'use client';

import React, { useState } from 'react';
import {
  calculateVacationBalances,
  validateOccupancy,
  getDayStatusColor,
  isMonthLocked,
  VacationRequest,
} from '../lib/vacationRules';

interface VacationBookingProps {
  user: { email: string; fullName: string; hireDate: string; actualDaysOverride?: number };
  requests: VacationRequest[];
  onAddRequest: (req: Omit<VacationRequest, 'id' | 'status'>) => void;
}

export default function VacationBooking({ user, requests, onAddRequest }: VacationBookingProps) {
  const [selectedYear, setSelectedYear] = useState(2027);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Розрахунок балансів з урахуванням тестових налаштувань користувача
  const calculated = calculateVacationBalances(user.hireDate, selectedYear, 0);
  const actualDays = user.actualDaysOverride !== undefined ? user.actualDaysOverride : calculated.actualEarnedDays;
  const advanceDays = calculated.advanceAvailable;
  const totalAvailable = actualDays + advanceDays;

  const months = [
    'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
    'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
  ];

  const handleDateClick = (dateStr: string, isLocked: boolean) => {
    if (isLocked) {
      setErrorMessage('Заявки на цей місяць можна було подавати до 20 числа попереднього місяця включно. Доступ закрито!');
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

  // Розрахунок потрібних днів та перевірка на аванс
  let daysRequested = 0;
  let usesAdvance = false;

  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end >= start) {
      const diffTime = Math.abs(end.getTime() - start.getTime());
      daysRequested = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      usesAdvance = daysRequested > actualDays;
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!startDate || !endDate) {
      setErrorMessage('Оберіть період відпустки (початок і кінець).');
      return;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end < start) {
      setErrorMessage('Дата завершення не може бути раніше дати початку.');
      return;
    }

    if (isMonthLocked(start.getFullYear(), start.getMonth())) {
      setErrorMessage('Заявки на цей місяць можна було подавати до 20 числа попереднього місяця включно.');
      return;
    }

    if (daysRequested > totalAvailable) {
      setErrorMessage(`Перевищено доступний баланс! Запитано: ${daysRequested} дн., доступно: ${totalAvailable} дн.`);
      return;
    }

    const occupancyCheck = validateOccupancy(start, end, requests, user.email);
    if (!occupancyCheck.isValid) {
      setErrorMessage(occupancyCheck.error || 'Дата недоступна.');
      return;
    }

    const requiresApproval = usesAdvance || occupancyCheck.isFirstWeek;

    onAddRequest({
      user_id: user.email,
      user_email: user.email,
      user_name: user.fullName,
      start_date: startDate,
      end_date: endDate,
      days_count: daysRequested,
      is_first_week: occupancyCheck.isFirstWeek || false,
      uses_advance: usesAdvance,
    });

    setSuccessMessage(
      requiresApproval
        ? 'Заявку надіслано на погодження Тімліду (використано авансові дні або 1-й тиждень).'
        : 'Відпустку успішно підтверджено без погодження!'
    );

    setStartDate('');
    setEndDate('');
  };

  return (
    <div className="space-y-5">
      {/* 2 картки балансу */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 bg-[#101726] border border-[#1E2A45] rounded-2xl shadow-xl">
          <div className="text-2xl font-black text-cyan-400 mb-0.5">+{advanceDays} дн.</div>
          <div className="text-xs font-semibold uppercase text-slate-300 tracking-wider">Аванс</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Авансовий буфер на {selectedYear} рік</div>
        </div>

        <div className="p-4 bg-[#101726] border border-[#1E2A45] rounded-2xl shadow-xl">
          <div className="text-2xl font-black text-indigo-400 mb-0.5">
            {actualDays} <span className="text-sm font-normal text-slate-400">/ {totalAvailable} доступно</span>
          </div>
          <div className="text-xs font-semibold uppercase text-slate-300 tracking-wider">Фактичні (100%) дні відпустки</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Невикористані дні згорають 31.12</div>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-4 items-start">
        {/* Календар (4 місяці в ряд) */}
        <div className="flex-1 w-full bg-[#101726] border border-[#1E2A45] rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3 border-b border-[#1E2A45] pb-3">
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

            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <span className="px-3 py-1 bg-emerald-500 text-slate-950 font-bold rounded-full">Згідно з планом</span>
              <span className="px-3 py-1 bg-amber-400 text-slate-950 font-bold rounded-full">Перенесено (1 місце)</span>
              <span className="px-3 py-1 bg-purple-600 text-white font-bold rounded-full">Скасовано (1-й тиждень)</span>
              <span className="px-3 py-1 bg-rose-600 text-white font-bold rounded-full">Чернетка (4/4)</span>
              <span className="px-3 py-1 bg-[#0B0F19] text-slate-500 border border-[#1E2A45] rounded-full">Заблоковано</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {months.map((mName, mIdx) => {
              const isLocked = isMonthLocked(selectedYear, mIdx);
              const daysInMonth = new Date(selectedYear, mIdx + 1, 0).getDate();

              return (
                <div
                  key={mIdx}
                  className={`p-2.5 border rounded-xl transition ${
                    isLocked ? 'bg-[#0B0F19]/40 border-[#1E2A45]/50 opacity-60' : 'bg-[#0B0F19] border-[#1E2A45]'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1.5 px-0.5">
                    <span className="text-xs font-bold text-slate-200">{mName}</span>
                    {isLocked && <span className="text-[9px] font-bold text-rose-400">Закрито</span>}
                  </div>

                  <div className="grid grid-cols-7 gap-0.5 text-[9px] text-slate-500 text-center font-bold mb-1">
                    <span>Пн</span><span>Вт</span><span>Ср</span><span>Чт</span><span>Пт</span><span>Сб</span><span>Нд</span>
                  </div>

                  <div className="grid grid-cols-7 gap-0.5 text-[10px] text-center">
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

                      const colorClass = getDayStatusColor(dateObj, requests, isSelected, isInRange);

                      return (
                        <div
                          key={i}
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

        {/* Правий блок вибору періоду */}
        <div className="w-full xl:w-72 flex-shrink-0 bg-[#101726] border border-[#1E2A45] rounded-2xl p-5 shadow-xl sticky top-20">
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
                required
              />
            </div>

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

            {/* Зміна тексту кнопки: Подати / Надіслати на погодження */}
            <button
              type="submit"
              className={`w-full py-2.5 font-bold text-xs rounded-xl border transition duration-150 ${
                usesAdvance
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-300'
                  : 'bg-[#1E2A45] hover:bg-slate-700 text-white border-slate-600/50'
              }`}
            >
              {usesAdvance ? 'Надіслати на погодження' : 'Подати'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}