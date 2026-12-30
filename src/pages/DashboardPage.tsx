import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Contract } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { formatApiError } from '../utils/errors';
import { formatBDT, sumAmounts } from '../utils/money';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { StatusBadge } from '../components/StatusBadge';

export function DashboardPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [rawError, setRawError] = useState<unknown | null>(null);
  const error = rawError !== null ? formatApiError(rawError, t) : null;

  const isFreelancer = user?.role === 'FREELANCER';
  const detailPrefix = isFreelancer ? '/freelancer/contracts' : '/client/contracts';
  const paymentsPath = isFreelancer ? '/freelancer/payments' : '/client/payments';

  const load = useCallback(async () => {
    setLoading(true);
    setRawError(null);
    try {
      const data = await api.listContracts();
      setContracts(data);
    } catch (err) {
      setRawError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = isFreelancer ? t.dashFreelancerTitle : t.dashClientTitle;
  }, [isFreelancer, t.dashClientTitle, t.dashFreelancerTitle]);

  useEffect(() => {
    load();
  }, [load]);

  const totalValue = sumAmounts(contracts.map((c) => c.price));
  const releasedTotal = sumAmounts(
    contracts.flatMap((c) =>
      (c.milestones ?? []).filter((m) => m.status === 'RELEASED').map((m) => m.amount),
    ),
  );
  const activeCount = contracts.filter(
    (c) => c.status === 'ACTIVE' || c.status === 'SIGNED' || c.status === 'ACCEPTED',
  ).length;

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-8">
        {/* Header */}
        <div className="pb-6 border-b border-ink flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 font-mono bn-mono text-[11px] uppercase tracking-[0.14em] text-inkMuted">
              <span>{isFreelancer ? t.roleFreelancer : t.roleClient}</span>
              <span>·</span>
              <span>{user?.name || '—'}</span>
              <span className="px-1.5 py-0.5 bg-amber text-ink border border-ink/40 font-semibold text-[10px]">
                {t.demoBadge}
              </span>
            </div>
            <h1 className="editorial-h2 font-condensed text-4xl sm:text-5xl font-extrabold uppercase text-ink">
              {isFreelancer ? t.dashFreelancerTitle : t.dashClientTitle}
            </h1>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link to={paymentsPath} className="btn-editorial-outline px-4 py-2.5 text-sm font-semibold">
              {t.dashPaymentsBtn}
            </Link>
            {isFreelancer && (
              <Link
                to="/freelancer/contracts/new"
                className="btn-editorial-mint px-5 py-2.5 text-sm font-semibold"
              >
                {t.dashNewContractBtn}
              </Link>
            )}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-sheet border border-ink p-5 space-y-1">
            <p className="font-mono bn-mono text-[11px] uppercase tracking-widest text-inkMuted">
              {t.dashKpiContracts}
            </p>
            <p className="font-mono bn-mono text-3xl font-bold text-ink tabular-nums">
              {contracts.length}
            </p>
            <p className="font-mono bn-mono text-xs text-inkMuted">
              {t.dashKpiActive}: {activeCount}
            </p>
          </div>

          <div className="bg-sheet border border-ink p-5 space-y-1">
            <p className="font-mono bn-mono text-[11px] uppercase tracking-widest text-inkMuted">
              {t.dashKpiTotalValue}
            </p>
            <p className="font-mono bn-mono text-3xl font-bold text-ink tabular-nums">
              {formatBDT(totalValue)}
            </p>
            <p className="font-mono bn-mono text-xs text-inkMuted">{t.demoBadge}</p>
          </div>

          <div className="bg-sheet border border-ink p-5 space-y-1">
            <p className="font-mono bn-mono text-[11px] uppercase tracking-widest text-inkMuted">
              {t.dashKpiReleased}
            </p>
            <p className="font-mono bn-mono text-3xl font-bold text-mint-verified tabular-nums">
              {formatBDT(releasedTotal)}
            </p>
            <p className="font-mono bn-mono text-xs text-inkMuted">{t.dashZeroCommission}</p>
          </div>
        </div>

        {/* Contracts List */}
        <section className="space-y-4">
          <h2 className="font-mono bn-mono text-xs uppercase tracking-widest font-semibold text-inkMuted">
            {t.dashContractsHeading}
          </h2>

          {loading ? (
            <div className="bg-sheet border border-ink p-8 font-mono bn-mono text-sm text-inkMuted">
              {t.stateLoading}
            </div>
          ) : error ? (
            <div className="bg-sheet border-2 border-stampRed p-6 space-y-3">
              <p className="text-sm font-medium text-stampRed">{error}</p>
              <button
                type="button"
                onClick={load}
                className="btn-editorial-outline px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                {t.stateRetry}
              </button>
            </div>
          ) : contracts.length === 0 ? (
            <div className="bg-sheet border border-ink p-10 text-center space-y-4">
              <p className="text-sm text-inkMuted">{t.dashEmpty}</p>
              {isFreelancer && (
                <Link
                  to="/freelancer/contracts/new"
                  className="btn-editorial-mint inline-block px-5 py-2.5 text-sm font-semibold"
                >
                  {t.dashNewContractBtn}
                </Link>
              )}
            </div>
          ) : (
            <div className="bg-sheet border border-ink divide-y rule-hairline">
              {contracts.map((c) => {
                const msList = c.milestones ?? [];
                const releasedCount = msList.filter((m) => m.status === 'RELEASED').length;
                const counterparty = isFreelancer
                  ? c.clientName || c.clientEmail || '—'
                  : c.freelancerName || '—';
                return (
                  <Link
                    key={c.id}
                    to={`${detailPrefix}/${encodeURIComponent(c.id)}`}
                    className="block p-5 sm:p-6 hover:bg-paper/70 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono bn-mono text-sm font-bold text-ink">
                            {c.contractNumber}
                          </span>
                          <StatusBadge status={c.status} />
                        </div>
                        <p className="text-sm text-inkMuted truncate max-w-xl">
                          {counterparty} — {c.terms}
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-1 shrink-0">
                        <span className="font-mono bn-mono text-xl font-bold text-ink tabular-nums">
                          {formatBDT(c.price)}
                        </span>
                        <span className="font-mono bn-mono text-[11px] text-inkMuted">
                          {releasedCount}/{msList.length} {t.dashMilestonesReleased}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
