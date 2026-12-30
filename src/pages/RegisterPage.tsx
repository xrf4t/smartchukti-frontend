import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiClientError, USE_MOCK } from '../api/client';
import { getHomePathForRole, useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { formatApiError, localizeFieldError } from '../utils/errors';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

export function RegisterPage() {
  const { t } = useI18n();
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [dob, setDob] = useState('');
  // Public registration strictly permits FREELANCER or CLIENT (never ADMIN)
  const [role, setRole] = useState<'FREELANCER' | 'CLIENT'>('FREELANCER');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  useEffect(() => {
    document.title = t.authRegisterPageTitle;
  }, [t.authRegisterPageTitle]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFields({});
    setSubmitting(true);
    try {
      const user = await register({
        name,
        email,
        mobile,
        password,
        role,
        dob: dob || undefined,
      });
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

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-16">
        <section className="max-w-xl mx-auto bg-sheet border border-ink p-6 sm:p-10 space-y-6">
          <div className="space-y-2 pb-5 border-b rule-hairline">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono bn-mono text-[11px] uppercase tracking-[0.16em] text-inkMuted">
                {t.authRegisterTag}
              </p>
              <span className="px-1.5 py-0.5 bg-amber text-ink border border-ink/40 font-mono bn-mono text-[10px] font-semibold">
                {t.demoBadge}
              </span>
            </div>
            <h1 className="editorial-h2 font-condensed text-4xl sm:text-5xl font-extrabold uppercase text-ink">
              {t.authRegisterTitle}
            </h1>
            <p className="text-sm text-inkMuted leading-relaxed">{t.authRegisterSubtitle}</p>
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
            {/* Role Selector (FREELANCER / CLIENT only) */}
            <div className="space-y-2">
              <span className="block font-mono bn-mono text-xs uppercase tracking-wider font-semibold text-ink">
                {t.authRoleLabel}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('FREELANCER')}
                  className={`text-left border p-3.5 cursor-pointer transition-colors ${
                    role === 'FREELANCER'
                      ? 'border-ink bg-mint text-ink'
                      : 'border-ink/40 bg-paper text-ink hover:border-ink'
                  }`}
                >
                  <p className="text-sm font-semibold">{t.roleFreelancer}</p>
                  <p className="text-xs opacity-80 mt-0.5">{t.authRoleFreelancerHint}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('CLIENT')}
                  className={`text-left border p-3.5 cursor-pointer transition-colors ${
                    role === 'CLIENT'
                      ? 'border-ink bg-mint text-ink'
                      : 'border-ink/40 bg-paper text-ink hover:border-ink'
                  }`}
                >
                  <p className="text-sm font-semibold">{t.roleClient}</p>
                  <p className="text-xs opacity-80 mt-0.5">{t.authRoleClientHint}</p>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-name"
                className="block font-mono bn-mono text-xs uppercase tracking-wider font-semibold text-ink"
              >
                {t.authNameLabel}
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.authNamePlaceholder}
                className="w-full bg-paper border border-ink px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-ink"
              />
              {fields.name && (
                <p className="text-xs text-stampRed">{localizeFieldError(fields.name, t)}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="reg-email"
                  className="block font-mono bn-mono text-xs uppercase tracking-wider font-semibold text-ink"
                >
                  {t.authEmailLabel}
                </label>
                <input
                  id="reg-email"
                  type="email"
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
                  htmlFor="reg-mobile"
                  className="block font-mono bn-mono text-xs uppercase tracking-wider font-semibold text-ink"
                >
                  {t.authMobileLabel}
                </label>
                <input
                  id="reg-mobile"
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder={t.authMobilePlaceholder}
                  className="w-full bg-paper border border-ink px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-ink"
                />
                {fields.mobile && (
                  <p className="text-xs text-stampRed">{localizeFieldError(fields.mobile, t)}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="reg-password"
                  className="block font-mono bn-mono text-xs uppercase tracking-wider font-semibold text-ink"
                >
                  {t.authPasswordLabel}
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.authRegisterPasswordHint}
                  className="w-full bg-paper border border-ink px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-ink"
                />
                {fields.password && (
                  <p className="text-xs text-stampRed">{localizeFieldError(fields.password, t)}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="reg-dob"
                  className="block font-mono bn-mono text-xs uppercase tracking-wider font-semibold text-ink"
                >
                  {t.authDobLabel}
                </label>
                <input
                  id="reg-dob"
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full bg-paper border border-ink px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-ink"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full btn-editorial-mint py-3 text-sm font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? t.authRegisterSubmitting : t.authRegisterSubmit}
            </button>
          </form>

          {USE_MOCK && (
            <p className="font-mono bn-mono text-[11px] text-inkMuted">{t.authMockModeNote}</p>
          )}

          <div className="pt-4 border-t rule-hairline flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-inkMuted">{t.authHaveAccount}</span>
            <Link
              to="/login"
              className="font-semibold text-ink underline underline-offset-4 hover:bg-mint px-1"
            >
              {t.authLoginLink}
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
