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

const DEFAULT_USERS: RegisteredUser[] = [
  { email: 'user1@checkbox.ua', fullName: 'Анна Ковальчук', password: 'password123', hireDate: '2024-01-15' },
  { email: 'user2@checkbox.ua', fullName: 'Дмитро Бондаренко', password: 'password123', hireDate: '2024-02-01' },
  { email: 'user3@checkbox.ua', fullName: 'Марія Мельник', password: 'password123', hireDate: '2024-03-10' },
  { email: 'user4@checkbox.ua', fullName: 'Сергій Ткаченко', password: 'password123', hireDate: '2024-04-05' },
];

export default function Home() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUser[]>(DEFAULT_USERS);
  const [leadEmails, setLeadEmails] = useState<string[]>(['oleksii.shalda@checkbox.ua']);

  const [requests, setRequests] = useState<VacationRequest[]>([]);
  const [user, setUser] = useState<{ email: string; fullName: string; hireDate: string } | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'reset'>('login');
  
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [hireDateInput, setHireDateInput] = useState('2024-05-08');
  
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'booking' | 'admin'>('booking');

  // Автоматичне зчитування хешу комміту Vercel
  const commitHash = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || 'dev';

  useEffect(() => {
    try {
      const localUsers = localStorage.getItem('vacation_users');
      const localLeads = localStorage.getItem('vacation_leads');
      const localReqs = localStorage.getItem('vacation_requests');
      const localSession = localStorage.getItem('vacation_current_user');

      if (localUsers) {
        const parsed: RegisteredUser[] = JSON.parse(localUsers);
        const merged = [...parsed];
        DEFAULT_USERS.forEach((u) => {
          if (!merged.some((m) => m.email === u.email)) merged.push(u);
        });
        setRegisteredUsers(merged);
      } else {
        setRegisteredUsers(DEFAULT_USERS);
      }

      if (localLeads) setLeadEmails(JSON.parse(localLeads));
      if (localReqs) setRequests(JSON.parse(localReqs));
      if (localSession) setUser(JSON.parse(localSession));
    } catch (e) {
      console.error('Помилка зчитування з localStorage:', e);
    } finally {
      setIsLoaded(true);
    }

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'vacation_requests' && e.newValue) {
        setRequests(JSON.parse(e.newValue));
      }
      if (e.key === 'vacation_leads' && e.newValue) {
        setLeadEmails(JSON.parse(e.newValue));
      }
      if (e.key === 'vacation_users' && e.newValue) {
        setRegisteredUsers(JSON.parse(e.newValue));
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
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
      setAuthSuccess('Акаунт успішно скинуто!');
      setAuthMode('register');
      return;
    }

    if (authMode === 'register') {
      const existing = registeredUsers.find((u) => u.email === cleanEmail);
      if (existing) {
        setAuthError('Користувач із цією поштою вже зареєстрований!');
        return;
      }

      const newUser: RegisteredUser = {
        email: cleanEmail,
        fullName: fullNameInput.trim() || cleanEmail,
        password: passwordInput,
        hireDate: hireDateInput,
      };

      setRegisteredUsers((prev) => [...prev, newUser]);
      setUser({ email: newUser.email, fullName: newUser.fullName, hireDate: newUser.hireDate });
    } else {
      const found = registeredUsers.find((u) => u.email === cleanEmail);
      if (!found) {
        setAuthError('Користувача не знайдено. Зареєструйтесь через вкладку Реєстрація.');
        return;
      }

      if (found.password && found.password !== passwordInput) {
        setAuthError('Невірний пароль!');
        return;
      }

      setUser({ email: found.email, fullName: found.fullName, hireDate: found.hireDate });
    }
  };

  const isLead = user && leadEmails.includes(user.email);

  const handleAddRequest = (reqData: Omit<VacationRequest, 'id' | 'status'>) => {
    const autoApprove = !reqData.uses_advance && !reqData.is_first_week;
    const newReq: VacationRequest = {
      ...reqData,
      id: String(Date.now()),
      status: autoApprove ? 'approved' : 'pending',
    };
    setRequests((prev) => [...prev, newReq]);
  };

  const handleApprove = (id: string) => {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'approved' } : r)));
  };

  const handleReject = (id: string, comment: string) => {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'rejected', lead_comment: comment } : r)));
  };

  const handleCancelOrDeleteRequest = (id: string) => {
    setRequests((prev) => prev.filter((r) => r.id !== id));
  };

  const handleGrantLeadRole = (email: string) => {
    const clean = email.trim().toLowerCase();
    if (!leadEmails.includes(clean)) {
      setLeadEmails((prev) => [...prev, clean]);
    }
  };

  const handleRemoveLeadRole = (email: string) => {
    setLeadEmails((prev) => prev.filter((e) => e !== email));
  };

  const handleDeleteUser = (email: string) => {
    setRegisteredUsers((prev) => prev.filter((u) => u.email !== email));
    setLeadEmails((prev) => prev.filter((e) => e !== email));
    if (user && user.email === email) setUser(null);
  };

  if (!isLoaded) return null;

  if (!user) {
    return (
      <main className="min-h-screen bg-[#0B0F19] flex flex-col items-center justify-between p-4">
        <div className="w-full max-w-md my-auto p-8 bg-[#101726] border border-[#1E2A45] rounded-3xl shadow-2xl space-y-6">
          <div className="flex bg-[#0B0F19] p-1 rounded-2xl text-xs font-bold border border-[#1E2A45]">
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
              onClick={() => { setAuthMode('register'); setAuthError(null); setAuthSuccess(null); }}
              className={`flex-1 py-2.5 rounded-xl transition ${
                authMode === 'register' ? 'bg-cyan-500 text-slate-950 font-black shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Реєстрація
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
              {authMode === 'login' && 'Авторизація в порталі ShiftON'}
              {authMode === 'register' && 'Реєстрація співробітника'}
              {authMode === 'reset' && 'Скидання акаунту'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Введіть пошту та пароль для входу в портал
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Email</label>
              <input
                type="email"
                placeholder="name@checkbox.ua"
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
                  placeholder="Вкажіть пароль"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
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
              {authMode === 'login' && 'Увійти'}
              {authMode === 'register' && 'Зареєструватися'}
              {authMode === 'reset' && 'Скинути'}
            </button>
          </form>
        </div>

        {/* Футер з версією комміту знизу по центру */}
        <footer className="py-2 text-center">
          <span className="text-[11px] font-mono text-slate-500">
            ShiftON build: <span className="text-cyan-400 font-semibold">{commitHash}</span>
          </span>
        </footer>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col justify-between">
      <div>
        <header className="bg-[#101726]/90 border-b border-[#1E2A45] sticky top-0 z-50 backdrop-blur-md">
          <div className="max-w-[1500px] mx-auto px-4 py-3 flex flex-col sm:flex-row justify-between items-center gap-3">
            
            <div className="flex items-center gap-3">
              <div className="text-2xl font-black italic tracking-tighter bg-gradient-to-r from-amber-300 via-cyan-400 to-blue-500 bg-clip-text text-transparent px-1">
                У
              </div>
              <div className="leading-tight">
                <div className="text-xs font-semibold text-slate-300 tracking-wide">Підтримці</div>
                <div className="text-base font-black text-white tracking-wider">ShiftON</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2.5 bg-[#0B0F19] px-4 py-1.5 rounded-full border border-[#1E2A45]">
                <div className="w-6 h-6 rounded-full bg-slate-800 text-amber-400 flex items-center justify-center text-xs font-bold border border-amber-400/40">
                  {user.fullName ? user.fullName[0] : 'U'}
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
            <VacationBooking
              user={user}
              requests={requests}
              onAddRequest={handleAddRequest}
              onCancelRequest={handleCancelOrDeleteRequest}
            />
          ) : (
            <AdminDashboard
              requests={requests}
              registeredUsers={registeredUsers}
              onApprove={handleApprove}
              onReject={handleReject}
              onDeleteRequest={handleCancelOrDeleteRequest}
              onGrantLeadRole={handleGrantLeadRole}
              onRemoveLeadRole={handleRemoveLeadRole}
              onDeleteUser={handleDeleteUser}
              leadEmails={leadEmails}
            />
          )}
        </div>
      </div>

      {/* Футер з версією комміту знизу по центру */}
      <footer className="py-4 text-center border-t border-[#1E2A45]/40 mt-8">
        <span className="text-[11px] font-mono text-slate-500">
          ShiftON build: <span className="text-cyan-400 font-semibold">{commitHash}</span>
        </span>
      </footer>
    </main>
  );
}