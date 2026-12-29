'use client';

import React, { useState } from 'react';
import { VacationRequest } from '../lib/vacationRules';
import { useSeasonTheme } from '../lib/seasonTheme';
import { SeasonCardOverlay } from './SeasonCardOverlay';

const PROTECTED_LEAD_EMAIL = 'oleksii.shalda@checkbox.ua';

interface RegisteredUser {
  email: string;
  fullName: string;
  hireDate: string;
}

interface AdminDashboardProps {
  requests: VacationRequest[];
  registeredUsers: RegisteredUser[];
  leadEmails: string[];
  allowedEmails: string[];
  onApprove: (id: string) => void;
  onReject: (id: string, comment: string) => void;
  onDeleteRequest: (id: string) => void;
  onGrantLeadRole: (email: string) => void;
  onRemoveLeadRole: (email: string) => void;
  onAddAllowedEmail: (email: string) => void;
  onRemoveAllowedEmail: (email: string) => void;
  onDeleteUser: (email: string) => void;
  onUpdateUserHireDate: (email: string, newHireDate: string) => void;
  onResetUserPassword: (email: string, newPassword: string) => Promise<boolean>;
  onToggleLockRequest: (id: string, locked: boolean) => Promise<boolean>;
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
  onResetUserPassword,
  onToggleLockRequest,
}: AdminDashboardProps) {
  const { season } = useSeasonTheme(true);
  const isWinter = season === 'q1';
  const [newLeadEmail, setNewLeadEmail] = useState('');
  const [newAllowedEmail, setNewAllowedEmail] = useState('');
  const [rejectComment, setRejectComment] = useState<{ [key: string]: string }>({});
  const [activeTab, setActiveTab] = useState<'pending' | 'approved'>('pending');

  const [resetTargetEmail, setResetTargetEmail] = useState<string | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  const [togglingLockId, setTogglingLockId] = useState<string | null>(null);

  const handleGrant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadEmail) return;
    onGrantLeadRole(newLeadEmail.trim().toLowerCase());
    setNewLeadEmail('');
  };

  const handleAddAllowed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAllowedEmail) return;
    onAddAllowedEmail(newAllowedEmail.trim().toLowerCase());
    setNewAllowedEmail('');
  };

  const handlePasswordResetSubmit = async (email: string) => {
    if (resetPasswordValue.length < 8) {
      alert('Новий пароль має містити щонайменше 8 символів (літери та цифри).');
      return;
    }
    setIsResettingPassword(true);
    const ok = await onResetUserPassword(email, resetPasswordValue);
    setIsResettingPassword(false);
    if (ok) {
      alert(`Пароль для ${email} успішно оновлено! Старі сесії користувача завершено.`);
      setResetTargetEmail(null);
      setResetPasswordValue('');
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

  const sortedUsers = [...registeredUsers].sort((a, b) => {
    const aIsLead = leadEmails.includes(a.email.toLowerCase());
    const bIsLead = leadEmails.includes(b.email.toLowerCase());
    if (aIsLead && !bIsLead) return -1;
    if (!aIsLead && bIsLead) return 1;
    return a.fullName.localeCompare(b.fullName);
  });

  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const approvedRequests = requests.filter((r) => r.status === 'approved');

  const monthNames = [
    'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
    'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
  ];

  const groupedApproved = approvedRequests.reduce((acc, req) => {
    const [y, m] = req.start_date.split('-').map(Number);
    const monthKey = `${monthNames[m - 1]} ${y}`;
    if (!acc[monthKey]) acc[monthKey] = [];
    acc[monthKey].push(req);
    return acc;
  }, {} as { [key: string]: VacationRequest[] });

  return (
    <div className="space-y-6">
      {/* 1. Управління Тімлідами та Дозволеними поштами для реєстрації */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`relative p-5 ${isWinter ? 'pt-8' : ''} bg-[#101726] border border-[#1E2A45] rounded-2xl shadow-xl`}>
          {season && <SeasonCardOverlay season={season} variant="leads" />}
          <div className="relative z-10">
            <h3 className="text-base font-bold text-white mb-1">Управління Тімлідами</h3>
            <p className="text-xs text-slate-400 mb-4">Вкажіть email співробітника для надання прав погодження</p>

            <form onSubmit={handleGrant} className="flex gap-2 mb-4">
              <input
                type="email"
                placeholder="lead@company.com"
                value={newLeadEmail}
                onChange={(e) => setNewLeadEmail(e.target.value)}
                className="flex-1 px-3.5 py-2 bg-[#0B0F19] border border-[#1E2A45] rounded-xl text-sm text-slate-200 outline-none focus:border-cyan-400"
                required
              />
              <button type="submit" className="px-4 py-2 bg-[#1E2A45] hover:bg-slate-700 text-white font-bold text-xs rounded-xl border border-slate-600/50 transition whitespace-nowrap">
                Надати доступ
              </button>
            </form>

            <div>
              <span className="text-xs font-semibold text-slate-400 block mb-2">Активні Тімліди:</span>
              <div className="flex flex-wrap gap-2">
                {leadEmails.map((email) => {
                  const isProtected = email.trim().toLowerCase() === PROTECTED_LEAD_EMAIL;
                  return (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-900/40 text-purple-200 border border-purple-700/60 rounded-full text-xs font-mono"
                    >
                      👑 {email}
                      {!isProtected && (
                        <button
                          type="button"
                          onClick={() => onRemoveLeadRole(email)}
                          className="text-purple-400 hover:text-rose-400 font-bold text-sm leading-none ml-1 transition"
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

        <div className={`relative p-5 ${isWinter ? 'pt-8' : ''} bg-[#101726] border border-[#1E2A45] rounded-2xl shadow-xl`}>
          {season && <SeasonCardOverlay season={season} variant="whitelist" />}
          <div className="relative z-10">
            <h3 className="text-base font-bold text-white mb-1">Дозволені email для реєстрації</h3>
            <p className="text-xs text-slate-400 mb-4">Зареєструватися на порталі можуть лише пошти з цього списку</p>

            <form onSubmit={handleAddAllowed} className="flex gap-2 mb-4">
              <input
                type="email"
                placeholder="colleague@gmail.com"
                value={newAllowedEmail}
                onChange={(e) => setNewAllowedEmail(e.target.value)}
                className="flex-1 px-3.5 py-2 bg-[#0B0F19] border border-[#1E2A45] rounded-xl text-sm text-slate-200 outline-none focus:border-cyan-400"
                required
              />
              <button type="submit" className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl transition whitespace-nowrap">
                Додати email
              </button>
            </form>

            <div>
              <span className="text-xs font-semibold text-slate-400 block mb-2">
                Білий список ({allowedEmails.length}):
              </span>
              <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto pr-1">
                {allowedEmails.map((email) => {
                  const isLeadEmail = leadEmails.map((e) => e.toLowerCase()).includes(email.toLowerCase());
                  return (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#0B0F19] text-cyan-200 border border-[#1E2A45] rounded-full text-xs font-mono"
                    >
                      ✉️ {email}
                      {!isLeadEmail && (
                        <button
                          type="button"
                          onClick={() => onRemoveAllowedEmail(email)}
                          className="text-slate-400 hover:text-rose-400 font-bold text-sm leading-none ml-1 transition"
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
      <div className={`relative p-5 ${isWinter ? 'pt-8' : ''} bg-[#101726] border border-[#1E2A45] rounded-2xl shadow-xl`}>
        {season && <SeasonCardOverlay season={season} variant="employees" />}
        <div className="relative z-10">
          <h3 className="text-base font-bold text-white mb-1">Зареєстровані співробітники</h3>
          <p className="text-xs text-slate-400 mb-4">Керування датою найму, скиданням пароля та акаунтами</p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0B0F19] border-b border-[#1E2A45] text-slate-400 uppercase text-[11px] font-bold">
                <tr>
                  <th className="p-3">ПІБ</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Дата найму</th>
                  <th className="p-3">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2A45]/60">
                {sortedUsers.map((u) => {
                  const cleanEmail = u.email.trim().toLowerCase();
                  const isUserLead = leadEmails.includes(cleanEmail);
                  const isProtectedUser = cleanEmail === PROTECTED_LEAD_EMAIL;
                  const isResettingThisUser = resetTargetEmail === u.email;

                  return (
                    <tr key={u.email} className={`transition ${isUserLead ? 'bg-purple-950/20 hover:bg-purple-950/30' : 'hover:bg-[#0B0F19]/40'}`}>
                      <td className="p-3 font-medium text-slate-200">
                        <div className="flex items-center gap-2">
                          {isUserLead && <span title="Тімлід">👑</span>}
                          <span className={isUserLead ? 'text-purple-200 font-bold' : ''}>{u.fullName}</span>
                          {isUserLead && (
                            <span className="px-2 py-0.5 bg-purple-900/60 border border-purple-700/60 text-purple-300 text-[10px] font-bold rounded-full">
                              Тімлід
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3 font-mono text-xs text-slate-400">{u.email}</td>
                      <td className="p-3 text-slate-400">
                        {isUserLead ? (
                          <span className="text-slate-500 font-mono text-xs">{u.hireDate} (заблоковано)</span>
                        ) : (
                          <input
                            type="date"
                            value={u.hireDate}
                            onChange={(e) => onUpdateUserHireDate(u.email, e.target.value)}
                            className="px-2.5 py-1 bg-[#0B0F19] border border-[#1E2A45] hover:border-cyan-400 rounded text-xs text-cyan-300 font-mono outline-none focus:border-cyan-400 cursor-pointer"
                            title="Натисніть щоб змінити дату найму"
                          />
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
                              className="px-2.5 py-1 bg-[#0B0F19] border border-cyan-500/60 rounded-lg text-xs text-slate-200 w-52 outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              disabled={isResettingPassword}
                              onClick={() => handlePasswordResetSubmit(u.email)}
                              className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold rounded-lg text-xs transition"
                            >
                              Зберегти
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResetTargetEmail(null);
                                setResetPasswordValue('');
                              }}
                              className="px-2 py-1 bg-[#0B0F19] hover:bg-slate-800 text-slate-400 border border-[#1E2A45] rounded-lg text-xs transition"
                            >
                              Скасувати
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setResetTargetEmail(u.email);
                                setResetPasswordValue('');
                              }}
                              className="px-3 py-1 bg-[#0B0F19] hover:bg-slate-800 text-cyan-300 border border-cyan-800/60 rounded-lg text-xs font-semibold transition"
                            >
                              🔑 Скинути пароль
                            </button>
                            {isProtectedUser ? (
                              <span className="px-2.5 py-1 bg-purple-950/60 text-purple-300 border border-purple-800/60 rounded-lg text-xs font-semibold">
                                🛡️ Захищений
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Видалити акаунт ${u.email}?`)) {
                                    onDeleteUser(u.email);
                                  }
                                }}
                                className="px-3 py-1 bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-800/60 rounded-lg text-xs font-semibold transition"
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
      <div className={`relative p-5 ${isWinter ? 'pt-9' : ''} bg-[#101726] border border-[#1E2A45] rounded-2xl shadow-xl`}>
        {season && <SeasonCardOverlay season={season} variant="requests" />}
        <div className="relative z-10 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-[#1E2A45] pb-3">
            <h3 className="text-base font-bold text-white">Управління відпустками</h3>

            <div className="flex bg-[#0B0F19] p-1 rounded-xl text-xs font-bold border border-[#1E2A45]">
              <button
                onClick={() => setActiveTab('pending')}
                className={`px-4 py-1.5 rounded-lg transition ${
                  activeTab === 'pending' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                ⏳ Вхідні на погодження ({pendingRequests.length})
              </button>
              <button
                onClick={() => setActiveTab('approved')}
                className={`px-4 py-1.5 rounded-lg transition ${
                  activeTab === 'approved' ? 'bg-emerald-500 text-slate-950 font-black shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                ✅ Погоджені відпустки ({approvedRequests.length})
              </button>
            </div>
          </div>

          {activeTab === 'pending' && (
            <div>
              {pendingRequests.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">Немає нових заявок, що потребують погодження.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#0B0F19] border-b border-[#1E2A45] text-slate-400 uppercase text-[11px] font-bold">
                      <tr>
                        <th className="p-3">Співробітник</th>
                        <th className="p-3">Період</th>
                        <th className="p-3">Днів</th>
                        <th className="p-3">Особливості</th>
                        <th className="p-3">Дії</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E2A45]/60">
                      {pendingRequests.map((req) => (
                        <tr key={req.id} className="hover:bg-[#0B0F19]/40">
                          <td className="p-3 font-medium text-slate-200">
                            {req.user_name}
                            <span className="block text-xs font-normal text-slate-500">{req.user_email}</span>
                          </td>
                          <td className="p-3 text-slate-300">
                            {new Date(req.start_date).toLocaleDateString('uk-UA')} — {new Date(req.end_date).toLocaleDateString('uk-UA')}
                          </td>
                          <td className="p-3 font-bold text-cyan-400">{req.days_count} дн.</td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1">
                              {req.is_first_week && (
                                <span className="px-2.5 py-1 bg-purple-900/50 text-purple-200 border border-purple-700/60 rounded-full text-xs font-semibold">
                                  ⚡ 1–7 дні місяця
                                </span>
                              )}
                              {req.is_second_person && (
                                <span className="px-2.5 py-1 bg-amber-950 text-amber-300 border border-amber-800 rounded-full text-xs font-semibold">
                                  👥 2-га людина (8–31 дні)
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => onApprove(req.id)}
                                className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs transition"
                              >
                                Апрув
                              </button>
                              <input
                                type="text"
                                placeholder="Причина..."
                                value={rejectComment[req.id] || ''}
                                onChange={(e) => setRejectComment({ ...rejectComment, [req.id]: e.target.value })}
                                className="px-2.5 py-1 bg-[#0B0F19] border border-[#1E2A45] rounded text-xs text-slate-200 w-28 outline-none focus:border-cyan-400"
                              />
                              <button
                                onClick={() => onReject(req.id, rejectComment[req.id] || 'Відхилено Тімлідом')}
                                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg text-xs transition"
                              >
                                Відхилити
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'approved' && (
            <div className="space-y-6">
              {Object.keys(groupedApproved).length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">Немає погоджених відпусток.</p>
              ) : (
                Object.entries(groupedApproved).map(([monthYear, monthReqs]) => (
                  <div key={monthYear} className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-cyan-400 border-b border-[#1E2A45] pb-1">
                      📅 {monthYear} ({monthReqs.length} відпуск.)
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#0B0F19] border-b border-[#1E2A45] text-slate-400 uppercase text-[11px] font-bold">
                          <tr>
                            <th className="p-3">Співробітник</th>
                            <th className="p-3">Період</th>
                            <th className="p-3">Днів</th>
                            <th className="p-3">Тип</th>
                            <th className="p-3">Без скасування</th>
                            <th className="p-3">Дії</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1E2A45]/60">
                          {monthReqs.map((req) => (
                            <tr key={req.id} className="hover:bg-[#0B0F19]/40">
                              <td className="p-3 font-medium text-slate-200">
                                {req.user_name}
                                <span className="block text-xs font-normal text-slate-500">{req.user_email}</span>
                              </td>
                              <td className="p-3 text-slate-300">
                                {new Date(req.start_date).toLocaleDateString('uk-UA')} — {new Date(req.end_date).toLocaleDateString('uk-UA')}
                              </td>
                              <td className="p-3 font-bold text-cyan-400">{req.days_count} дн.</td>
                              <td className="p-3">
                                {req.locked_by_lead ? (
                                  <span className="px-2 py-0.5 bg-amber-950/60 text-amber-300 border border-amber-800/60 rounded text-xs font-bold whitespace-nowrap">
                                    🔒 Зафіксовано
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 bg-emerald-950/60 text-emerald-300 border border-emerald-800/60 rounded text-xs font-bold whitespace-nowrap">
                                    Схвалено
                                  </span>
                                )}
                              </td>
                              <td className="p-3">
                                <label
                                  className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer select-none whitespace-nowrap transition ${
                                    req.locked_by_lead
                                      ? 'bg-amber-950/50 border-amber-700/70 text-amber-300'
                                      : 'bg-[#0B0F19] border-[#1E2A45] text-slate-400 hover:border-cyan-500/60 hover:text-slate-200'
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
                                    className="w-4 h-4 accent-amber-400 rounded cursor-pointer"
                                  />
                                  <span>{req.locked_by_lead ? 'Заблоковано' : 'Заблокувати'}</span>
                                </label>
                              </td>
                              <td className="p-3">
                                <button
                                  onClick={() => {
                                    const msg = req.locked_by_lead
                                      ? `Ця відпустка заблокована від скасування колегою. Все одно видалити її для ${req.user_name}?`
                                      : `Скасувати погоджену відпустку для ${req.user_name}?`;
                                    if (confirm(msg)) {
                                      onDeleteRequest(req.id);
                                    }
                                  }}
                                  className="px-3 py-1 bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800/60 rounded-lg text-xs font-semibold transition whitespace-nowrap"
                                >
                                  Скасувати / Видалити
                                </button>
                              </td>
                            </tr>
                          ))}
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
