import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';

interface AdminLayoutProps {
  title: string;
  children: ReactNode;
}

export function AdminLayout({ title, children }: AdminLayoutProps) {
  const { lang, t, toggleLang } = useI18n();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [navOpen, setNavOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `block px-3 py-2 text-[13px] font-medium transition-colors ${
      isActive
        ? 'bg-paper text-crimson font-semibold border-l-4 border-ink'
        : 'text-paper/90 hover:bg-paper/15'
    }`;

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-paper text-ink">
      {/* Left Crimson Halkhata Spine Sidebar */}
      <aside className="bg-crimson text-paper w-full lg:w-[220px] shrink-0 flex flex-col justify-between border-b lg:border-b-0 lg:border-r-2 border-ink relative">
        <div>
          <div className="px-5 py-4 border-b border-paper/20 flex items-center justify-between lg:block">
            <Link to="/" className="block">
              <p className="font-condensed text-[26px] font-extrabold tracking-tight leading-none text-paper">
                {t.brandName}
              </p>
              <p className="font-mono bn-mono text-[10px] uppercase tracking-[0.14em] text-paper/75 mt-1">
                {t.roleAdmin} · {t.admSpineSubtitle}
              </p>
            </Link>
            <button
              type="button"
              onClick={() => setNavOpen((v) => !v)}
              className="lg:hidden font-mono bn-mono text-xs border border-paper/45 px-2.5 py-1 text-paper cursor-pointer"
            >
              {navOpen ? t.mobileMenuClose : t.mobileMenuBtn}
            </button>
          </div>

          <nav
            className={`${navOpen ? 'flex' : 'hidden'} lg:flex flex-col py-3 px-2 space-y-1`}
            aria-label={t.ariaAdminNav}
          >
            <NavLink to="/admin/overview" onClick={() => setNavOpen(false)} className={navClass}>
              {t.admNavOverview}
            </NavLink>
            <NavLink to="/admin/users" onClick={() => setNavOpen(false)} className={navClass}>
              {t.admNavUsers}
            </NavLink>
            <NavLink to="/admin/contracts" onClick={() => setNavOpen(false)} className={navClass}>
              {t.admNavContracts}
            </NavLink>
            <NavLink to="/notifications" onClick={() => setNavOpen(false)} className={navClass}>
              {t.navNotifications}
            </NavLink>
            <div className="pt-3 mt-3 border-t border-paper/20 lg:hidden">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 text-[13px] text-paper/90 hover:bg-paper/15 cursor-pointer"
              >
                {t.navLogout}
              </button>
            </div>
          </nav>
        </div>

        <div className="hidden lg:block px-4 py-4 border-t border-paper/20 space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-mint border border-ink shrink-0" />
            <span className="font-mono bn-mono text-[11px] text-paper/95 font-medium truncate">
              {user?.name || t.roleAdmin} · {t.admRbacLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full text-center border border-paper/50 py-1.5 font-mono bn-mono text-xs hover:bg-paper hover:text-crimson transition-colors cursor-pointer"
          >
            {t.navLogout}
          </button>
        </div>
      </aside>

      {/* Main Content Ledger Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="px-4 sm:px-6 lg:px-8 py-4 border-b border-ink bg-sheet flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-3 min-w-0">
            <h1 className="editorial-h2 font-condensed text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-ink truncate">
              {title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-2 py-1 bg-amber text-ink border border-ink/40 font-mono bn-mono text-[10px] font-semibold uppercase tracking-widest">
              {t.demoBadge}
            </span>
            <button
              type="button"
              onClick={toggleLang}
              className="font-mono bn-mono text-xs font-medium text-ink border border-ink/40 px-2 py-1 hover:border-ink cursor-pointer"
              aria-label={t.ariaToggleLang}
            >
              <span className={`px-1 ${lang === 'bn' ? 'bg-ink text-paper' : ''}`}>
                {t.langPillBn}
              </span>
              <span className="mx-0.5 text-ink/40">|</span>
              <span className={`px-1 ${lang === 'en' ? 'bg-ink text-paper' : ''}`}>
                {t.langPillEn}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-8">{children}</main>
      </div>
    </div>
  );
}
