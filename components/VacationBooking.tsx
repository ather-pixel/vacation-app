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
  user: { email: string; fullName: string; hireDate: string };
  requests: VacationRequest[];
  onAddRequest: (req: Omit<VacationRequest, 'id' | 'status'>) => void;
}

export default function VacationBooking({ user, requests, onAddRequest }: VacationBookingProps) {
  const [selectedYear, setSelectedYear] = useState(2027);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const balances = calculateVacationBalances(user.hireDate, selectedYear, 0);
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

    const diffTime = Math.abs(end.getTime() - start.getTime());
    const daysRequested = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    if (daysRequested > balances.totalAvailable) {
      setErrorMessage(`Перевищено доступний баланс! Запитано: ${daysRequested} дн., доступно: ${balances.totalAvailable} дн.`);
      return;
    }

    const occupancyCheck = validateOccupancy(start, end, requests, user.email);
    if (!occupancyCheck.isValid) {
      setErrorMessage(occupancyCheck.error || 'Дата недоступна.');
      return;
    }

    onAddRequest({
      user_id: user.email,
      user_email: user.email,
      user_name: user.fullName,
      start_date: startDate,
      end_date: endDate,
      days_count: daysRequested,
      is_first_week: occupancyCheck.isFirstWeek || false,
    });

    setSuccessMessage(
      occupancyCheck.isFirstWeek
        ? 'Заявку успішно створено! Вона містить дні з 1-го тижня і очікує підтвердження Тімліда.'
        : 'Заявку успішно відправлено на погодження!'
    );

    setStartDate('');
    setEndDate('');
  };

  return (
    <div className="space-y-6">
      {/* Картки лічильників у стилі темного дашборду */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl backdrop-blur-md">
          <div className="text-3xl font-black text-amber-400 mb-1">+{balances.pendingDays}</div>
          <div className="text-xs font-semibold uppercase text-slate-300 tracking-wider">Під питанням (буфер)</div>
          <div className="text-[11px] text-slate-500 mt-1">Аванс за поточний місяць {selectedYear} року</div>
        </div>

        <div className="p-5 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl backdrop-blur-md">
          <div className="text-3xl font-black text-emerald-400 mb-1">
            {balances.totalAvailable} <span className="text-sm font-normal text-slate-400">/ 24 макс.</span>
          </div>
          <div className="text-xs font-semibold uppercase text-slate-300 tracking-wider">Доступний баланс ({selectedYear})</div>
          <div className="text-[11px] text-slate-500 mt-1">Максимальний доступний ліміт на {selectedYear} рік</div>
        </div>
      </div>

      {/* Сітка 12 місяців у темному стилі */}
      <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl backdrop-blur-md space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-extrabold text-white">Календар відпусток</h3>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-xs font-bold text-amber-400 outline-none focus:ring-2 focus:ring-amber-400"
            >
              <option value={2027}>2027 рік</option>
              <option value={2028}>2028 рік</option>
              <option value={2029}>2029 рік</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-2 text-[11px]">
            <span className="px-2.5 py-1 bg-emerald-950/60 text-emerald-300 border border-emerald-800/60 rounded-lg">🟩 Вільно</span>
            <span className="px-2.5 py-1 bg-amber-950/60 text-amber-300 border border-amber-800/60 rounded-lg">🟨 1 місце</span>
            <span className="px-2.5 py-1 bg-rose-950/60 text-rose-300 border border-rose-800/60 rounded-lg font-bold">🟥 Занято (4/4)</span>
            <span className="px-2.5 py-1 bg-purple-950/60 text-purple-300 border border-purple-800/60 rounded-lg">🟪 1-й тиждень</span>
            <span className="px-2.5 py-1 bg-amber-400 text-slate-950 rounded-lg font-bold">🟨 Обрано</span>
            <span className="px-2.5 py-1 bg-slate-950 text-slate-600 border border-slate-800 rounded-lg">⬛ Заблоковано</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {months.map((mName, mIdx) => {
            const isLocked = isMonthLocked(selectedYear, mIdx);

            return (
              <div
                key={mIdx}
                className={`p-3.5 border rounded-2xl transition ${
                  isLocked ? 'bg-slate-950/40 border-slate-800/60 opacity-60' : 'bg-slate-950/80 border-slate-800/90'
                }`}
              >
                <div className="flex justify-between items-center mb-2.5">
                  <span className="text-xs font-bold text-slate-300">{mName}</span>
                  {isLocked && <span className="text-[10px] font-bold text-rose-400">Закрито</span>}
                </div>

                <div className="grid grid-cols-7 gap-1 text-[10px] text-center">
                  {Array.from({ length: 30 }, (_, i) => {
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
                        className={`py-1 rounded-lg border transition ${colorClass}`}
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

      {/* Блок вибору дат */}
      <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl backdrop-blur-md">
        <h3 className="text-base font-bold text-white mb-4">Обраний період відпустки</h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">Дата початку</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 focus:border-amber-400 outline-none transition"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">Дата завершення</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 focus:border-amber-400 outline-none transition"
                required
              />
            </div>
          </div>

          {errorMessage && (
            <div className="p-3.5 bg-rose-950/50 border border-rose-800/80 text-rose-300 text-xs rounded-xl font-medium">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 bg-emerald-950/50 border border-emerald-800/80 text-emerald-300 text-xs rounded-xl font-medium">
              {successMessage}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm rounded-xl transition duration-150 shadow-lg shadow-amber-400/10"
          >
            Подати заявку на відпустку
          </button>
        </form>
      </div>
    </div>
  );
}