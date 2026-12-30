import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Contract } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { formatDhakaDateTime } from '../utils/date';
import { formatApiError } from '../utils/errors';
import { formatBDT } from '../utils/money';
import { AdminLayout } from '../components/AdminLayout';
import { StatusBadge } from '../components/StatusBadge';

export function AdminContractsPage() {
  const { lang, t } = useI18n();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [rawError, setRawError] = useState<unknown | null>(null);
  const error = rawError !== null ? formatApiError(rawError, t) : null;

  const load = useCallback(async () => {
    setLoading(true);
    setRawError(null);
    try {
      const res = await api.adminContracts();
      setContracts(res);
    } catch (err) {
      setRawError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = `${t.admNavContracts} — SmartChukti`;
  }, [t.admNavContracts]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AdminLayout title={t.admNavContracts}>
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
      ) : contracts.length === 0 ? (
        <div className="bg-sheet border border-ink p-10 text-center text-sm text-inkMuted">
          {t.admEmptyContracts}
        </div>
      ) : (
        <div className="overflow-x-auto bg-sheet border border-ink">
          <table className="w-full min-w-[680px] text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-ink bg-paper font-mono bn-mono text-[10px] uppercase tracking-wider text-inkMuted">
                <th className="p-4">{t.paymentsColContract}</th>
                <th className="p-4">{t.roleFreelancer}</th>
                <th className="p-4">{t.roleClient}</th>
                <th className="p-4">{t.admStatusCol}</th>
                <th className="p-4">{t.admColCreated}</th>
                <th className="p-4 text-right">{t.paymentsColAmount}</th>
                <th className="p-4 text-right">{t.admActionCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y rule-hairline">
              {contracts.map((c) => (
                <tr key={c.id}>
                  <td className="p-4 font-mono bn-mono font-semibold text-ink">
                    <Link
                      to={`/admin/contracts/${encodeURIComponent(c.id)}`}
                      className="underline underline-offset-4 hover:bg-mint px-0.5"
                    >
                      {c.contractNumber}
                    </Link>
                  </td>
                  <td className="p-4 text-sm text-ink">{c.freelancerName || '—'}</td>
                  <td className="p-4 text-sm text-ink">{c.clientName || c.clientEmail || '—'}</td>
                  <td className="p-4">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="p-4 font-mono bn-mono text-xs text-inkMuted tabular-nums whitespace-nowrap">
                    {formatDhakaDateTime(c.createdAt, lang)}
                  </td>
                  <td className="p-4 text-right font-mono bn-mono font-semibold tabular-nums text-ink">
                    {formatBDT(c.price)}
                  </td>
                  <td className="p-4 text-right">
                    <Link
                      to={`/admin/contracts/${encodeURIComponent(c.id)}`}
                      className="btn-editorial-outline px-3 py-1 text-xs font-semibold whitespace-nowrap"
                    >
                      {t.admViewContract}
                    </Link>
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
