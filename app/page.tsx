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
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'reset'>('login');
  
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [hireDateInput, setHireDateInput] = useState('2025-01-15');
  
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'booking' | 'admin'>('booking');

  // Зчитування з localStorage при відкритті
  useEffect(() => {
    try {
      const localUsers = localStorage.getItem('vacation_users');
      const localLeads = localStorage.getItem('vacation_leads');
      const localReqs = localStorage.getItem('vacation_requests');
      const localSession = localStorage.getItem('vacation_current_user');
      const savedEmail = localStorage.getItem('vacation_remembered_email');

      if (localUsers) {
        const parsed = JSON.parse(localUsers);
        // Гарантуємо наявність admin@company.com
        if (!parsed.some((u: RegisteredUser) => u.email === 'admin@company.com')) {
          parsed.push({
            email: 'admin@company.com',
            fullName: 'Головний Адмін',
            password: 'admin',
            hireDate: '2024-01-01',
          });
        }
        setRegisteredUsers(parsed);
      }
      if (localLeads) setLeadEmails(JSON.parse(localLeads));
      if (localReqs) setRequests(JSON.parse(localReqs));
      if (localSession) setUser(JSON.parse(localSession));
      if (savedEmail) setEmailInput(savedEmail);
    } catch (e) {
      console.error('Помилка зчитування з localStorage:', e);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Автоматичне збереження у localStorage
  useEffect(() => {
    if (isLoaded) localStorage.setItem('vacation_users', JSON.stringify(registeredUsers));
  }, [registeredUsers, isLoaded]);

  useEffect(() => {
    if (isLoaded) localStorage.setItem('vacation_leads', JSON.stringify(leadEmails));
  }, [leadEmails, isLoaded]);

  useEffect(() => {
    if (isLoaded) localStorage.setItem('vacation_requests', JSON.stringify(requests));
  }, [requests, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      if (user) {
        localStorage.setItem('vacation_current_user', JSON.stringify(user));
        localStorage.setItem('vacation_remembered_email', user.email);
      } else {
        localStorage.removeItem('vacation_current_user');
      }
    }
  }, [user, isLoaded]);

  // Форма авторизації / реєстрації / скидання
  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    const cleanEmail = emailInput.trim().toLowerCase();

    if (authMode === 'reset') {
      // Режим скидання/видалення акаунту
      const exists = registeredUsers.some((u) => u.email === cleanEmail);
      if (!exists) {
        setAuthError('Акаунт з такою поштою не знайдено.');
        return;
      }

      setRegisteredUsers((prev) => prev.filter((u) => u.email !== cleanEmail));
      setLeadEmails((prev) => prev.filter((e) => e !== cleanEmail));
      
      setAuthSuccess('Акаунт успішно видалено! Тепер перейдіть у вкладку "Реєстрація" та створіть його заново з правильним паролем.');
      setAuthMode('register');
      return;
    }

    if (authMode === 'register') {
      const existing = registeredUsers.find((u) => u.email === cleanEmail);
      if (existing) {
        setAuthError('Користувач із цією поштою вже зареєстрований! Перейдіть до Входу або Скидання.');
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
      // Вхід
      const found = registeredUsers.find((u) => u.email === cleanEmail);
      if (!found) {
        setAuthError('Користувача з такою поштою не знайдено. Скористайтесь вкладкою "Реєстрація".');
        return;
      }

      if (found.password !== passwordInput) {
        setAuthError('Невірний пароль! Спробуйте ще раз або використайте вкладку "Скинути акаунт".');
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

  const handleDeleteUser = (email: string) => {
    setRegisteredUsers((prev) => prev.filter((u) => u.email !== email));
    setLeadEmails((prev) => prev.filter((e) => e !== email));
    if (user && user.email === email) {
      setUser(null);
    }
  };

  if (!isLoaded) return null;

  // Екран Авторизації / Реєстрації / Скидання
  if (!user) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-sm border border-slate-200 space-y-6">
          {/* Перемикач 3 вкладок */}
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => { setAuthMode('login'); setAuthError(null); setAuthSuccess(null); }}
              className={`flex-1 py-2 rounded-lg transition ${
                authMode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Вхід
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('register'); setAuthError(null); setAuthSuccess(null); }}
              className={`flex-1 py-2 rounded-lg transition ${
                authMode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Реєстрація
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('reset'); setAuthError(null); setAuthSuccess(null); }}
              className={`flex-1 py-2 rounded-lg transition ${
                authMode === 'reset' ? 'bg-rose-50 text-rose-700 shadow-sm' : 'text-slate-500 hover:text-rose-600'
              }`}
            >
              Скинути акаунт
            </button>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {authMode === 'login' && 'Авторизація в порталі'}
              {authMode === 'register' && 'Реєстрація співробітника'}
              {authMode === 'reset' && 'Видалення / Скидання акаунту'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {authMode === 'login' && 'Вкажіть ваш email та пароль для входу'}
              {authMode === 'register' && 'Заповніть форму для розрахунку відпустки'}
              {authMode === 'reset' && 'Введіть email, щоб видалити зіпсований акаунт та зареєструватись заново'}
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

            {authMode !== 'reset' && (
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
            )}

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

            {authSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-medium">
                {authSuccess}
              </div>
            )}

            <button
              type="submit"
              className={`w-full py-3 text-white rounded-xl font-medium text-sm transition ${
                authMode === 'reset' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-slate-900 hover:bg-slate-800'
              }`}
            >
              {authMode === 'login' && 'Увійти'}
              {authMode === 'register' && 'Зареєструватися'}
              {authMode === 'reset' && 'Видалити акаунт для перереєстрації'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  // Головний Кабінет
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
            <button
              onClick={() => {
                setUser(null);
                localStorage.removeItem('vacation_current_user');
              }}
              className="text-xs text-rose-600 font-medium hover:underline"
            >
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
            registeredUsers={registeredUsers}
            onApprove={handleApprove}
            onReject={handleReject}
            onGrantLeadRole={handleGrantLeadRole}
            onRemoveLeadRole={handleRemoveLeadRole}
            onDeleteUser={handleDeleteUser}
            leadEmails={leadEmails}
          />
        )}
      </div>
    </main>
  );
}