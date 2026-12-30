import type { ContractStatus, LedgerEntryType, MilestoneStatus } from '../api/types';
import { useI18n } from '../i18n/I18nContext';

type AnyStatus = ContractStatus | MilestoneStatus | LedgerEntryType;

const STYLE_MAP: Record<AnyStatus, string> = {
  DRAFT: 'bg-paper text-ink border-ink/50',
  SENT: 'bg-amber/40 text-ink border-ink',
  VIEWED: 'bg-amber/40 text-ink border-ink',
  ACCEPTED: 'bg-navy text-paper border-navy',
  SIGNED: 'bg-navy text-paper border-navy',
  ACTIVE: 'bg-mint text-ink border-ink',
  COMPLETED: 'bg-mint text-ink border-ink',
  CANCELLED: 'bg-paper text-stampRed border-stampRed',
  PENDING: 'bg-paper text-inkMuted border-ink/40',
  FUNDED: 'bg-navy text-paper border-navy',
  SUBMITTED: 'bg-amber text-ink border-ink',
  REVISION_REQUESTED: 'bg-paper text-stampRed border-stampRed',
  RELEASED: 'bg-mint text-ink border-ink',
  REFUNDED: 'bg-crimson text-paper border-crimson',
  FUND: 'bg-navy text-paper border-navy',
  RELEASE: 'bg-mint text-ink border-ink',
  REFUND: 'bg-crimson text-paper border-crimson',
};

export function StatusBadge({ status }: { status: AnyStatus }) {
  const { t } = useI18n();
  const cls = STYLE_MAP[status] || 'bg-paper text-ink border-ink/40';
  const label = t.statusLabels[status] || status.replace(/_/g, ' ');
  return (
    <span
      className={`inline-block px-2 py-0.5 border font-mono bn-mono text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap ${cls}`}
    >
      {label}
    </span>
  );
}
