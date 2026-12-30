import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

export function SafetyPage() {
  const { t } = useI18n();

  useEffect(() => {
    document.title = t.safetyPageTitle;
  }, [t.safetyPageTitle]);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Navbar />

      <main>
        {/* HERO */}
        <section className="border-b border-ink">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-20 space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b rule-hairline font-mono bn-mono text-[11px] uppercase tracking-[0.14em] text-inkMuted">
              <span>{t.safetyHeroIndex}</span>
              <span className="flex items-center gap-2">
                <span>{t.safetyHeroRegion}</span>
                <span className="px-1.5 py-0.5 bg-amber text-ink border border-ink/40 font-semibold text-[10px]">
                  {t.demoBadge}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-8 space-y-5">
                <h1 className="editorial-h1 font-condensed text-5xl sm:text-7xl font-extrabold uppercase leading-[0.92] tracking-tight text-ink">
                  {t.safetyHeroTitle}
                </h1>
                <p className="text-base sm:text-lg text-inkMuted max-w-2xl leading-relaxed">
                  {t.safetyHeroSubtitle}
                </p>
              </div>
              <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
                <Link
                  to="/"
                  className="btn-editorial-outline px-5 py-3 text-sm font-semibold whitespace-nowrap"
                >
                  {t.safetyBackHome}
                </Link>
                <Link
                  to="/verify/sc-2026-101-verify"
                  className="btn-editorial-mint px-5 py-3 text-sm font-semibold whitespace-nowrap"
                >
                  {t.safetyVerifyBtn}
                </Link>
              </div>
            </div>

            {/* DEMO / SIMULATED ALERT */}
            <div className="border-2 border-ink bg-amber/30 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
              <span className="shrink-0 inline-block px-2.5 py-1 bg-crimson text-paper font-mono bn-mono text-[11px] font-semibold uppercase tracking-wider w-fit">
                {t.safetyBannerLabel}
              </span>
              <p className="text-sm sm:text-base font-medium text-ink leading-relaxed">
                {t.safetyBannerText}
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 01: SIX SAFETY GUARANTEES */}
        <section className="border-b border-ink">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-10">
            <div className="pb-6 border-b rule-hairline">
              <p className="font-mono bn-mono text-[11px] uppercase tracking-[0.16em] text-inkMuted mb-3">
                {t.safetyPrinciplesIndex}
              </p>
              <h2 className="editorial-h2 font-condensed text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-ink">
                {t.safetyPrinciplesTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {t.safetyCards.map((card) => (
                <article
                  key={card.num}
                  className="bg-sheet border border-ink p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between font-mono bn-mono text-[11px] uppercase tracking-widest text-inkMuted">
                      <span className="font-semibold text-ink">{card.num}</span>
                      <span>{card.tag}</span>
                    </div>
                    <h3 className="editorial-h3 font-condensed text-2xl sm:text-3xl font-bold uppercase text-ink">
                      {card.title}
                    </h3>
                    <p className="text-sm text-inkMuted leading-relaxed">{card.desc}</p>
                  </div>
                  <p className="pt-3 border-t border-dashed border-ink/30 font-mono bn-mono text-xs font-semibold text-navy">
                    {card.note}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 02: HOW TO VERIFY A CONTRACT PDF */}
        <section className="border-b border-ink bg-sheet">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-10">
            <div className="pb-6 border-b rule-hairline">
              <p className="font-mono bn-mono text-[11px] uppercase tracking-[0.16em] text-inkMuted mb-3">
                {t.safetyVerifyStepsIndex}
              </p>
              <h2 className="editorial-h2 font-condensed text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-ink">
                {t.safetyVerifyStepsTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {t.safetySteps.map((s) => (
                <div key={s.step} className="bg-paper border border-ink p-6 space-y-3">
                  <span className="inline-block font-mono bn-mono text-xs font-semibold px-2 py-0.5 bg-mint text-ink border border-ink">
                    {s.step}
                  </span>
                  <h3 className="editorial-h3 font-condensed text-2xl font-bold uppercase text-ink">
                    {s.title}
                  </h3>
                  <p className="text-sm text-inkMuted leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 03: DOES / DOES NOT */}
        <section className="border-b border-ink bg-ink text-paper">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-10">
            <div className="pb-6 border-b rule-dark-hairline">
              <p className="font-mono bn-mono text-[11px] uppercase tracking-[0.16em] text-mint mb-3">
                {t.safetyRulesIndex}
              </p>
              <h2 className="editorial-h2 font-condensed text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-paper">
                {t.safetyRulesTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <article className="border border-paper/30 p-6 sm:p-8 space-y-5">
                <h3 className="editorial-h3 font-condensed text-2xl sm:text-3xl font-bold uppercase text-mint">
                  {t.safetyDoesTitle}
                </h3>
                <ul className="space-y-3 text-sm sm:text-base text-paper/90">
                  {t.safetyDoesList.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <span className="font-mono bn-mono text-mint font-bold shrink-0">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="border border-paper/30 p-6 sm:p-8 space-y-5">
                <h3 className="editorial-h3 font-condensed text-2xl sm:text-3xl font-bold uppercase text-stampRed">
                  {t.safetyDoesNotTitle}
                </h3>
                <ul className="space-y-3 text-sm sm:text-base text-paper/90">
                  {t.safetyDoesNotList.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <span className="font-mono bn-mono text-stampRed font-bold shrink-0">✕</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>

            <div className="pt-8 border-t rule-dark-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-1">
                <h3 className="editorial-h3 font-condensed text-3xl sm:text-4xl font-bold uppercase text-paper">
                  {t.safetyCtaTitle}
                </h3>
                <p className="text-sm sm:text-base text-paper/70">{t.safetyCtaSubtitle}</p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Link
                  to="/login"
                  className="px-6 py-3 border border-paper text-paper text-sm font-semibold hover:bg-paper hover:text-ink transition-colors"
                >
                  {t.safetyCtaSecondary}
                </Link>
                <Link
                  to="/register"
                  className="btn-dark-mint px-6 py-3 text-sm font-semibold"
                >
                  {t.safetyCtaPrimary}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
