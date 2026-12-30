import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

interface PlaceholderPageProps {
  title: string;
  routeLabel: string;
  body?: string;
}

export function PlaceholderPage({ title, routeLabel, body }: PlaceholderPageProps) {
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-16">
        <div className="max-w-xl bg-sheet border border-ink p-8 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b rule-hairline font-mono bn-mono text-[11px] uppercase tracking-widest text-inkMuted">
            <span>{routeLabel}</span>
            <span className="px-1.5 py-0.5 bg-amber text-ink border border-ink/40 font-semibold text-[10px]">
              {t.demoBadge}
            </span>
          </div>
          <h1 className="editorial-h2 font-condensed text-4xl font-extrabold uppercase text-ink">
            {title}
          </h1>
          <p className="font-mono bn-mono text-xs text-inkMuted">{routeLabel}</p>
          <p className="text-sm text-inkMuted leading-relaxed">{body ?? t.placeholderNote}</p>
          <div className="pt-2">
            <Link to="/" className="btn-editorial-outline inline-block px-5 py-2.5 text-sm font-semibold">
              {t.placeholderBack}
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
