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

  return (
    <div className="space-y-8">
      {/* 1. Управління ролями Тімлідів */}
      <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-1">Управління Тімлідами</h3>
        <p className="text-xs text-slate-500 mb-4">Введіть email співробітника, якому потрібно надати доступ до погодження</p>
        
        <form onSubmit={handleGrant} className="flex gap-2 max-w-md mb-4">
          <input
            type="email"
            placeholder="lead@company.com"
            value={newLeadEmail}
            onChange={(e) => setNewLeadEmail(e.target.value)}
            className="flex-1 px-3.5 py-2 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-slate-900"
            required
          />
          <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition">
            Надати доступ
          </button>
        </form>

        <div>
          <span className="text-xs font-semibold text-slate-700 block mb-2">Активні Тімліди:</span>
          <div className="flex flex-wrap gap-2">
            {leadEmails.map((email) => (
              <span
                key={email}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-50 text-purple-900 rounded-full text-xs font-mono border border-purple-200"
              >
                👑 {email}
                <button
                  type="button"
                  onClick={() => onRemoveLeadRole(email)}
                  className="text-purple-400 hover:text-rose-600 font-bold text-sm leading-none ml-1 transition"
                  title="Видалити роль Тімліда"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 2. База зареєстрованих акаунтів (З можливістю видалення) */}
      <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-1">Зареєстровані співробітники</h3>
        <p className="text-xs text-slate-500 mb-4">Видаліть акаунт, якщо співробітник заблокований або ввів невірний пароль</p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 uppercase text-[11px] font-bold">
              <tr>
                <th className="p-3">ПІБ</th>
                <th className="p-3">Email</th>
                <th className="p-3">Дата найму</th>
                <th className="p-3">Дії</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {registeredUsers.map((u) => (
                <tr key={u.email} className="hover:bg-slate-50/50">
                  <td className="p-3 font-medium text-slate-900">{u.fullName}</td>
                  <td className="p-3 font-mono text-xs text-slate-600">{u.email}</td>
                  <td className="p-3 text-slate-600">{u.hireDate}</td>
                  <td className="p-3">
                    <button
                      onClick={() => {
                        if (confirm(`Видалити акаунт ${u.email}? Співробітник зможе зареєструватись заново.`)) {
                          onDeleteUser(u.email);
                        }
                      }}
                      className="px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold transition"
                    >
                      Видалити акаунт
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Таблиця заявок на погодження */}
      <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-4">Вхідні заявки на відпустку</h3>
        
        {requests.length === 0 ? (
          <p className="text-sm text-slate-500">Немає заявок для розгляду.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 uppercase text-[11px] font-bold">
                <tr>
                  <th className="p-3">Співробітник (ПІБ)</th>
                  <th className="p-3">Період відпустки</th>
                  <th className="p-3">Днів</th>
                  <th className="p-3">Особливості</th>
                  <th className="p-3">Статус</th>
                  <th className="p-3">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/50">
                    <td className="p-3 font-medium text-slate-900">
                      {req.user_name}
                      <span className="block text-xs font-normal text-slate-400">{req.user_email}</span>
                    </td>
                    <td className="p-3">
                      {new Date(req.start_date).toLocaleDateString('uk-UA')} — {new Date(req.end_date).toLocaleDateString('uk-UA')}
                    </td>
                    <td className="p-3 font-bold">{req.days_count} дн.</td>
                    <td className="p-3">
                      {req.is_first_week && (
                        <span className="px-2.5 py-1 bg-purple-100 text-purple-900 rounded-full text-xs font-semibold">
                          ⚡ 1-й тиждень місяця
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded-md text-xs font-bold ${
                        req.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                        req.status === 'rejected' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {req.status === 'approved' ? 'Схвалено' : req.status === 'rejected' ? 'Відхилено' : 'Очікує рішення'}
                      </span>
                    </td>
                    <td className="p-3 space-x-2">
                      {req.status === 'pending' && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onApprove(req.id)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-medium transition"
                          >
                            Апрув
                          </button>
                          <input
                            type="text"
                            placeholder="Причина..."
                            value={rejectComment[req.id] || ''}
                            onChange={(e) => setRejectComment({ ...rejectComment, [req.id]: e.target.value })}
                            className="px-2 py-1 border rounded text-xs w-28"
                          />
                          <button
                            onClick={() => onReject(req.id, rejectComment[req.id] || 'Відхилено Тімлідом')}
                            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-medium transition"
                          >
                            Відхилити
                          </button>
                        </div>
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