import type { ReactNode } from 'react';
import { Link, Navigate } from 'react-router-dom';
import type { UserRole } from '../api/types';
import { getHomePathForRole, useAuth } from './AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { isAuthenticated, user } = useAuth();
  const { t } = useI18n();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen bg-paper text-ink flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-16">
          <div className="max-w-lg bg-sheet border-2 border-stampRed p-8 space-y-4">
            <p className="font-mono bn-mono text-xs font-semibold uppercase tracking-widest text-stampRed">
              403 · {t.errForbiddenTitle}
            </p>
            <h1 className="editorial-h2 font-condensed text-4xl font-extrabold uppercase text-ink">
              {t.errForbiddenTitle}
            </h1>
            <p className="text-sm text-inkMuted leading-relaxed">{t.errForbiddenBody}</p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to={getHomePathForRole(user.role)}
                className="btn-editorial-mint px-5 py-2.5 text-sm font-semibold"
              >
                {t.goToDashboard}
              </Link>
              <Link to="/" className="btn-editorial-outline px-5 py-2.5 text-sm font-semibold">
                {t.placeholderBack}
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return <>{children}</>;
}
