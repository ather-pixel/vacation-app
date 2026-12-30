'use client';

import { BrandLogo } from '../components/BrandLogo';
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

function SnowflakeIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93 4.93 19.07" />
      <path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5M4.5 9.5 7 12l-2.5 2.5M19.5 9.5 17 12l2.5 2.5" />
    </svg>
  );
}

function SakuraIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {[0, 72, 144, 216, 288].map((deg) => (
        <path
          key={deg}
          d="M12 10.1C8.8 7.6 8.2 4.2 10.2 2.9c.7-.4 1.3.1 1.8.8.5-.7 1.1-1.2 1.8-.8 2 1.3 1.4 4.7-1.8 7.2Z"
          transform={`rotate(${deg} 12 12)`}
        />
      ))}
      <circle cx="12" cy="12" r="1.2" />
    </svg>
  );
}

function WaveIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M2.5 13.5c2.4 0 3.7-1.6 4.8-3.8C8.6 7.1 11.4 5.8 14 6.3c2.1.4 3.3 1.9 2.8 3.5-.4 1.1-1.6 1.5-2.4 1" />
      <path d="M14.5 13.5c2.1 0 3.8-.7 7-1.9" />
      <path d="M2.5 17.5c2.6 0 3.9-1.6 6.4-1.6s3.8 1.6 6.3 1.6 3.7-1.6 6.3-1.6" />
    </svg>
  );
}

function LeafIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2.5 10.1 6.4 7.5 5.4l.6 3.4-4-1.3 1.2 2.3L2.8 12l3.8 2.6-.7 2.4 6.1-1 6.1 1-.7-2.4 3.8-2.6-2.5-2.2 1.2-2.3-4 1.3.6-3.4-2.6 1L12 2.5Z" />
      <path d="M12 10.5v11" />
    </svg>
  );
}

function UserCircleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.25" />
      <circle cx="12" cy="9.2" r="3" />
      <path d="M6.4 18.7c1.2-2.4 3.3-3.7 5.6-3.7s4.4 1.3 5.6 3.7" />
    </svg>
  );
}

function KeyIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="15.5" cy="8.5" r="4" />
      <path d="m12.7 11.3-7.8 7.8M6.5 17.5l2.2 2.2M8.8 15.2l2 2" />
    </svg>
  );
}

function LogoutDoorIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M10 4.5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h4" />
      <path d="M15.5 8.5 19 12l-3.5 3.5" />
      <path d="M9.5 12H19" />
    </svg>
  );
}

function SeasonIcon({
  season,
  className = 'w-4 h-4',
}: {
  season: SeasonQuarter;
  className?: string;
}) {
  if (season === 'q1') return <SnowflakeIcon className={className} />;
  if (season === 'q2') return <SakuraIcon className={className} />;
  if (season === 'q3') return <WaveIcon className={className} />;
  return <LeafIcon className={className} />;
}

const SEASON_META: Record<SeasonQuarter, { label: string; title: string }> = {
  q1: { label: 'Зима', title: 'Зима (грудень–лютий)' },
  q2: { label: 'Весна', title: 'Весна (березень–травень)' },
  q3: { label: 'Літо', title: 'Літо (червень–серпень)' },
  q4: { label: 'Осінь', title: 'Осінь (вересень–листопад)' },
};

const SEASON_QUARTERS: SeasonQuarter[] = ['q1', 'q2', 'q3', 'q4'];

const SEASON_SWITCHER_ICON_STYLE: Record<
  SeasonQuarter,
  { inactive: string; active: string }
> = {
  q1: {
    inactive: 'text-[#7f9fbe] hover:text-[#b6d2eb]',
    active:
      'text-[#c7dff5] bg-[#7aa6cf]/18 border-[#7aa6cf]/65 shadow-[0_0_10px_rgba(122,166,207,0.24)]',
  },
  q2: {
    inactive: 'text-[#c58293] hover:text-[#e3a8b8]',
    active:
      'text-[#f0c0ce] bg-[#c9788b]/20 border-[#c9788b]/70 shadow-[0_0_12px_rgba(201,120,139,0.28)]',
  },
  q3: {
    inactive: 'text-[#729ea4] hover:text-[#a4cfd5]',
    active:
      'text-[#b5dce1] bg-[#6ea6ad]/20 border-[#6ea6ad]/65 shadow-[0_0_10px_rgba(110,166,173,0.24)]',
  },
  q4: {
    inactive: 'text-[#bc8564] hover:text-[#deb295]',
    active:
      'text-[#eac4ab] bg-[#c07f5b]/20 border-[#c07f5b]/65 shadow-[0_0_10px_rgba(192,127,91,0.24)]',
  },
};

const SEASON_STYLE: Record<
  SeasonQuarter,
  { mainBg: string; bar: string; text: string; activePill: string }
> = {
  q1: {
    mainBg: 'bg-[#0B0F19]',
    bar: 'bg-[#070b14] border-cyan-950/60',
    text: 'text-cyan-400',
    activePill: 'bg-[#7aa6cf]/18 text-[#c7dff5] border-[#7aa6cf]/60',
  },
  q2: {
    mainBg: 'bg-[#0B1218]',
    bar: 'bg-[#060c10] border-emerald-950/35',
    text: 'text-emerald-300',
    activePill: 'bg-[#c9788b]/20 text-[#f0c0ce] border-[#c9788b]/65',
  },
  q3: {
    mainBg: 'bg-[#0C101D]',
    bar: 'bg-[#070a14] border-teal-950/60',
    text: 'text-teal-300',
    activePill: 'bg-[#6ea6ad]/20 text-[#b5dce1] border-[#6ea6ad]/60',
  },
  q4: {
    mainBg: 'bg-[#120E10]',
    bar: 'bg-[#0c080a] border-amber-950/60',
    text: 'text-amber-300',
    activePill: 'bg-[#c07f5b]/20 text-[#eac4ab] border-[#c07f5b]/60',
  },
};

const OFF_STYLE = {
  mainBg: 'bg-[#0B0F19]',
  bar: 'bg-[#070b14] border-cyan-950/60',
  text: 'text-cyan-400',
  activePill: 'bg-[#20293d]/80 text-slate-200 border-[#434f68]/80',
};

function UserProfileChip({ fullName }: { fullName: string }) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const firstName = parts[0] || '';
  const restName = parts.slice(1).join(' ');

  return (
    <div className="inline-flex p-[1px] rounded-full bg-gradient-to-r from-[#be5582]/50 via-[#c97874]/45 to-[#cbb07b]/58 shrink-0">
      <div className="inline-flex items-center gap-2 h-[32px] px-3.5 rounded-full bg-[#121826]/95 whitespace-nowrap">
        <UserCircleIcon className="w-4 h-4 text-[#cbb07b] shrink-0" />
        <span className="text-xs leading-none">
          <span className="font-semibold text-white">{firstName}</span>
          {restName && (
            <span className="font-normal text-[#9aa4b8]"> {restName}</span>
          )}
        </span>
      </div>
    </div>
  );
}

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
  const isAuto = preference === 'auto';
  const isOff = preference === 'off';

  return (
    <div
      className={`inline-flex items-center h-[34px] gap-1 px-1.5 rounded-full bg-[#101624]/90 border border-[#2a3348] backdrop-blur-md ${className}`}
      role="group"
      aria-label="Вибір сезону"
    >
      <button
        type="button"
        title="Автоматично за поточною порою року"
        aria-pressed={isAuto}
        onClick={() => onChange('auto')}
        className={`h-[26px] px-2.5 rounded-full text-[11px] font-medium transition border ${
          isAuto
            ? 'bg-[#20293d]/85 text-slate-100 border-[#434f68]/80'
            : 'text-[#8b95a8] border-transparent hover:text-slate-200'
        }`}
      >
        Авто
      </button>

      <span className="w-px h-4 bg-[#2a3348] shrink-0" aria-hidden="true" />

      <div className="inline-flex items-center gap-0.5">
        {SEASON_QUARTERS.map((q) => {
          const isExplicitActive = preference === q;
          const isAutoActive = isAuto && season === q;
          const isHighlighted = isExplicitActive || isAutoActive;
          const palette = SEASON_SWITCHER_ICON_STYLE[q];

          return (
            <button
              key={q}
              type="button"
              title={SEASON_META[q].title}
              aria-label={SEASON_META[q].label}
              aria-pressed={isExplicitActive}
              onClick={() => onChange(q)}
              className={`inline-flex items-center justify-center w-8 h-[26px] rounded-full border transition ${
                isHighlighted
                  ? palette.active
                  : `border-transparent ${palette.inactive}`
              }`}
            >
              <SeasonIcon season={q} className="w-4 h-4" />
            </button>
          );
        })}
      </div>

      <span className="w-px h-4 bg-[#2a3348] shrink-0" aria-hidden="true" />

      <button
        type="button"
        title="Вимкнути сезонне оформлення"
        aria-pressed={isOff}
        onClick={() => onChange('off')}
        className={`h-[26px] px-2.5 rounded-full text-[11px] font-medium transition border ${
          isOff
            ? 'bg-[#20293d]/85 text-slate-100 border-[#434f68]/80'
            : 'text-[#8b95a8] border-transparent hover:text-slate-200'
        }`}
      >
        Вимк.
      </button>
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
      className={`inline-flex items-center gap-1.5 h-[34px] px-3.5 rounded-full text-xs font-medium border transition backdrop-blur-md ${
        isEnabled
          ? `${activePill} hover:brightness-110`
          : 'bg-[#101624]/90 text-[#8b95a8] border-[#2a3348] hover:text-slate-200'
      } ${className}`}
    >
      <SeasonIcon season={autoSeason} className="w-3.5 h-3.5" />
      <span>{isEnabled ? meta.label : 'Вимк.'}</span>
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
                  <BrandLogo />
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
          <header className="bg-[#0f1523]/92 border-b border-[#232c42] sticky top-0 z-50 backdrop-blur-md">
            <div className="max-w-[1500px] mx-auto px-4 py-3 flex flex-wrap justify-between items-center gap-3">
              <BrandLogo />
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <UserProfileChip fullName={user.fullName} />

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

                <div className="inline-flex p-[1px] rounded-full bg-gradient-to-r from-[#be5582]/55 via-[#c97874]/48 to-[#cbb07b]/62 shrink-0">
                  <button
                    type="button"
                    aria-expanded={showSecurityPanel}
                    onClick={() => {
                      setShowSecurityPanel((prev) => !prev);
                      setSecurityError(null);
                      setSecuritySuccess(null);
                    }}
                    className={`inline-flex items-center gap-1.5 h-[32px] px-3.5 rounded-full text-xs font-medium transition whitespace-nowrap ${
                      showSecurityPanel
                        ? 'bg-[#211a25] text-[#f3e1c9] shadow-[0_0_12px_rgba(201,120,116,0.22)]'
                        : 'bg-[#121826]/95 hover:bg-[#1b2234] text-slate-100'
                    }`}
                  >
                    <KeyIcon className="w-3.5 h-3.5 text-[#cbb07b] shrink-0" />
                    <span>Безпека</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center h-[34px] px-4 bg-[#27141f]/90 hover:bg-[#351a2a] text-[#e7a6b6] rounded-full text-xs font-medium border border-[#7c3d52]/75 transition shrink-0"
                >
                  Вийти
                </button>
              </div>
            </div>

            {showSecurityPanel && (
              <div className="border-t border-[#232c42] bg-[#0e1422]/95">
                <div className="max-w-[1500px] mx-auto px-4 py-4 flex flex-col lg:flex-row justify-between items-start lg:items-end gap-4">
                  <form onSubmit={handleChangeOwnPassword} className="flex flex-wrap items-end gap-3 flex-1">
                    <div>
                      <label className="block text-[11px] font-medium text-[#9aa4b8] mb-1.5">
                        Поточний пароль
                      </label>
                      <input
                        type="password"
                        value={currentPassInput}
                        onChange={(e) => setCurrentPassInput(e.target.value)}
                        placeholder="••••••"
                        className="h-[36px] px-3.5 bg-[#141a2a] border border-[#2d364d] rounded-xl text-xs text-slate-200 placeholder:text-[#667085] outline-none focus:border-[#c97874]/75 transition w-44"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#9aa4b8] mb-1.5">
                        Новий пароль (мін. 8, літери + цифри)
                      </label>
                      <input
                        type="password"
                        value={newPassInput}
                        onChange={(e) => setNewPassInput(e.target.value)}
                        placeholder="Новий пароль"
                        className="h-[36px] px-3.5 bg-[#141a2a] border border-[#2d364d] rounded-xl text-xs text-slate-200 placeholder:text-[#667085] outline-none focus:border-[#c97874]/75 transition w-52"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#9aa4b8] mb-1.5">
                        Підтвердіть новий пароль
                      </label>
                      <input
                        type="password"
                        value={confirmPassInput}
                        onChange={(e) => setConfirmPassInput(e.target.value)}
                        placeholder="Повторіть пароль"
                        className="h-[36px] px-3.5 bg-[#141a2a] border border-[#2d364d] rounded-xl text-xs text-slate-200 placeholder:text-[#667085] outline-none focus:border-[#c97874]/75 transition w-44"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isUpdatingPassword}
                      className="h-[36px] px-5 bg-gradient-to-r from-[#c85a7f] via-[#ce7f72] to-[#cfb077] hover:brightness-105 active:scale-[0.98] disabled:opacity-50 text-[#1b1416] font-semibold text-xs rounded-full transition shadow-[0_2px_12px_rgba(201,120,116,0.2)] whitespace-nowrap"
                    >
                      {isUpdatingPassword ? 'Збереження...' : 'Змінити пароль'}
                    </button>
                  </form>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleLogoutAllDevices}
                      className="inline-flex items-center gap-1.5 h-[36px] px-3.5 bg-[#2a1914]/90 hover:bg-[#38211a] text-[#e09d72] border border-[#6e3d28]/80 rounded-xl text-xs font-medium transition whitespace-nowrap"
                    >
                      <LogoutDoorIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>Вийти з усіх пристроїв</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSecurityPanel(false)}
                      className="h-[36px] px-4 bg-[#141a2a] hover:bg-[#1e263b] text-[#c5ccd9] border border-[#2d364d] rounded-xl text-xs font-medium transition"
                    >
                      Закрити
                    </button>
                  </div>
                </div>

                {(securityError || securitySuccess) && (
                  <div className="max-w-[1500px] mx-auto px-4 pb-3">
                    {securityError && (
                      <div className="p-2.5 bg-[#2a141d]/80 border border-[#7c3448]/70 text-[#f1a9ba] text-xs rounded-xl">
                        {securityError}
                      </div>
                    )}
                    {securitySuccess && (
                      <div className="p-2.5 bg-[#122622]/80 border border-[#2f6b5f]/70 text-[#8fd3c2] text-xs rounded-xl">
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