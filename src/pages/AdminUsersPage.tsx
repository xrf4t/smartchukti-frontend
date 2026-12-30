import { useCallback, useEffect, useState } from 'react';
import { DEMO_MODE, api } from '../api/client';
import type { User } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { formatApiError, localizeRole } from '../utils/errors';
import { AdminLayout } from '../components/AdminLayout';
import { ConfirmModal } from '../components/ConfirmModal';

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { t } = useI18n();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [rawError, setRawError] = useState<unknown | null>(null);
  const [actionMsg, setActionMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null,
  );
  const [confirmTarget, setConfirmTarget] = useState<User | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const error = rawError !== null ? formatApiError(rawError, t) : null;

  const load = useCallback(async () => {
    setLoading(true);
    setRawError(null);
    try {
      const res = await api.adminUsers();
      setUsers(res);
    } catch (err) {
      setRawError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = `${t.admNavUsers} — SmartChukti`;
  }, [t.admNavUsers]);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggleConfirm = async () => {
    if (!confirmTarget || DEMO_MODE) return;
    const nextActive = !confirmTarget.isActive;
    if (confirmTarget.id === currentUser?.id && !nextActive) {
      setConfirmError(t.admCannotDeactivateSelf);
      return;
    }
    setBusyId(confirmTarget.id);
    setConfirmError(null);
    setActionMsg(null);
    try {
      const updated = await api.adminUpdateUserStatus(confirmTarget.id, nextActive);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setConfirmTarget(null);
      setActionMsg({ kind: 'success', text: `${t.admStatusUpdated} (${updated.email})` });
    } catch (err) {
      setConfirmError(formatApiError(err, t));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminLayout title={t.admNavUsers}>
      {DEMO_MODE && (
        <div className="border border-ink bg-amber/30 px-4 py-3 text-xs font-medium text-ink">
          {t.admDemoDestructiveDisabled}
        </div>
      )}

      {actionMsg && (
        <div
          role={actionMsg.kind === 'error' ? 'alert' : 'status'}
          className={
            actionMsg.kind === 'error'
              ? 'border-2 border-stampRed bg-sheet px-4 py-3 text-sm font-medium text-stampRed'
              : 'border border-ink bg-mint px-4 py-3 text-sm font-semibold text-ink'
          }
        >
          {actionMsg.text}
        </div>
      )}

      {loading ? (
        <div className="bg-sheet border border-ink p-8 font-mono bn-mono text-sm text-inkMuted">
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
              <tr className="border-b border-ink bg-paper font-mono bn-mono text-[10px] uppercase tracking-wider text-inkMuted">
                <th className="p-4">{t.authNameLabel}</th>
                <th className="p-4">{t.authEmailLabel}</th>
                <th className="p-4">{t.authRoleLabel}</th>
                <th className="p-4">{t.admStatusCol}</th>
                <th className="p-4 text-right">{t.admActionCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y rule-hairline">
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                const isRowBusy = busyId === u.id;
                return (
                  <tr key={u.id}>
                    <td className="p-4 font-semibold text-ink">{u.name}</td>
                    <td className="p-4 font-mono bn-mono text-xs text-inkMuted">{u.email}</td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 border border-ink font-mono bn-mono text-[10px] font-semibold uppercase">
                        {localizeRole(u.role, t)}
                      </span>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 border font-mono bn-mono text-[10px] font-semibold uppercase ${
                          u.isActive
                            ? 'bg-mint text-ink border-ink'
                            : 'bg-paper text-stampRed border-stampRed'
                        }`}
                      >
                        {u.isActive ? t.admActiveLabel : t.admInactiveLabel}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        type="button"
                        disabled={DEMO_MODE || isRowBusy || (isSelf && u.isActive)}
                        title={
                          DEMO_MODE
                            ? t.admDemoDestructiveDisabled
                            : isSelf && u.isActive
                              ? t.admCannotDeactivateSelf
                              : undefined
                        }
                        onClick={() => {
                          setConfirmError(null);
                          setConfirmTarget(u);
                        }}
                        className="btn-editorial-outline px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {isRowBusy
                          ? t.stateLoading
                          : u.isActive
                            ? t.admDeactivate
                            : t.admActivate}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={confirmTarget !== null}
        title={
          confirmTarget?.isActive ? t.admConfirmDeactivateTitle : t.admConfirmActivateTitle
        }
        body={
          confirmTarget
            ? `${confirmTarget.name} (${confirmTarget.email}) — ${
                confirmTarget.isActive ? t.admConfirmDeactivateBody : t.admConfirmActivateBody
              }`
            : ''
        }
        confirmLabel={confirmTarget?.isActive ? t.admDeactivate : t.admActivate}
        cancelLabel={t.modalCancel}
        error={confirmError}
        danger={Boolean(confirmTarget?.isActive)}
        busy={busyId !== null}
        onConfirm={handleToggleConfirm}
        onCancel={() => {
          setConfirmTarget(null);
          setConfirmError(null);
        }}
      />
    </AdminLayout>
  );
}
