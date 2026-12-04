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

  const commitHash = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || 'dev';

  const syncWithServer = async () => {
    try {
      const res = await fetch('/api/vacations', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.requests) setRequests(data.requests);
        if (data.registeredUsers && data.registeredUsers.length > 0) setRegisteredUsers(data.registeredUsers);
        if (data.leadEmails && data.leadEmails.length > 0) setLeadEmails(data.leadEmails);
      }
    } catch (err) {
      console.error('Помилка синхронізації:', err);
    }
  };

  const saveToServer = async (
    newRequests = requests,
    newUsers = registeredUsers,
    newLeads = leadEmails
  ) => {
    try {
      await fetch('/api/vacations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: newRequests,
          registeredUsers: newUsers,
          leadEmails: newLeads,
        }),
      });
    } catch (err) {
      console.error('Помилка збереження:', err);
    }
  };

  useEffect(() => {
    try {
      const localSession = localStorage.getItem('vacation_current_user');
      if (localSession) setUser(JSON.parse(localSession));
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoaded(true);
    }

    syncWithServer();
    const interval = setInterval(syncWithServer, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      if (user) {
        localStorage.setItem('vacation_current_user', JSON.stringify(user));
      } else {
        localStorage.removeItem('vacation_current_user');
      }
    }
  }, [user, isLoaded]);

  const handleAddRequest = async (reqData: Omit<VacationRequest, 'id' | 'status'>) => {
    const autoApprove = !reqData.uses_advance && !reqData.is_first_week;
    const newReq: VacationRequest = {
      ...reqData,
      id: String(Date.now()),
      status: autoApprove ? 'approved' : 'pending',
    };
    const updated = [...requests, newReq];
    setRequests(updated);
    await saveToServer(updated, registeredUsers, leadEmails);
  };

  const handleApprove = async (id: string) => {
    const updated = requests.map((r) => (r.id === id ? { ...r, status: 'approved' as const } : r));
    setRequests(updated);
    await saveToServer(updated, registeredUsers, leadEmails);
  };

  const handleReject = async (id: string, comment: string) => {
    const updated = requests.map((r) => (r.id === id ? { ...r, status: 'rejected' as const, lead_comment: comment } : r));
    setRequests(updated);
    await saveToServer(updated, registeredUsers, leadEmails);
  };

  const handleCancelOrDeleteRequest = async (id: string) => {
    const updated = requests.filter((r) => r.id !== id);
    setRequests(updated);
    await saveToServer(updated, registeredUsers, leadEmails);
  };

  const handleGrantLeadRole = async (email: string) => {
    const clean = email.trim().toLowerCase();
    if (!leadEmails.includes(clean)) {
      const updatedLeads = [...leadEmails, clean];
      setLeadEmails(updatedLeads);
      await saveToServer(requests, registeredUsers, updatedLeads);
    }
  };

  const handleRemoveLeadRole = async (email: string) => {
    const updatedLeads = leadEmails.filter((e) => e !== email);
    setLeadEmails(updatedLeads);
    await saveToServer(requests, registeredUsers, updatedLeads);
  };

  const handleDeleteUser = async (email: string) => {
    const updatedUsers = registeredUsers.filter((u) => u.email !== email);
    const updatedLeads = leadEmails.filter((e) => e !== email);
    setRegisteredUsers(updatedUsers);
    setLeadEmails(updatedLeads);
    if (user && user.email === email) setUser(null);
    await saveToServer(requests, updatedUsers, updatedLeads);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    const cleanEmail = emailInput.trim().toLowerCase();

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
      const updatedUsers = [...registeredUsers, newUser];
      setRegisteredUsers(updatedUsers);
      setUser({ email: newUser.email, fullName: newUser.fullName, hireDate: newUser.hireDate });
      await saveToServer(requests, updatedUsers, leadEmails);
    } else {
      const found = registeredUsers.find((u) => u.email === cleanEmail);
      if (!found) {
        setAuthError('Користувача не знайдено.');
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

  if (!isLoaded) return null;

  if (!user) {
    return (
      <main className="min-h-screen bg-[#0B0F19] flex flex-col items-center justify-between p-4">
        <div className="w-full max-w-md my-auto p-8 bg-[#101726] border border-[#1E2A45] rounded-3xl shadow-2xl space-y-6">
          <div className="flex bg-[#0B0F19] p-1 rounded-2xl text-xs font-bold border border-[#1E2A45]">
            <button
              type="button"
              onClick={() => { setAuthMode('login'); setAuthError(null); }}
              className={`flex-1 py-2.5 rounded-xl transition ${authMode === 'login' ? 'bg-cyan-500 text-slate-950 font-black' : 'text-slate-400'}`}
            >
              Вхід
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('register'); setAuthError(null); }}
              className={`flex-1 py-2.5 rounded-xl transition ${authMode === 'register' ? 'bg-cyan-500 text-slate-950 font-black' : 'text-slate-400'}`}
            >
              Реєстрація
            </button>
          </div>

          <div>
            <h2 className="text-xl font-black text-white">
              {authMode === 'login' ? 'Авторизація в порталі ShiftON' : 'Реєстрація співробітника'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Введіть дані для входу або створення акаунту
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
              <>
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

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Дата початку роботи (найму)</label>
                  <input
                    type="date"
                    value={hireDateInput}
                    onChange={(e) => setHireDateInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0B0F19] border border-[#1E2A45] rounded-xl text-sm text-slate-200 outline-none focus:border-cyan-400"
                    required
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Пароль</label>
              <input
                type="password"
                placeholder="Вкажіть ваш пароль"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0B0F19] border border-[#1E2A45] rounded-xl text-sm text-slate-200 outline-none focus:border-cyan-400"
                required
              />
            </div>

            {authError && <div className="p-3 bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs rounded-xl">{authError}</div>}

            <button type="submit" className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm rounded-xl transition">
              {authMode === 'login' ? 'Увійти' : 'Зареєструватися'}
            </button>
          </form>
        </div>

        <footer className="py-2 text-center text-[11px] font-mono text-slate-500">
          ShiftON build: <span className="text-cyan-400 font-semibold">{commitHash}</span>
        </footer>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col justify-between">
      <div>
        <header className="bg-[#101726]/90 border-b border-[#1E2A45] sticky top-0 z-50 backdrop-blur-md">
          <div className="max-w-[1500px] mx-auto px-4 py-3 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="text-2xl font-black italic bg-gradient-to-r from-amber-300 via-cyan-400 to-blue-500 bg-clip-text text-transparent">У</div>
              <div>
                <div className="text-xs font-semibold text-slate-300">Підтримці</div>
                <div className="text-base font-black text-white">ShiftON</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold">{user.fullName} ({user.email})</span>
              <button onClick={() => setUser(null)} className="px-3 py-1 bg-rose-950 text-rose-300 rounded-full text-xs font-bold border border-rose-800">
                Вийти
              </button>
            </div>
          </div>
        </header>

        <div className="max-w-[1500px] mx-auto p-4 sm:p-6 space-y-6">
          {isLead && (
            <div className="flex gap-2 border-b border-[#1E2A45] pb-4">
              <button onClick={() => setActiveTab('booking')} className={`px-4 py-2 rounded-xl text-xs font-bold ${activeTab === 'booking' ? 'bg-cyan-500 text-slate-950' : 'bg-[#101726] text-slate-400'}`}>
                👁️ Календар відпусток
              </button>
              <button onClick={() => setActiveTab('admin')} className={`px-4 py-2 rounded-xl text-xs font-bold ${activeTab === 'admin' ? 'bg-cyan-500 text-slate-950' : 'bg-[#101726] text-slate-400'}`}>
                ⚙️ До Тімлідської (Погодження)
              </button>
            </div>
          )}

          {activeTab === 'booking' || !isLead ? (
            <VacationBooking user={user} requests={requests} onAddRequest={handleAddRequest} onCancelRequest={handleCancelOrDeleteRequest} />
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

      <footer className="py-4 text-center border-t border-[#1E2A45]/40 mt-8 text-[11px] font-mono text-slate-500">
        ShiftON build: <span className="text-cyan-400 font-semibold">{commitHash}</span>
      </footer>
    </main>
  );
}