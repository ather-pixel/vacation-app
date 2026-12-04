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
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUser[]>([]);
  const [leadEmails, setLeadEmails] = useState<string[]>(['oleksii.shalda@checkbox.ua']);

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
  const [authMode, setAuthMode] = useState<'register' | 'login' | 'reset'>('register');
  
  const [emailInput, setEmailInput] = useState('oleksii.shalda@checkbox.ua');
  const [passwordInput, setPasswordInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('Олексій Шалда');
  const [hireDateInput, setHireDateInput] = useState('2024-05-08');
  
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'booking' | 'admin'>('booking');

  useEffect(() => {
    try {
      const localUsers = localStorage.getItem('vacation_users');
      const localLeads = localStorage.getItem('vacation_leads');
      const localReqs = localStorage.getItem('vacation_requests');
      const localSession = localStorage.getItem('vacation_current_user');
      const savedEmail = localStorage.getItem('vacation_remembered_email');

      if (localUsers) setRegisteredUsers(JSON.parse(localUsers));
      if (localLeads) {
        const parsedLeads: string[] = JSON.parse(localLeads);
        if (!parsedLeads.includes('oleksii.shalda@checkbox.ua')) {
          parsedLeads.push('oleksii.shalda@checkbox.ua');
        }
        setLeadEmails(parsedLeads);
      }
      if (localReqs) setRequests(JSON.parse(localReqs));
      if (localSession) setUser(JSON.parse(localSession));
      if (savedEmail) setEmailInput(savedEmail);
    } catch (e) {
      console.error('Помилка зчитування з localStorage:', e);
    } finally {
      setIsLoaded(true);
    }
  }, []);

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

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    const cleanEmail = emailInput.trim().toLowerCase();

    if (authMode === 'reset') {
      const exists = registeredUsers.some((u) => u.email === cleanEmail);
      if (!exists) {
        setAuthError('Акаунт з такою поштою не знайдено.');
        return;
      }

      setRegisteredUsers((prev) => prev.filter((u) => u.email !== cleanEmail));
      setAuthSuccess('Акаунт успішно скинуто! Перейдіть у вкладку "Реєстрація" та створіть його заново.');
      setAuthMode('register');
      return;
    }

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
        setAuthError('Невірний пароль! Спробуйте ще раз або скиньте акаунт.');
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

  if (!user) {
    return (
      <main className="min-h-screen bg-[#0B0F19] flex items-center justify-center p-4">
        <div className="w-full max-w-md p-8 bg-[#101726] border border-[#1E2A45] rounded-3xl shadow-2xl space-y-6">
          <div className="flex bg-[#0B0F19] p-1 rounded-2xl text-xs font-bold border border-[#1E2A45]">
            <button
              type="button"
              onClick={() => { setAuthMode('register'); setAuthError(null); setAuthSuccess(null); }}
              className={`flex-1 py-2.5 rounded-xl transition ${
                authMode === 'register' ? 'bg-cyan-500 text-slate-950 font-black shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Реєстрація
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('login'); setAuthError(null); setAuthSuccess(null); }}
              className={`flex-1 py-2.5 rounded-xl transition ${
                authMode === 'login' ? 'bg-cyan-500 text-slate-950 font-black shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Вхід
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('reset'); setAuthError(null); setAuthSuccess(null); }}
              className={`flex-1 py-2.5 rounded-xl transition ${
                authMode === 'reset' ? 'bg-rose-950/80 text-rose-300 border border-rose-800' : 'text-slate-500 hover:text-rose-400'
              }`}
            >
              Скинути
            </button>
          </div>

          <div>
            <h2 className="text-xl font-black text-white">
              {authMode === 'register' && 'Реєстрація співробітника'}
              {authMode === 'login' && 'Авторизація в порталі'}
              {authMode === 'reset' && 'Скидання акаунту'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {authMode === 'register' && 'Створіть свій профіль із власним паролем'}
              {authMode === 'login' && 'Увійдіть для бронювання відпусток'}
              {authMode === 'reset' && 'Введіть email для перереєстрації'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Email</label>
              <input
                type="email"
                placeholder="oleksii.shalda@checkbox.ua"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0B0F19] border border-[#1E2A45] rounded-xl text-sm text-slate-200 outline-none focus:border-cyan-400"
                required
              />
            </div>

            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">ПІБ (Повне ім'я)</label>
                <input
                  type="text"
                  placeholder="Олексій Шалда"
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0B0F19] border border-[#1E2A45] rounded-xl text-sm text-slate-200 outline-none focus:border-cyan-400"
                  required
                />
              </div>
            )}

            {authMode !== 'reset' && (
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Пароль</label>
                <input
                  type="password"
                  placeholder="Вкажіть надійний пароль"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0B0F19] border border-[#1E2A45] rounded-xl text-sm text-slate-200 outline-none focus:border-cyan-400"
                  required
                />
              </div>
            )}

            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Дата початку роботи</label>
                <input
                  type="date"
                  value={hireDateInput}
                  onChange={(e) => setHireDateInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0B0F19] border border-[#1E2A45] rounded-xl text-sm text-slate-200 outline-none focus:border-cyan-400"
                  required
                />
              </div>
            )}

            {authError && (
              <div className="p-3 bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs rounded-xl font-medium">
                {authError}
              </div>
            )}

            {authSuccess && (
              <div className="p-3 bg-emerald-950/60 border border-emerald-800/80 text-emerald-300 text-xs rounded-xl font-medium">
                {authSuccess}
              </div>
            )}

            <button
              type="submit"
              className={`w-full py-3 text-slate-950 font-bold text-sm rounded-xl transition ${
                authMode === 'reset' ? 'bg-rose-500 hover:bg-rose-400 text-white' : 'bg-cyan-500 hover:bg-cyan-400'
              }`}
            >
              {authMode === 'register' && 'Зареєструватися'}
              {authMode === 'login' && 'Увійти'}
              {authMode === 'reset' && 'Видалити акаунт для перереєстрації'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0B0F19] text-slate-100">
      {/* Шапка профілю із точним дизайном брендингу: "УПідтримці SHiRON" */}
      <header className="bg-[#101726]/90 border-b border-[#1E2A45] sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-[1500px] mx-auto px-4 py-3 flex flex-col sm:flex-row justify-between items-center gap-3">
          
          {/* Брендінг з image_ac8f47.png */}
          <div className="flex items-center gap-3">
            <div className="text-2xl font-black italic tracking-tighter bg-gradient-to-r from-amber-300 via-cyan-400 to-blue-500 bg-clip-text text-transparent px-1">
              У
            </div>
            <div className="leading-tight">
              <div className="text-xs font-semibold text-slate-300 tracking-wide">Підтримці</div>
              <div className="text-base font-black text-white tracking-wider">SHiRON</div>
            </div>
          </div>

          {/* Правий блок користувача зі скріншоту image_ac8f47 */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 bg-[#0B0F19] px-4 py-1.5 rounded-full border border-[#1E2A45]">
              <div className="w-6 h-6 rounded-full bg-slate-800 text-amber-400 flex items-center justify-center text-xs font-bold border border-amber-400/40">
                О
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-slate-100">{user.fullName}</div>
                <div className="text-[10px] text-slate-400 font-mono">{user.email}</div>
              </div>
            </div>

            <button
              onClick={() => {
                setUser(null);
                localStorage.removeItem('vacation_current_user');
              }}
              className="px-4 py-1.5 bg-[#0B0F19] hover:bg-rose-950/40 text-rose-300 rounded-full text-xs font-bold border border-[#1E2A45] hover:border-rose-800/60 transition"
            >
              Вийти
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1500px] mx-auto p-4 sm:p-6 space-y-6">
        {isLead && (
          <div className="flex gap-2 border-b border-[#1E2A45] pb-4">
            <button
              onClick={() => setActiveTab('booking')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'booking'
                  ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/10'
                  : 'bg-[#101726] text-slate-400 border border-[#1E2A45] hover:text-white'
              }`}
            >
              👁️ Календар відпусток
            </button>
            <button
              onClick={() => setActiveTab('admin')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'admin'
                  ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/10'
                  : 'bg-[#101726] text-slate-400 border border-[#1E2A45] hover:text-white'
              }`}
            >
              ⚙️ До Тімлідської (Погодження)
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