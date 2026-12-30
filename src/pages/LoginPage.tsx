import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiClientError, DEMO_MODE, USE_MOCK } from '../api/client';
import type { UserRole } from '../api/types';
import { getHomePathForRole, useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { formatApiError, localizeFieldError } from '../utils/errors';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

export function LoginPage() {
  const { t } = useI18n();
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState<UserRole | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  useEffect(() => {
    document.title = t.authLoginPageTitle;
  }, [t.authLoginPageTitle]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFields({});
    setSubmitting(true);
    try {
      const user = await login({ email, password });
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (err) {
      setError(formatApiError(err, t));
      if (err instanceof ApiClientError && err.fields) {
        setFields(err.fields);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (role: UserRole) => {
    if (!USE_MOCK) return;
    setError(null);
    setFields({});
    setDemoLoading(role);
    try {
      const { DEMO_ACCOUNTS } = await import('../api/mockData');
      const account = DEMO_ACCOUNTS.find((a) => a.user.role === role);
      if (!account) return;
      const user = await login({ email: account.user.email, password: account.password });
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (err) {
      setError(formatApiError(err, t));
      if (err instanceof ApiClientError && err.fields) {
        setFields(err.fields);
      }
    } finally {
      setDemoLoading(null);
    }
  };

  const isBusy = submitting || demoLoading !== null;

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Login Form */}
          <section className="lg:col-span-6 bg-sheet border border-ink p-6 sm:p-10 space-y-6">
            <div className="space-y-2 pb-5 border-b rule-hairline">
              <p className="font-mono bn-mono text-[11px] uppercase tracking-[0.16em] text-inkMuted">
                {t.authLoginTag}
              </p>
              <h1 className="editorial-h2 font-condensed text-4xl sm:text-5xl font-extrabold uppercase text-ink">
                {t.authLoginTitle}
              </h1>
              <p className="text-sm text-inkMuted leading-relaxed">{t.authLoginSubtitle}</p>
            </div>

            {error && (
              <div
                role="alert"
                className="border-2 border-stampRed bg-paper px-4 py-3 text-sm font-medium text-stampRed"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="block font-mono bn-mono text-xs uppercase tracking-wider font-semibold text-ink"
                >
                  {t.authEmailLabel}
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.authEmailPlaceholder}
                  className="w-full bg-paper border border-ink px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-ink"
                />
                {fields.email && (
                  <p className="text-xs text-stampRed">{localizeFieldError(fields.email, t)}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block font-mono bn-mono text-xs uppercase tracking-wider font-semibold text-ink"
                >
                  {t.authPasswordLabel}
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.authPasswordPlaceholder}
                  className="w-full bg-paper border border-ink px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-ink"
                />
                {fields.password && (
                  <p className="text-xs text-stampRed">{localizeFieldError(fields.password, t)}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full btn-editorial-mint py-3 text-sm font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? t.authLoginSubmitting : t.authLoginSubmit}
              </button>
            </form>

            <div className="pt-4 border-t rule-hairline flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-inkMuted">{t.authNoAccount}</span>
              <Link
                to="/register"
                className="font-semibold text-ink underline underline-offset-4 hover:bg-mint px-1"
              >
                {t.authCreateAccountLink}
              </Link>
            </div>
          </section>

          {/* One-Click Demo Login Panel */}
          {DEMO_MODE && USE_MOCK ? (
            <section className="lg:col-span-6 bg-ink text-paper border border-ink p-6 sm:p-10 space-y-6">
              <div className="space-y-3 pb-5 border-b rule-dark-hairline">
                <span className="inline-block px-2 py-0.5 bg-amber text-ink font-mono bn-mono text-[10px] font-semibold uppercase tracking-widest">
                  {t.authDemoBadge}
                </span>
                <h2 className="editorial-h2 font-condensed text-3xl sm:text-4xl font-extrabold uppercase text-paper">
                  {t.authDemoTitle}
                </h2>
                <p className="text-sm text-paper/75 leading-relaxed">{t.authDemoSubtitle}</p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleDemoLogin('FREELANCER')}
                  className="w-full text-left border border-paper/35 p-4 hover:border-mint hover:bg-paper/5 transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:opacity-60"
                >
                  <div>
                    <p className="text-sm font-semibold text-paper">
                      {demoLoading === 'FREELANCER'
                        ? t.authLoginSubmitting
                        : t.authDemoFreelancerBtn}
                    </p>
                    <p className="font-mono bn-mono text-xs text-paper/65 mt-0.5">
                      {t.authDemoFreelancerMeta}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 bg-mint text-ink font-mono bn-mono text-[11px] font-semibold shrink-0">
                    {t.roleFreelancer}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleDemoLogin('CLIENT')}
                  className="w-full text-left border border-paper/35 p-4 hover:border-mint hover:bg-paper/5 transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:opacity-60"
                >
                  <div>
                    <p className="text-sm font-semibold text-paper">
                      {demoLoading === 'CLIENT' ? t.authLoginSubmitting : t.authDemoClientBtn}
                    </p>
                    <p className="font-mono bn-mono text-xs text-paper/65 mt-0.5">
                      {t.authDemoClientMeta}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 bg-paper text-ink font-mono bn-mono text-[11px] font-semibold shrink-0">
                    {t.roleClient}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleDemoLogin('ADMIN')}
                  className="w-full text-left border border-paper/35 p-4 hover:border-crimson hover:bg-paper/5 transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:opacity-60"
                >
                  <div>
                    <p className="text-sm font-semibold text-paper">
                      {demoLoading === 'ADMIN' ? t.authLoginSubmitting : t.authDemoAdminBtn}
                    </p>
                    <p className="font-mono bn-mono text-xs text-paper/65 mt-0.5">
                      {t.authDemoAdminMeta}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 bg-crimson text-paper font-mono bn-mono text-[11px] font-semibold shrink-0">
                    {t.roleAdmin}
                  </span>
                </button>
              </div>

              <p className="pt-3 border-t rule-dark-hairline font-mono bn-mono text-[11px] text-paper/60">
                {t.authMockModeNote}
              </p>
            </section>
          ) : DEMO_MODE ? (
            <section className="lg:col-span-6 bg-sheet border border-ink p-6 sm:p-10 space-y-4">
              <span className="inline-block px-2 py-0.5 bg-amber text-ink font-mono bn-mono text-[10px] font-semibold uppercase tracking-widest border border-ink/40">
                {t.authDemoBadge}
              </span>
              <p className="text-sm text-inkMuted leading-relaxed">{t.authLiveDemoNote}</p>
            </section>
          ) : null}
        </div>
      </main>

      <Footer />
    </div>
  );
}
