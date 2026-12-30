import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiClientError, USE_MOCK, api } from '../api/client';
import type { Contract, Milestone } from '../api/types';
import { getHomePathForRole, useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { formatBDT } from '../utils/money';
import { compressImageIfNeeded } from '../utils/compressImage';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmModal } from '../components/ConfirmModal';

type MoneyConfirmState =
  | { kind: 'approve'; milestone: Milestone }
  | { kind: 'refund'; milestone: Milestone }
  | null;

export function ContractDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { t } = useI18n();

  const [contract, setContract] = useState<Contract | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Sign form
  const [sigText, setSigText] = useState(user?.name || '');

  // Draft edit form
  const [editingDraft, setEditingDraft] = useState(false);
  const [editTerms, setEditTerms] = useState('');
  const [editRevLimit, setEditRevLimit] = useState(2);

  // Fund modal
  const [fundTarget, setFundTarget] = useState<Milestone | null>(null);
  const [fundMethod, setFundMethod] = useState('BKASH_DEMO');
  const [fundTrxId, setFundTrxId] = useState('');

  // Proof modal
  const [proofTarget, setProofTarget] = useState<Milestone | null>(null);
  const [proofNote, setProofNote] = useState('');
  const [proofLink, setProofLink] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);

  // Revision modal
  const [revTarget, setRevTarget] = useState<Milestone | null>(null);
  const [revNote, setRevNote] = useState('');

  // Money confirmation modal (approve / refund)
  const [confirmState, setConfirmState] = useState<MoneyConfirmState>(null);

  const isFreelancer = user?.role === 'FREELANCER';
  const isClient = user?.role === 'CLIENT';

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getContract(id);
      setContract(data);
      document.title = `${data.contractNumber} — SmartChukti`;
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(t.errCodes[err.code] || err.message);
      } else {
        setError(t.errCodes.UNKNOWN_ERROR);
      }
    } finally {
      setLoading(false);
    }
  }, [id, t.errCodes]);

  useEffect(() => {
    load();
  }, [load]);

  const handleError = (err: unknown) => {
    if (err instanceof ApiClientError) {
      setActionError(t.errCodes[err.code] || err.message);
    } else {
      setActionError(t.errCodes.UNKNOWN_ERROR);
    }
  };

  const runContractAction = async (action: 'send' | 'view' | 'accept' | 'cancel') => {
    if (!contract) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const updated = await api.transitionContract(contract.id, action);
      setContract(updated);
      setActionSuccess(`${action.toUpperCase()} ✓`);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSign = async (e: FormEvent) => {
    e.preventDefault();
    if (!contract) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const updated = await api.signContract(contract.id, sigText || user?.name || '');
      setContract(updated);
      setActionSuccess(t.cdSignedSuccess);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleGeneratePdf = async () => {
    if (!contract) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const doc = await api.generatePdf(contract.id);
      setContract({ ...contract, document: doc });
      setActionSuccess(t.cdPdfReady);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDraft = async (e: FormEvent) => {
    e.preventDefault();
    if (!contract) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const updated = await api.updateContract(contract.id, {
        terms: editTerms,
        revisionLimit: editRevLimit,
      });
      setContract(updated);
      setEditingDraft(false);
      setActionSuccess(t.cdEditDraftSuccess);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!contract || USE_MOCK) return;
    setBusy(true);
    setActionError(null);
    try {
      await api.downloadPdf(contract.id);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadSubmissionFile = async (submissionId: string, fileName?: string | null) => {
    if (USE_MOCK) return;
    setBusy(true);
    setActionError(null);
    try {
      await api.downloadSubmissionFile(submissionId, fileName);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleFundSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fundTarget) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const updated = await api.fundMilestone(fundTarget.id, {
        method: fundMethod,
        trxId: fundTrxId,
        idempotencyKey: `fund-${fundTarget.id}-${Date.now()}`,
      });
      setContract(updated);
      setFundTarget(null);
      setFundTrxId('');
      setActionSuccess(t.cdFundedSuccess);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleProofSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!proofTarget) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const compressedFile = proofFile ? await compressImageIfNeeded(proofFile) : null;
      const updated = await api.submitProof(proofTarget.id, {
        note: proofNote,
        link: proofLink,
        file: compressedFile,
      });
      setContract(updated);
      setProofTarget(null);
      setProofNote('');
      setProofLink('');
      setProofFile(null);
      setActionSuccess(t.cdProofSuccess);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRevisionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!revTarget) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const updated = await api.requestRevision(revTarget.id, revNote);
      setContract(updated);
      setRevTarget(null);
      setRevNote('');
      setActionSuccess(t.cdRevSuccess);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleMoneyConfirm = async () => {
    if (!confirmState) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const updated =
        confirmState.kind === 'approve'
          ? await api.approveMilestone(confirmState.milestone.id)
          : await api.refundMilestone(confirmState.milestone.id);
      setContract(updated);
      setConfirmState(null);
      setActionSuccess(
        confirmState.kind === 'approve' ? t.cdApproveSuccess : t.cdRefundSuccess,
      );
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const hasUserSigned = Boolean(contract?.signatures?.some((s) => s.userId === user?.id));

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {user && (
            <Link
              to={getHomePathForRole(user.role)}
              className="btn-editorial-outline px-4 py-2 text-xs font-semibold"
            >
              ← {t.goToDashboard}
            </Link>
          )}
          <span className="px-2 py-0.5 bg-amber text-ink border border-ink/40 font-mono bn-mono text-[10px] font-semibold uppercase tracking-widest">
            {t.demoBadge}
          </span>
        </div>

        {loading ? (
          <div className="bg-sheet border border-ink p-8 font-mono text-sm text-inkMuted">
            {t.stateLoading}
          </div>
        ) : error || !contract ? (
          <div className="bg-sheet border-2 border-stampRed p-8 space-y-4">
            <p className="text-sm font-medium text-stampRed">{error || t.errCodes.NOT_FOUND}</p>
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
            {actionError && (
              <div
                role="alert"
                className="border-2 border-stampRed bg-sheet px-4 py-3 text-sm font-medium text-stampRed"
              >
                {actionError}
              </div>
            )}
            {actionSuccess && (
              <div className="border-2 border-ink bg-mint px-4 py-3 text-sm font-semibold text-ink">
                {actionSuccess}
              </div>
            )}

            {/* Contract Header Card */}
            <section className="bg-sheet border border-ink p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b rule-hairline">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-mono text-2xl sm:text-3xl font-bold text-ink">
                      {contract.contractNumber}
                    </h1>
                    <StatusBadge status={contract.status} />
                  </div>
                  <p className="text-sm text-inkMuted">
                    {t.roleFreelancer}: <strong className="text-ink">{contract.freelancerName}</strong> ·{' '}
                    {t.roleClient}: <strong className="text-ink">{contract.clientName}</strong>
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="font-mono bn-mono text-[10px] uppercase tracking-widest text-inkMuted">
                    {t.sheetTotalLabel}
                  </p>
                  <p className="font-mono text-3xl font-bold text-ink tabular-nums">
                    {formatBDT(contract.price)}
                  </p>
                  <p className="font-mono bn-mono text-xs text-inkMuted mt-0.5">
                    {t.cdRevLimitLabel}: {contract.revisionLimit}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-mono bn-mono text-[11px] uppercase tracking-widest text-inkMuted">
                  {t.newContractTerms}
                </p>
                {editingDraft ? (
                  <form onSubmit={handleSaveDraft} className="space-y-3 bg-paper border border-ink p-4">
                    <textarea
                      rows={4}
                      required
                      value={editTerms}
                      onChange={(e) => setEditTerms(e.target.value)}
                      className="w-full bg-sheet border border-ink px-3 py-2 text-sm"
                    />
                    <div className="max-w-xs space-y-1">
                      <label className="block font-mono text-xs uppercase font-semibold">
                        {t.newContractRevLimit}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={editRevLimit}
                        onChange={(e) => setEditRevLimit(Number(e.target.value))}
                        className="w-full bg-sheet border border-ink px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={busy}
                        className="btn-editorial-mint px-4 py-2 text-xs font-semibold cursor-pointer"
                      >
                        {t.cdActionSaveDraft}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingDraft(false)}
                        className="btn-editorial-outline px-4 py-2 text-xs font-semibold cursor-pointer"
                      >
                        {t.modalCancel}
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-sm sm:text-base text-ink leading-relaxed">{contract.terms}</p>
                )}
                {contract.status !== 'DRAFT' && (
                  <p className="font-mono bn-mono text-[11px] text-navy">
                    {t.cdTermsLocked}
                  </p>
                )}
              </div>

              {/* Contract-level Actions by Role & State */}
              <div className="flex flex-wrap items-center gap-3 pt-4 border-t rule-hairline">
                {isFreelancer && contract.status === 'DRAFT' && !editingDraft && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setEditTerms(contract.terms);
                      setEditRevLimit(contract.revisionLimit);
                      setEditingDraft(true);
                    }}
                    className="btn-editorial-outline px-5 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    {t.cdActionEditDraft}
                  </button>
                )}
                {isFreelancer && contract.status === 'DRAFT' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runContractAction('send')}
                    className="btn-editorial-mint px-5 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    {t.cdActionSend}
                  </button>
                )}
                {isClient && contract.status === 'SENT' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runContractAction('view')}
                    className="btn-editorial-outline px-5 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    {t.cdActionMarkViewed}
                  </button>
                )}
                {isClient && (contract.status === 'SENT' || contract.status === 'VIEWED') && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runContractAction('accept')}
                    className="btn-editorial-mint px-5 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    {t.cdActionAccept}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGeneratePdf}
                  className="btn-editorial-outline px-5 py-2.5 text-sm font-semibold cursor-pointer"
                >
                  {contract.document ? t.cdActionRegenPdf : t.cdActionGeneratePdf}
                </button>
                {contract.document && (
                  <>
                    <button
                      type="button"
                      disabled={busy || USE_MOCK}
                      title={USE_MOCK ? t.cdMockDownloadDisabled : undefined}
                      onClick={handleDownloadPdf}
                      className="btn-editorial-outline px-5 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {t.cdActionDownloadPdf}
                    </button>
                    <Link
                      to={`/verify/${contract.document.verificationId}`}
                      className="font-mono bn-mono text-xs font-semibold text-navy underline underline-offset-4 hover:bg-mint px-1"
                    >
                      {t.cdVerifyLink} →
                    </Link>
                    {USE_MOCK && (
                      <span className="w-full font-mono bn-mono text-[11px] text-inkMuted">
                        {t.cdMockDownloadDisabled}
                      </span>
                    )}
                  </>
                )}
                {contract.status !== 'CANCELLED' &&
                  contract.status !== 'COMPLETED' &&
                  !(contract.milestones ?? []).some((m) => m.status !== 'PENDING') && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runContractAction('cancel')}
                      className="px-4 py-2.5 text-xs font-semibold border border-stampRed text-stampRed hover:bg-stampRed hover:text-paper cursor-pointer"
                    >
                      {t.cdActionCancel}
                    </button>
                  )}
              </div>
            </section>

            {/* Signatures Section */}
            <section className="bg-sheet border border-ink p-6 sm:p-8 space-y-5">
              <h2 className="font-mono bn-mono text-xs uppercase tracking-widest font-semibold text-inkMuted">
                {t.cdSignaturesTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(contract.signatures ?? []).map((sig) => (
                  <div key={sig.id} className="bg-paper border border-ink p-4 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-widest text-inkMuted">
                        {sig.signerRole}
                      </span>
                      <span className="px-1.5 py-0.5 bg-mint text-ink font-mono text-[10px] font-semibold">
                        {t.statusLabels.SIGNED}
                      </span>
                    </div>
                    <p className="font-semibold text-ink text-lg italic">{sig.data}</p>
                    <p className="font-mono text-[11px] text-inkMuted">
                      {new Date(sig.signedAt).toLocaleString()}
                    </p>
                  </div>
                ))}
                {(contract.signatures ?? []).length === 0 && (
                  <p className="text-sm text-inkMuted">{t.cdNoSignatures}</p>
                )}
              </div>

              {contract.status === 'ACCEPTED' && !hasUserSigned && (
                <form
                  onSubmit={handleSign}
                  className="pt-4 border-t rule-hairline flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
                >
                  <div className="flex-1 space-y-1">
                    <label
                      htmlFor="sig-input"
                      className="block font-mono bn-mono text-xs uppercase tracking-wider font-semibold"
                    >
                      {t.cdSignInputLabel}
                    </label>
                    <input
                      id="sig-input"
                      type="text"
                      required
                      value={sigText}
                      onChange={(e) => setSigText(e.target.value)}
                      className="w-full bg-paper border border-ink px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-editorial-mint px-6 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    {t.cdActionSign}
                  </button>
                </form>
              )}
            </section>

            {/* Milestones Section */}
            <section className="space-y-4">
              <h2 className="font-mono bn-mono text-xs uppercase tracking-widest font-semibold text-inkMuted">
                {t.newContractMilestones}
              </h2>

              <div className="space-y-4">
                {(contract.milestones ?? []).map((ms) => (
                  <article key={ms.id} className="bg-sheet border border-ink p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-xs text-inkMuted">#{ms.seq}</span>
                          <h3 className="text-lg font-bold text-ink">{ms.title}</h3>
                          <StatusBadge status={ms.status} />
                        </div>
                        <p className="font-mono bn-mono text-xs text-inkMuted">
                          {t.cdRevisionsUsed}: {ms.revisionsUsed}/{contract.revisionLimit}
                          {ms.reviewDueAt
                            ? ` · ${t.cdReviewDue} ${new Date(ms.reviewDueAt).toLocaleDateString()}`
                            : ''}
                        </p>
                      </div>
                      <p className="font-mono text-2xl font-bold text-ink tabular-nums shrink-0">
                        {formatBDT(ms.amount)}
                      </p>
                    </div>

                    {/* Submissions History */}
                    {(ms.submissions ?? []).length > 0 && (
                      <div className="bg-paper border border-ink/25 p-4 space-y-2 text-xs">
                        <p className="font-mono uppercase tracking-wider text-inkMuted font-semibold">
                          {t.cdSubmissionsLabel}
                        </p>
                        {(ms.submissions ?? []).map((sub) => (
                          <div
                            key={sub.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pt-2 border-t border-dashed border-ink/20 first:pt-0 first:border-t-0"
                          >
                            <div>
                              <span className="font-mono font-semibold">#{sub.number}</span>{' '}
                              <span className="text-ink">{sub.note}</span>
                              {sub.fileName && (
                                <span className="ml-2 inline-flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-navy">[{sub.fileName}]</span>
                                  <button
                                    type="button"
                                    disabled={busy || USE_MOCK}
                                    title={USE_MOCK ? t.cdMockDownloadDisabled : undefined}
                                    onClick={() => handleDownloadSubmissionFile(sub.id, sub.fileName)}
                                    className="font-mono text-[10px] border border-ink/40 px-1.5 py-0.5 hover:border-ink disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                                  >
                                    {t.cdActionDownloadFile}
                                  </button>
                                </span>
                              )}
                            </div>
                            {sub.decision && (
                              <span className="font-mono uppercase text-[10px] font-semibold text-inkMuted">
                                {sub.decision}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Milestone Actions by Role & State */}
                    <div className="flex flex-wrap gap-3 pt-2 border-t rule-hairline">
                      {isClient &&
                        ms.status === 'PENDING' &&
                        (contract.status === 'SIGNED' || contract.status === 'ACTIVE') && (
                          <button
                            type="button"
                            onClick={() => {
                              setFundTarget(ms);
                              setFundTrxId(`DEMO${Date.now().toString().slice(-6)}`);
                            }}
                            className="btn-editorial-mint px-4 py-2 text-xs font-semibold cursor-pointer"
                          >
                            {t.cdActionFund}
                          </button>
                        )}

                      {isFreelancer &&
                        (ms.status === 'FUNDED' || ms.status === 'REVISION_REQUESTED') && (
                          <button
                            type="button"
                            onClick={() => setProofTarget(ms)}
                            className="btn-editorial-mint px-4 py-2 text-xs font-semibold cursor-pointer"
                          >
                            {t.cdActionProof}
                          </button>
                        )}

                      {isFreelancer && ms.status === 'FUNDED' && (
                        <button
                          type="button"
                          onClick={() => setConfirmState({ kind: 'refund', milestone: ms })}
                          className="px-4 py-2 text-xs font-semibold border border-stampRed text-stampRed hover:bg-stampRed hover:text-paper cursor-pointer"
                        >
                          {t.cdActionRefund}
                        </button>
                      )}

                      {isClient && ms.status === 'SUBMITTED' && (
                        <>
                          <button
                            type="button"
                            onClick={() => setConfirmState({ kind: 'approve', milestone: ms })}
                            className="btn-editorial-mint px-4 py-2 text-xs font-semibold cursor-pointer"
                          >
                            {t.cdActionApprove}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRevTarget(ms)}
                            className="btn-editorial-outline px-4 py-2 text-xs font-semibold cursor-pointer"
                          >
                            {t.cdActionRevision}
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </main>

      <Footer />

      {/* Fund Milestone Modal */}
      {fundTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/65"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleFundSubmit}
            className="w-full max-w-md bg-sheet border-2 border-ink p-6 sm:p-8 space-y-5"
          >
            <div className="pb-3 border-b rule-hairline space-y-1">
              <span className="inline-block px-1.5 py-0.5 bg-amber text-ink font-mono text-[10px] font-semibold">
                {t.demoBadge}
              </span>
              <h3 className="font-condensed text-3xl font-extrabold uppercase text-ink">
                {t.cdActionFund}: {fundTarget.title}
              </h3>
              <p className="font-mono text-sm font-bold text-ink">
                {formatBDT(fundTarget.amount)}
              </p>
            </div>
            <div className="space-y-2">
              <label className="block font-mono text-xs uppercase font-semibold">
                {t.paymentsColMethod}
              </label>
              <select
                value={fundMethod}
                onChange={(e) => setFundMethod(e.target.value)}
                className="w-full bg-paper border border-ink px-3 py-2 text-sm"
              >
                <option value="BKASH_DEMO">BKASH_DEMO</option>
                <option value="NAGAD_DEMO">NAGAD_DEMO</option>
                <option value="BANK_DEMO">BANK_DEMO</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="block font-mono text-xs uppercase font-semibold">
                {t.paymentsColTrxId}
              </label>
              <input
                type="text"
                required
                value={fundTrxId}
                onChange={(e) => setFundTrxId(e.target.value)}
                className="w-full bg-paper border border-ink px-3 py-2 text-sm font-mono uppercase"
              />
            </div>
            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setFundTarget(null)}
                className="btn-editorial-outline px-4 py-2 text-sm font-semibold cursor-pointer"
              >
                {t.modalCancel}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="btn-editorial-mint px-5 py-2 text-sm font-semibold cursor-pointer"
              >
                {t.cdConfirmFund}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Proof Submission Modal */}
      {proofTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/65"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleProofSubmit}
            className="w-full max-w-md bg-sheet border-2 border-ink p-6 sm:p-8 space-y-5"
          >
            <div className="pb-3 border-b rule-hairline">
              <h3 className="font-condensed text-3xl font-extrabold uppercase text-ink">
                {t.cdActionProof}: {proofTarget.title}
              </h3>
            </div>
            <div className="space-y-2">
              <label className="block font-mono text-xs uppercase font-semibold">
                {t.cdProofNoteLabel}
              </label>
              <textarea
                rows={3}
                required
                value={proofNote}
                onChange={(e) => setProofNote(e.target.value)}
                className="w-full bg-paper border border-ink px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="block font-mono text-xs uppercase font-semibold">
                {t.cdProofLinkLabel}
              </label>
              <input
                type="url"
                value={proofLink}
                onChange={(e) => setProofLink(e.target.value)}
                placeholder="https://"
                className="w-full bg-paper border border-ink px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="block font-mono text-xs uppercase font-semibold">
                {t.cdProofFileLabel}
              </label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                className="w-full text-xs"
              />
            </div>
            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setProofTarget(null)}
                className="btn-editorial-outline px-4 py-2 text-sm font-semibold cursor-pointer"
              >
                {t.modalCancel}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="btn-editorial-mint px-5 py-2 text-sm font-semibold cursor-pointer"
              >
                {t.cdActionProof}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Revision Modal */}
      {revTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/65"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleRevisionSubmit}
            className="w-full max-w-md bg-sheet border-2 border-ink p-6 sm:p-8 space-y-5"
          >
            <div className="pb-3 border-b rule-hairline">
              <h3 className="font-condensed text-3xl font-extrabold uppercase text-ink">
                {t.cdActionRevision}: {revTarget.title}
              </h3>
            </div>
            <div className="space-y-2">
              <label className="block font-mono text-xs uppercase font-semibold">
                {t.cdRevNoteLabel}
              </label>
              <textarea
                rows={3}
                required
                value={revNote}
                onChange={(e) => setRevNote(e.target.value)}
                className="w-full bg-paper border border-ink px-3 py-2 text-sm"
              />
            </div>
            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRevTarget(null)}
                className="btn-editorial-outline px-4 py-2 text-sm font-semibold cursor-pointer"
              >
                {t.modalCancel}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="btn-editorial-mint px-5 py-2 text-sm font-semibold cursor-pointer"
              >
                {t.cdActionRevision}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Money Confirmation Modal (Approve / Refund) */}
      <ConfirmModal
        open={confirmState !== null}
        title={
          confirmState?.kind === 'approve' ? t.cdConfirmApproveTitle : t.cdConfirmRefundTitle
        }
        body={
          confirmState
            ? `${confirmState.milestone.title} — ${formatBDT(confirmState.milestone.amount)}. ${
                confirmState.kind === 'approve' ? t.cdConfirmApproveBody : t.cdConfirmRefundBody
              }`
            : ''
        }
        confirmLabel={
          confirmState?.kind === 'approve' ? t.cdActionApprove : t.cdActionRefund
        }
        cancelLabel={t.modalCancel}
        danger={confirmState?.kind === 'refund'}
        busy={busy}
        onConfirm={handleMoneyConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
