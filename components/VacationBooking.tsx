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
  onCancelRequest: (id: string) => void;
}

export default function VacationBooking({ user, requests, onAddRequest, onCancelRequest }: VacationBookingProps) {
  const [selectedYear, setSelectedYear] = useState(2027);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const myRequests = requests.filter((r) => r.user_id === user.email);
  const balances = calculateVacationBalances(user.hireDate, selectedYear, myRequests);

  const months = [
    'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
    'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
  ];

  const handleDateClick = (dateStr: string, isLocked: boolean) => {
    if (isLocked) {
      setErrorMessage('Заявки на цей місяць заблоковано!');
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
  let usesAdvance = false;

  if (startDate) {
    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : start;
    if (end >= start) {
      const diffTime = Math.abs(end.getTime() - start.getTime());
      daysRequested = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      usesAdvance = daysRequested > balances.actualDays;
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

    const start = new Date(startDate);
    const end = new Date(actualEnd);

    if (end < start) {
      setErrorMessage('Дата завершення не може бути раніше дати початку.');
      return;
    }

    if (isMonthLocked(start.getFullYear(), start.getMonth() + 1)) {
      setErrorMessage('Заявки на цей місяць заблоковано!');
      return;
    }

    if (daysRequested > balances.totalAvailable) {
      setErrorMessage(`Перевищено доступний баланс! Запитано: ${daysRequested} дн., залишок доступно: ${balances.totalAvailable} дн.`);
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
      end_date: actualEnd,
      days_count: daysRequested,
      is_first_week: occupancyCheck.isFirstWeek || false,
      uses_advance: usesAdvance,
    });

    setSuccessMessage(
      requiresApproval
        ? 'Заявку надіслано на погодження Тімліду.'
        : 'Відпустку успішно подано та підтверджено!'
    );

    setStartDate('');
    setEndDate('');
  };

  const activeMyRequests = myRequests.filter((r) => r.status !== 'rejected');

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 bg-[#101726] border border-[#1E2A45] rounded-2xl shadow-xl">
          <div className="text-2xl font-black text-cyan-400 mb-0.5">+{balances.advanceDays} дн.</div>
          <div className="text-xs font-semibold uppercase text-slate-300 tracking-wider">Аванс</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Доступно авансових днів</div>
        </div>

        <div className="p-4 bg-[#101726] border border-[#1E2A45] rounded-2xl shadow-xl">
          <div className="text-2xl font-black text-indigo-400 mb-0.5">
            {balances.actualDays} <span className="text-sm font-normal text-slate-400">/ {balances.totalAvailable} всього доступно</span>
          </div>
          <div className="text-xs font-semibold uppercase text-slate-300 tracking-wider">Фактичні (100%) дні відпустки</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Використано за рік: {balances.usedDays} дн.</div>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-4 items-start">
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

            {/* Очищені плашки без дужок */}
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <span className="px-3 py-1 bg-emerald-500 text-slate-950 font-bold rounded-full">
                1–2 людини
              </span>
              <span className="px-3 py-1 bg-amber-400 text-slate-950 font-bold rounded-full">
                3 людини
              </span>
              <span className="px-3 py-1 bg-rose-600 text-white font-bold rounded-full">
                Червоний
              </span>
              <span className="px-3 py-1 bg-purple-900/60 text-purple-200 border border-purple-700/60 font-bold rounded-full">
                1-й тиждень
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {months.map((mName, mIdx) => {
              const isLocked = isMonthLocked(selectedYear, mIdx + 1);
              const daysInMonth = new Date(selectedYear, mIdx + 1, 0).getDate();
              
              // Обчислюємо день тижня першого числа (0=Нд, 1=Пн ... 5=Пт, 6=Сб)
              const rawFirstDay = new Date(selectedYear, mIdx, 1).getDay();
              // Переводимо до стандартного європейського формату (0=Пн, 1=Вт, 2=Ср, 3=Чт, 4=Пт, 5=Сб, 6=Нд)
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
                    {isLocked && <span className="text-[9px] font-bold text-rose-400">Закрито</span>}
                  </div>

                  <div className="grid grid-cols-7 gap-0.5 text-[9px] text-slate-500 text-center font-bold mb-1">
                    <span>Пн</span><span>Вт</span><span>Ср</span><span>Чт</span><span>Пт</span><span>Сб</span><span>Нд</span>
                  </div>

                  <div className="grid grid-cols-7 gap-0.5 text-[10px] text-center">
                    {/* Порожні клітинки для коректного дня тижня */}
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

        <div className="w-full xl:w-72 flex-shrink-0 space-y-4">
          <div className="bg-[#101726] border border-[#1E2A45] rounded-2xl p-5 shadow-xl">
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
                disabled={balances.totalAvailable === 0}
                className={`w-full py-2.5 font-bold text-xs rounded-xl border transition duration-150 ${
                  balances.totalAvailable === 0
                    ? 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                    : usesAdvance
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-300'
                    : 'bg-[#1E2A45] hover:bg-slate-700 text-white border-slate-600/50'
                }`}
              >
                {balances.totalAvailable === 0
                  ? 'Ліміт днів вичерпано'
                  : usesAdvance
                  ? 'Надіслати на погодження'
                  : 'Подати'}
              </button>
            </form>
          </div>

          {activeMyRequests.length > 0 && (
            <div className="bg-[#101726] border border-[#1E2A45] rounded-2xl p-5 shadow-xl space-y-3">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Мої відпустки</h4>
              <div className="space-y-2">
                {activeMyRequests.map((req) => (
                  <div key={req.id} className="p-2.5 bg-[#0B0F19] border border-[#1E2A45] rounded-xl text-xs flex flex-col gap-1.5">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-200">
                        {new Date(req.start_date).toLocaleDateString('uk-UA')} — {new Date(req.end_date).toLocaleDateString('uk-UA')}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        req.status === 'approved' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-amber-950 text-amber-400 border border-amber-800'
                      }`}>
                        {req.status === 'approved' ? 'Схвалено' : 'На погодженні'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-1 border-t border-[#1E2A45]/60">
                      <span className="text-slate-400 text-[11px]">{req.days_count} дн.</span>
                      <button
                        onClick={() => {
                          if (confirm('Ви впевнені, що хочете скасувати та видалити цю відпустку?')) {
                            onCancelRequest(req.id);
                          }
                        }}
                        className="px-2.5 py-1 bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/80 rounded-lg font-semibold text-[10px] transition"
                      >
                        Скасувати відпустку
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}