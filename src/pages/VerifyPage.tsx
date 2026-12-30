import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { VerifyRecord } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { formatDhakaDateTime } from '../utils/date';
import { formatApiError } from '../utils/errors';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

async function computeSha256Hex(file: File): Promise<string> {
  if (!window.crypto?.subtle) {
    throw new Error('SUBTLE_UNAVAILABLE');
  }
  const buffer = await file.arrayBuffer();
  const digest = await window.crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function VerifyPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { lang, t } = useI18n();

  const [record, setRecord] = useState<VerifyRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [rawError, setRawError] = useState<unknown | null>(null);
  const [computedHash, setComputedHash] = useState<string | null>(null);
  const [hashErrorKind, setHashErrorKind] = useState<'subtle' | 'read' | null>(null);
  const [hashing, setHashing] = useState(false);

  const error = rawError !== null ? formatApiError(rawError, t) : null;
  const hashError =
    hashErrorKind === 'subtle'
      ? t.verifySubtleUnavailable
      : hashErrorKind === 'read'
        ? t.verifyHashError
        : null;

  const hashReqRef = useRef(0);
  const verifyReqRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadRecord = useCallback(async () => {
    const reqId = ++verifyReqRef.current;
    // Invalidate any in-flight file hash from a previous :id
    hashReqRef.current += 1;
    setLoading(true);
    setRawError(null);
    setRecord(null);
    setComputedHash(null);
    setHashErrorKind(null);
    setHashing(false);

    try {
      const res = await api.verifyDocument(id);
      if (mountedRef.current && reqId === verifyReqRef.current) {
        setRecord(res);
      }
    } catch (err) {
      if (mountedRef.current && reqId === verifyReqRef.current) {
        setRawError(err);
      }
    } finally {
      if (mountedRef.current && reqId === verifyReqRef.current) {
        setLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    document.title = `${t.navVerify} — SmartChukti`;
  }, [t.navVerify]);

  useEffect(() => {
    loadRecord();
  }, [loadRecord]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const reqId = ++hashReqRef.current;
    setComputedHash(null);
    setHashErrorKind(null);

    if (!file) {
      setHashing(false);
      return;
    }

    if (!window.crypto?.subtle) {
      setHashing(false);
      setHashErrorKind('subtle');
      return;
    }

    setHashing(true);
    try {
      const hash = await computeSha256Hex(file);
      if (mountedRef.current && reqId === hashReqRef.current) {
        setComputedHash(hash);
      }
    } catch (err) {
      if (mountedRef.current && reqId === hashReqRef.current) {
        if (err instanceof Error && err.message === 'SUBTLE_UNAVAILABLE') {
          setHashErrorKind('subtle');
        } else {
          setHashErrorKind('read');
        }
      }
    } finally {
      if (mountedRef.current && reqId === hashReqRef.current) {
        setHashing(false);
      }
    }
  };

  const isRealHash = Boolean(record?.fileHash && /^[a-f0-9]{64}$/i.test(record.fileHash));
  const hashMatches =
    Boolean(record?.recordFound && isRealHash && computedHash) &&
    computedHash!.toLowerCase() === record!.fileHash!.toLowerCase();

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-16">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="pb-5 border-b border-ink space-y-2">
            <p className="font-mono bn-mono text-[11px] uppercase tracking-[0.16em] text-inkMuted">
              {t.verifyTag}
            </p>
            <h1 className="editorial-h2 font-condensed text-4xl sm:text-5xl font-extrabold uppercase text-ink">
              {t.verifyTitle}
            </h1>
            <p className="text-sm text-inkMuted">{t.verifyPrivacyNote}</p>
          </div>

          {loading ? (
            <div className="bg-sheet border border-ink p-8 font-mono bn-mono text-sm text-inkMuted">
              {t.stateLoading}
            </div>
          ) : error ? (
            <div className="bg-sheet border-2 border-stampRed p-8 space-y-4">
              <p className="text-sm font-medium text-stampRed">{error}</p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={loadRecord}
                  className="btn-editorial-outline px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  {t.stateRetry}
                </button>
                <Link to="/" className="btn-editorial-outline px-4 py-2 text-xs font-semibold">
                  {t.placeholderBack}
                </Link>
              </div>
            </div>
          ) : !record?.recordFound ? (
            <div className="bg-sheet border-2 border-stampRed p-8 space-y-4">
              <p className="font-mono bn-mono text-xs uppercase tracking-widest text-stampRed font-semibold">
                {t.verifyNotFound}
              </p>
              <p className="text-sm text-inkMuted font-mono bn-mono break-all">ID: {id}</p>
              <Link to="/" className="btn-editorial-outline inline-block px-5 py-2 text-sm font-semibold">
                {t.placeholderBack}
              </Link>
            </div>
          ) : (
            <div className="bg-sheet border border-ink p-6 sm:p-8 space-y-6">
              {/* Record status — zero PII */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b rule-hairline">
                <div className="space-y-1 min-w-0">
                  <p className="font-mono bn-mono text-[10px] uppercase tracking-widest text-inkMuted">
                    {t.verifyIdLabel}
                  </p>
                  <p className="font-mono bn-mono text-sm font-bold text-ink break-all">
                    {record.verificationId}
                  </p>
                  {record.issuedAt && (
                    <p className="font-mono bn-mono text-[11px] text-inkMuted tabular-nums">
                      {t.verifyIssuedAt}: {formatDhakaDateTime(record.issuedAt, lang)}
                    </p>
                  )}
                </div>
                <span className="px-2.5 py-1 bg-amber text-ink border border-ink font-mono bn-mono text-xs font-semibold uppercase">
                  {isRealHash ? t.verifyRecordFound : t.verifyDemoRecord}
                </span>
              </div>

              {!isRealHash ? (
                <div className="border border-ink bg-amber/25 p-4 text-sm text-ink leading-relaxed">
                  {t.verifyDemoRecordNote}
                </div>
              ) : (
                <>
                  <div className="space-y-1 font-mono bn-mono text-xs">
                    <p className="text-inkMuted">{t.verifyExpectedHash}</p>
                    <p className="bg-paper border border-ink/30 p-2.5 break-all text-ink">
                      {record.fileHash}
                    </p>
                  </div>

                  {/* Browser-side SHA-256 file check */}
                  <div className="space-y-3 pt-2 border-t rule-hairline">
                    <label
                      htmlFor="verify-file-input"
                      className="block font-mono bn-mono text-xs uppercase tracking-wider font-semibold text-ink"
                    >
                      {t.verifyUploadLabel}
                    </label>
                    <input
                      id="verify-file-input"
                      key={record.verificationId}
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handleFileChange}
                      className="w-full bg-paper border border-ink p-3 text-sm cursor-pointer"
                    />
                    {hashing && (
                      <p className="font-mono bn-mono text-xs text-inkMuted">
                        {t.verifyHashLoading}
                      </p>
                    )}
                    {hashError && (
                      <div
                        role="alert"
                        className="border border-stampRed bg-paper px-3 py-2 text-xs font-medium text-stampRed"
                      >
                        {hashError}
                      </div>
                    )}
                  </div>

                  {computedHash && (
                    <div
                      className={`border-2 p-5 space-y-2 ${
                        hashMatches
                          ? 'border-ink bg-mint text-ink'
                          : 'border-stampRed bg-paper text-stampRed'
                      }`}
                    >
                      <p className="font-mono bn-mono text-sm font-extrabold uppercase tracking-widest">
                        {hashMatches ? t.verifyAuthentic : t.verifyMismatch}
                      </p>
                      <p className="font-mono bn-mono text-[11px] break-all opacity-90">
                        {t.verifyFileHash} {computedHash}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
