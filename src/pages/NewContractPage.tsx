import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiClientError, api } from '../api/client';
import type { User } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { formatBDT, sumAmounts, toPaisa } from '../utils/money';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

interface MilestoneDraft {
  title: string;
  amount: string;
}

export function NewContractPage() {
  const { t } = useI18n();
  const navigate = useNavigate();

  const [clientEmail, setClientEmail] = useState('client@demo.smartchukti.local');
  const [foundClient, setFoundClient] = useState<User | null>(null);
  const [lookupMsg, setLookupMsg] = useState<string | null>(null);
  const [terms, setTerms] = useState('');
  const [revisionLimit, setRevisionLimit] = useState(2);
  const [milestones, setMilestones] = useState<MilestoneDraft[]>([
    { title: 'UI Design', amount: '15000.00' },
    { title: 'Development & Delivery', amount: '25000.00' },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = t.newContractTitle;
  }, [t.newContractTitle]);

  const totalPrice = sumAmounts(milestones.map((m) => m.amount));

  const handleLookup = async () => {
    setLookupMsg(null);
    setFoundClient(null);
    try {
      const u = await api.lookupUser(clientEmail);
      setFoundClient(u);
      setLookupMsg(`${u.name} (${u.role})`);
    } catch {
      setLookupMsg(t.errCodes.NOT_FOUND);
    }
  };

  const updateMilestone = (index: number, field: keyof MilestoneDraft, value: string) => {
    setMilestones((prev) => prev.map((m, i) => (i === index ? { ...m, [field]: value } : m)));
  };

  const addMilestone = () => {
    setMilestones((prev) => [...prev, { title: '', amount: '0.00' }]);
  };

  const removeMilestone = (index: number) => {
    if (milestones.length <= 1) return;
    setMilestones((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!terms.trim()) {
      setError(t.newContractTermsReq);
      return;
    }
    if (milestones.some((m) => !m.title.trim() || toPaisa(m.amount) <= 0n)) {
      setError(t.newContractMsReq);
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createContract({
        clientEmail,
        terms,
        revisionLimit,
        milestones,
      });
      navigate(`/freelancer/contracts/${created.id}`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(t.errCodes[err.code] || err.message);
      } else {
        setError(t.errCodes.UNKNOWN_ERROR);
      }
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

          <form onSubmit={handleSubmit} className="bg-sheet border border-ink p-6 sm:p-8 space-y-6">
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
                  onChange={(e) => setClientEmail(e.target.value)}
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
                    foundClient ? 'text-mint-verified' : 'text-stampRed'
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
                value={revisionLimit}
                onChange={(e) => setRevisionLimit(Number(e.target.value))}
                className="w-full bg-paper border border-ink px-3.5 py-2.5 text-sm font-mono tabular-nums"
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
                {milestones.map((m, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                    <div className="sm:col-span-7">
                      <input
                        type="text"
                        required
                        value={m.title}
                        onChange={(e) => updateMilestone(idx, 'title', e.target.value)}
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
                        onChange={(e) => updateMilestone(idx, 'amount', e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-paper border border-ink px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      {milestones.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeMilestone(idx)}
                          className="border border-ink/50 px-2.5 py-2 text-xs text-stampRed hover:border-stampRed cursor-pointer"
                          aria-label="Remove"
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
                <span className="font-mono text-2xl font-bold text-ink tabular-nums">
                  {formatBDT(totalPrice)}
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
