import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { LedgerEntry } from '../api/types';
import { getHomePathForRole, useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { formatDhakaDateTime } from '../utils/date';
import { formatApiError } from '../utils/errors';
import { formatBDT, sumAmounts } from '../utils/money';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { StatusBadge } from '../components/StatusBadge';

export function PaymentsPage() {
  const { user } = useAuth();
  const { lang, t } = useI18n();
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [rawError, setRawError] = useState<unknown | null>(null);
  const error = rawError !== null ? formatApiError(rawError, t) : null;

  const load = useCallback(async () => {
    setLoading(true);
    setRawError(null);
    try {
      const data = await api.listMyPayments();
      setEntries(data);
    } catch (err) {
      setRawError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = t.paymentsTitle;
  }, [t.paymentsTitle]);

  useEffect(() => {
    load();
  }, [load]);

  const fundedTotal = sumAmounts(
    entries.filter((e) => e.type === 'FUND').map((e) => e.amount),
  );
  const releasedTotal = sumAmounts(
    entries.filter((e) => e.type === 'RELEASE').map((e) => e.amount),
  );
  const refundedTotal = sumAmounts(
    entries.filter((e) => e.type === 'REFUND').map((e) => e.amount),
  );

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-8">
        <div className="pb-6 border-b border-ink flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-block px-2 py-0.5 bg-amber text-ink border border-ink/40 font-mono bn-mono text-[10px] font-semibold uppercase tracking-widest">
              {t.demoBadge}
            </span>
            <h1 className="editorial-h2 font-condensed text-4xl sm:text-5xl font-extrabold uppercase text-ink">
              {t.paymentsTitle}
            </h1>
            <p className="text-sm text-inkMuted">{t.paymentsSubtitle}</p>
          </div>
          {user && (
            <Link
              to={getHomePathForRole(user.role)}
              className="btn-editorial-outline px-4 py-2.5 text-sm font-semibold w-fit"
            >
              {t.goToDashboard}
            </Link>
          )}
        </div>

        {/* Totals */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-sheet border border-ink p-5">
            <p className="font-mono bn-mono text-[11px] uppercase tracking-widest text-inkMuted">
              {t.paymentsTotalFunded}
            </p>
            <p className="font-mono bn-mono text-2xl sm:text-3xl font-bold text-navy tabular-nums mt-1">
              {formatBDT(fundedTotal)}
            </p>
          </div>
          <div className="bg-sheet border border-ink p-5">
            <p className="font-mono bn-mono text-[11px] uppercase tracking-widest text-inkMuted">
              {t.paymentsTotalReleased}
            </p>
            <p className="font-mono bn-mono text-2xl sm:text-3xl font-bold text-mint-verified tabular-nums mt-1">
              {formatBDT(releasedTotal)}
            </p>
          </div>
          <div className="bg-sheet border border-ink p-5">
            <p className="font-mono bn-mono text-[11px] uppercase tracking-widest text-inkMuted">
              {t.paymentsTotalRefunded}
            </p>
            <p className="font-mono bn-mono text-2xl sm:text-3xl font-bold text-crimson tabular-nums mt-1">
              {formatBDT(refundedTotal)}
            </p>
          </div>
        </div>

        {/* Ledger Table */}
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
        ) : entries.length === 0 ? (
          <div className="bg-sheet border border-ink p-10 text-center text-sm text-inkMuted">
            {t.paymentsEmpty}
          </div>
        ) : (
          <div className="overflow-x-auto bg-sheet border border-ink">
            <table className="w-full min-w-[640px] text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-ink bg-paper font-mono bn-mono text-[11px] uppercase tracking-wider text-inkMuted">
                  <th className="p-4">{t.paymentsColType}</th>
                  <th className="p-4">{t.paymentsColContract}</th>
                  <th className="p-4">{t.paymentsColMethod}</th>
                  <th className="p-4">{t.paymentsColTrxId}</th>
                  <th className="p-4">{t.paymentsColDate}</th>
                  <th className="p-4 text-right">{t.paymentsColAmount}</th>
                </tr>
              </thead>
              <tbody className="divide-y rule-hairline">
                {entries.map((e) => (
                  <tr key={e.id}>
                    <td className="p-4">
                      <StatusBadge status={e.type} />
                    </td>
                    <td className="p-4">
                      <p className="font-mono bn-mono font-semibold text-ink">
                        {e.contractNumber || e.contractId}
                      </p>
                      <p className="text-xs text-inkMuted">
                        {e.milestoneTitle || e.milestoneId}
                      </p>
                    </td>
                    <td className="p-4 font-mono bn-mono text-xs text-inkMuted">{e.method}</td>
                    <td className="p-4 font-mono bn-mono text-xs text-ink">{e.trxId || '—'}</td>
                    <td className="p-4 font-mono bn-mono text-xs text-inkMuted tabular-nums whitespace-nowrap">
                      {formatDhakaDateTime(e.createdAt, lang)}
                    </td>
                    <td className="p-4 text-right font-mono bn-mono font-semibold tabular-nums text-ink">
                      {formatBDT(e.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
