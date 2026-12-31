import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { USE_MOCK, api, createRandomId, isSafeHttpUrl } from '../api/client';
import type { Contract, Milestone } from '../api/types';
import { getHomePathForRole, useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { formatDhakaDate, formatDhakaDateTime } from '../utils/date';
import { formatApiError, localizeRole } from '../utils/errors';
import { formatBDT } from '../utils/money';
import { compressImageIfNeeded } from '../utils/compressImage';
import { AdminLayout } from '../components/AdminLayout';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmModal } from '../components/ConfirmModal';

type ConfirmState =
  | { kind: 'approve'; milestone: Milestone }
  | { kind: 'refund'; milestone: Milestone }
  | { kind: 'cancel' }
  | null;

const PDF_ELIGIBLE_STATUSES = new Set<Contract['status']>(['SIGNED', 'ACTIVE', 'COMPLETED']);

export function ContractDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { lang, t } = useI18n();

  const [contract, setContract] = useState<Contract | null>(null);
  const [loading, setLoading] = useState(true);
  const [rawError, setRawError] = useState<unknown | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const loadSeqRef = useRef(0);
  const sigInitUserIdRef = useRef<string | null>(user?.id ?? null);

  const error = rawError !== null ? formatApiError(rawError, t) : null;

  // Sign form
  const [sigText, setSigText] = useState(user?.name || '');

  // Draft edit form
  const [editingDraft, setEditingDraft] = useState(false);
  const [editTerms, setEditTerms] = useState('');
  const [editRevLimitRaw, setEditRevLimitRaw] = useState('2');

  // Fund modal
  const [fundTarget, setFundTarget] = useState<Milestone | null>(null);
  const [fundMethod, setFundMethod] = useState('STRIPE_DEMO');
  const [fundTrxId, setFundTrxId] = useState('');
  const [fundIdempotencyKey, setFundIdempotencyKey] = useState('');

  // Proof modal
  const [proofTarget, setProofTarget] = useState<Milestone | null>(null);
  const [proofNote, setProofNote] = useState('');
  const [proofLink, setProofLink] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [compressing, setCompressing] = useState(false);

  // Revision modal
  const [revTarget, setRevTarget] = useState<Milestone | null>(null);
  const [revNote, setRevNote] = useState('');

  // Inline modal error shared across active modal
  const [modalError, setModalError] = useState<string | null>(null);

  // Confirmation modal (approve / refund / cancel)
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);

  const isFreelancer = user?.role === 'FREELANCER';
  const isClient = user?.role === 'CLIENT';
  const isAdmin = user?.role === 'ADMIN';
  const modalBusy = busy || compressing;

  useEffect(() => {
    const nextUserId = user?.id ?? null;
    if (sigInitUserIdRef.current !== nextUserId) {
      sigInitUserIdRef.current = nextUserId;
      setSigText(user?.name || '');
    }
  }, [user?.id, user?.name]);

  const closeFundModal = useCallback(() => {
    setFundTarget(null);
    setFundMethod('BKASH_DEMO');
    setFundTrxId('');
    setFundIdempotencyKey('');
    setModalError(null);
  }, []);

  const closeProofModal = useCallback(() => {
    setProofTarget(null);
    setProofNote('');
    setProofLink('');
    setProofFile(null);
    setCompressing(false);
    setModalError(null);
  }, []);

  const closeRevModal = useCallback(() => {
    setRevTarget(null);
    setRevNote('');
    setModalError(null);
  }, []);

  // ESC closes active Fund / Proof / Revision modal unless busy
  useEffect(() => {
    if (!fundTarget && !proofTarget && !revTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || modalBusy) return;
      if (fundTarget) closeFundModal();
      else if (proofTarget) closeProofModal();
      else if (revTarget) closeRevModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fundTarget, proofTarget, revTarget, modalBusy, closeFundModal, closeProofModal, closeRevModal]);

  const load = useCallback(async () => {
    if (!id) return;
    const reqId = ++loadSeqRef.current;
    setLoading(true);
    setRawError(null);
    try {
      const data = await api.getContract(id);
      if (reqId === loadSeqRef.current) {
        setContract(data);
      }
    } catch (err) {
      if (reqId === loadSeqRef.current) {
        setRawError(err);
      }
    } finally {
      if (reqId === loadSeqRef.current) {
        setLoading(false);
      }
    }
  }, [id]);

  // Reset per-contract UI state whenever route :id changes
  useEffect(() => {
    setContract(null);
    setRawError(null);
    setActionError(null);
    setActionSuccess(null);
    setEditingDraft(false);
    setEditTerms('');
    setEditRevLimitRaw('2');
    closeFundModal();
    closeProofModal();
    closeRevModal();
    setConfirmState(null);
    load();
  }, [id, load, closeFundModal, closeProofModal, closeRevModal]);

  useEffect(() => {
    if (contract?.contractNumber) {
      document.title = `${contract.contractNumber} — DealLedger`;
    }
  }, [contract?.contractNumber]);

  const runContractAction = async (action: 'send' | 'view' | 'accept') => {
    if (!contract || isAdmin) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const updated = await api.transitionContract(contract.id, action);
      setContract(updated);
      if (action === 'send') setEditingDraft(false);
      const successMap: Record<typeof action, string> = {
        send: t.cdSendSuccess,
        view: t.cdViewSuccess,
        accept: t.cdAcceptSuccess,
      };
      setActionSuccess(successMap[action]);
    } catch (err) {
      setActionError(formatApiError(err, t));
    } finally {
      setBusy(false);
    }
  };

  const handleSign = async (e: FormEvent) => {
    e.preventDefault();
    if (!contract || isAdmin) return;
    setActionError(null);
    setActionSuccess(null);
    if (!sigText.trim()) {
      setActionError(t.cdSignReq);
      return;
    }
    setBusy(true);
    try {
      const res = await api.signContract(contract.id, sigText);
      setContract(res.contract);
      setActionSuccess(t.cdSignedSuccess);
    } catch (err) {
      setActionError(formatApiError(err, t));
    } finally {
      setBusy(false);
    }
  };

  const handleGeneratePdf = async () => {
    if (!contract || isAdmin) return;
    setBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const doc = await api.generatePdf(contract.id);
      setContract((prev) => (prev ? { ...prev, document: doc } : prev));
      setActionSuccess(t.cdPdfReady);
    } catch (err) {
      setActionError(formatApiError(err, t));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDraft = async (e: FormEvent) => {
    e.preventDefault();
    if (!contract || isAdmin) return;
    setActionError(null);
    setActionSuccess(null);

    if (!editTerms.trim()) {
      setActionError(t.newContractTermsReq);
      return;
    }
    const revStr = editRevLimitRaw.trim();
    const revNum = /^\d+$/.test(revStr) ? Number(revStr) : NaN;
    if (!Number.isInteger(revNum) || revNum < 0 || revNum > 10) {
      setActionError(t.newContractRevLimitInvalid);
      return;
    }

    setBusy(true);
    try {
      const updated = await api.updateContract(contract.id, {
        terms: editTerms,
        revisionLimit: revNum,
      });
      setContract(updated);
      setEditingDraft(false);
      setActionSuccess(t.cdEditDraftSuccess);
    } catch (err) {
      setActionError(formatApiError(err, t));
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
      setActionError(formatApiError(err, t));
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
      setActionError(formatApiError(err, t));
    } finally {
      setBusy(false);
    }
  };

  const handleOpenFundModal = (ms: Milestone) => {
    setFundTarget(ms);
    setFundMethod('STRIPE_DEMO');
    setFundTrxId(`DEMO${Date.now().toString().slice(-6)}`);
    setFundIdempotencyKey(createRandomId(`fund-${ms.id}`));
    setModalError(null);
  };

  const handleFundSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fundTarget || isAdmin) return;
    setModalError(null);
    setActionError(null);
    setActionSuccess(null);

    if (!fundTrxId.trim()) {
      setModalError(t.cdTrxIdReq);
      return;
    }

    setBusy(true);
    try {
      const updated = await api.fundMilestone(fundTarget.id, {
        method: fundMethod,
        trxId: fundTrxId,
        idempotencyKey: fundIdempotencyKey || createRandomId(`fund-${fundTarget.id}`),
      });
      setContract(updated);
      closeFundModal();
      setActionSuccess(t.cdFundedSuccess);
    } catch (err) {
      setModalError(formatApiError(err, t));
    } finally {
      setBusy(false);
    }
  };

  const handleProofSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!proofTarget || isAdmin) return;
    setModalError(null);
    setActionError(null);
    setActionSuccess(null);

    if (!proofNote.trim()) {
      setModalError(t.cdProofNoteReq);
      return;
    }
    if (proofLink.trim() && !isSafeHttpUrl(proofLink)) {
      setModalError(t.cdProofLinkInvalid);
      return;
    }

    setBusy(true);
    try {
      let fileToUpload: File | null = proofFile;
      if (proofFile && (proofFile.type === 'image/jpeg' || proofFile.type === 'image/png')) {
        setCompressing(true);
        try {
          fileToUpload = await compressImageIfNeeded(proofFile);
        } finally {
          setCompressing(false);
        }
      }
      const updated = await api.submitProof(proofTarget.id, {
        note: proofNote,
        link: proofLink,
        file: fileToUpload,
      });
      setContract(updated);
      closeProofModal();
      setActionSuccess(t.cdProofSuccess);
    } catch (err) {
      setModalError(formatApiError(err, t));
    } finally {
      setCompressing(false);
      setBusy(false);
    }
  };

  const handleRevisionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!revTarget || isAdmin) return;
    setModalError(null);
    setActionError(null);
    setActionSuccess(null);

    if (!revNote.trim()) {
      setModalError(t.cdRevNoteReq);
      return;
    }

    setBusy(true);
    try {
      const res = await api.requestRevision(revTarget.id, revNote);
      setContract((prev) =>
        prev
          ? {
              ...prev,
              milestones: (prev.milestones ?? []).map((m) =>
                m.id === res.milestone.id ? { ...m, ...res.milestone } : m,
              ),
            }
          : prev,
      );
      closeRevModal();
      setActionSuccess(t.cdRevSuccess);
    } catch (err) {
      setModalError(formatApiError(err, t));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmState || !contract || isAdmin) return;
    setModalError(null);
    setActionError(null);
    setActionSuccess(null);

    if (confirmState.kind === 'cancel') {
      setBusy(true);
      try {
        const updated = await api.transitionContract(contract.id, 'cancel');
        setContract(updated);
        setEditingDraft(false);
        setConfirmState(null);
        setActionSuccess(t.cdCancelSuccess);
      } catch (err) {
        setModalError(formatApiError(err, t));
      } finally {
        setBusy(false);
      }
      return;
    }

    setBusy(true);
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
      setModalError(formatApiError(err, t));
    } finally {
      setBusy(false);
    }
  };

  const hasUserSigned = Boolean(contract?.signatures?.some((s) => s.userId === user?.id));
  const canGeneratePdf =
    !isAdmin && Boolean(contract && PDF_ELIGIBLE_STATUSES.has(contract.status));
  const backPath = isAdmin
    ? '/admin/contracts'
    : user
      ? getHomePathForRole(user.role)
      : '/';
  const backLabel = isAdmin ? t.admBackToContracts : t.goToDashboard;

  const content = (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={backPath} className="btn-editorial-outline px-4 py-2 text-xs font-semibold">
          ← {backLabel}
        </Link>
        {!isAdmin && (
          <span className="px-2 py-0.5 bg-amber text-ink border border-ink/40 font-mono bn-mono text-[10px] font-semibold uppercase tracking-widest">
            {t.demoBadge}
          </span>
        )}
      </div>

      {isAdmin && (
        <div className="border border-ink bg-amber/30 px-4 py-3 text-xs font-medium text-ink">
          {t.cdAdminReadOnlyBanner}
        </div>
      )}

      {loading ? (
        <div className="bg-sheet border border-ink p-8 font-mono bn-mono text-sm text-inkMuted">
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
                  <h1 className="font-mono bn-mono text-2xl sm:text-3xl font-bold text-ink">
                    {contract.contractNumber}
                  </h1>
                  <StatusBadge status={contract.status} />
                </div>
                <p className="text-sm text-inkMuted">
                  {t.roleFreelancer}:{' '}
                  <strong className="text-ink">{contract.freelancerName || '—'}</strong> ·{' '}
                  {t.roleClient}:{' '}
                  <strong className="text-ink">
                    {contract.clientName || contract.clientEmail || '—'}
                  </strong>
                </p>
              </div>
              <div className="sm:text-right">
                <p className="font-mono bn-mono text-[10px] uppercase tracking-widest text-inkMuted">
                  {t.sheetTotalLabel}
                </p>
                <p className="font-mono bn-mono text-3xl font-bold text-ink tabular-nums">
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
              {!isAdmin && editingDraft ? (
                <form onSubmit={handleSaveDraft} noValidate className="space-y-3 bg-paper border border-ink p-4">
                  <textarea
                    rows={4}
                    required
                    value={editTerms}
                    onChange={(e) => setEditTerms(e.target.value)}
                    className="w-full bg-sheet border border-ink px-3 py-2 text-sm"
                  />
                  <div className="max-w-xs space-y-1">
                    <label
                      htmlFor="edit-rev-limit"
                      className="block font-mono bn-mono text-xs uppercase font-semibold"
                    >
                      {t.newContractRevLimit}
                    </label>
                    <input
                      id="edit-rev-limit"
                      type="number"
                      min={0}
                      max={10}
                      step={1}
                      required
                      value={editRevLimitRaw}
                      onChange={(e) => setEditRevLimitRaw(e.target.value)}
                      className="w-full bg-sheet border border-ink px-3 py-2 text-sm font-mono bn-mono tabular-nums"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="btn-editorial-mint px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {t.cdActionSaveDraft}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setEditingDraft(false)}
                      className="btn-editorial-outline px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {t.modalCancel}
                    </button>
                  </div>
                </form>
              ) : (
                <p className="text-sm sm:text-base text-ink leading-relaxed">{contract.terms}</p>
              )}
              {contract.status !== 'DRAFT' && (
                <p className="font-mono bn-mono text-[11px] text-navy">{t.cdTermsLocked}</p>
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
                    setEditRevLimitRaw(String(contract.revisionLimit));
                    setEditingDraft(true);
                  }}
                  className="btn-editorial-outline px-5 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {t.cdActionEditDraft}
                </button>
              )}
              {isFreelancer && contract.status === 'DRAFT' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runContractAction('send')}
                  className="btn-editorial-mint px-5 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {t.cdActionSend}
                </button>
              )}
              {isClient && contract.status === 'SENT' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runContractAction('view')}
                  className="btn-editorial-outline px-5 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {t.cdActionMarkViewed}
                </button>
              )}
              {isClient && (contract.status === 'SENT' || contract.status === 'VIEWED') && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runContractAction('accept')}
                  className="btn-editorial-mint px-5 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {t.cdActionAccept}
                </button>
              )}
              {canGeneratePdf && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGeneratePdf}
                  className="btn-editorial-outline px-5 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {contract.document ? t.cdActionRegenPdf : t.cdActionGeneratePdf}
                </button>
              )}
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
                    to={`/verify/${encodeURIComponent(contract.document.verificationId)}`}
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
              {!isAdmin &&
                contract.status !== 'CANCELLED' &&
                contract.status !== 'COMPLETED' &&
                !(contract.milestones ?? []).some((m) => m.status !== 'PENDING') && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setModalError(null);
                      setConfirmState({ kind: 'cancel' });
                    }}
                    className="px-4 py-2.5 text-xs font-semibold border border-stampRed text-stampRed hover:bg-stampRed hover:text-paper cursor-pointer disabled:opacity-50"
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
                    <span className="font-mono bn-mono text-[10px] uppercase tracking-widest text-inkMuted">
                      {localizeRole(sig.signerRole, t)}
                    </span>
                    <span className="px-1.5 py-0.5 bg-mint text-ink font-mono bn-mono text-[10px] font-semibold">
                      {t.statusLabels.SIGNED}
                    </span>
                  </div>
                  <p className="font-semibold text-ink text-lg italic">
                    {sig.data || sig.signerName || '—'}
                  </p>
                  <p className="font-mono bn-mono text-[11px] text-inkMuted tabular-nums">
                    {formatDhakaDateTime(sig.signedAt, lang)}
                  </p>
                </div>
              ))}
              {(contract.signatures ?? []).length === 0 && (
                <p className="text-sm text-inkMuted">{t.cdNoSignatures}</p>
              )}
            </div>

            {!isAdmin && contract.status === 'ACCEPTED' && !hasUserSigned && (
              <form
                onSubmit={handleSign}
                noValidate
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
                  className="btn-editorial-mint px-6 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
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
              {(contract.milestones ?? []).map((ms) => {
                const isOverdue =
                  ms.status === 'SUBMITTED' &&
                  Boolean(ms.reviewDueAt) &&
                  new Date(ms.reviewDueAt!).getTime() < Date.now();
                return (
                  <article key={ms.id} className="bg-sheet border border-ink p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono bn-mono text-xs text-inkMuted">#{ms.seq}</span>
                          <h3 className="text-lg font-bold text-ink">{ms.title}</h3>
                          <StatusBadge status={ms.status} />
                          {isOverdue && (
                            <span className="px-2 py-0.5 border border-stampRed bg-amber/30 font-mono bn-mono text-[10px] font-semibold uppercase text-stampRed">
                              {t.cdReviewOverdueLabel}
                            </span>
                          )}
                        </div>
                        <p className="font-mono bn-mono text-xs text-inkMuted tabular-nums">
                          {t.cdRevisionsUsed}: {ms.revisionsUsed}/{contract.revisionLimit}
                          {ms.reviewDueAt ? (
                            <span className={isOverdue ? ' text-stampRed font-semibold' : ''}>
                              {' '}
                              · {t.cdReviewDue} {formatDhakaDate(ms.reviewDueAt, lang)}
                            </span>
                          ) : (
                            ''
                          )}
                        </p>
                      </div>
                      <p className="font-mono bn-mono text-2xl font-bold text-ink tabular-nums shrink-0">
                        {formatBDT(ms.amount)}
                      </p>
                    </div>

                    {isOverdue && (
                      <div className="border border-stampRed bg-amber/20 px-4 py-2.5 text-xs font-medium text-ink">
                        {t.cdReviewOverdueNote}
                      </div>
                    )}

                    {/* Submissions History */}
                    {(ms.submissions ?? []).length > 0 && (
                      <div className="bg-paper border border-ink/25 p-4 space-y-2 text-xs">
                        <p className="font-mono bn-mono uppercase tracking-wider text-inkMuted font-semibold">
                          {t.cdSubmissionsLabel}
                        </p>
                        {(ms.submissions ?? []).map((sub) => {
                          const safeLink = isSafeHttpUrl(sub.link) ? sub.link!.trim() : null;
                          return (
                            <div
                              key={sub.id}
                              className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pt-2 border-t border-dashed border-ink/20 first:pt-0 first:border-t-0"
                            >
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <span className="font-mono bn-mono font-semibold">
                                    #{sub.number}
                                  </span>
                                  <span className="text-ink break-words">{sub.note}</span>
                                  <span className="font-mono bn-mono text-[10px] text-inkMuted tabular-nums">
                                    ({formatDhakaDateTime(sub.createdAt, lang)})
                                  </span>
                                </div>

                                {sub.revisionNote && (
                                  <p className="text-stampRed text-xs break-words">
                                    <strong>{t.cdRevisionNoteLabel}</strong> {sub.revisionNote}
                                  </p>
                                )}

                                <div className="flex flex-wrap items-center gap-3">
                                  {safeLink && (
                                    <a
                                      href={safeLink}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="font-mono bn-mono text-[11px] font-semibold text-navy underline underline-offset-2 hover:bg-mint px-0.5 break-all"
                                    >
                                      {t.cdProofOpenLink} ↗
                                    </a>
                                  )}
                                  {sub.fileName && (
                                    <span className="inline-flex flex-wrap items-center gap-2">
                                      <span className="font-mono bn-mono text-navy">
                                        [{sub.fileName}]
                                      </span>
                                      <button
                                        type="button"
                                        disabled={busy || USE_MOCK}
                                        title={USE_MOCK ? t.cdMockDownloadDisabled : undefined}
                                        onClick={() =>
                                          handleDownloadSubmissionFile(sub.id, sub.fileName)
                                        }
                                        className="font-mono bn-mono text-[10px] border border-ink/40 px-1.5 py-0.5 hover:border-ink disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                                      >
                                        {t.cdActionDownloadFile}
                                      </button>
                                    </span>
                                  )}
                                </div>
                              </div>
                              {sub.decision && (
                                <span className="font-mono bn-mono uppercase text-[10px] font-semibold text-inkMuted shrink-0">
                                  {t.statusLabels[sub.decision] || sub.decision}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Milestone Actions by Role & State */}
                    {!isAdmin && (
                      <div className="flex flex-wrap gap-3 pt-2 border-t rule-hairline">
                        {isClient &&
                          ms.status === 'PENDING' &&
                          (contract.status === 'SIGNED' || contract.status === 'ACTIVE') && (
                            <button
                              type="button"
                              onClick={() => handleOpenFundModal(ms)}
                              className="btn-editorial-mint px-4 py-2 text-xs font-semibold cursor-pointer"
                            >
                              {t.cdActionFund}
                            </button>
                          )}

                        {isFreelancer &&
                          (ms.status === 'FUNDED' || ms.status === 'REVISION_REQUESTED') && (
                            <button
                              type="button"
                              onClick={() => {
                                setProofTarget(ms);
                                setProofNote('');
                                setProofLink('');
                                setProofFile(null);
                                setModalError(null);
                              }}
                              className="btn-editorial-mint px-4 py-2 text-xs font-semibold cursor-pointer"
                            >
                              {t.cdActionProof}
                            </button>
                          )}

                        {isFreelancer && ms.status === 'FUNDED' && (
                          <button
                            type="button"
                            onClick={() => {
                              setModalError(null);
                              setConfirmState({ kind: 'refund', milestone: ms });
                            }}
                            className="px-4 py-2 text-xs font-semibold border border-stampRed text-stampRed hover:bg-stampRed hover:text-paper cursor-pointer"
                          >
                            {t.cdActionRefund}
                          </button>
                        )}

                        {isClient && ms.status === 'SUBMITTED' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setModalError(null);
                                setConfirmState({ kind: 'approve', milestone: ms });
                              }}
                              className="btn-editorial-mint px-4 py-2 text-xs font-semibold cursor-pointer"
                            >
                              {t.cdActionApprove}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRevTarget(ms);
                                setRevNote('');
                                setModalError(null);
                              }}
                              className="btn-editorial-outline px-4 py-2 text-xs font-semibold cursor-pointer"
                            >
                              {t.cdActionRevision}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* Fund Milestone Modal */}
      {fundTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/65"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !modalBusy) closeFundModal();
          }}
        >
          <form
            onSubmit={handleFundSubmit}
            noValidate
            className="w-full max-w-md bg-sheet border-2 border-ink p-6 sm:p-8 space-y-5"
          >
            <div className="pb-3 border-b rule-hairline space-y-1">
              <div className="flex items-start justify-between gap-2">
                <span className="inline-block px-1.5 py-0.5 bg-amber text-ink font-mono bn-mono text-[10px] font-semibold">
                  {t.demoBadge}
                </span>
                <button
                  type="button"
                  disabled={modalBusy}
                  onClick={closeFundModal}
                  aria-label={t.cdCloseModalAria}
                  className="font-mono bn-mono text-xs border border-ink px-2 py-0.5 hover:bg-ink hover:text-paper cursor-pointer disabled:opacity-50"
                >
                  {t.modalEsc}
                </button>
              </div>
              <h3 className="editorial-h3 font-condensed text-3xl font-extrabold uppercase text-ink">
                {t.cdActionFund}: {fundTarget.title}
              </h3>
              <p className="font-mono bn-mono text-sm font-bold text-ink tabular-nums">
                {formatBDT(fundTarget.amount)}
              </p>
            </div>
            {modalError && (
              <div
                role="alert"
                className="border border-stampRed bg-paper px-3 py-2 text-xs font-medium text-stampRed"
              >
                {modalError}
              </div>
            )}
            <div className="space-y-2">
              <label
                htmlFor="fund-method"
                className="block font-mono bn-mono text-xs uppercase font-semibold"
              >
                {t.paymentsColMethod}
              </label>
              <select
                id="fund-method"
                value={fundMethod}
                onChange={(e) => setFundMethod(e.target.value)}
                className="w-full bg-paper border border-ink px-3 py-2 text-sm"
              >
                <option value="STRIPE_DEMO">STRIPE_DEMO</option>
                <option value="WISE_DEMO">WISE_DEMO</option>
                <option value="CARD_DEMO">CARD_DEMO</option>
                <option value="BANK_WIRE_DEMO">BANK_WIRE_DEMO</option>
                <option value="BKASH_DEMO">BKASH_DEMO</option>
                <option value="NAGAD_DEMO">NAGAD_DEMO</option>
              </select>
            </div>
            <div className="space-y-2">
              <label
                htmlFor="fund-trxid"
                className="block font-mono bn-mono text-xs uppercase font-semibold"
              >
                {t.paymentsColTrxId}
              </label>
              <input
                id="fund-trxid"
                type="text"
                required
                value={fundTrxId}
                onChange={(e) => setFundTrxId(e.target.value)}
                className="w-full bg-paper border border-ink px-3 py-2 text-sm font-mono bn-mono uppercase"
              />
            </div>
            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                disabled={modalBusy}
                onClick={closeFundModal}
                className="btn-editorial-outline px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {t.modalCancel}
              </button>
              <button
                type="submit"
                disabled={modalBusy}
                className="btn-editorial-mint px-5 py-2 text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {busy ? t.stateLoading : t.cdConfirmFund}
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
          onClick={(e) => {
            if (e.target === e.currentTarget && !modalBusy) closeProofModal();
          }}
        >
          <form
            onSubmit={handleProofSubmit}
            noValidate
            className="w-full max-w-md bg-sheet border-2 border-ink p-6 sm:p-8 space-y-5"
          >
            <div className="pb-3 border-b rule-hairline flex items-start justify-between gap-2">
              <h3 className="editorial-h3 font-condensed text-3xl font-extrabold uppercase text-ink">
                {t.cdActionProof}: {proofTarget.title}
              </h3>
              <button
                type="button"
                disabled={modalBusy}
                onClick={closeProofModal}
                aria-label={t.cdCloseModalAria}
                className="font-mono bn-mono text-xs border border-ink px-2 py-0.5 hover:bg-ink hover:text-paper cursor-pointer disabled:opacity-50 shrink-0"
              >
                {t.modalEsc}
              </button>
            </div>
            {modalError && (
              <div
                role="alert"
                className="border border-stampRed bg-paper px-3 py-2 text-xs font-medium text-stampRed"
              >
                {modalError}
              </div>
            )}
            <div className="space-y-2">
              <label
                htmlFor="proof-note"
                className="block font-mono bn-mono text-xs uppercase font-semibold"
              >
                {t.cdProofNoteLabel}
              </label>
              <textarea
                id="proof-note"
                rows={3}
                required
                value={proofNote}
                onChange={(e) => setProofNote(e.target.value)}
                className="w-full bg-paper border border-ink px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-2">
              <label
                htmlFor="proof-link"
                className="block font-mono bn-mono text-xs uppercase font-semibold"
              >
                {t.cdProofLinkLabel}
              </label>
              <input
                id="proof-link"
                type="url"
                value={proofLink}
                onChange={(e) => setProofLink(e.target.value)}
                placeholder="https://"
                className="w-full bg-paper border border-ink px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-2">
              <label
                htmlFor="proof-file"
                className="block font-mono bn-mono text-xs uppercase font-semibold"
              >
                {t.cdProofFileLabel}
              </label>
              <input
                id="proof-file"
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                className="w-full text-xs"
              />
              {compressing && (
                <p className="font-mono bn-mono text-xs text-navy">{t.cdCompressingImage}</p>
              )}
            </div>
            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                disabled={modalBusy}
                onClick={closeProofModal}
                className="btn-editorial-outline px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {t.modalCancel}
              </button>
              <button
                type="submit"
                disabled={modalBusy}
                className="btn-editorial-mint px-5 py-2 text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {compressing ? t.cdCompressingImage : busy ? t.stateLoading : t.cdActionProof}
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
          onClick={(e) => {
            if (e.target === e.currentTarget && !modalBusy) closeRevModal();
          }}
        >
          <form
            onSubmit={handleRevisionSubmit}
            noValidate
            className="w-full max-w-md bg-sheet border-2 border-ink p-6 sm:p-8 space-y-5"
          >
            <div className="pb-3 border-b rule-hairline flex items-start justify-between gap-2">
              <h3 className="editorial-h3 font-condensed text-3xl font-extrabold uppercase text-ink">
                {t.cdActionRevision}: {revTarget.title}
              </h3>
              <button
                type="button"
                disabled={modalBusy}
                onClick={closeRevModal}
                aria-label={t.cdCloseModalAria}
                className="font-mono bn-mono text-xs border border-ink px-2 py-0.5 hover:bg-ink hover:text-paper cursor-pointer disabled:opacity-50 shrink-0"
              >
                {t.modalEsc}
              </button>
            </div>
            {modalError && (
              <div
                role="alert"
                className="border border-stampRed bg-paper px-3 py-2 text-xs font-medium text-stampRed"
              >
                {modalError}
              </div>
            )}
            <div className="space-y-2">
              <label
                htmlFor="rev-note"
                className="block font-mono bn-mono text-xs uppercase font-semibold"
              >
                {t.cdRevNoteLabel}
              </label>
              <textarea
                id="rev-note"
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
                disabled={modalBusy}
                onClick={closeRevModal}
                className="btn-editorial-outline px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {t.modalCancel}
              </button>
              <button
                type="submit"
                disabled={modalBusy}
                className="btn-editorial-mint px-5 py-2 text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {busy ? t.stateLoading : t.cdActionRevision}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmation Modal (Approve / Refund / Cancel) */}
      <ConfirmModal
        open={confirmState !== null}
        title={
          confirmState?.kind === 'approve'
            ? t.cdConfirmApproveTitle
            : confirmState?.kind === 'refund'
              ? t.cdConfirmRefundTitle
              : t.cdConfirmCancelTitle
        }
        body={
          confirmState?.kind === 'cancel'
            ? `${contract?.contractNumber || ''} — ${t.cdConfirmCancelBody}`
            : confirmState
              ? `${confirmState.milestone.title} — ${formatBDT(confirmState.milestone.amount)}. ${
                  confirmState.kind === 'approve' ? t.cdConfirmApproveBody : t.cdConfirmRefundBody
                }`
              : ''
        }
        confirmLabel={
          confirmState?.kind === 'approve'
            ? t.cdActionApprove
            : confirmState?.kind === 'refund'
              ? t.cdActionRefund
              : t.cdActionCancel
        }
        cancelLabel={t.modalCancel}
        error={modalError}
        danger={confirmState?.kind === 'refund' || confirmState?.kind === 'cancel'}
        busy={busy}
        onConfirm={handleConfirmAction}
        onCancel={() => {
          setConfirmState(null);
          setModalError(null);
        }}
      />
    </div>
  );

  if (isAdmin) {
    return (
      <AdminLayout title={contract ? contract.contractNumber : t.admNavContracts}>
        {content}
      </AdminLayout>
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
        {content}
      </main>
      <Footer />
    </div>
  );
}
