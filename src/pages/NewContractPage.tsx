import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { USE_MOCK, api } from '../api/client';
import type { User } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { formatApiError, localizeRole } from '../utils/errors';
import { formatBDT, parsePaisa, trySumAmounts } from '../utils/money';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

interface MilestoneDraft {
  id: string;
  title: string;
  amount: string;
}

export function NewContractPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const nextIdRef = useRef(3);
  const lookupSeqRef = useRef(0);

  const [clientEmail, setClientEmail] = useState(
    USE_MOCK ? 'client@demo.smartchukti.local' : '',
  );
  const [foundClient, setFoundClient] = useState<User | null>(null);
  const [lookupMsg, setLookupMsg] = useState<string | null>(null);
  const [lookupIsError, setLookupIsError] = useState(false);
  const [terms, setTerms] = useState('');
  const [revisionLimitRaw, setRevisionLimitRaw] = useState('2');
  const [milestones, setMilestones] = useState<MilestoneDraft[]>([
    { id: 'ms-draft-1', title: 'UI Design', amount: '15000.00' },
    { id: 'ms-draft-2', title: 'Development & Delivery', amount: '25000.00' },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = t.newContractTitle;
  }, [t.newContractTitle]);

  const totalSum = trySumAmounts(milestones.map((m) => m.amount));

  const handleClientEmailChange = (value: string) => {
    lookupSeqRef.current += 1;
    setClientEmail(value);
    setFoundClient(null);
    setLookupMsg(null);
    setLookupIsError(false);
  };

  const handleLookup = async () => {
    const reqId = ++lookupSeqRef.current;
    setLookupMsg(null);
    setLookupIsError(false);
    setFoundClient(null);
    if (!clientEmail.trim()) {
      setLookupMsg(t.newContractEmailRequired);
      setLookupIsError(true);
      return;
    }
    try {
      const u = await api.lookupUser(clientEmail);
      if (reqId !== lookupSeqRef.current) return;
      setFoundClient(u);
      if (u.role !== 'CLIENT') {
        setLookupMsg(`${u.name} (${localizeRole(u.role, t)}) — ${t.newContractClientMustBeClient}`);
        setLookupIsError(true);
      } else {
        setLookupMsg(`${u.name} (${localizeRole(u.role, t)})`);
        setLookupIsError(false);
      }
    } catch (err) {
      if (reqId !== lookupSeqRef.current) return;
      setLookupMsg(formatApiError(err, t));
      setLookupIsError(true);
    }
  };

  const updateMilestone = (
    id: string,
    field: keyof Omit<MilestoneDraft, 'id'>,
    value: string,
  ) => {
    setMilestones((prev) => prev.map((m) => (m.id === id ? { ...m, [field]: value } : m)));
  };

  const addMilestone = () => {
    const id = `ms-draft-${nextIdRef.current++}`;
    setMilestones((prev) => [...prev, { id, title: '', amount: '0.00' }]);
  };

  const removeMilestone = (id: string) => {
    if (milestones.length <= 1) return;
    setMilestones((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!clientEmail.trim()) {
      setError(t.newContractEmailRequired);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail.trim())) {
      setError(t.fieldErrors['Enter a valid email address']);
      return;
    }
    if (foundClient && foundClient.role !== 'CLIENT') {
      setError(t.newContractClientMustBeClient);
      return;
    }
    if (!terms.trim()) {
      setError(t.newContractTermsReq);
      return;
    }
    const revStr = revisionLimitRaw.trim();
    const revNum = /^\d+$/.test(revStr) ? Number(revStr) : NaN;
    if (!Number.isInteger(revNum) || revNum < 0 || revNum > 10) {
      setError(t.newContractRevLimitInvalid);
      return;
    }
    for (const m of milestones) {
      if (!m.title.trim()) {
        setError(t.newContractMsMustPositive);
        return;
      }
      const parsed = parsePaisa(m.amount);
      if (parsed === null) {
        setError(t.newContractMsInvalidDecimal);
        return;
      }
      if (parsed <= 0n) {
        setError(t.newContractMsMustPositive);
        return;
      }
    }

    setSubmitting(true);
    try {
      const created = await api.createContract({
        clientEmail: clientEmail.trim(),
        terms,
        revisionLimit: revNum,
        milestones: milestones.map(({ title, amount }) => ({ title, amount })),
      });
      navigate(`/freelancer/contracts/${encodeURIComponent(created.id)}`);
    } catch (err) {
      setError(formatApiError(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="pb-5 border-b border-ink flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="font-mono bn-mono text-[11px] uppercase tracking-[0.16em] text-inkMuted">
                {t.roleFreelancer} · {t.demoBadge}
              </p>
              <h1 className="editorial-h2 font-condensed text-4xl sm:text-5xl font-extrabold uppercase text-ink">
                {t.newContractTitle}
              </h1>
            </div>
            <Link
              to="/freelancer/dashboard"
              className="btn-editorial-outline px-4 py-2 text-xs font-semibold"
            >
              {t.goToDashboard}
            </Link>
          </div>

          {error && (
            <div role="alert" className="border-2 border-stampRed bg-sheet p-4 text-sm text-stampRed">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="bg-sheet border border-ink p-6 sm:p-8 space-y-6">
            {/* Client Email Lookup */}
            <div className="space-y-2">
              <label
                htmlFor="nc-client-email"
                className="block font-mono bn-mono text-xs uppercase tracking-wider font-semibold"
              >
                {t.newContractClientEmail}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="nc-client-email"
                  type="email"
                  required
                  value={clientEmail}
                  onChange={(e) => handleClientEmailChange(e.target.value)}
                  className="flex-1 bg-paper border border-ink px-3.5 py-2.5 text-sm"
                />
                <button
                  type="button"
                  onClick={handleLookup}
                  className="btn-editorial-outline px-4 py-2.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {t.newContractLookupBtn}
                </button>
              </div>
              {lookupMsg && (
                <p
                  className={`font-mono bn-mono text-xs ${
                    lookupIsError
                      ? 'text-stampRed'
                      : foundClient
                        ? 'text-mint-verified'
                        : 'text-inkMuted'
                  }`}
                >
                  {lookupMsg}
                </p>
              )}
            </div>

            {/* Terms */}
            <div className="space-y-2">
              <label
                htmlFor="nc-terms"
                className="block font-mono bn-mono text-xs uppercase tracking-wider font-semibold"
              >
                {t.newContractTerms}
              </label>
              <textarea
                id="nc-terms"
                rows={4}
                required
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                placeholder={t.newContractTermsPlaceholder}
                className="w-full bg-paper border border-ink px-3.5 py-2.5 text-sm"
              />
            </div>

            {/* Revision Limit */}
            <div className="max-w-xs space-y-2">
              <label
                htmlFor="nc-rev"
                className="block font-mono bn-mono text-xs uppercase tracking-wider font-semibold"
              >
                {t.newContractRevLimit}
              </label>
              <input
                id="nc-rev"
                type="number"
                min={0}
                max={10}
                step={1}
                required
                value={revisionLimitRaw}
                onChange={(e) => setRevisionLimitRaw(e.target.value)}
                className="w-full bg-paper border border-ink px-3.5 py-2.5 text-sm font-mono bn-mono tabular-nums"
              />
            </div>

            {/* Milestones */}
            <div className="space-y-3 pt-4 border-t rule-hairline">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-mono bn-mono text-xs uppercase tracking-widest font-semibold text-ink">
                  {t.newContractMilestones}
                </h2>
                <button
                  type="button"
                  onClick={addMilestone}
                  className="font-mono bn-mono text-xs font-semibold underline underline-offset-4 hover:bg-mint px-1 cursor-pointer"
                >
                  + {t.newContractAddMs}
                </button>
              </div>

              <div className="space-y-3">
                {milestones.map((m) => (
                  <div key={m.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                    <div className="sm:col-span-7">
                      <input
                        type="text"
                        required
                        value={m.title}
                        onChange={(e) => updateMilestone(m.id, 'title', e.target.value)}
                        placeholder={t.newContractMsTitlePlaceholder}
                        className="w-full bg-paper border border-ink px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <input
                        type="text"
                        required
                        inputMode="decimal"
                        value={m.amount}
                        onChange={(e) => updateMilestone(m.id, 'amount', e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-paper border border-ink px-3 py-2 text-sm font-mono bn-mono tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      {milestones.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeMilestone(m.id)}
                          className="border border-ink/50 px-2.5 py-2 text-xs text-stampRed hover:border-stampRed cursor-pointer"
                          aria-label={t.newContractRemoveMs}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-ink flex items-baseline justify-between">
                <span className="font-mono bn-mono text-xs uppercase tracking-wider font-semibold">
                  {t.newContractTotalLabel}
                </span>
                <span className="font-mono bn-mono text-2xl font-bold text-ink tabular-nums">
                  {totalSum === null ? '—' : formatBDT(totalSum)}
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="btn-editorial-mint px-7 py-3 text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {submitting ? t.stateLoading : t.newContractSubmit}
              </button>
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}
