'use client';

import {
  WinterBackground,
  WinterSnowBank,
  FrostedCardOverlay,
} from '../components/WinterTheme';
import { SpringBackground, SpringHillBank } from '../components/SpringTheme';
import { SummerBackground, SummerShoreBank } from '../components/SummerTheme';
import { AutumnBackground, AutumnHillBank } from '../components/AutumnTheme';
import { SeasonCardOverlay } from '../components/SeasonCardOverlay';
import {
  SeasonAccessProvider,
  useSeasonTheme,
  SeasonPreference,
  SeasonQuarter,
} from '../lib/seasonTheme';
import React, { useState, useEffect, useMemo } from 'react';
import VacationBooking from '../components/VacationBooking';
import AdminDashboard from '../components/AdminDashboard';
import { VacationRequest } from '../lib/vacationRules';

interface RegisteredUser {
  email: string;
  fullName: string;
  hireDate: string;
}

const SEASON_META: Record<
  SeasonQuarter,
  { icon: string; label: string; title: string }
> = {
  q1: { icon: '❄️', label: 'Зима', title: 'Зима (грудень–лютий)' },
  q2: { icon: '🌸', label: 'Весна', title: 'Весна (березень–травень)' },
  q3: { icon: '🌊', label: 'Літо', title: 'Літо (червень–серпень)' },
  q4: { icon: '🍂', label: 'Осінь', title: 'Осінь (вересень–листопад)' },
};

const SEASON_OPTIONS: { value: SeasonPreference; label: string; title: string }[] = [
  { value: 'auto', label: 'Авто', title: 'Автоматично за поточною порою року' },
  { value: 'q1', label: '❄️', title: 'Зима (грудень–лютий)' },
  { value: 'q2', label: '🌸', title: 'Весна (березень–травень)' },
  { value: 'q3', label: '🌊', title: 'Літо (червень–серпень)' },
  { value: 'q4', label: '🍂', title: 'Осінь (вересень–листопад)' },
  { value: 'off', label: 'Оф', title: 'Вимкнути сезонне оформлення' },
];

const SEASON_STYLE: Record<
  SeasonQuarter,
  { mainBg: string; bar: string; text: string; activePill: string }
> = {
  q1: {
    mainBg: 'bg-[#0B0F19]',
    bar: 'bg-[#070b14] border-cyan-950/60',
    text: 'text-cyan-400',
    activePill: 'bg-cyan-500/25 text-cyan-200 border-cyan-400/50',
  },
  q2: {
    mainBg: 'bg-[#0B1218]',
    bar: 'bg-[#060c10] border-emerald-950/35',
    text: 'text-emerald-300',
    activePill: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
  },
  q3: {
    mainBg: 'bg-[#0C101D]',
    bar: 'bg-[#070a14] border-teal-950/60',
    text: 'text-teal-300',
    activePill: 'bg-teal-500/25 text-teal-200 border-teal-400/50',
  },
  q4: {
    mainBg: 'bg-[#120E10]',
    bar: 'bg-[#0c080a] border-amber-950/60',
    text: 'text-amber-300',
    activePill: 'bg-amber-500/25 text-amber-200 border-amber-400/50',
  },
};

const OFF_STYLE = {
  mainBg: 'bg-[#0B0F19]',
  bar: 'bg-[#070b14] border-cyan-950/60',
  text: 'text-cyan-400',
  activePill: 'bg-slate-700/40 text-slate-200 border-slate-500/50',
};

function SeasonSwitcher({
  preference,
  season,
  onChange,
  className = '',
}: {
  preference: SeasonPreference;
  season: SeasonQuarter | null;
  onChange: (next: SeasonPreference) => void;
  className?: string;
}) {
  const activeStyle = season ? SEASON_STYLE[season].activePill : OFF_STYLE.activePill;

  return (
    <div
      className={`inline-flex items-center gap-0.5 p-0.5 rounded-full bg-[#0B0F19]/90 border border-[#1E2A45] backdrop-blur-md ${className}`}
      role="group"
      aria-label="Вибір сезону"
    >
      {SEASON_OPTIONS.map((opt) => {
        const active = preference === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            title={opt.title}
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`px-2 py-1 rounded-full text-[11px] font-bold transition ${
              active
                ? `${activeStyle} border`
                : 'text-slate-400 border border-transparent hover:text-slate-200'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function SeasonToggleButton({
  autoSeason,
  isEnabled,
  onToggle,
  className = '',
}: {
  autoSeason: SeasonQuarter;
  isEnabled: boolean;
  onToggle: () => void;
  className?: string;
}) {
  const meta = SEASON_META[autoSeason];
  const activePill = SEASON_STYLE[autoSeason].activePill;

  return (
    <button
      type="button"
      onClick={onToggle}
      title={
        isEnabled
          ? `Вимкнути оформлення (${meta.label})`
          : `Увімкнути оформлення (${meta.label})`
      }
      aria-pressed={isEnabled}
      className={`px-3 py-1 rounded-full text-xs font-bold border transition backdrop-blur-md ${
        isEnabled
          ? `${activePill} hover:brightness-110`
          : 'bg-[#0B0F19]/90 text-slate-400 border-[#1E2A45] hover:text-slate-200'
      } ${className}`}
    >
      {meta.icon} {isEnabled ? meta.label : 'Оф'}
    </button>
  );
}

function SeasonBackground({ season }: { season: SeasonQuarter | null }) {
  if (!season) return null;

  return (
    <>
      {season === 'q1' && <WinterBackground />}
      {season === 'q2' && <SpringBackground />}
      {season === 'q3' && <SummerBackground />}
      {season === 'q4' && <AutumnBackground />}

      {/* Глобальний місяць на фоні зліва вгорі — рендериться лише коли сезон увімкнено */}
      <img
        src="/seasons/q1-moon.webp"
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        draggable={false}
        className="pointer-events-none select-none fixed left-4 top-[72px] sm:left-8 sm:top-[80px] lg:left-12 lg:top-[84px] z-[1] hidden md:block w-[88px] sm:w-[104px] lg:w-[118px] h-auto opacity-85"
        style={{
          mixBlendMode: 'screen',
          filter: 'drop-shadow(0 0 24px rgba(186, 230, 253, 0.45))',
        }}
      />
    </>
  );
}

function SeasonFooterBank({
  season,
  treePlacement,
}: {
  season: SeasonQuarter | null;
  treePlacement: 'calendar' | 'admin' | 'auth' | 'none';
}) {
  if (!season) return null;
  if (season === 'q1') return <WinterSnowBank treePlacement={treePlacement} />;
  if (season === 'q2') return <SpringHillBank treePlacement={treePlacement} />;
  if (season === 'q3') return <SummerShoreBank treePlacement={treePlacement} />;
  return <AutumnHillBank treePlacement={treePlacement} />;
}

function BrandTitle({ className = 'text-base sm:text-lg' }: { className?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="w-7 h-7 rounded-xl bg-cyan-400/10 border border-cyan-300/25 flex items-center justify-center text-sm shadow-[0_0_16px_rgba(103,232,249,0.18)] shrink-0"
      >
        🗓️
      </span>
      <h1 className={`${className} font-black tracking-tight text-white`}>
        Графіки{' '}
        <span className="bg-gradient-to-r from-cyan-100 via-cyan-300 to-violet-300 bg-clip-text text-transparent">
          та відпустки
        </span>
      </h1>
    </div>
  );
}

export default function Home() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUser[]>([]);
  const [leadEmails, setLeadEmails] = useState<string[]>([]);
  const [allowedEmails, setAllowedEmails] = useState<string[]>([]);

  const [requests, setRequests] = useState<VacationRequest[]>([]);
  const [user, setUser] = useState<RegisteredUser | null>(null);
  const [isLead, setIsLead] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const canChooseSeason = Boolean(user && isLead);
  const {
    season,
    autoSeason,
    preference,
    setSeasonPref,
    toggleSeasonEnabled,
    isEnabled,
    isWinter,
  } = useSeasonTheme(canChooseSeason);
  const seasonStyle = season ? SEASON_STYLE[season] : OFF_STYLE;

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [hireDateInput, setHireDateInput] = useState('');

  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);
  const [activeTab, setActiveTab] = useState<'booking' | 'admin'>('booking');

  // Стан панелі зміни пароля та керування сесіями
  const [showSecurityPanel, setShowSecurityPanel] = useState(false);
  const [currentPassInput, setCurrentPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [securityError, setSecurityError] = useState<string | null>(null);
  const [securitySuccess, setSecuritySuccess] = useState<string | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const commitMessage = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_MESSAGE?.split('\n')[0]?.trim();
  const commitHash = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.slice(0, 7);
  const buildName = commitMessage || commitHash || 'Beta 0.6.7';

  const pendingCount = useMemo(
    () => requests.filter((r) => r.status === 'pending').length,
    [requests]
  );

  const resetClientSession = () => {
    setUser(null);
    setIsLead(false);
    setRequests([]);
    setRegisteredUsers([]);
    setLeadEmails([]);
    setAllowedEmails([]);
    setActiveTab('booking');
    setShowSecurityPanel(false);
  };

  const syncWithServer = async () => {
    try {
      const res = await fetch('/api/vacations', { cache: 'no-store' });
      if (res.status === 401) {
        resetClientSession();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (typeof data.isLead === 'boolean') {
          setIsLead(data.isLead);
          if (!data.isLead) setActiveTab('booking');
        }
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

      if (res.status === 401) {
        resetClientSession();
        return false;
      }

      if (!res.ok || !data.success) {
        alert(data.error || 'Помилка виконання операції.');
        await syncWithServer();
        return false;
      }

      if (typeof data.isLead === 'boolean') setIsLead(data.isLead);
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
            setIsLead(Boolean(data.isLead));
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

  const handleToggleLockRequest = async (id: string, locked: boolean) => {
    return sendMutation({ action: 'toggle_lock_request', id, locked });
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
      resetClientSession();
    }
  };

  const handleLogoutAllDevices = async () => {
    if (!confirm('Завершити активні сесії на всіх інших пристроях і вийти з поточного?')) {
      return;
    }
    try {
      await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout_all' }),
      });
    } catch (e) {
      console.error(e);
    } finally {
      resetClientSession();
    }
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityError(null);
    setSecuritySuccess(null);

    if (newPassInput.length < 8) {
      setSecurityError('Новий пароль має містити щонайменше 8 символів (літери та цифри).');
      return;
    }

    if (newPassInput !== confirmPassInput) {
      setSecurityError('Новий пароль та підтвердження не збігаються.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'change_password',
          currentPassword: currentPassInput,
          newPassword: newPassInput,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setSecurityError(data.error || 'Не вдалося змінити пароль.');
        if (res.status === 401 && data.error?.includes('застаріла')) {
          resetClientSession();
        }
        return;
      }

      setSecuritySuccess('Пароль успішно змінено! Сесії на інших пристроях завершено.');
      setCurrentPassInput('');
      setNewPassInput('');
      setConfirmPassInput('');
    } catch (err) {
      console.error(err);
      setSecurityError('Помилка зʼєднання із сервером.');
    } finally {
      setIsUpdatingPassword(false);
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
      setIsLead(Boolean(data.isLead));
      setPasswordInput('');
      await syncWithServer();
    } catch (err) {
      console.error(err);
      setAuthError('Помилка зʼєднання із сервером.');
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  if (!isLoaded) return null;

  if (!user) {
    return (
      <main
        className={`relative min-h-screen ${seasonStyle.mainBg} flex flex-col justify-between overflow-x-clip`}
      >
        <SeasonBackground season={season} />

        <SeasonToggleButton
          autoSeason={autoSeason}
          isEnabled={isEnabled}
          onToggle={toggleSeasonEnabled}
          className="fixed top-4 right-4 z-40"
        />

        <div className="relative z-20 w-full flex-1 flex items-center justify-center p-4 pt-8 pb-40 sm:pb-44 lg:pb-52">
          <div className="relative w-full max-w-md p-8 bg-[#101726]/95 border border-[#1E2A45] rounded-3xl shadow-2xl">
            {isWinter && <FrostedCardOverlay variant="auth" />}
            {season && season !== 'q1' && <SeasonCardOverlay season={season} variant="auth" />}

            <div className="relative z-10 space-y-6">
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
                {authMode === 'login' ? (
                  <BrandTitle className="text-lg sm:text-xl" />
                ) : (
                  <h2 className="text-xl font-black text-white">Реєстрація співробітника</h2>
                )}
                <p className="text-xs text-slate-400 mt-1.5">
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
                    placeholder={
                      authMode === 'register'
                        ? 'Мін. 8 символів (літери та цифри)'
                        : 'Вкажіть ваш пароль'
                    }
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
          </div>
        </div>

        <footer className="relative z-[12] w-full self-stretch mt-auto">
          <SeasonFooterBank season={season} treePlacement="auth" />
          <div className={`relative z-30 w-full border-t py-3 px-4 text-center text-xs ${seasonStyle.bar}`}>
            <span className={`${seasonStyle.text} font-semibold`}>{buildName}</span>
          </div>
        </footer>
      </main>
    );
  }

  return (
    <SeasonAccessProvider canChooseSeason={canChooseSeason}>
      <main
        className={`relative min-h-screen ${seasonStyle.mainBg} text-slate-100 flex flex-col justify-between overflow-x-clip`}
      >
        <SeasonBackground season={season} />

        <div className="relative z-20">
          <header className="bg-[#101726]/90 border-b border-[#1E2A45] sticky top-0 z-50 backdrop-blur-md">
            <div className="max-w-[1500px] mx-auto px-4 py-3 flex flex-wrap justify-between items-center gap-3">
              <BrandTitle />
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <span className="text-xs font-bold text-slate-200">
                  {user.fullName} ({user.email})
                </span>
                {isLead ? (
                  <SeasonSwitcher
                    preference={preference}
                    season={season}
                    onChange={setSeasonPref}
                    className="shrink-0"
                  />
                ) : (
                  <SeasonToggleButton
                    autoSeason={autoSeason}
                    isEnabled={isEnabled}
                    onToggle={toggleSeasonEnabled}
                    className="shrink-0"
                  />
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowSecurityPanel((prev) => !prev);
                    setSecurityError(null);
                    setSecuritySuccess(null);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold border transition shrink-0 ${
                    showSecurityPanel
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                      : 'bg-[#0B0F19] hover:bg-slate-800 text-cyan-300 border-[#1E2A45]'
                  }`}
                >
                  🔑 Безпека
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-1 bg-rose-950 hover:bg-rose-900 text-rose-300 rounded-full text-xs font-bold border border-rose-800 transition shrink-0"
                >
                  Вийти
                </button>
              </div>
            </div>

            {showSecurityPanel && (
              <div className="border-t border-[#1E2A45] bg-[#0B0F19]/95">
                <div className="max-w-[1500px] mx-auto px-4 py-4 flex flex-col lg:flex-row justify-between items-start lg:items-end gap-4">
                  <form onSubmit={handleChangeOwnPassword} className="flex flex-wrap items-end gap-3 flex-1">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Поточний пароль
                      </label>
                      <input
                        type="password"
                        value={currentPassInput}
                        onChange={(e) => setCurrentPassInput(e.target.value)}
                        placeholder="••••••"
                        className="px-3 py-1.5 bg-[#101726] border border-[#1E2A45] rounded-xl text-xs text-slate-200 outline-none focus:border-cyan-400 w-44"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Новий пароль (мін. 8, літери + цифри)
                      </label>
                      <input
                        type="password"
                        value={newPassInput}
                        onChange={(e) => setNewPassInput(e.target.value)}
                        placeholder="Новий пароль"
                        className="px-3 py-1.5 bg-[#101726] border border-[#1E2A45] rounded-xl text-xs text-slate-200 outline-none focus:border-cyan-400 w-52"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Підтвердіть новий пароль
                      </label>
                      <input
                        type="password"
                        value={confirmPassInput}
                        onChange={(e) => setConfirmPassInput(e.target.value)}
                        placeholder="Повторіть пароль"
                        className="px-3 py-1.5 bg-[#101726] border border-[#1E2A45] rounded-xl text-xs text-slate-200 outline-none focus:border-cyan-400 w-44"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isUpdatingPassword}
                      className="px-4 py-1.5 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-xl transition"
                    >
                      {isUpdatingPassword ? 'Збереження...' : 'Змінити пароль'}
                    </button>
                  </form>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleLogoutAllDevices}
                      className="px-3.5 py-1.5 bg-amber-950/60 hover:bg-amber-900/70 text-amber-300 border border-amber-800/70 rounded-xl text-xs font-bold transition"
                    >
                      🚪 Вийти з усіх пристроїв
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSecurityPanel(false)}
                      className="px-3 py-1.5 bg-[#101726] hover:bg-slate-800 text-slate-400 border border-[#1E2A45] rounded-xl text-xs font-semibold transition"
                    >
                      Закрити
                    </button>
                  </div>
                </div>

                {(securityError || securitySuccess) && (
                  <div className="max-w-[1500px] mx-auto px-4 pb-3">
                    {securityError && (
                      <div className="p-2.5 bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs rounded-xl">
                        {securityError}
                      </div>
                    )}
                    {securitySuccess && (
                      <div className="p-2.5 bg-emerald-950/60 border border-emerald-800/80 text-emerald-300 text-xs rounded-xl">
                        {securitySuccess}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </header>

          <div className="max-w-[1500px] mx-auto p-4 sm:p-6 pb-36 sm:pb-44 lg:pb-52 xl:pb-56 space-y-6">
            {isLead && (
              <div className="flex flex-wrap gap-2 border-b border-[#1E2A45] pb-4">
                <button
                  onClick={() => setActiveTab('booking')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                    activeTab === 'booking' ? 'bg-cyan-500 text-slate-950' : 'bg-[#101726] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  👁️ Календар відпусток
                </button>
                <button
                  onClick={() => setActiveTab('admin')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-2 ${
                    activeTab === 'admin' ? 'bg-cyan-500 text-slate-950' : 'bg-[#101726] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>⚙️ До Тімлідської (Погодження)</span>
                  {pendingCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                        activeTab === 'admin' ? 'bg-slate-950 text-cyan-300' : 'bg-cyan-500/20 text-cyan-300'
                      }`}
                    >
                      {pendingCount}
                    </span>
                  )}
                </button>
              </div>
            )}

            <div className="transition-opacity duration-200">
              {activeTab === 'booking' || !isLead ? (
                <VacationBooking
                  user={user}
                  requests={requests}
                  onAddRequest={handleAddRequest}
                  onCancelRequest={handleCancelOrDeleteRequest}
                  season={season}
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
                  onToggleLockRequest={handleToggleLockRequest}
                />
              )}
            </div>
          </div>
        </div>

        <footer className="relative z-[12] w-full self-stretch mt-auto">
          <SeasonFooterBank
            season={season}
            treePlacement={activeTab === 'admin' && isLead ? 'admin' : 'calendar'}
          />
          <div className={`relative z-30 w-full border-t py-3 px-4 text-center text-xs ${seasonStyle.bar}`}>
            <span className={`${seasonStyle.text} font-semibold`}>{buildName}</span>
          </div>
        </footer>
      </main>
    </SeasonAccessProvider>
  );
}