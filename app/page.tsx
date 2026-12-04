'use client';

import React, { useState, useEffect } from 'react';
import VacationBooking from '../components/VacationBooking';
import AdminDashboard from '../components/AdminDashboard';
import { VacationRequest } from '../lib/vacationRules';

interface RegisteredUser {
  email: string;
  fullName: string;
  password: string;
  hireDate: string;
}

export default function Home() {
  const [isLoaded, setIsLoaded] = useState(false);

  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUser[]>([
    {
      email: 'admin@company.com',
      fullName: 'Головний Адмін',
      password: 'admin',
      hireDate: '2024-01-01',
    },
  ]);

  const [leadEmails, setLeadEmails] = useState<string[]>(['admin@company.com']);

  const [requests, setRequests] = useState<VacationRequest[]>([
    {
      id: '1',
      user_id: 'colleague@co.com',
      user_email: 'colleague@co.com',
      user_name: 'Іван Франко',
      start_date: '2027-06-01',
      end_date: '2027-06-05',
      days_count: 5,
      status: 'pending',
      is_first_week: true,
    },
  ]);

  const [user, setUser] = useState<{ email: string; fullName: string; hireDate: string } | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [hireDateInput, setHireDateInput] = useState('2025-01-15');
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'booking' | 'admin'>('booking');

  // Зчитування з localStorage при завантаженні
  useEffect(() => {
    try {
      const localUsers = localStorage.getItem('vacation_users');
      const localLeads = localStorage.getItem('vacation_leads');
      const localReqs = localStorage.getItem('vacation_requests');

      if (localUsers) setRegisteredUsers(JSON.parse(localUsers));
      if (localLeads) setLeadEmails(JSON.parse(localLeads));
      if (localReqs) setRequests(JSON.parse(localReqs));
    } catch (e) {
      console.error('Помилка зчитування з localStorage:', e);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Автоматичне збереження при змінах
  useEffect(() => {
    if (isLoaded) localStorage.setItem('vacation_users', JSON.stringify(registeredUsers));
  }, [registeredUsers, isLoaded]);

  useEffect(() => {
    if (isLoaded) localStorage.setItem('vacation_leads', JSON.stringify(leadEmails));
  }, [leadEmails, isLoaded]);

  useEffect(() => {
    if (isLoaded) localStorage.setItem('vacation_requests', JSON.stringify(requests));
  }, [requests, isLoaded]);

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const cleanEmail = emailInput.trim().toLowerCase();

    if (authMode === 'register') {
      const existing = registeredUsers.find((u) => u.email === cleanEmail);
      if (existing) {
        setAuthError('Користувач із цією поштою вже зареєстрований! Перейдіть до Входу.');
        return;
      }

      const newUser: RegisteredUser = {
        email: cleanEmail,
        fullName: fullNameInput.trim(),
        password: passwordInput,
        hireDate: hireDateInput,
      };

      setRegisteredUsers((prev) => [...prev, newUser]);
      setUser({ email: newUser.email, fullName: newUser.fullName, hireDate: newUser.hireDate });
    } else {
      const found = registeredUsers.find((u) => u.email === cleanEmail);
      if (!found) {
        setAuthError('Користувача з такою поштою не знайдено. Спочатку зареєструйтесь.');
        return;
      }

      if (found.password !== passwordInput) {
        setAuthError('Невірний пароль! Спробуйте ще раз.');
        return;
      }

      setUser({ email: found.email, fullName: found.fullName, hireDate: found.hireDate });
    }
  };

  const isLead = user && leadEmails.includes(user.email);

  const handleAddRequest = (reqData: Omit<VacationRequest, 'id' | 'status'>) => {
    const newReq: VacationRequest = {
      ...reqData,
      id: String(Date.now()),
      status: 'pending',
    };
    setRequests((prev) => [...prev, newReq]);
  };

  const handleApprove = (id: string) => {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'approved' } : r)));
  };

  const handleReject = (id: string, comment: string) => {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'rejected', lead_comment: comment } : r)));
  };

  const handleGrantLeadRole = (email: string) => {
    if (!leadEmails.includes(email)) {
      setLeadEmails((prev) => [...prev, email]);
    }
  };

  const handleRemoveLeadRole = (email: string) => {
    setLeadEmails((prev) => prev.filter((e) => e !== email));
  };

  if (!isLoaded) return null;

  if (!user) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-sm border border-slate-200 space-y-6">
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => { setAuthMode('login'); setAuthError(null); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                authMode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Вхід
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('register'); setAuthError(null); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                authMode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Реєстрація
            </button>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {authMode === 'login' ? 'Авторизація в порталі' : 'Реєстрація нового співробітника'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {authMode === 'login'
                ? 'Вкажіть ваш email та пароль для входу'
                : 'Заповніть форму для розрахунку відпустки та верифікації'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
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

            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ПІБ (Повне ім'я)</label>
                <input
                  type="text"
                  placeholder="Шевченко Тарас Григорович"
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-slate-900"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Пароль</label>
              <input
                type="password"
                placeholder="••••••••"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full px-3.5 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>

            {authMode === 'register' && (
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
            )}

            {authError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
                {authError}
              </div>
            )}

            <button type="submit" className="w-full py-3 bg-slate-900 text-white rounded-xl font-medium text-sm hover:bg-slate-800 transition">
              {authMode === 'login' ? 'Увійти' : 'Зареєструватися'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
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

        {isLead && (
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('booking')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'booking' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border hover:bg-slate-50'
              }`}
            >
              📅 Календар та Бронювання
            </button>
            <button
              onClick={() => setActiveTab('admin')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'admin' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border hover:bg-slate-50'
              }`}
            >
              ⚙️ Кабінет Тімліда (Погодження)
            </button>
          </div>
        )}

        {activeTab === 'booking' || !isLead ? (
          <VacationBooking user={user} requests={requests} onAddRequest={handleAddRequest} />
        ) : (
          <AdminDashboard
            requests={requests}
            onApprove={handleApprove}
            onReject={handleReject}
            onGrantLeadRole={handleGrantLeadRole}
            onRemoveLeadRole={handleRemoveLeadRole}
            leadEmails={leadEmails}
          />
        )}
      </div>
    </main>
  );
}