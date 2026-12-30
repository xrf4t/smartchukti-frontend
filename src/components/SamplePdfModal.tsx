import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';

interface SamplePdfModalProps {
  open: boolean;
  onClose: () => void;
}

export function SamplePdfModal({ open, onClose }: SamplePdfModalProps) {
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="samplePdfModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md bg-sheet border border-ink p-6 sm:p-8 space-y-5">
        <div className="flex items-start justify-between gap-4 pb-4 border-b rule-hairline">
          <div>
            <p className="font-mono bn-mono text-[10px] uppercase tracking-[0.16em] text-inkMuted">
              {t.pdfModalTag}
            </p>
            <h3
              id="samplePdfModalTitle"
              className="editorial-h3 font-condensed text-3xl font-extrabold uppercase text-ink mt-1"
            >
              {t.pdfModalTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="font-mono bn-mono text-xs border border-ink px-2.5 py-1 hover:bg-ink hover:text-paper cursor-pointer"
            aria-label={t.modalOk}
          >
            {t.modalEsc}
          </button>
        </div>

        <p className="text-sm text-inkMuted leading-relaxed">{t.pdfModalBody}</p>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/verify/sc-2026-101-verify"
            onClick={onClose}
            className="font-mono bn-mono text-xs font-semibold text-ink underline underline-offset-4 hover:bg-mint px-1"
          >
            {t.pdfModalVerifyCta}
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="btn-editorial-mint px-6 py-2.5 text-sm font-semibold cursor-pointer"
          >
            {t.modalOk}
          </button>
        </div>
      </div>
    </div>
  );
}
