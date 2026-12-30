import { useCallback, useEffect, useState } from 'react';
import { ApiClientError, DEMO_MODE, api } from '../api/client';
import type { User } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { AdminLayout } from '../components/AdminLayout';

export function AdminUsersPage() {
  const { t } = useI18n();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.adminUsers();
      setUsers(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? t.errCodes[err.code] || err.message : t.errCodes.UNKNOWN_ERROR);
    } finally {
      setLoading(false);
    }
  }, [t.errCodes]);

  useEffect(() => {
    document.title = `${t.admNavUsers} — SmartChukti`;
    load();
  }, [load, t.admNavUsers]);

  return (
    <AdminLayout title={t.admNavUsers}>
      {DEMO_MODE && (
        <div className="border border-ink bg-amber/30 px-4 py-3 text-xs font-medium text-ink">
          {t.admDemoDestructiveDisabled}
        </div>
      )}

      {loading ? (
        <div className="bg-sheet border border-ink p-8 font-mono text-sm text-inkMuted">
          {t.stateLoading}
        </div>
      ) : error ? (
        <div className="bg-sheet border-2 border-stampRed p-6 space-y-3">
          <p className="text-sm text-stampRed">{error}</p>
          <button
            type="button"
            onClick={load}
            className="btn-editorial-outline px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            {t.stateRetry}
          </button>
        </div>
      ) : users.length === 0 ? (
        <div className="bg-sheet border border-ink p-10 text-center text-sm text-inkMuted">
          {t.admEmptyUsers}
        </div>
      ) : (
        <div className="overflow-x-auto bg-sheet border border-ink">
          <table className="w-full min-w-[560px] text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-ink bg-paper font-mono text-[10px] uppercase tracking-wider text-inkMuted">
                <th className="p-4">{t.authNameLabel}</th>
                <th className="p-4">{t.authEmailLabel}</th>
                <th className="p-4">{t.authRoleLabel}</th>
                <th className="p-4">{t.admStatusCol}</th>
                <th className="p-4 text-right">{t.admActionCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y rule-hairline">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-4 font-semibold text-ink">{u.name}</td>
                  <td className="p-4 font-mono text-xs text-inkMuted">{u.email}</td>
                  <td className="p-4">
                    <span className="px-2 py-0.5 border border-ink font-mono text-[10px] font-semibold uppercase">
                      {u.role}
                    </span>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-0.5 border font-mono text-[10px] font-semibold uppercase ${
                        u.isActive ? 'bg-mint text-ink border-ink' : 'bg-paper text-stampRed border-stampRed'
                      }`}
                    >
                      {u.isActive ? t.admActiveLabel : t.admInactiveLabel}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      disabled={DEMO_MODE}
                      className="btn-editorial-outline px-3 py-1.5 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {u.isActive ? t.admDeactivate : t.admActivate}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
