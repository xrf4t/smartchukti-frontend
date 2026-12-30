import { useCallback, useEffect, useState } from 'react';
import { ApiClientError, api } from '../api/client';
import type { Contract } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { formatBDT } from '../utils/money';
import { AdminLayout } from '../components/AdminLayout';
import { StatusBadge } from '../components/StatusBadge';

export function AdminContractsPage() {
  const { t } = useI18n();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.adminContracts();
      setContracts(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? t.errCodes[err.code] || err.message : t.errCodes.UNKNOWN_ERROR);
    } finally {
      setLoading(false);
    }
  }, [t.errCodes]);

  useEffect(() => {
    document.title = `${t.admNavContracts} — SmartChukti`;
    load();
  }, [load, t.admNavContracts]);

  return (
    <AdminLayout title={t.admNavContracts}>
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
      ) : contracts.length === 0 ? (
        <div className="bg-sheet border border-ink p-10 text-center text-sm text-inkMuted">
          {t.admEmptyContracts}
        </div>
      ) : (
        <div className="overflow-x-auto bg-sheet border border-ink">
          <table className="w-full min-w-[560px] text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-ink bg-paper font-mono text-[10px] uppercase tracking-wider text-inkMuted">
                <th className="p-4">{t.paymentsColContract}</th>
                <th className="p-4">{t.roleFreelancer}</th>
                <th className="p-4">{t.roleClient}</th>
                <th className="p-4">{t.admStatusCol}</th>
                <th className="p-4 text-right">{t.paymentsColAmount}</th>
              </tr>
            </thead>
            <tbody className="divide-y rule-hairline">
              {contracts.map((c) => (
                <tr key={c.id}>
                  <td className="p-4 font-mono font-semibold text-ink">{c.contractNumber}</td>
                  <td className="p-4 text-sm text-ink">{c.freelancerName}</td>
                  <td className="p-4 text-sm text-ink">{c.clientName}</td>
                  <td className="p-4">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="p-4 text-right font-mono font-semibold tabular-nums text-ink">
                    {formatBDT(c.price)}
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
