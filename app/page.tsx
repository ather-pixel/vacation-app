'use client';

import React, { useState, useEffect } from 'react';
import VacationBooking from '../components/VacationBooking';
import AdminDashboard from '../components/AdminDashboard';
import { VacationRequest } from '../lib/vacationRules';

interface RegisteredUser {
  email: string;
  fullName: string;
  hireDate: string;
}

export default function Home() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUser[]>([]);
  const [leadEmails, setLeadEmails] = useState<string[]>([]);
  const [allowedEmails, setAllowedEmails] = useState<string[]>([]);

  const [requests, setRequests] = useState<VacationRequest[]>([]);
  const [user, setUser] = useState<RegisteredUser | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [hireDateInput, setHireDateInput] = useState('2024-05-08');

  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);
  const [activeTab, setActiveTab] = useState<'booking' | 'admin'>('booking');

  const commitHash = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || 'dev';

  const syncWithServer = async () => {
    try {
      const res = await fetch('/api/vacations', { cache: 'no-store' });
      if (res.status === 401) {
        setUser(null);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.requests)) setRequests(data.requests);
        if (Array.isArray(data.registeredUsers)) {
          setRegisteredUsers(data.registeredUsers);
          setUser((prev) => {
            if (!prev) return null;
            const freshSelf = data.registeredUsers.find(
              (u: RegisteredUser) => u.email.toLowerCase() === prev.email.toLowerCase()
            );
            return freshSelf || null;
          });
        }
        if (Array.isArray(data.leadEmails)) setLeadEmails(data.leadEmails);
        if (Array.isArray(data.allowedEmails)) setAllowedEmails(data.allowedEmails);
      }
    } catch (err) {
      console.error('Помилка синхронізації:', err);
    }
  };

  const sendMutation = async (payload: Record<string, unknown>) => {
    try {
      const res = await fetch('/api/vacations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(data.error || 'Помилка виконання операції.');
        await syncWithServer();
        return false;
      }

      if (Array.isArray(data.requests)) setRequests(data.requests);
      if (Array.isArray(data.registeredUsers)) setRegisteredUsers(data.registeredUsers);
      if (Array.isArray(data.leadEmails)) setLeadEmails(data.leadEmails);
      if (Array.isArray(data.allowedEmails)) setAllowedEmails(data.allowedEmails);
      return true;
    } catch (err) {
      console.error('Помилка запиту:', err);
      alert('Помилка зʼєднання із сервером.');
      return false;
    }
  };

  useEffect(() => {
    const initSession = async () => {
      try {
        localStorage.removeItem('vacation_current_user');

        const res = await fetch('/api/auth', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated && data.user) {
            setUser(data.user);
            await syncWithServer();
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoaded(true);
      }
    };

    initSession();
  }, []);

  useEffect(() => {
    if (!user) return;
    const interval = setInterval(syncWithServer, 4000);
    return () => clearInterval(interval);
  }, [user?.email]);

  const handleAddRequest = async (reqData: Omit<VacationRequest, 'id' | 'status'>) => {
    await sendMutation({
      action: 'add_request',
      start_date: reqData.start_date,
      end_date: reqData.end_date,
    });
  };

  const handleApprove = async (id: string) => {
    await sendMutation({ action: 'approve_request', id });
  };

  const handleReject = async (id: string, comment: string) => {
    await sendMutation({ action: 'reject_request', id, comment });
  };

  const handleCancelOrDeleteRequest = async (id: string) => {
    await sendMutation({ action: 'cancel_request', id });
  };

  const handleGrantLeadRole = async (email: string) => {
    await sendMutation({ action: 'grant_lead', email });
  };

  const handleRemoveLeadRole = async (email: string) => {
    await sendMutation({ action: 'remove_lead', email });
  };

  const handleAddAllowedEmail = async (email: string) => {
    await sendMutation({ action: 'add_allowed_email', email });
  };

  const handleRemoveAllowedEmail = async (email: string) => {
    await sendMutation({ action: 'remove_allowed_email', email });
  };

  const handleDeleteUser = async (email: string) => {
    const ok = await sendMutation({ action: 'delete_user', email });
    if (ok && user && user.email.toLowerCase() === email.toLowerCase()) {
      await handleLogout();
    }
  };

  const handleUpdateUserHireDate = async (email: string, newHireDate: string) => {
    await sendMutation({ action: 'update_hire_date', email, hireDate: newHireDate });
  };

  const handleResetUserPassword = async (email: string, newPassword: string) => {
    return sendMutation({ action: 'reset_user_password', email, newPassword });
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
    } catch (e) {
      console.error(e);
    } finally {
      setUser(null);
      setRequests([]);
      setRegisteredUsers([]);
      setLeadEmails([]);
      setAllowedEmails([]);
      setActiveTab('booking');
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsSubmittingAuth(true);

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: authMode,
          email: emailInput.trim().toLowerCase(),
          password: passwordInput,
          fullName: fullNameInput.trim(),
          hireDate: hireDateInput,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setAuthError(data.error || 'Помилка авторизації.');
        return;
      }

      setUser(data.user);
      setPasswordInput('');
      await syncWithServer();
    } catch (err) {
      console.error(err);
      setAuthError('Помилка зʼєднання із сервером.');
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const isLead = user && leadEmails.map((e) => e.toLowerCase()).includes(user.email.toLowerCase());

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
              {authMode === 'login' ? 'Графіки та відпустки' : 'Реєстрація співробітника'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {authMode === 'login'
                ? 'Введіть дані для входу в акаунт'
                : 'Реєстрація доступна для пошт, доданих Тімлідом'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Email</label>
              <input
                type="email"
                placeholder="name@gmail.com"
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
                    placeholder="Іван Іванов"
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
                placeholder={authMode === 'register' ? 'Мінімум 6 символів' : 'Вкажіть ваш пароль'}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0B0F19] border border-[#1E2A45] rounded-xl text-sm text-slate-200 outline-none focus:border-cyan-400"
                required
              />
            </div>

            {authError && (
              <div className="p-3 bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs rounded-xl">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmittingAuth}
              className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-bold text-sm rounded-xl transition"
            >
              {isSubmittingAuth
                ? 'Зачекайте...'
                : authMode === 'login'
                ? 'Увійти'
                : 'Зареєструватися'}
            </button>
          </form>
        </div>

        <footer className="py-2 text-center text-[11px] font-mono text-slate-500">
          build: <span className="text-cyan-400 font-semibold">{commitHash}</span>
        </footer>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col justify-between">
      <div>
        <header className="bg-[#101726]/90 border-b border-[#1E2A45] sticky top-0 z-50 backdrop-blur-md">
          <div className="max-w-[1500px] mx-auto px-4 py-3 flex justify-between items-center">
            <div className="flex items-center">
              <div className="text-base font-black text-white">Графіки та відпустки</div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold">{user.fullName} ({user.email})</span>
              <button
                onClick={handleLogout}
                className="px-3 py-1 bg-rose-950 text-rose-300 rounded-full text-xs font-bold border border-rose-800"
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
                className={`px-4 py-2 rounded-xl text-xs font-bold ${
                  activeTab === 'booking' ? 'bg-cyan-500 text-slate-950' : 'bg-[#101726] text-slate-400'
                }`}
              >
                👁️ Календар відпусток
              </button>
              <button
                onClick={() => setActiveTab('admin')}
                className={`px-4 py-2 rounded-xl text-xs font-bold ${
                  activeTab === 'admin' ? 'bg-cyan-500 text-slate-950' : 'bg-[#101726] text-slate-400'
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
              leadEmails={leadEmails}
              allowedEmails={allowedEmails}
              onApprove={handleApprove}
              onReject={handleReject}
              onDeleteRequest={handleCancelOrDeleteRequest}
              onGrantLeadRole={handleGrantLeadRole}
              onRemoveLeadRole={handleRemoveLeadRole}
              onAddAllowedEmail={handleAddAllowedEmail}
              onRemoveAllowedEmail={handleRemoveAllowedEmail}
              onDeleteUser={handleDeleteUser}
              onUpdateUserHireDate={handleUpdateUserHireDate}
              onResetUserPassword={handleResetUserPassword}
            />
          )}
        </div>
      </div>

      <footer className="py-4 text-center border-t border-[#1E2A45]/40 mt-8 text-[11px] font-mono text-slate-500">
        build: <span className="text-cyan-400 font-semibold">{commitHash}</span>
      </footer>
    </main>
  );
}