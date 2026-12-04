'use client';

import React, { useState } from 'react';
import { calculateVacationBalances, validateOccupancy, getDayStatusColor, VacationRequest } from '../lib/vacationRules';

interface VacationBookingProps {
  user: { email: string; fullName: string; hireDate: string };
  requests: VacationRequest[];
  onAddRequest: (req: Omit<VacationRequest, 'id' | 'status'>) => void;
}

export default function VacationBooking({ user, requests, onAddRequest }: VacationBookingProps) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const balances = calculateVacationBalances(user.hireDate, 0);
  const currentYear = new Date().getFullYear();
  const months = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!startDate || !endDate) {
      setErrorMessage('Оберіть обоє дат періоду відпустки.');
      return;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end < start) {
      setErrorMessage('Дата завершення не може бути раніше дати початку.');
      return;
    }

    // Підрахунок днів підряд
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const daysRequested = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    if (daysRequested > balances.totalAvailable) {
      setErrorMessage(`Перевищено доступний баланс! Запитано: ${daysRequested} дн., доступно: ${balances.totalAvailable} дн. (макс. 24).`);
      return;
    }

    // Перевірка лімітів (4 чол./день та 1-й тиждень)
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
    <div className="space-y-8">
      {/* Віджет балансу з макс. стелею 24 дні */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
          <span className="text-xs font-semibold uppercase text-emerald-800">Нараховано (факт)</span>
          <div className="text-3xl font-black text-emerald-950 mt-1">{balances.accruedDays} дн.</div>
          <span className="text-[11px] text-emerald-700 block mt-1">+2 дні за кожен відпрацьований місяць</span>
        </div>

        <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl">
          <span className="text-xs font-semibold uppercase text-blue-800">Під питанням (буфер)</span>
          <div className="text-3xl font-black text-blue-950 mt-1">+{balances.pendingDays} дн.</div>
          <span className="text-[11px] text-blue-700 block mt-1">Аванс за поточний місяць</span>
        </div>

        <div className="p-4 bg-purple-50 border border-purple-200 rounded-2xl">
          <span className="text-xs font-semibold uppercase text-purple-800">Доступний баланс</span>
          <div className="text-3xl font-black text-purple-950 mt-1">
            {balances.totalAvailable} <span className="text-sm font-normal text-purple-700">/ 24 макс.</span>
          </div>
          <span className="text-[11px] text-purple-700 block mt-1">Максимальний ліміт — 24 дні</span>
        </div>
      </div>

      {/* 12-місячна сітка календаря з індикацією */}
      <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-base font-bold text-slate-900">Календар {currentYear} року (12 місяців)</h3>
          
          {/* Легенда кольорів */}
          <div className="flex flex-wrap gap-2 text-[11px]">
            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-900 rounded">🟩 Вільно</span>
            <span className="px-2 py-0.5 bg-amber-100 text-amber-900 rounded">🟨 Останій слот</span>
            <span className="px-2 py-0.5 bg-rose-200 text-rose-900 rounded font-bold">🟥 Занято (4/4)</span>
            <span className="px-2 py-0.5 bg-purple-100 text-purple-900 rounded">🟪 1-й тиждень (Тімлід)</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {months.map((mName, mIdx) => (
            <div key={mIdx} className="p-3 border border-slate-100 bg-slate-50/50 rounded-xl">
              <span className="text-xs font-bold text-slate-700 block mb-2">{mName}</span>
              <div className="grid grid-cols-7 gap-1 text-[10px] text-center">
                {Array.from({ length: 30 }, (_, i) => {
                  const dayNum = i + 1;
                  const dateObj = new Date(currentYear, mIdx, dayNum);
                  const colorClass = getDayStatusColor(dateObj, requests);

                  return (
                    <div
                      key={i}
                      className={`py-1 rounded border font-medium cursor-pointer transition ${colorClass}`}
                      title={`Дата: ${dayNum} ${mName}`}
                      onClick={() => {
                        const formattedStr = `${currentYear}-${String(mIdx + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                        if (!startDate) setStartDate(formattedStr);
                        else setEndDate(formattedStr);
                      }}
                    >
                      {dayNum}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Форма вибору діапазону підряд */}
      <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-4">Бронювання періоду відпустки (підряд)</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Дата початку відпустки</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 border rounded-xl text-sm focus:ring-2 focus:ring-slate-900 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Дата завершення відпустки</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3.5 py-2.5 border rounded-xl text-sm focus:ring-2 focus:ring-slate-900 outline-none"
                required
              />
            </div>
          </div>

          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl">
              {successMessage}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm rounded-xl transition"
          >
            Подати заявку на період
          </button>
        </form>
      </div>
    </div>
  );
}