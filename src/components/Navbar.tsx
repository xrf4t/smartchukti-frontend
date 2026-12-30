import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';
import { getHomePathForRole, useAuth } from '../auth/AuthContext';

interface NavbarProps {
  isLanding?: boolean;
}

export function Navbar({ isLanding = false }: NavbarProps) {
  const { lang, t, toggleLang } = useI18n();
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const workflowHref = isLanding ? '#workflow' : '/#workflow';
  const contractsHref = isLanding ? '#contracts' : '/#contracts';
  const compareHref = isLanding ? '#compare' : '/#compare';

  return (
    <header className="sticky top-0 z-40 w-full bg-paper border-b border-ink">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 grid grid-cols-12 items-center gap-2">
        {/* Left: Brand */}
        <div className="col-span-5 lg:col-span-2 flex items-center gap-3 min-w-0">
          <Link
            to="/"
            className="font-condensed text-2xl font-extrabold tracking-tight text-ink focus-visible:outline-none focus-visible:underline truncate"
          >
            {t.brandName}
          </Link>
          <span className="hidden 2xl:inline-block font-mono bn-mono text-[10px] uppercase tracking-widest text-inkMuted border-l border-ink/25 pl-3 whitespace-nowrap">
            {t.navLocation}
          </span>
        </div>

        {/* Center: Nav Links */}
        <nav
          className="hidden lg:flex lg:col-span-6 items-center justify-center gap-4 xl:gap-6 text-sm font-medium text-ink"
          aria-label={t.ariaPrimaryNav}
        >
          <a href={workflowHref} className="hover:underline underline-offset-4 whitespace-nowrap">
            {t.navWorkflow}
          </a>
          <a href={contractsHref} className="hover:underline underline-offset-4 whitespace-nowrap">
            {t.navContracts}
          </a>
          <a href={compareHref} className="hover:underline underline-offset-4 whitespace-nowrap">
            {t.navCompare}
          </a>
          <Link to="/safety" className="hover:underline underline-offset-4 whitespace-nowrap">
            {t.navSafety}
          </Link>
          <Link
            to="/verify/sc-2026-101-verify"
            className="hover:underline underline-offset-4 whitespace-nowrap"
          >
            {t.navVerify}
          </Link>
        </nav>

        {/* Right: Language Toggle, Login, Start Free, Mobile Menu */}
        <div className="col-span-7 lg:col-span-4 flex items-center justify-end gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleLang}
            className="font-mono bn-mono text-xs font-medium tracking-wider text-ink border border-ink/30 px-2 py-1.5 hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer whitespace-nowrap"
            aria-label={t.ariaToggleLang}
          >
            <span className={`px-1 ${lang === 'bn' ? 'bg-ink text-paper' : ''}`}>
              {t.langPillBn}
            </span>
            <span className="text-ink/35 mx-0.5">|</span>
            <span className={`px-1 ${lang === 'en' ? 'bg-ink text-paper' : ''}`}>
              {t.langPillEn}
            </span>
          </button>

          {isAuthenticated && user ? (
            <>
              <Link
                to="/notifications"
                className="hidden sm:inline-block text-sm font-medium text-ink hover:underline underline-offset-4 whitespace-nowrap"
              >
                {t.navNotifications}
              </Link>
              <Link
                to={getHomePathForRole(user.role)}
                className="hidden sm:inline-block text-sm font-medium text-ink hover:underline underline-offset-4 whitespace-nowrap"
              >
                {t.navDashboard}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="hidden sm:inline-block btn-editorial-outline px-3.5 py-1.5 text-xs sm:text-sm font-semibold tracking-tight whitespace-nowrap cursor-pointer"
              >
                {t.navLogout}
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden sm:inline-block text-sm font-medium text-ink hover:underline underline-offset-4 whitespace-nowrap"
              >
                {t.navLogin}
              </Link>

              <Link
                to="/register"
                className="hidden sm:inline-block btn-editorial-mint px-4 py-1.5 text-xs sm:text-sm font-semibold tracking-tight whitespace-nowrap"
              >
                {t.navStartFree}
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden font-mono bn-mono text-xs font-semibold text-ink border border-ink px-2.5 py-1.5 hover:bg-ink hover:text-paper cursor-pointer"
            aria-controls="mobileMenu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? t.mobileMenuClose : t.mobileMenuBtn}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div id="mobileMenu" className="lg:hidden bg-sheet border-t border-ink px-4 sm:px-6 py-5 space-y-4">
          <nav className="flex flex-col divide-y rule-hairline text-sm font-medium text-ink">
            <a href={workflowHref} onClick={() => setMobileOpen(false)} className="py-2.5">
              {t.navWorkflow}
            </a>
            <a href={contractsHref} onClick={() => setMobileOpen(false)} className="py-2.5">
              {t.navContracts}
            </a>
            <a href={compareHref} onClick={() => setMobileOpen(false)} className="py-2.5">
              {t.navCompare}
            </a>
            <Link to="/safety" onClick={() => setMobileOpen(false)} className="py-2.5">
              {t.navSafety}
            </Link>
            <Link to="/verify/sc-2026-101-verify" onClick={() => setMobileOpen(false)} className="py-2.5">
              {t.navVerify}
            </Link>
            {isAuthenticated && (
              <Link to="/notifications" onClick={() => setMobileOpen(false)} className="py-2.5">
                {t.navNotifications}
              </Link>
            )}
          </nav>
          <div className="pt-2 flex items-center gap-3">
            {isAuthenticated && user ? (
              <>
                <Link
                  to={getHomePathForRole(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center btn-editorial-mint py-2.5 text-sm font-semibold"
                >
                  {t.navDashboard}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex-1 text-center btn-editorial-outline py-2.5 text-sm font-semibold cursor-pointer"
                >
                  {t.navLogout}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center btn-editorial-outline py-2.5 text-sm font-semibold"
                >
                  {t.navLogin}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center btn-editorial-mint py-2.5 text-sm font-semibold"
                >
                  {t.navStartFree}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
