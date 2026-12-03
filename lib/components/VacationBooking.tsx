'use client';

import React, { useState } from 'react';
import { calculateVacationBalances, checkSubmissionDeadline, validateOccupancy } from '../lib/vacationRules';

interface VacationBookingProps {
  user: {
    id: string;
    fullName: string;
    hireDate: string;
    usedDaysCount: number;
  };
  existingRequests: any[];
  onSubmitRequest: (data: { startDate: string; endDate: string; daysCount: number; isFirstWeek: boolean }) => Promise<void>;
}

export default function VacationBooking({ user, existingRequests, onSubmitRequest }: VacationBookingProps) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const balances = calculateVacationBalances(user.hireDate, user.usedDaysCount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!startDate || !endDate) {
      setErrorMessage('Будь ласка, вкажіть обидві дати періоду.');
      return;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end < start) {
      setErrorMessage('Дата завершення не може бути раніше дати початку.');
      return;
    }

    const deadlineCheck = checkSubmissionDeadline(start);
    if (!deadlineCheck.isValid) {
      setErrorMessage(deadlineCheck.error || 'Помилка дедлайну.');
      return;
    }

    const diffTime = Math.abs(end.getTime() - start.getTime());
    const daysRequested = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    if (daysRequested > balances.totalAvailable) {
      setErrorMessage(
        `Недостатньо днів. Запитано: ${daysRequested}, доступно разом із буфером: ${balances.totalAvailable}`
      );
      return;
    }

    const occupancyCheck = validateOccupancy(start, end, existingRequests, user.id);
    if (!occupancyCheck.isValid) {
      setErrorMessage(occupancyCheck.error || 'Конфлікт обраних дат.');
      return;
    }

    const isFirstWeek =
      (start.getDate() >= 1 && start.getDate() <= 7) ||
      (end.getDate() >= 1 && end.getDate() <= 7);

    setLoading(true);
    try {
      await onSubmitRequest({
        startDate,
        endDate,
        daysCount: daysRequested,
        isFirstWeek,
      });
      alert('Заявку успішно відправлено на погодження тімліду!');
      setStartDate('');
      setEndDate('');
    } catch (err: any) {
      setErrorMessage(err.message || 'Виникла помилка під час збереження.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-2xl shadow-sm border border-slate-200">
      <div className="flex justify-between items-start mb-6 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Бронювання відпустки</h2>
          <p className="text-sm text-slate-500 mt-0.5">Співробітник: {user.fullName}</p>
        </div>
        <span className="text-xs font-medium px-3 py-1.5 bg-amber-50 text-amber-800 rounded-full border border-amber-200">
          Дедлайн на наступний місяць: до 20-го
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="p-4 bg-emerald-50/60 border border-emerald-200/60 rounded-xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
            Нараховані дні (факт)
          </span>
          <div className="text-3xl font-black text-emerald-950 mt-1">{balances.accruedDays} дн.</div>
          <span className="text-xs text-emerald-700 mt-1 block">+2 дні за кожен відпрацьований місяць</span>
        </div>

        <div className="p-4 bg-blue-50/60 border border-blue-200/60 rounded-xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-800">
            Під питанням (буфер)
          </span>
          <div className="text-3xl font-black text-blue-950 mt-1">+{balances.pendingDays} дн.</div>
          <span className="text-xs text-blue-700 mt-1 block">Аванс за поточний місяць у процесі</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Початок відпустки</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-600 focus:outline-none transition"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Завершення відпустки</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-600 focus:outline-none transition"
              required
            />
          </div>
        </div>

        <div className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl text-xs text-slate-600 space-y-1">
          <p>• Не більше <strong>4 співробітників</strong> у відпустці одночасно в будь-який день.</p>
          <p>• Перший тиждень місяця (1–7 число) доступний максимум для <strong>1 людини</strong> (йде на узгодження ліду).</p>
        </div>

        {errorMessage && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">
            {errorMessage}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm rounded-xl transition duration-150 disabled:opacity-50"
        >
          {loading ? 'Перевірка правил...' : 'Відправити на погодження'}
        </button>
      </form>
    </div>
  );
}