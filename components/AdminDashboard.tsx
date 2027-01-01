'use client';

import React, { useMemo, useState } from 'react';
import {
  VacationRequest,
  getKyivTodayStr,
  isValidFullDateString,
  validatePasswordClient,
} from '../lib/vacationRules';
import { useSeasonTheme } from '../lib/seasonTheme';
import { SeasonCardOverlay } from './SeasonCardOverlay';
import { useFeedback } from './FeedbackProvider';

const PROTECTED_LEAD_EMAIL = 'oleksii.shalda@checkbox.ua';

interface RegisteredUser {
  email: string;
  fullName: string;
  hireDate: string;
  hireDateLocked?: boolean;
}

interface AdminDashboardProps {
  requests: VacationRequest[];
  registeredUsers: RegisteredUser[];
  leadEmails: string[];
  allowedEmails: string[];
  onApprove: (id: string) => void | Promise<void>;
  onReject: (id: string, comment: string) => void | boolean | Promise<boolean | void>;
  onDeleteRequest: (id: string) => void | Promise<void>;
  onGrantLeadRole: (email: string) => void | Promise<void>;
  onRemoveLeadRole: (email: string) => void | Promise<void>;
  onAddAllowedEmail: (email: string) => void | Promise<void>;
  onRemoveAllowedEmail: (email: string) => void | Promise<void>;
  onDeleteUser: (email: string) => void | Promise<void>;
  onUpdateUserHireDate: (email: string, newHireDate: string) => void | Promise<void>;
  onToggleHireDateLock: (
    email: string,
    locked: boolean
  ) => void | boolean | Promise<boolean | void>;
  onResetUserPassword: (email: string, newPassword: string) => Promise<boolean>;
  onToggleLockRequest: (id: string, locked: boolean) => Promise<boolean>;
  onDownloadBackup: () => Promise<void>;
}

const MONTH_NAMES = [
  'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
  'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень',
];

function formatUkDate(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [y, m, d] = parts;
  return `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
}

function CrownIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 7.5 7.5 11 12 5.5 16.5 11 21 7.5 19.2 18H4.8L3 7.5Z" />
      <path d="M5.5 20.5h13" />
    </svg>
  );
}

function ShieldIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3.2 19 6v5.4c0 4.5-3 7.8-7 9.4-4-1.6-7-4.9-7-9.4V6l7-2.8Z" />
      <path d="m9.2 12.1 1.9 1.9 3.7-3.8" />
    </svg>
  );
}

function HourglassIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M6.5 3.5h11M6.5 20.5h11" />
      <path d="M7.5 3.5c0 4 4.5 5.8 4.5 8.5s-4.5 4.5-4.5 8.5" />
      <path d="M16.5 3.5c0 4-4.5 5.8-4.5 8.5s4.5 4.5 4.5 8.5" />
      <path d="M9.6 17.8h4.8" />
    </svg>
  );
}

function CheckCircleIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.6 12.2 2.3 2.3 4.6-4.7" />
    </svg>
  );
}

function LockIcon({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="5" y="10.5" width="14" height="10" rx="2.2" />
      <path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7" />
    </svg>
  );
}

function UnlockIcon({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="5" y="10.5" width="14" height="10" rx="2.2" />
      <path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 6.7-1.4" />
    </svg>
  );
}

function BoltIcon({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M13 2.8 5.2 13.5h6l-1 7.7 8.6-10.7h-6l.2-7.7Z" />
    </svg>
  );
}

function UsersIcon({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="9.2" cy="8.5" r="3" />
      <path d="M3.8 18.8a5.4 5.4 0 0 1 10.8 0" />
      <circle cx="16.5" cy="9.5" r="2.3" />
      <path d="M15.8 13.6a4.5 4.5 0 0 1 4.4 5.2" />
    </svg>
  );
}

function CalendarMiniIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
    </svg>
  );
}

function DownloadIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3.5v11.5" />
      <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
      <path d="M4.5 16.5v2a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2" />
    </svg>
  );
}

export default function AdminDashboard({
  requests,
  registeredUsers,
  leadEmails,
  allowedEmails,
  onApprove,
  onReject,
  onDeleteRequest,
  onGrantLeadRole,
  onRemoveLeadRole,
  onAddAllowedEmail,
  onRemoveAllowedEmail,
  onDeleteUser,
  onUpdateUserHireDate,
  onToggleHireDateLock,
  onResetUserPassword,
  onToggleLockRequest,
  onDownloadBackup,
}: AdminDashboardProps) {
  const { toast, confirm } = useFeedback();
  const { season } = useSeasonTheme(true);
  const isWinter = season === 'q1';

  const [newLeadEmail, setNewLeadEmail] = useState('');
  const [newAllowedEmail, setNewAllowedEmail] = useState('');
  const [rejectComment, setRejectComment] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<'pending' | 'approved'>('pending');

  const [resetTargetEmail, setResetTargetEmail] = useState<string | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  const [togglingLockId, setTogglingLockId] = useState<string | null>(null);
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const [busyUserEmail, setBusyUserEmail] = useState<string | null>(null);
  const [busyHireDateEmail, setBusyHireDateEmail] = useState<string | null>(null);
  const [busyLeadEmail, setBusyLeadEmail] = useState<string | null>(null);
  const [busyAllowedEmail, setBusyAllowedEmail] = useState<string | null>(null);
  const [isDownloadingBackup, setIsDownloadingBackup] = useState(false);

  const isLeadEmailAddress = (email: string) => {
    const clean = email.trim().toLowerCase();
    return leadEmails.some((e) => e.trim().toLowerCase() === clean);
  };

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadEmail.trim()) return;
    await onGrantLeadRole(newLeadEmail.trim().toLowerCase());
    setNewLeadEmail('');
  };

  const handleRemoveLeadClick = async (email: string) => {
    const confirmed = await confirm({
      title: 'Зняти права Тімліда?',
      description: `Користувач ${email} втратить доступ до панелі Тімліда та погодження відпусток.`,
      confirmText: 'Так, зняти права',
      cancelText: 'Скасувати',
      danger: true,
    });
    if (!confirmed) return;

    setBusyLeadEmail(email);
    try {
      await onRemoveLeadRole(email);
    } finally {
      setBusyLeadEmail(null);
    }
  };

  const handleAddAllowed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAllowedEmail.trim()) return;
    await onAddAllowedEmail(newAllowedEmail.trim().toLowerCase());
    setNewAllowedEmail('');
  };

  const handleRemoveAllowedClick = async (email: string) => {
    const confirmed = await confirm({
      title: 'Видалити email зі списку?',
      description: `Пошту ${email} буде прибрано зі списку дозволених для реєстрації.`,
      confirmText: 'Видалити',
      cancelText: 'Скасувати',
      danger: true,
    });
    if (!confirmed) return;

    setBusyAllowedEmail(email);
    try {
      await onRemoveAllowedEmail(email);
    } finally {
      setBusyAllowedEmail(null);
    }
  };

  const handleBackupClick = async () => {
    setIsDownloadingBackup(true);
    try {
      await onDownloadBackup();
    } finally {
      setIsDownloadingBackup(false);
    }
  };

  const handlePasswordResetSubmit = async (email: string) => {
    const strength = validatePasswordClient(resetPasswordValue);
    if (!strength.valid) {
      toast.warning(strength.error || 'Некоректний пароль.');
      return;
    }
    setIsResettingPassword(true);
    try {
      const ok = await onResetUserPassword(email, resetPasswordValue);
      if (ok) {
        toast.success(`Пароль для ${email} успішно оновлено! Старі сесії користувача завершено.`);
        setResetTargetEmail(null);
        setResetPasswordValue('');
      }
    } finally {
      setIsResettingPassword(false);
    }
  };

  const handleToggleLock = async (id: string, locked: boolean) => {
    setTogglingLockId(id);
    try {
      await onToggleLockRequest(id, locked);
    } finally {
      setTogglingLockId(null);
    }
  };

  const handleHireDateChange = async (email: string, value: string) => {
    if (!isValidFullDateString(value)) return;
    const cleanEmail = email.trim().toLowerCase();
    setBusyHireDateEmail(cleanEmail);
    try {
      await onUpdateUserHireDate(email, value);
    } finally {
      setBusyHireDateEmail(null);
    }
  };

  const handleToggleHireDateLockClick = async (email: string, locked: boolean) => {
    const cleanEmail = email.trim().toLowerCase();
    setBusyHireDateEmail(cleanEmail);
    try {
      await onToggleHireDateLock(email, locked);
    } finally {
      setBusyHireDateEmail(null);
    }
  };

  const handleDeleteUserClick = async (u: RegisteredUser) => {
    const cleanEmail = u.email.trim().toLowerCase();
    const today = getKyivTodayStr();

    const userRequests = requests.filter(
      (r) => r.user_email.trim().toLowerCase() === cleanEmail
    );
    const pendingUserReqs = userRequests.filter((r) => r.status === 'pending');
    const futureApprovedReqs = userRequests.filter(
      (r) => r.status === 'approved' && r.end_date >= today
    );

    const hasReservations = pendingUserReqs.length > 0 || futureApprovedReqs.length > 0;
    const reservationDetails = hasReservations
      ? [
          pendingUserReqs.length > 0
            ? `очікують погодження: ${pendingUserReqs.length}`
            : null,
          futureApprovedReqs.length > 0
            ? `зарезервовані погоджені відпустки: ${futureApprovedReqs
                .map((r) => `${formatUkDate(r.start_date)}–${formatUkDate(r.end_date)}`)
                .join(', ')}`
            : null,
        ]
          .filter(Boolean)
          .join('; ')
      : null;

    const confirmed = await confirm({
      title: hasReservations
        ? 'У користувача є зарезервовані відпустки'
        : 'Видалити акаунт?',
      description: hasReservations
        ? `Акаунт ${u.email} (${u.fullName}) має активні резерви (${reservationDetails}). При видаленні ці заявки та майбутні погоджені слоти буде знято, а календар команди звільниться. Продовжити?`
        : `Акаунт ${u.email} буде безповоротно видалено з порталу.`,
      confirmText: hasReservations ? 'Видалити та звільнити слоти' : 'Так, видалити',
      cancelText: 'Скасувати',
      danger: true,
    });

    if (!confirmed) return;

    setBusyUserEmail(cleanEmail);
    try {
      await onDeleteUser(u.email);
    } finally {
      setBusyUserEmail(null);
    }
  };

  const handleApproveClick = async (id: string) => {
    setBusyRequestId(id);
    try {
      await onApprove(id);
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleRejectClick = async (id: string) => {
    const comment = (rejectComment[id] || '').trim() || 'Відхилено Тімлідом';
    setBusyRequestId(id);
    try {
      const result = await onReject(id, comment);
      if (result === false) return;
      setRejectComment((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleDeleteRequestClick = async (req: VacationRequest) => {
    const description = req.locked_by_lead
      ? `Ця відпустка заблокована від скасування колегою. Все одно видалити її для ${req.user_name}?`
      : `Скасувати погоджену відпустку для ${req.user_name}?`;
    const confirmed = await confirm({
      title: 'Видалити відпустку?',
      description,
      confirmText: 'Так, видалити',
      cancelText: 'Залишити',
      danger: true,
    });
    if (!confirmed) return;

    setBusyRequestId(req.id);
    try {
      await onDeleteRequest(req.id);
    } finally {
      setBusyRequestId(null);
    }
  };

  const sortedUsers = useMemo(() => {
    return [...registeredUsers].sort((a, b) => {
      const aIsLead = isLeadEmailAddress(a.email);
      const bIsLead = isLeadEmailAddress(b.email);
      if (aIsLead && !bIsLead) return -1;
      if (!aIsLead && bIsLead) return 1;
      return a.fullName.localeCompare(b.fullName, 'uk');
    });
  }, [registeredUsers, leadEmails]);

  const pendingRequests = useMemo(
    () => requests.filter((r) => r.status === 'pending'),
    [requests]
  );

  const approvedRequests = useMemo(
    () =>
      requests
        .filter((r) => r.status === 'approved')
        .sort((a, b) => a.start_date.localeCompare(b.start_date)),
    [requests]
  );

  const groupedApproved = useMemo(() => {
    const groups: Record<string, VacationRequest[]> = {};
    for (const req of approvedRequests) {
      const [y, m] = req.start_date.split('-').map(Number);
      const monthKey = `${MONTH_NAMES[(m || 1) - 1]} ${y}`;
      if (!groups[monthKey]) groups[monthKey] = [];
      groups[monthKey].push(req);
    }
    return groups;
  }, [approvedRequests]);

  return (
    <div className="space-y-6">
      {/* 1. Управління Тімлідами та Дозволеними поштами для реєстрації */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div
          className={`relative p-5 ${isWinter ? 'pt-8' : ''} bg-[#0f1523]/75 backdrop-blur-md border border-[#2a3348] rounded-2xl shadow-xl`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-[#cbb07b]/35 to-transparent"
          />
          {season && <SeasonCardOverlay season={season} variant="leads" />}
          <div className="relative z-10">
            <h3 className="text-base font-bold text-white mb-1 tracking-tight">
              Управління Тімлідами
            </h3>
            <p className="text-xs text-[#9aa4b8] mb-4">
              Вкажіть email співробітника для надання прав погодження
            </p>

            <form onSubmit={handleGrant} className="flex gap-2.5 mb-4">
              <input
                type="email"
                placeholder="lead@company.com"
                value={newLeadEmail}
                onChange={(e) => setNewLeadEmail(e.target.value)}
                className="flex-1 min-w-0 h-[40px] px-3.5 bg-[#141a2a]/80 border border-[#2d364d] rounded-xl text-sm text-slate-100 placeholder:text-[#6f7b91] outline-none focus:border-[#c97874]/75 transition"
                required
              />
              <button
                type="submit"
                className="h-[40px] px-5 bg-gradient-to-r from-[#c85a7f] via-[#ce7f72] to-[#cfb077] hover:brightness-105 active:scale-[0.99] text-[#1b1416] font-semibold text-xs rounded-full shadow-[0_4px_16px_rgba(201,120,116,0.20)] transition whitespace-nowrap"
              >
                Надати доступ
              </button>
            </form>

            <div>
              <span className="text-xs font-medium text-[#9aa4b8] block mb-2">
                Активні Тімліди:
              </span>
              <div className="flex flex-wrap gap-2">
                {leadEmails.map((email) => {
                  const isProtected = email.trim().toLowerCase() === PROTECTED_LEAD_EMAIL;
                  return (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#261f33]/75 text-[#d7c6e8] border border-[#5d4875]/65 rounded-full text-xs font-mono"
                    >
                      <CrownIcon className="w-3.5 h-3.5 text-[#cbb07b] shrink-0" />
                      <span>{email}</span>
                      {!isProtected && (
                        <button
                          type="button"
                          disabled={busyLeadEmail === email}
                          onClick={() => handleRemoveLeadClick(email)}
                          className="text-[#a594ba] hover:text-[#f1a9ba] disabled:opacity-40 font-bold text-sm leading-none ml-1 transition"
                          title="Видалити роль"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Картка «Дозволені email для реєстрації» */}
        <div
          className={`relative p-5 ${isWinter ? 'pt-8' : ''} bg-[#0f1523]/75 backdrop-blur-md border border-[#2a3348] rounded-2xl shadow-xl`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-[#c97874]/40 to-transparent"
          />
          {season && <SeasonCardOverlay season={season} variant="whitelist" />}
          <div className="relative z-10">
            <h3 className="text-base font-bold text-white mb-1 tracking-tight">
              Дозволені email для реєстрації
            </h3>
            <p className="text-xs text-[#9aa4b8] mb-4">
              Зареєструватися на порталі можуть лише пошти з цього списку
            </p>

            <form onSubmit={handleAddAllowed} className="flex gap-2.5 mb-4">
              <input
                type="email"
                placeholder="colleague@gmail.com"
                value={newAllowedEmail}
                onChange={(e) => setNewAllowedEmail(e.target.value)}
                className="flex-1 min-w-0 h-[40px] px-3.5 bg-[#141a2a]/80 border border-[#2d364d] rounded-xl text-sm text-slate-100 placeholder:text-[#6f7b91] outline-none focus:border-[#c97874]/75 transition"
                required
              />
              <button
                type="submit"
                className="h-[40px] px-5 bg-gradient-to-r from-[#c85a7f] via-[#ce7f72] to-[#cfb077] hover:brightness-105 active:scale-[0.99] text-[#1b1416] font-semibold text-xs rounded-full shadow-[0_4px_16px_rgba(201,120,116,0.20)] transition whitespace-nowrap"
              >
                Додати email
              </button>
            </form>

            <div>
              <span className="text-xs font-medium text-[#9aa4b8] block mb-2">
                Білий список ({allowedEmails.length}):
              </span>
              <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto pr-3 [scrollbar-width:thin] [scrollbar-color:#3a455d_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#3a455d]/80 hover:[&::-webkit-scrollbar-thumb]:bg-[#4d5b78]">
                {allowedEmails.map((email) => {
                  const isLeadEmail = isLeadEmailAddress(email);
                  return (
                    <span
                      key={email}
                      className="inline-flex items-center gap-2 px-3 py-1 bg-[#141a2a]/80 text-slate-200 border border-[#2b344b] rounded-full text-xs font-mono"
                    >
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-gradient-to-br from-[#c85a7f] to-[#cfb077] shrink-0"
                      />
                      <span>{email}</span>
                      {!isLeadEmail && (
                        <button
                          type="button"
                          disabled={busyAllowedEmail === email}
                          onClick={() => handleRemoveAllowedClick(email)}
                          className="text-[#8b95a8] hover:text-[#f1a9ba] disabled:opacity-40 font-bold text-sm leading-none ml-0.5 transition"
                          title="Видалити зі списку дозволених"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Зареєстровані співробітники */}
      <div
        className={`relative p-5 ${isWinter ? 'pt-8' : ''} bg-[#0f1523]/75 backdrop-blur-md border border-[#2a3348] rounded-2xl shadow-xl`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-8 right-8 h-px bg-gradient-to-r from-transparent via-[#cbb07b]/25 to-transparent"
        />
        {season && <SeasonCardOverlay season={season} variant="employees" />}
        <div className="relative z-10">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-white mb-1 tracking-tight">
                Зареєстровані співробітники
              </h3>
              <p className="text-xs text-[#9aa4b8]">
                Керування датою найму, скиданням пароля та акаунтами
              </p>
            </div>
            <button
              type="button"
              disabled={isDownloadingBackup}
              onClick={handleBackupClick}
              className="inline-flex items-center gap-1.5 h-[34px] px-4 bg-[#141a2a]/85 hover:bg-[#1e263b] disabled:opacity-50 text-[#e6d5b2] border border-[#cbb07b]/50 rounded-full text-xs font-medium transition whitespace-nowrap shrink-0"
              title="Завантажити JSON-копію заявок, співробітників (без паролів), ролей і білого списку"
            >
              <DownloadIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{isDownloadingBackup ? 'Експорт...' : 'JSON-бекап'}</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#121928]/75 border-b border-[#2a3348] text-[#8b95a8] uppercase text-[11px] font-semibold tracking-wider">
                <tr>
                  <th className="p-3 rounded-tl-lg">ПІБ</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Дата найму</th>
                  <th className="p-3 rounded-tr-lg">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232c42]/70">
                {sortedUsers.map((u) => {
                  const cleanEmail = u.email.trim().toLowerCase();
                  const isUserLead = isLeadEmailAddress(cleanEmail);
                  const isProtectedUser = cleanEmail === PROTECTED_LEAD_EMAIL;
                  const isResettingThisUser = resetTargetEmail === u.email;
                  const isBusyUser = busyUserEmail === cleanEmail;
                  const isBusyHireDate = busyHireDateEmail === cleanEmail;

                  return (
                    <tr
                      key={u.email}
                      className={`transition ${
                        isUserLead
                          ? 'bg-[#211b2e]/30 hover:bg-[#271f36]/40'
                          : 'hover:bg-[#141a2a]/45'
                      }`}
                    >
                      <td className="p-3 font-medium text-slate-100">
                        <div className="flex items-center gap-2">
                          {isUserLead && (
                            <span title="Тімлід" className="text-[#cbb07b] shrink-0">
                              <CrownIcon className="w-3.5 h-3.5" />
                            </span>
                          )}
                          <span className={isUserLead ? 'text-[#e3d4f2] font-semibold' : ''}>
                            {u.fullName}
                          </span>
                          {isUserLead && (
                            <span className="px-2 py-0.5 bg-[#2e233d]/80 border border-[#634b7f]/65 text-[#d7c6e8] text-[10px] font-semibold rounded-full">
                              Тімлід
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3 font-mono text-xs text-[#9aa4b8]">{u.email}</td>
                      <td className="p-3 text-[#9aa4b8]">
                        {isUserLead ? (
                          <span className="text-[#7f8a9f] font-mono text-xs whitespace-nowrap">
                            {u.hireDate} (заблоковано)
                          </span>
                        ) : u.hireDateLocked ? (
                          <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                            <span className="text-[#7f8a9f] font-mono text-xs">
                              {u.hireDate} (заблоковано)
                            </span>
                            <button
                              type="button"
                              disabled={isBusyHireDate || isBusyUser}
                              onClick={() => handleToggleHireDateLockClick(u.email, false)}
                              title="Розблокувати дату найму для редагування"
                              aria-label={`Розблокувати дату найму для ${u.fullName}`}
                              className="inline-flex items-center justify-center p-1 rounded-lg text-[#626d82] hover:text-[#cbb07b] hover:bg-[#1a2234]/80 disabled:opacity-40 transition"
                            >
                              <UnlockIcon className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                            <input
                              type="date"
                              value={u.hireDate}
                              disabled={isBusyHireDate || isBusyUser}
                              onChange={(e) => handleHireDateChange(u.email, e.target.value)}
                              className="h-[32px] px-2.5 bg-[#141a2a]/80 border border-[#2d364d] hover:border-[#c97874]/70 disabled:opacity-50 rounded-lg text-xs text-slate-200 font-mono outline-none focus:border-[#c97874]/80 cursor-pointer transition [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-75 hover:[&::-webkit-calendar-picker-indicator]:opacity-100"
                              title="Натисніть щоб змінити дату найму"
                            />
                            <button
                              type="button"
                              disabled={isBusyHireDate || isBusyUser}
                              onClick={() => handleToggleHireDateLockClick(u.email, true)}
                              title="Підтвердити та заблокувати дату найму"
                              aria-label={`Заблокувати дату найму для ${u.fullName}`}
                              className="inline-flex items-center justify-center w-[32px] h-[32px] rounded-lg bg-[#141a2a]/80 hover:bg-[#122622]/80 disabled:opacity-50 text-[#cbb07b] hover:text-[#8fd3c2] border border-[#2d364d] hover:border-[#2f6b5f]/70 transition shrink-0"
                            >
                              <LockIcon className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        {isResettingThisUser ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="text"
                              placeholder="Мін. 8 симв. (літери + цифри)"
                              value={resetPasswordValue}
                              onChange={(e) => setResetPasswordValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handlePasswordResetSubmit(u.email);
                                } else if (e.key === 'Escape') {
                                  setResetTargetEmail(null);
                                  setResetPasswordValue('');
                                }
                              }}
                              className="h-[30px] px-2.5 bg-[#141a2a]/85 border border-[#cbb07b]/60 rounded-lg text-xs text-slate-100 placeholder:text-[#6f7b91] w-52 outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              disabled={isResettingPassword}
                              onClick={() => handlePasswordResetSubmit(u.email)}
                              className="h-[30px] px-3 bg-[#468c7d] hover:bg-[#529c8c] disabled:opacity-50 text-[#f1faf7] font-semibold rounded-full text-xs transition"
                            >
                              Зберегти
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResetTargetEmail(null);
                                setResetPasswordValue('');
                              }}
                              className="h-[30px] px-3 bg-[#141a2a]/80 hover:bg-[#1e263b] text-[#9aa4b8] border border-[#2d364d] rounded-full text-xs transition"
                            >
                              Скасувати
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusyUser}
                              onClick={() => {
                                setResetTargetEmail(u.email);
                                setResetPasswordValue('');
                              }}
                              className="h-[30px] px-3.5 bg-[#141a2a]/80 hover:bg-[#1e263b] disabled:opacity-50 text-[#e6d5b2] border border-[#cbb07b]/55 rounded-full text-xs font-medium transition whitespace-nowrap"
                            >
                              Скинути пароль
                            </button>
                            {isProtectedUser ? (
                              <span className="inline-flex items-center gap-1.5 h-[30px] px-3.5 bg-[#261f33]/75 text-[#d7c6e8] border border-[#5d4875]/65 rounded-full text-xs font-medium whitespace-nowrap">
                                <ShieldIcon className="w-3.5 h-3.5 text-[#d7c6e8] shrink-0" />
                                <span>Захищений</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusyUser}
                                onClick={() => handleDeleteUserClick(u)}
                                className="h-[30px] px-3.5 bg-[#9e3f5b] hover:bg-[#b04a68] disabled:opacity-50 text-[#fcf1f4] rounded-full text-xs font-semibold transition whitespace-nowrap"
                              >
                                Видалити акаунт
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 3. Управління відпустками */}
      <div
        className={`relative p-5 ${isWinter ? 'pt-9' : ''} bg-[#0f1523]/75 backdrop-blur-md border border-[#2a3348] rounded-2xl shadow-xl`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-8 right-8 h-px bg-gradient-to-r from-transparent via-[#c97874]/35 to-transparent"
        />
        {season && <SeasonCardOverlay season={season} variant="requests" />}
        <div className="relative z-10 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-[#232c42]/70 pb-3.5">
            <h3 className="text-base font-bold text-white tracking-tight">
              Управління відпустками
            </h3>

            <div className="flex flex-wrap bg-[#121928]/85 p-1 rounded-full text-xs font-semibold border border-[#2a3348] gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('pending')}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full transition ${
                  activeTab === 'pending'
                    ? 'bg-gradient-to-r from-[#c85a7f] via-[#ce7f72] to-[#cfb077] text-[#1b1416] font-bold shadow-[0_2px_12px_rgba(201,120,116,0.22)]'
                    : 'text-[#9aa4b8] hover:text-slate-100'
                }`}
              >
                <HourglassIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Вхідні на погодження ({pendingRequests.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('approved')}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full transition ${
                  activeTab === 'approved'
                    ? 'bg-[#468c7d] text-[#f1faf7] font-bold shadow-[0_2px_12px_rgba(70,140,125,0.25)]'
                    : 'text-[#9aa4b8] hover:text-slate-100'
                }`}
              >
                <CheckCircleIcon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    activeTab === 'approved' ? 'text-[#f1faf7]' : 'text-[#8fd3c2]'
                  }`}
                />
                <span>Погоджені відпустки ({approvedRequests.length})</span>
              </button>
            </div>
          </div>

          {activeTab === 'pending' && (
            <div>
              {pendingRequests.length === 0 ? (
                <p className="text-xs text-[#7f8a9f] py-6 text-center">
                  Немає нових заявок, що потребують погодження.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#121928]/75 border-b border-[#2a3348] text-[#8b95a8] uppercase text-[11px] font-semibold tracking-wider">
                      <tr>
                        <th className="p-3 rounded-tl-lg">Співробітник</th>
                        <th className="p-3">Період</th>
                        <th className="p-3">Днів</th>
                        <th className="p-3">Особливості</th>
                        <th className="p-3 rounded-tr-lg">Дії</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#232c42]/70">
                      {pendingRequests.map((req) => {
                        const isBusy = busyRequestId === req.id;
                        return (
                          <tr key={req.id} className="hover:bg-[#141a2a]/45 transition">
                            <td className="p-3 font-medium text-slate-100">
                              {req.user_name}
                              <span className="block text-xs font-normal text-[#7f8a9f]">
                                {req.user_email}
                              </span>
                            </td>
                            <td className="p-3 text-slate-200 whitespace-nowrap">
                              {formatUkDate(req.start_date)} — {formatUkDate(req.end_date)}
                            </td>
                            <td className="p-3 font-bold text-[#cbb07b] whitespace-nowrap">
                              {req.days_count} дн.
                            </td>
                            <td className="p-3">
                              <div className="flex flex-wrap gap-1.5">
                                {req.is_first_week && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-500/15 text-purple-200 border border-purple-400/35 rounded-full text-xs font-medium whitespace-nowrap">
                                    <BoltIcon className="w-3 h-3 shrink-0" />
                                    <span>1–7 дні місяця</span>
                                  </span>
                                )}
                                {req.is_second_person && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#2b2014]/80 text-[#e7c48e] border border-[#7c582b]/70 rounded-full text-xs font-medium whitespace-nowrap">
                                    <UsersIcon className="w-3 h-3 shrink-0" />
                                    <span>2-га людина (8–31 дні)</span>
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleApproveClick(req.id)}
                                  className="h-[32px] px-3.5 bg-[#468c7d] hover:bg-[#529c8c] disabled:opacity-50 text-[#f1faf7] font-semibold rounded-full text-xs transition whitespace-nowrap"
                                >
                                  Затвердити
                                </button>
                                <input
                                  type="text"
                                  placeholder="Причина..."
                                  value={rejectComment[req.id] || ''}
                                  onChange={(e) =>
                                    setRejectComment({ ...rejectComment, [req.id]: e.target.value })
                                  }
                                  className="h-[32px] px-3 bg-[#141a2a]/80 border border-[#2d364d] rounded-lg text-xs text-slate-100 placeholder:text-[#6f7b91] w-32 outline-none focus:border-[#c97874]/75 transition"
                                />
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleRejectClick(req.id)}
                                  className="h-[32px] px-3.5 bg-[#9e3f5b] hover:bg-[#b04a68] disabled:opacity-50 text-[#fcf1f4] font-semibold rounded-full text-xs transition whitespace-nowrap"
                                >
                                  Відхилити
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'approved' && (
            <div className="space-y-6">
              {Object.keys(groupedApproved).length === 0 ? (
                <p className="text-xs text-[#7f8a9f] py-6 text-center">
                  Немає погоджених відпусток.
                </p>
              ) : (
                Object.entries(groupedApproved).map(([monthYear, monthReqs]) => (
                  <div key={monthYear} className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#cbb07b] border-b border-[#232c42]/70 pb-1.5">
                      <CalendarMiniIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {monthYear} ({monthReqs.length} відпуск.)
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#121928]/75 border-b border-[#2a3348] text-[#8b95a8] uppercase text-[11px] font-semibold tracking-wider">
                          <tr>
                            <th className="p-3 rounded-tl-lg">Співробітник</th>
                            <th className="p-3">Період</th>
                            <th className="p-3">Днів</th>
                            <th className="p-3">Тип</th>
                            <th className="p-3">Без скасування</th>
                            <th className="p-3 rounded-tr-lg">Дії</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#232c42]/70">
                          {monthReqs.map((req) => {
                            const isBusy = busyRequestId === req.id;
                            return (
                              <tr key={req.id} className="hover:bg-[#141a2a]/45 transition">
                                <td className="p-3 font-medium text-slate-100">
                                  {req.user_name}
                                  <span className="block text-xs font-normal text-[#7f8a9f]">
                                    {req.user_email}
                                  </span>
                                </td>
                                <td className="p-3 text-slate-200 whitespace-nowrap">
                                  {formatUkDate(req.start_date)} — {formatUkDate(req.end_date)}
                                </td>
                                <td className="p-3 font-bold text-[#cbb07b] whitespace-nowrap">
                                  {req.days_count} дн.
                                </td>
                                <td className="p-3">
                                  {req.locked_by_lead ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#2b2014]/80 text-[#e7c48e] border border-[#7c582b]/70 rounded-full text-xs font-semibold whitespace-nowrap">
                                      <LockIcon className="w-3 h-3 shrink-0" />
                                      <span>Зафіксовано</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#122622]/80 text-[#8fd3c2] border border-[#2f6b5f]/70 rounded-full text-xs font-semibold whitespace-nowrap">
                                      <CheckCircleIcon className="w-3 h-3 shrink-0" />
                                      <span>Схвалено</span>
                                    </span>
                                  )}
                                </td>
                                <td className="p-3">
                                  <label
                                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-medium cursor-pointer select-none whitespace-nowrap transition ${
                                      req.locked_by_lead
                                        ? 'bg-[#2b2014]/75 border-[#7c582b]/75 text-[#e7c48e]'
                                        : 'bg-[#141a2a]/80 border-[#2d364d] text-[#9aa4b8] hover:border-[#cbb07b]/55 hover:text-slate-100'
                                    } ${togglingLockId === req.id ? 'opacity-50 pointer-events-none' : ''}`}
                                    title={
                                      req.locked_by_lead
                                        ? 'Зніміть галочку, щоб знову дозволити співробітнику скасувати відпустку'
                                        : 'Поставте галочку, щоб заборонити співробітнику скасовувати цю відпустку'
                                    }
                                  >
                                    <input
                                      type="checkbox"
                                      checked={Boolean(req.locked_by_lead)}
                                      disabled={togglingLockId === req.id}
                                      onChange={(e) => handleToggleLock(req.id, e.target.checked)}
                                      className="w-3.5 h-3.5 accent-[#cbb07b] rounded cursor-pointer"
                                    />
                                    <span>{req.locked_by_lead ? 'Заблоковано' : 'Заблокувати'}</span>
                                  </label>
                                </td>
                                <td className="p-3">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleDeleteRequestClick(req)}
                                    className="h-[30px] px-3.5 bg-[#9e3f5b] hover:bg-[#b04a68] disabled:opacity-50 text-[#fcf1f4] rounded-full text-xs font-semibold transition whitespace-nowrap"
                                  >
                                    Скасувати / Видалити
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}