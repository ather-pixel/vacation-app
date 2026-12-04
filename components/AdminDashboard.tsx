'use client';

import React, { useState } from 'react';
import { VacationRequest } from '../lib/vacationRules';

interface RegisteredUser {
  email: string;
  fullName: string;
  hireDate: string;
}

interface AdminDashboardProps {
  requests: VacationRequest[];
  registeredUsers: RegisteredUser[];
  onApprove: (id: string) => void;
  onReject: (id: string, comment: string) => void;
  onDeleteRequest: (id: string) => void;
  onGrantLeadRole: (email: string) => void;
  onRemoveLeadRole: (email: string) => void;
  onDeleteUser: (email: string) => void;
  leadEmails: string[];
}

export default function AdminDashboard({
  requests,
  registeredUsers,
  onApprove,
  onReject,
  onDeleteRequest,
  onGrantLeadRole,
  onRemoveLeadRole,
  onDeleteUser,
  leadEmails,
}: AdminDashboardProps) {
  const [newLeadEmail, setNewLeadEmail] = useState('');
  const [rejectComment, setRejectComment] = useState<{ [key: string]: string }>({});

  const handleGrant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadEmail) return;
    onGrantLeadRole(newLeadEmail.trim().toLowerCase());
    setNewLeadEmail('');
  };

  // Сортування: Тімліди вище всіх інших співробітників
  const sortedUsers = [...registeredUsers].sort((a, b) => {
    const aIsLead = leadEmails.includes(a.email.toLowerCase());
    const bIsLead = leadEmails.includes(b.email.toLowerCase());
    if (aIsLead && !bIsLead) return -1;
    if (!aIsLead && bIsLead) return 1;
    return a.fullName.localeCompare(b.fullName);
  });

  return (
    <div className="space-y-6">
      {/* 1. Управління Тімлідами */}
      <div className="p-5 bg-[#101726] border border-[#1E2A45] rounded-2xl shadow-xl">
        <h3 className="text-base font-bold text-white mb-1">Управління Тімлідами</h3>
        <p className="text-xs text-slate-400 mb-4">Вкажіть email співробітника для надання прав погодження</p>
        
        <form onSubmit={handleGrant} className="flex gap-2 max-w-md mb-4">
          <input
            type="email"
            placeholder="lead@company.com"
            value={newLeadEmail}
            onChange={(e) => setNewLeadEmail(e.target.value)}
            className="flex-1 px-3.5 py-2 bg-[#0B0F19] border border-[#1E2A45] rounded-xl text-sm text-slate-200 outline-none focus:border-cyan-400"
            required
          />
          <button type="submit" className="px-4 py-2 bg-[#1E2A45] hover:bg-slate-700 text-white font-bold text-xs rounded-xl border border-slate-600/50 transition">
            Надати доступ
          </button>
        </form>

        <div>
          <span className="text-xs font-semibold text-slate-400 block mb-2">Активні Тімліди:</span>
          <div className="flex flex-wrap gap-2">
            {leadEmails.map((email) => (
              <span
                key={email}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-900/40 text-purple-200 border border-purple-700/60 rounded-full text-xs font-mono"
              >
                👑 {email}
                <button
                  type="button"
                  onClick={() => onRemoveLeadRole(email)}
                  className="text-purple-400 hover:text-rose-400 font-bold text-sm leading-none ml-1 transition"
                  title="Видалити роль"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Зареєстровані співробітники (з відсортованими Тімлідами нагорі) */}
      <div className="p-5 bg-[#101726] border border-[#1E2A45] rounded-2xl shadow-xl">
        <h3 className="text-base font-bold text-white mb-1">Зареєстровані співробітники</h3>
        <p className="text-xs text-slate-400 mb-4">Керування акаунтами у системі (Тімліди відображаються угорі)</p>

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
                const isUserLead = leadEmails.includes(u.email.toLowerCase());
                return (
                  <tr key={u.email} className={`transition ${isUserLead ? 'bg-purple-950/20 hover:bg-purple-950/30' : 'hover:bg-[#0B0F19]/40'}`}>
                    <td className="p-3 font-medium text-slate-200 flex items-center gap-2">
                      {isUserLead && <span title="Тімлід">👑</span>}
                      <span className={isUserLead ? 'text-purple-200 font-bold' : ''}>{u.fullName}</span>
                      {isUserLead && (
                        <span className="px-2 py-0.5 bg-purple-900/60 border border-purple-700/60 text-purple-300 text-[10px] font-bold rounded-full">
                          Тімлід
                        </span>
                      )}
                    </td>
                    <td className="p-3 font-mono text-xs text-slate-400">{u.email}</td>
                    <td className="p-3 text-slate-400">{u.hireDate}</td>
                    <td className="p-3">
                      <button
                        onClick={() => {
                          if (confirm(`Видалити акаунт ${u.email}?`)) {
                            onDeleteUser(u.email);
                          }
                        }}
                        className="px-3 py-1 bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-800/60 rounded-lg text-xs font-semibold transition"
                      >
                        Видалити акаунт
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Таблиця заявок */}
      <div className="p-5 bg-[#101726] border border-[#1E2A45] rounded-2xl shadow-xl">
        <h3 className="text-base font-bold text-white mb-4">Вхідні заявки та відпустки</h3>
        
        {requests.length === 0 ? (
          <p className="text-sm text-slate-500">Немає заявок для розгляду.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0B0F19] border-b border-[#1E2A45] text-slate-400 uppercase text-[11px] font-bold">
                <tr>
                  <th className="p-3">Співробітник (ПІБ)</th>
                  <th className="p-3">Період відпустки</th>
                  <th className="p-3">Днів</th>
                  <th className="p-3">Особливості</th>
                  <th className="p-3">Статус</th>
                  <th className="p-3">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2A45]/60">
                {requests.map((req) => (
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
                      {req.is_first_week && (
                        <span className="px-2.5 py-1 bg-purple-900/50 text-purple-200 border border-purple-700/60 rounded-full text-xs font-semibold">
                          ⚡ 1-й тиждень місяця
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded-md text-xs font-bold ${
                        req.status === 'approved' ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/60' :
                        req.status === 'rejected' ? 'bg-rose-950/60 text-rose-300 border border-rose-800/60' : 'bg-amber-950/60 text-amber-300 border border-amber-800/60'
                      }`}>
                        {req.status === 'approved' ? 'Схвалено' : req.status === 'rejected' ? 'Відхилено' : 'Очікує рішення'}
                      </span>
                    </td>
                    <td className="p-3 space-x-2">
                      {req.status === 'pending' ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onApprove(req.id)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold rounded-lg text-xs transition"
                          >
                            Апрув
                          </button>
                          <input
                            type="text"
                            placeholder="Причина..."
                            value={rejectComment[req.id] || ''}
                            onChange={(e) => setRejectComment({ ...rejectComment, [req.id]: e.target.value })}
                            className="px-2.5 py-1 bg-[#0B0F19] border border-[#1E2A45] rounded text-xs text-slate-200 w-28"
                          />
                          <button
                            onClick={() => onReject(req.id, rejectComment[req.id] || 'Відхилено Тімлідом')}
                            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg text-xs transition"
                          >
                            Відхилити
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            if (confirm(`Анулювати та видалити відпустку для ${req.user_name}?`)) {
                              onDeleteRequest(req.id);
                            }
                          }}
                          className="px-3 py-1.5 bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800 rounded-lg text-xs font-semibold transition"
                        >
                          Скасувати / Видалити
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}