'use client';

import React, { useState } from 'react';
import VacationBooking from '../components/VacationBooking';
import AdminDashboard from '../components/AdminDashboard';
import { VacationRequest } from '../lib/vacationRules';

export default function Home() {
  // Авторизований користувач
  const [user, setUser] = useState<{ email: string; fullName: string; hireDate: string } | null>(null);

  // Список email-адрес із роллю Тімліда (за замовчуванням один адмін)
  const [leadEmails, setLeadEmails] = useState<string[]>(['admin@company.com']);

  // Всі заявки
  const [requests, setRequests] = useState<VacationRequest[]>([
    {
      id: '1',
      user_id: 'colleague@co.com',
      user_email: 'colleague@co.com',
      user_name: 'Іван Франко',
      start_date: '2026-06-01',
      end_date: '2026-06-05',
      days_count: 5,
      status: 'pending',
      is_first_week: true,
    },
  ]);

  // Стан полів авторизації
  const [emailInput, setEmailInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [hireDateInput, setHireDateInput] = useState('');
  const [activeTab, setActiveTab] = useState<'booking' | 'admin'>('booking');

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput || !fullNameInput || !hireDateInput) return;
    setUser({
      email: emailInput.trim().toLowerCase(),
      fullName: fullNameInput.trim(),
      hireDate: hireDateInput,
    });
  };

  const isLead = user && leadEmails.includes(user.email);

  const handleAddRequest = (reqData: Omit<VacationRequest, 'id' | 'status'>) => {
    const newReq: VacationRequest = {
      ...reqData,
      id: String(Date.now()),
      status: 'pending',
    };
    setRequests([...requests, newReq]);
  };

  const handleApprove = (id: string) => {
    setRequests(requests.map((r) => (r.id === id ? { ...r, status: 'approved' } : r)));
  };

  const handleReject = (id: string, comment: string) => {
    setRequests(requests.map((r) => (r.id === id ? { ...r, status: 'rejected', lead_comment: comment } : r)));
  };

  const handleGrantLeadRole = (email: string) => {
    if (!leadEmails.includes(email)) {
      setLeadEmails([...leadEmails, email]);
    }
  };

  // 1. Форма входу/реєстрації
  if (!user) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold text-slate-900 mb-1">Авторизація в порталі</h2>
          <p className="text-xs text-slate-500 mb-6">Вкажіть дані для розрахунку відпустки та верифікації</p>

          <form onSubmit={handleAuth} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                placeholder="user@company.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full px-3.5 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ПІБ (Повне ім'я)</label>
              <input
                type="text"
                placeholder="Петренко Петро Петрович"
                value={fullNameInput}
                onChange={(e) => setFullNameInput(e.target.value)}
                className="w-full px-3.5 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Дата початку роботи</label>
              <input
                type="date"
                value={hireDateInput}
                onChange={(e) => setHireDateInput(e.target.value)}
                className="w-full px-3.5 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>

            <button type="submit" className="w-full py-3 bg-slate-900 text-white rounded-xl font-medium text-sm hover:bg-slate-800">
              Увійти в кабінет
            </button>
          </form>
        </div>
      </main>
    );
  }

  // 2. Головне меню та вкладки
  return (
    <main className="min-h-screen bg-slate-100 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Верхня панель профілю */}
        <div className="flex justify-between items-center p-4 bg-white rounded-2xl border border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900">{user.fullName}</h2>
            <p className="text-xs text-slate-500">{user.email} • Працює з {user.hireDate}</p>
          </div>
          <div className="flex items-center gap-3">
            {isLead && (
              <span className="px-2.5 py-1 bg-purple-100 text-purple-900 text-xs font-bold rounded-full">
                👑 Тімлід
              </span>
            )}
            <button onClick={() => setUser(null)} className="text-xs text-rose-600 font-medium hover:underline">
              Вийти
            </button>
          </div>
        </div>

        {/* Перемикач вкладок (для Тімліда) */}
        {isLead && (
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('booking')}
              className={`px-4 py-2 rounded-xl text-xs font-bold ${
                activeTab === 'booking' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border'
              }`}
            >
              📅 Календар та Бронювання
            </button>
            <button
              onClick={() => setActiveTab('admin')}
              className={`px-4 py-2 rounded-xl text-xs font-bold ${
                activeTab === 'admin' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border'
              }`}
            >
              ⚙️ Кабінет Тімліда (Погодження)
            </button>
          </div>
        )}

        {/* Відображення відповідної вкладки */}
        {activeTab === 'booking' || !isLead ? (
          <VacationBooking user={user} requests={requests} onAddRequest={handleAddRequest} />
        ) : (
          <AdminDashboard
            requests={requests}
            onApprove={handleApprove}
            onReject={handleReject}
            onGrantLeadRole={handleGrantLeadRole}
            leadEmails={leadEmails}
          />
        )}
      </div>
    </main>
  );
}