import { useEffect } from 'react';
import { useI18n } from '../i18n/I18nContext';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  error?: string | null;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  error = null,
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const { t } = useI18n();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/65"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div className="w-full max-w-md bg-sheet border-2 border-ink p-6 sm:p-8 space-y-5">
        <div className="pb-3 border-b rule-hairline space-y-1">
          <span className="inline-block px-1.5 py-0.5 bg-amber text-ink font-mono bn-mono text-[10px] font-semibold uppercase tracking-widest">
            {t.demoBadge}
          </span>
          <h3 className="editorial-h3 font-condensed text-3xl font-extrabold uppercase text-ink">
            {title}
          </h3>
        </div>
        <p className="text-sm text-inkMuted leading-relaxed">{body}</p>
        {error && (
          <div
            role="alert"
            className="border border-stampRed bg-paper px-3 py-2 text-xs font-medium text-stampRed"
          >
            {error}
          </div>
        )}
        <div className="pt-2 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="btn-editorial-outline px-5 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`px-5 py-2.5 text-sm font-semibold border cursor-pointer disabled:opacity-50 ${
              danger
                ? 'bg-stampRed text-paper border-ink hover:bg-ink hover:text-paper'
                : 'btn-editorial-mint'
            }`}
          >
            {busy ? '…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
