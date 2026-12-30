import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { SamplePdfModal } from '../components/SamplePdfModal';

export function LandingPage() {
  const { t } = useI18n();
  const location = useLocation();
  const [pdfModalOpen, setPdfModalOpen] = useState(false);

  useEffect(() => {
    document.title = t.pageTitle;
  }, [t.pageTitle]);

  useEffect(() => {
    if (!location.hash) return;
    const targetId = location.hash.slice(1);
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  return (
    <div id="top" className="min-h-screen bg-paper text-ink">
      <Navbar isLanding />

      <main>
        {/* SECTION 1: HERO (12-COL ASYMMETRIC GRID) */}
        <section className="border-b border-ink">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* LEFT 7 COLUMNS */}
              <div className="lg:col-span-7 py-10 sm:py-12 lg:py-20 lg:pr-12 lg:border-r rule-hairline flex flex-col justify-between gap-10">
                <div className="space-y-7">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b rule-hairline font-mono bn-mono text-[11px] uppercase tracking-[0.14em] text-inkMuted">
                    <span>{t.heroIndex}</span>
                    <span className="flex items-center gap-2">
                      <span>{t.heroRegion}</span>
                      <span className="px-1.5 py-0.5 bg-amber text-ink border border-ink/40 font-semibold text-[10px]">
                        {t.demoBadge}
                      </span>
                    </span>
                  </div>

                  <h1 className="editorial-h1 font-condensed text-[42px] sm:text-[80px] xl:text-[104px] font-extrabold uppercase leading-[0.9] tracking-[-0.02em] text-ink">
                    <span>{t.heroLine1}</span>
                    <br />
                    {t.heroLine2Pre ? <span>{t.heroLine2Pre} </span> : null}
                    <span className="relative isolate inline-block px-1.5">
                      <svg
                        className="absolute -inset-x-1.5 bottom-1 sm:bottom-2 w-[calc(100%+12px)] h-[44%] z-0 pointer-events-none"
                        viewBox="0 0 220 56"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M4 34 C 38 14, 96 10, 152 14 C 184 16, 206 18, 217 24 L 213 48 C 174 44, 114 49, 54 47 C 28 46, 12 48, 2 44 Z"
                          fill="#22F59A"
                        />
                      </svg>
                      <span className="relative z-10">{t.heroHighlight}</span>
                    </span>
                    <span>{t.heroLine2Post}</span>
                    <br />
                    <span>{t.heroLine3}</span>
                  </h1>

                  {t.heroSupportLine ? (
                    <p className="font-banglaDisplay text-2xl sm:text-3xl font-semibold text-ink leading-[1.45]">
                      {t.heroSupportLine}
                    </p>
                  ) : null}

                  <p className="text-base sm:text-lg text-inkMuted max-w-xl leading-relaxed">
                    {t.heroSubtitle}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-2">
                    <Link
                      to="/register"
                      className="btn-editorial-mint px-6 sm:px-7 py-3.5 text-sm sm:text-base font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                    >
                      {t.ctaCreateContract}
                    </Link>

                    <a
                      href="#workflow"
                      className="btn-editorial-outline px-6 sm:px-7 py-3.5 text-sm sm:text-base font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                    >
                      {t.ctaExploreFlow}
                    </a>
                  </div>
                </div>

                <div className="pt-6 border-t rule-hairline grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono bn-mono text-[11px] uppercase tracking-wider text-inkMuted">
                  <div>
                    <span className="block text-ink font-semibold">{t.metaFeeVal}</span>
                    <span>{t.metaFeeLabel}</span>
                  </div>
                  <div>
                    <span className="block text-ink font-semibold">{t.metaLangVal}</span>
                    <span>{t.metaLangLabel}</span>
                  </div>
                  <div>
                    <span className="block text-ink font-semibold">{t.metaLogVal}</span>
                    <span>{t.metaLogLabel}</span>
                  </div>
                </div>
              </div>

              {/* RIGHT 5 COLUMNS: CONTRACT SHEET SC-2026-101 */}
              <div className="lg:col-span-5 py-10 sm:py-12 lg:py-16 lg:pl-10 flex flex-col justify-center">
                <div className="bg-sheet border border-ink">
                  <div className="px-5 sm:px-6 py-4 border-b border-ink flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono bn-mono text-[10px] uppercase tracking-[0.16em] text-inkMuted">
                        {t.sheetDocType}
                      </p>
                      <p className="font-mono bn-mono text-base font-semibold text-ink mt-0.5">
                        {t.contractId}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono bn-mono text-[10px] uppercase tracking-[0.16em] text-inkMuted">
                        {t.sheetTotalLabel}
                      </p>
                      <p className="font-mono bn-mono text-xl font-semibold text-ink tabular-nums mt-0.5">
                        {t.sheetTotalVal}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 border-b rule-hairline">
                    <div className="p-4 sm:p-5 border-r rule-hairline">
                      <p className="font-mono bn-mono text-[10px] uppercase tracking-widest text-inkMuted">
                        {t.sigFreelancerRole}
                      </p>
                      <p className="text-sm font-semibold text-ink mt-0.5">{t.sigFreelancerName}</p>
                      <svg
                        className="w-24 h-7 mt-2 text-ink"
                        viewBox="0 0 120 34"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M4 26 C 14 6, 22 6, 26 24 C 30 16, 38 14, 46 22 C 56 12, 68 18, 84 16 C 96 14, 108 18, 114 15"
                          stroke="#111111"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                      <p className="font-mono bn-mono text-[10px] text-inkMuted mt-1">{t.sigDate}</p>
                    </div>

                    <div className="p-4 sm:p-5">
                      <p className="font-mono bn-mono text-[10px] uppercase tracking-widest text-inkMuted">
                        {t.sigClientRole}
                      </p>
                      <p className="text-sm font-semibold text-ink mt-0.5">{t.sigClientName}</p>
                      <svg
                        className="w-24 h-7 mt-2 text-ink"
                        viewBox="0 0 120 34"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M6 22 C 18 28, 28 8, 38 16 C 46 22, 54 12, 66 20 C 78 26, 94 10, 112 18"
                          stroke="#111111"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                      <p className="font-mono bn-mono text-[10px] text-inkMuted mt-1">{t.sigDate}</p>
                    </div>
                  </div>

                  <div className="px-5 sm:px-6 py-2.5 border-b rule-hairline bg-paper/60 flex items-center justify-between font-mono bn-mono text-[10px] uppercase tracking-[0.14em] text-inkMuted">
                    <span>{t.sheetColMilestone}</span>
                    <span>{t.sheetColStatus}</span>
                  </div>

                  <div className="divide-y rule-hairline">
                    <div className="px-5 sm:px-6 py-5 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-mono bn-mono text-[10px] text-inkMuted">{t.ms1Id}</p>
                        <p className="text-base font-semibold text-ink mt-0.5">{t.ms1Title}</p>
                        <p className="font-mono bn-mono text-sm font-medium text-ink tabular-nums mt-0.5">
                          {t.ms1Amt}
                        </p>
                      </div>
                      <div className="shrink-0">
                        <span className="ink-stamp">{t.ms1Stamp}</span>
                      </div>
                    </div>

                    <div className="px-5 sm:px-6 py-5 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-mono bn-mono text-[10px] text-inkMuted">{t.ms2Id}</p>
                        <p className="text-base font-semibold text-ink mt-0.5">{t.ms2Title}</p>
                        <p className="font-mono bn-mono text-sm font-medium text-ink tabular-nums mt-0.5">
                          {t.ms2Amt}
                        </p>
                      </div>
                      <div className="shrink-0">
                        <span className="inline-block font-mono bn-mono text-xs font-semibold uppercase tracking-wider px-2.5 py-1 bg-mint text-ink border border-ink">
                          {t.ms2Status}
                        </span>
                      </div>
                    </div>

                    <div className="px-5 sm:px-6 py-5 space-y-3">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="font-mono bn-mono text-[10px] text-inkMuted">{t.ms3Id}</p>
                          <p className="text-base font-semibold text-ink mt-0.5">{t.ms3Title}</p>
                          <p className="font-mono bn-mono text-sm font-medium text-ink tabular-nums mt-0.5">
                            {t.ms3Amt}
                          </p>
                        </div>
                        <div className="shrink-0">
                          <span className="inline-block font-mono bn-mono text-xs font-semibold uppercase tracking-wider px-2.5 py-1 border border-stampRed text-stampRed">
                            {t.ms3Status}
                          </span>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-dashed border-ink/25 flex items-center justify-between gap-2 font-mono bn-mono text-[11px]">
                        <span className="text-stampRed font-medium">{t.marginNote}</span>
                        <span className="text-inkMuted tabular-nums">{t.marginDate}</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 sm:px-6 py-3.5 border-t border-ink bg-paper flex flex-wrap items-center justify-between gap-2 font-mono bn-mono text-xs">
                    <span className="text-inkMuted">{t.sheetFooterNote}</span>
                    <a
                      href="#contracts"
                      className="font-semibold text-ink underline underline-offset-4 hover:bg-mint px-1"
                    >
                      {t.sheetInspectBtn}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: DRAFT → SIGN → PROOF → PAID */}
        <section id="workflow" className="border-b border-ink">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-16 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 pb-10 border-b rule-hairline gap-4 items-end">
              <div className="lg:col-span-7">
                <p className="font-mono bn-mono text-[11px] uppercase tracking-[0.16em] text-inkMuted mb-3">
                  {t.sec2Index}
                </p>
                <h2 className="editorial-h2 font-condensed text-4xl sm:text-5xl lg:text-6xl font-extrabold uppercase tracking-tight leading-[0.95] text-ink">
                  {t.sec2Title}
                </h2>
              </div>
              <div className="lg:col-span-5">
                <p className="text-sm sm:text-base text-inkMuted leading-relaxed">{t.sec2Sub}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-b rule-hairline">
              {/* Step 01 */}
              <div className="py-8 lg:pr-6 md:border-r rule-hairline flex flex-col justify-between gap-6">
                <div>
                  <div className="flex items-baseline justify-between mb-3">
                    <span className="font-mono bn-mono text-xs font-semibold text-inkMuted">
                      {t.num01}
                    </span>
                    <span className="font-mono bn-mono text-[10px] uppercase tracking-widest text-inkMuted">
                      {t.stepTag1}
                    </span>
                  </div>
                  <h3 className="editorial-h3 font-condensed text-3xl font-bold uppercase text-ink">
                    {t.step1Title}
                  </h3>
                  <p className="text-sm text-inkMuted mt-2 leading-relaxed">{t.step1Desc}</p>
                </div>
                <div className="bg-sheet border border-ink/30 p-4 font-mono bn-mono text-[11px] space-y-2">
                  <div className="flex justify-between pb-1.5 border-b rule-hairline text-inkMuted">
                    <span>{t.frag1ColItem}</span>
                    <span>{t.frag1ColBdt}</span>
                  </div>
                  <div className="flex justify-between text-ink">
                    <span>{t.frag1Row1}</span>
                    <span className="tabular-nums">{t.ms1Amt}</span>
                  </div>
                  <div className="flex justify-between text-ink">
                    <span>{t.frag1Row2}</span>
                    <span className="tabular-nums">{t.ms2Amt}</span>
                  </div>
                  <div className="pt-1.5 border-t border-dashed border-ink/25 text-ink font-semibold">
                    {t.frag1Add}
                  </div>
                </div>
              </div>

              {/* Step 02 */}
              <div className="py-8 md:pl-6 lg:px-6 lg:border-r rule-hairline flex flex-col justify-between gap-6 border-t md:border-t-0">
                <div>
                  <div className="flex items-baseline justify-between mb-3">
                    <span className="font-mono bn-mono text-xs font-semibold text-inkMuted">
                      {t.num02}
                    </span>
                    <span className="font-mono bn-mono text-[10px] uppercase tracking-widest text-inkMuted">
                      {t.stepTag2}
                    </span>
                  </div>
                  <h3 className="editorial-h3 font-condensed text-3xl font-bold uppercase text-ink">
                    {t.step2Title}
                  </h3>
                  <p className="text-sm text-inkMuted mt-2 leading-relaxed">{t.step2Desc}</p>
                </div>
                <div className="bg-sheet border border-ink/30 p-4 font-mono bn-mono text-[11px] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-ink font-semibold">{t.sigFreelancerRole}</span>
                    <span className="px-1.5 py-0.5 bg-mint text-ink font-semibold">
                      {t.fragSigned}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t rule-hairline">
                    <span className="text-ink font-semibold">{t.sigClientRole}</span>
                    <span className="px-1.5 py-0.5 bg-mint text-ink font-semibold">
                      {t.fragSigned}
                    </span>
                  </div>
                  <p className="text-[10px] text-inkMuted pt-1">{t.frag2Time}</p>
                </div>
              </div>

              {/* Step 03 */}
              <div className="py-8 lg:px-6 md:border-r rule-hairline flex flex-col justify-between gap-6 border-t lg:border-t-0">
                <div>
                  <div className="flex items-baseline justify-between mb-3">
                    <span className="font-mono bn-mono text-xs font-semibold text-inkMuted">
                      {t.num03}
                    </span>
                    <span className="font-mono bn-mono text-[10px] uppercase tracking-widest text-inkMuted">
                      {t.stepTag3}
                    </span>
                  </div>
                  <h3 className="editorial-h3 font-condensed text-3xl font-bold uppercase text-ink">
                    {t.step3Title}
                  </h3>
                  <p className="text-sm text-inkMuted mt-2 leading-relaxed">{t.step3Desc}</p>
                </div>
                <div className="bg-sheet border border-ink/30 p-4 font-mono bn-mono text-[11px] space-y-2">
                  <div className="flex items-center justify-between text-inkMuted">
                    <span>{t.frag3Label}</span>
                    <span className="font-mono bn-mono">{t.ms2Id}</span>
                  </div>
                  <p className="text-ink font-semibold truncate">{t.frag3File}</p>
                  <div className="flex items-center justify-between pt-2 border-t rule-hairline">
                    <span className="text-inkMuted">{t.frag3Timer}</span>
                    <span className="text-stampRed font-semibold">{t.frag3Active}</span>
                  </div>
                </div>
              </div>

              {/* Step 04 */}
              <div className="py-8 md:pl-6 flex flex-col justify-between gap-6 border-t lg:border-t-0">
                <div>
                  <div className="flex items-baseline justify-between mb-3">
                    <span className="font-mono bn-mono text-xs font-semibold text-inkMuted">
                      {t.num04}
                    </span>
                    <span className="font-mono bn-mono text-[10px] uppercase tracking-widest text-inkMuted">
                      {t.stepTag4}
                    </span>
                  </div>
                  <h3 className="editorial-h3 font-condensed text-3xl font-bold uppercase text-ink">
                    {t.step4Title}
                  </h3>
                  <p className="text-sm text-inkMuted mt-2 leading-relaxed">{t.step4Desc}</p>
                </div>
                <div className="bg-sheet border border-ink/30 p-4 font-mono bn-mono text-[11px] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-ink font-semibold">{t.frag4Header}</span>
                    <span className="ink-stamp !text-[9px] !px-1.5 !py-0.5">{t.ms1Stamp}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t rule-hairline text-ink">
                    <span>{t.frag4Received}</span>
                    <span className="font-mono bn-mono font-semibold tabular-nums">{t.ms1Amt}</span>
                  </div>
                  <div className="flex justify-between text-inkMuted">
                    <span>{t.frag4Commission}</span>
                    <span className="font-mono bn-mono bg-mint text-ink font-semibold px-1 tabular-nums">
                      {t.recSmartFeeVal}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: FEE COMPARISON (TWO PRINTED RECEIPTS) */}
        <section id="compare" className="border-b border-ink">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-16 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-4 space-y-5">
                <p className="font-mono bn-mono text-[11px] uppercase tracking-[0.16em] text-inkMuted">
                  {t.sec3Index}
                </p>
                <h2 className="editorial-h2 font-condensed text-4xl sm:text-5xl lg:text-6xl font-extrabold uppercase leading-[0.94] tracking-tight text-ink">
                  {t.sec3Title}
                </h2>
                <p className="text-sm sm:text-base text-inkMuted leading-relaxed">{t.sec3Sub}</p>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Receipt A */}
                <article className="bg-sheet border border-ink p-6 sm:p-8 flex flex-col justify-between font-mono bn-mono">
                  <div>
                    <div className="flex items-start justify-between pb-4 border-b border-ink">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.18em] text-inkMuted">
                          {t.recATag}
                        </p>
                        <h3 className="font-condensed text-3xl font-extrabold text-ink mt-0.5">
                          {t.brandName}
                        </h3>
                      </div>
                      <span className="px-2.5 py-1 bg-mint text-ink border border-ink text-xs font-semibold">
                        {t.recABadge}
                      </span>
                    </div>

                    <div className="py-5 space-y-3 text-xs sm:text-sm">
                      <div className="flex justify-between gap-2">
                        <span className="text-inkMuted">{t.recContract}</span>
                        <span className="font-mono bn-mono text-ink tabular-nums">{t.sheetTotalVal}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-inkMuted">{t.recBilingual}</span>
                        <span className="text-ink">{t.recIncluded}</span>
                      </div>
                      <div className="flex justify-between gap-2 pt-3 receipt-divider">
                        <span className="font-semibold text-ink">{t.recSmartFeeLabel}</span>
                        <span className="font-mono bn-mono font-bold bg-mint text-ink px-1.5 tabular-nums">
                          {t.recSmartFeeVal}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t-2 border-ink flex items-baseline justify-between gap-2">
                    <span className="text-xs uppercase tracking-wider font-semibold text-ink">
                      {t.recYouKeep}
                    </span>
                    <span className="font-mono bn-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">
                      {t.sheetTotalVal}
                    </span>
                  </div>
                </article>

                {/* Receipt B */}
                <article className="bg-paper border border-ink/45 p-6 sm:p-8 flex flex-col justify-between font-mono bn-mono">
                  <div>
                    <div className="flex items-start justify-between pb-4 border-b border-ink/45">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.18em] text-inkMuted">
                          {t.recBTag}
                        </p>
                        <h3 className="editorial-h3 font-condensed text-3xl font-extrabold uppercase text-ink mt-0.5">
                          {t.recMarketTitle}
                        </h3>
                      </div>
                      <span className="px-2.5 py-1 border border-stampRed text-stampRed text-xs font-semibold shrink-0">
                        {t.recBBadge}
                      </span>
                    </div>

                    <div className="py-5 space-y-3 text-xs sm:text-sm">
                      <div className="flex justify-between gap-2">
                        <span className="text-inkMuted">{t.recJobValue}</span>
                        <span className="font-mono bn-mono text-ink tabular-nums">{t.sheetTotalVal}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-inkMuted">{t.recBilingualMarket}</span>
                        <span className="text-inkMuted">{t.recNone}</span>
                      </div>
                      <div className="flex justify-between gap-2 pt-3 receipt-divider">
                        <span className="font-semibold text-stampRed">{t.recMarketFeeLabel}</span>
                        <span className="font-mono bn-mono font-bold text-stampRed tabular-nums">
                          {t.recMarketFeeVal}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t-2 border-ink/45 flex items-baseline justify-between gap-2">
                    <span className="text-xs uppercase tracking-wider font-semibold text-inkMuted">
                      {t.recYouKeep}
                    </span>
                    <span className="font-mono bn-mono text-2xl sm:text-3xl font-semibold text-inkMuted tabular-nums">
                      {t.recMarketNet}
                    </span>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: PDF PREVIEW */}
        <section id="contracts" className="border-b border-ink">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-16 lg:py-24 space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end pb-8 border-b rule-hairline">
              <div className="lg:col-span-7">
                <p className="font-mono bn-mono text-[11px] uppercase tracking-[0.16em] text-inkMuted mb-3">
                  {t.sec4Index}
                </p>
                <h2 className="editorial-h2 font-condensed text-4xl sm:text-5xl lg:text-6xl font-extrabold uppercase leading-[0.94] tracking-tight text-ink">
                  {t.sec4Title}
                </h2>
              </div>
              <div className="lg:col-span-5 lg:text-right">
                <button
                  type="button"
                  onClick={() => setPdfModalOpen(true)}
                  className="btn-editorial-outline px-5 py-2.5 font-mono bn-mono text-xs uppercase tracking-wider font-semibold cursor-pointer"
                >
                  {t.sec4PrintBtn}
                </button>
              </div>
            </div>

            <div className="max-w-2xl mx-auto space-y-4">
              <article className="bg-sheet border border-ink p-6 sm:p-10 lg:p-12 space-y-6">
                <div className="flex items-center justify-between gap-2 pb-4 border-b rule-hairline font-mono bn-mono text-[11px] uppercase tracking-widest text-inkMuted">
                  <span>{t.pdfPageHeader}</span>
                  <span className="font-mono bn-mono">{t.contractId}</span>
                </div>

                <div className="space-y-3">
                  <h3 className="editorial-h3 font-condensed text-3xl sm:text-[42px] font-extrabold uppercase text-ink leading-[1.05]">
                    {t.pdfDocTitle}
                  </h3>
                  <p className="text-sm sm:text-base text-inkMuted leading-relaxed">
                    {t.pdfDocIntro}
                  </p>
                </div>

                <div className="border-t border-b border-ink divide-y rule-hairline text-sm">
                  <div className="py-3 flex justify-between gap-2">
                    <span className="font-semibold text-ink">{t.pdfRow1}</span>
                    <span className="font-mono bn-mono tabular-nums text-ink">{t.ms1Amt}</span>
                  </div>
                  <div className="py-3 flex justify-between gap-2">
                    <span className="font-semibold text-ink">{t.pdfRow2}</span>
                    <span className="font-mono bn-mono tabular-nums text-ink">{t.ms2Amt}</span>
                  </div>
                  <div className="py-3 flex justify-between gap-2">
                    <span className="font-semibold text-ink">{t.pdfRow3}</span>
                    <span className="font-mono bn-mono tabular-nums text-ink">{t.ms3Amt}</span>
                  </div>
                  <div className="py-3 flex justify-between gap-2 bg-paper/70 px-2 font-bold text-ink">
                    <span>{t.pdfRowTotal}</span>
                    <span className="font-mono bn-mono tabular-nums">{t.sheetTotalVal}</span>
                  </div>
                </div>

                <div className="pt-4 flex flex-wrap items-end justify-between gap-2 font-mono bn-mono text-[11px] text-inkMuted">
                  <span>{t.pdfSignedLine}</span>
                  <span>{t.pdfPageNum}</span>
                </div>
              </article>

              <p className="text-center font-mono bn-mono text-xs text-inkMuted">
                {t.pdfBilingualNote}
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 5 (DARK INK): APPROVAL LEDGER + SAFETY LINK + CTA */}
        <section id="safety" className="bg-ink text-paper border-b border-ink">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-16 lg:py-24 space-y-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pb-8 border-b rule-dark-hairline">
              <div className="lg:col-span-8">
                <p className="font-mono bn-mono text-[11px] uppercase tracking-[0.16em] text-mint mb-3">
                  {t.sec5Index}
                </p>
                <h2 className="editorial-h2 font-condensed text-4xl sm:text-5xl lg:text-6xl font-extrabold uppercase leading-[0.94] tracking-tight text-paper">
                  {t.sec5Title}
                </h2>
              </div>
              <div className="lg:col-span-4 lg:text-right">
                <p className="font-mono bn-mono text-xs uppercase tracking-widest text-paper/60">
                  {t.sec5Meta}
                </p>
              </div>
            </div>

            <div className="border border-paper/25 font-mono bn-mono text-xs sm:text-sm">
              <div className="hidden md:grid grid-cols-12 px-6 py-3 border-b rule-dark-hairline text-[11px] uppercase tracking-widest text-paper/55">
                <div className="col-span-3">{t.ledgerColTime}</div>
                <div className="col-span-2">{t.ledgerColRef}</div>
                <div className="col-span-5">{t.ledgerColEvent}</div>
                <div className="col-span-2 text-right">{t.ledgerColStatus}</div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 px-5 sm:px-6 py-5 border-b rule-dark-hairline items-center">
                <div className="md:col-span-3 font-mono bn-mono text-paper/65 tabular-nums">
                  {t.ledgerTime1}
                </div>
                <div className="md:col-span-2 font-mono bn-mono text-paper font-semibold">{t.contractId}</div>
                <div className="md:col-span-5 text-paper/90">{t.ledgerRow1}</div>
                <div className="md:col-span-2 md:text-right">
                  <span className="inline-block px-2 py-0.5 border border-paper/40 text-paper text-[11px] uppercase">
                    {t.ledgerStatus1}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 px-5 sm:px-6 py-5 border-b rule-dark-hairline items-center">
                <div className="md:col-span-3 font-mono bn-mono text-paper/65 tabular-nums">
                  {t.ledgerTime2}
                </div>
                <div className="md:col-span-2 font-mono bn-mono text-paper font-semibold">{t.ms1Id}</div>
                <div className="md:col-span-5 text-paper/90">{t.ledgerRow2}</div>
                <div className="md:col-span-2 md:text-right">
                  <span className="inline-block px-2 py-0.5 bg-stampRed text-paper text-[11px] font-semibold uppercase">
                    {t.ledgerStatus2}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 px-5 sm:px-6 py-5 items-center">
                <div className="md:col-span-3 font-mono bn-mono text-paper/65 tabular-nums">
                  {t.ledgerTime3}
                </div>
                <div className="md:col-span-2 font-mono bn-mono text-paper font-semibold">{t.ms2Id}</div>
                <div className="md:col-span-5 text-paper/90">{t.ledgerRow3}</div>
                <div className="md:col-span-2 md:text-right">
                  <span className="inline-block px-2 py-0.5 bg-mint text-ink text-[11px] font-semibold uppercase">
                    {t.ledgerStatus3}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-t rule-dark-hairline">
              <div className="space-y-2">
                <p className="font-mono bn-mono text-xs uppercase tracking-widest text-paper/60">
                  {t.sec5CtaNote}
                </p>
                <p className="editorial-h3 font-condensed text-3xl sm:text-4xl font-bold uppercase text-paper">
                  {t.sec5CtaHeadline}
                </p>
                <Link
                  to="/safety"
                  className="inline-block font-mono bn-mono text-xs text-mint underline underline-offset-4 hover:text-paper"
                >
                  {t.sec5SafetyLink}
                </Link>
              </div>

              <Link
                to="/register"
                className="btn-dark-mint editorial-cta-lg text-center px-8 sm:px-10 py-5 font-condensed text-2xl sm:text-3xl font-extrabold uppercase tracking-wide shrink-0"
              >
                {t.ctaCreateContract}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer isLanding />
      <SamplePdfModal open={pdfModalOpen} onClose={() => setPdfModalOpen(false)} />
    </div>
  );
}
