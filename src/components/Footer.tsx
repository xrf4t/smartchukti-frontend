import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';

interface FooterProps {
  isLanding?: boolean;
}

export function Footer({ isLanding = false }: FooterProps) {
  const { t } = useI18n();
  const workflowHref = isLanding ? '#workflow' : '/#workflow';
  const contractsHref = isLanding ? '#contracts' : '/#contracts';
  const compareHref = isLanding ? '#compare' : '/#compare';

  return (
    <footer className="bg-paper text-ink">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-mono bn-mono text-[11px] uppercase tracking-wider text-inkMuted">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono bn-mono text-ink font-semibold">{t.brandName}</span>
          <span>/</span>
          <span className="px-1.5 py-0.5 border border-ink/40 bg-amber text-ink font-semibold">
            {t.demoBadge}
          </span>
          <span>{t.footerNote}</span>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <a href={workflowHref} className="hover:text-ink">
            {t.navWorkflow}
          </a>
          <a href={contractsHref} className="hover:text-ink">
            {t.navContracts}
          </a>
          <a href={compareHref} className="hover:text-ink">
            {t.navCompare}
          </a>
          <Link to="/safety" className="hover:text-ink">
            {t.navSafety}
          </Link>
          <Link to="/verify/dl-2026-101-verify" className="hover:text-ink">
            {t.navVerify}
          </Link>
        </div>
      </div>
    </footer>
  );
}
