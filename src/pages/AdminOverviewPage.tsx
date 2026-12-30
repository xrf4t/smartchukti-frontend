import { useCallback, useEffect, useState } from 'react';
import { ApiClientError, api } from '../api/client';
import type { AdminOverview } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { formatBDT } from '../utils/money';
import { AdminLayout } from '../components/AdminLayout';
import { StatusBadge } from '../components/StatusBadge';

export function AdminOverviewPage() {
  const { t } = useI18n();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reminderMsg, setReminderMsg] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.adminOverview();
      setData(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? t.errCodes[err.code] || err.message : t.errCodes.UNKNOWN_ERROR);
    } finally {
      setLoading(false);
    }
  }, [t.errCodes]);

  useEffect(() => {
    document.title = `${t.admNavOverview} — SmartChukti`;
    load();
  }, [load, t.admNavOverview]);

  const handleRunReminders = async () => {
    setRunning(true);
    setReminderMsg(null);
    try {
      const res = await api.adminRunRemindersNow();
      setReminderMsg(`${t.admReminderDone} (${res.remindersCreated})`);
      await load();
    } catch (err) {
      setReminderMsg(
        err instanceof ApiClientError ? t.errCodes[err.code] || err.message : t.errCodes.UNKNOWN_ERROR,
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <AdminLayout title={t.admNavOverview}>
      {loading ? (
        <div className="bg-sheet border border-ink p-8 font-mono text-sm text-inkMuted">
          {t.stateLoading}
        </div>
      ) : error || !data ? (
        <div className="bg-sheet border-2 border-stampRed p-6 space-y-3">
          <p className="text-sm text-stampRed">{error || t.errCodes.UNKNOWN_ERROR}</p>
          <button
            type="button"
            onClick={load}
            className="btn-editorial-outline px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            {t.stateRetry}
          </button>
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-sheet border border-ink p-5">
              <p className="font-mono text-[10px] uppercase tracking-widest text-inkMuted">
                {t.admKpiUsers}
              </p>
              <p className="font-mono text-3xl font-bold text-ink mt-1 tabular-nums">
                {data.totalUsers}
              </p>
            </div>
            <div className="bg-sheet border border-ink p-5">
              <p className="font-mono text-[10px] uppercase tracking-widest text-inkMuted">
                {t.dashKpiContracts}
              </p>
              <p className="font-mono text-3xl font-bold text-ink mt-1 tabular-nums">
                {data.totalContracts}
              </p>
            </div>
            <div className="bg-sheet border border-ink p-5">
              <p className="font-mono text-[10px] uppercase tracking-widest text-inkMuted">
                {t.admKpiVolume}
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-navy mt-1 tabular-nums">
                {formatBDT(data.totalVolume)}
              </p>
            </div>
            <div className="bg-sheet border border-ink p-5">
              <p className="font-mono text-[10px] uppercase tracking-widest text-inkMuted">
                {t.dashKpiReleased}
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-mint-verified mt-1 tabular-nums">
                {formatBDT(data.releasedVolume)}
              </p>
            </div>
          </div>

          {/* 3 Services Health + Run Reminders Now */}
          <section className="bg-sheet border border-ink p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b rule-hairline">
              <h2 className="font-mono text-xs uppercase tracking-widest font-semibold text-ink">
                {t.admServicesTitle}
              </h2>
              <button
                type="button"
                disabled={running}
                onClick={handleRunReminders}
                className="btn-editorial-mint px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {running ? t.stateLoading : t.admRunRemindersBtn}
              </button>
            </div>

            {reminderMsg && (
              <div className="border border-ink bg-mint px-4 py-2.5 text-xs font-semibold text-ink">
                {reminderMsg}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {data.services.map((svc) => (
                <div key={svc.name} className="bg-paper border border-ink p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-sm font-bold text-ink">{svc.name}</p>
                    {svc.port && (
                      <p className="font-mono text-[11px] text-inkMuted">:{svc.port}</p>
                    )}
                  </div>
                  <span
                    className={`px-2 py-0.5 border font-mono text-[10px] font-semibold uppercase ${
                      svc.status === 'ONLINE'
                        ? 'bg-mint text-ink border-ink'
                        : 'bg-paper text-stampRed border-stampRed'
                    }`}
                  >
                    {svc.status}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Transactions */}
          <section className="space-y-3">
            <h2 className="font-mono text-xs uppercase tracking-widest font-semibold text-inkMuted">
              {t.admTransactionsTitle}
            </h2>
            <div className="overflow-x-auto bg-sheet border border-ink">
              {data.transactions.length === 0 ? (
                <div className="p-8 text-center text-sm text-inkMuted">
                  {t.admEmptyTransactions}
                </div>
              ) : (
                <table className="w-full min-w-[560px] text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-ink bg-paper font-mono text-[10px] uppercase tracking-wider text-inkMuted">
                    <th className="p-3.5">{t.paymentsColType}</th>
                    <th className="p-3.5">{t.paymentsColContract}</th>
                    <th className="p-3.5">{t.paymentsColMethod}</th>
                    <th className="p-3.5">{t.paymentsColTrxId}</th>
                    <th className="p-3.5 text-right">{t.paymentsColAmount}</th>
                  </tr>
                </thead>
                <tbody className="divide-y rule-hairline">
                  {data.transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="p-3.5">
                        <StatusBadge status={tx.type} />
                      </td>
                      <td className="p-3.5 font-mono text-xs">
                        {tx.contractNumber} · {tx.milestoneTitle}
                      </td>
                      <td className="p-3.5 font-mono text-xs text-inkMuted">{tx.method}</td>
                      <td className="p-3.5 font-mono text-xs">{tx.trxId || '—'}</td>
                      <td className="p-3.5 text-right font-mono font-semibold tabular-nums">
                        {formatBDT(tx.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                </table>
              )}
            </div>
          </section>

          {/* Append-Only Audit Log */}
          <section className="space-y-3">
            <h2 className="font-mono text-xs uppercase tracking-widest font-semibold text-inkMuted">
              {t.admAuditLogTitle}
            </h2>
            {data.auditLogs.length === 0 ? (
              <div className="bg-sheet border border-ink p-8 text-center text-sm text-inkMuted">
                {t.admEmptyAuditLogs}
              </div>
            ) : (
              <div className="bg-ink text-paper border border-ink divide-y rule-dark-hairline font-mono text-xs">
                {data.auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-mint font-semibold">{log.action}</span>
                      <span className="text-paper/65 ml-2 break-all">
                        ({log.entityType}: {log.entityId})
                      </span>
                      <p className="text-paper/85 break-words">{log.meta}</p>
                    </div>
                    <span className="text-paper/55 tabular-nums shrink-0">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </AdminLayout>
  );
}
