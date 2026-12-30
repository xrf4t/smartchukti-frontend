import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { NotificationItem } from '../api/types';
import { getHomePathForRole, useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { formatDhakaDateTime } from '../utils/date';
import { formatApiError } from '../utils/errors';
import { AdminLayout } from '../components/AdminLayout';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

export function NotificationsPage() {
  const { user } = useAuth();
  const { lang, t } = useI18n();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [rawError, setRawError] = useState<unknown | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [markingIds, setMarkingIds] = useState<Record<string, boolean>>({});
  const error = rawError !== null ? formatApiError(rawError, t) : null;

  const isAdmin = user?.role === 'ADMIN';

  const load = useCallback(async () => {
    setLoading(true);
    setRawError(null);
    try {
      const data = await api.listNotifications();
      setItems(data);
    } catch (err) {
      setRawError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = `${t.navNotifications} — SmartChukti`;
  }, [t.navNotifications]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkRead = async (id: string) => {
    if (markingIds[id]) return;
    setActionError(null);
    setMarkingIds((prev) => ({ ...prev, [id]: true }));
    try {
      const updated = await api.markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? updated : n)));
    } catch (err) {
      setActionError(`${t.notifMarkReadError} ${formatApiError(err, t)}`);
    } finally {
      setMarkingIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const content = (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {user && (
          <Link
            to={getHomePathForRole(user.role)}
            className="btn-editorial-outline px-4 py-2 text-xs font-semibold"
          >
            ← {t.goToDashboard}
          </Link>
        )}
        {!isAdmin && (
          <span className="px-2 py-0.5 bg-amber text-ink border border-ink/40 font-mono bn-mono text-[10px] font-semibold">
            {t.demoBadge}
          </span>
        )}
      </div>

      {!isAdmin && (
        <div className="pb-5 border-b border-ink flex items-end justify-between gap-4">
          <h1 className="editorial-h2 font-condensed text-4xl sm:text-5xl font-extrabold uppercase text-ink">
            {t.navNotifications}
          </h1>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="border-2 border-stampRed bg-sheet px-4 py-3 text-sm font-medium text-stampRed"
        >
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="bg-sheet border border-ink p-8 font-mono bn-mono text-sm text-inkMuted">
          {t.stateLoading}
        </div>
      ) : error ? (
        <div className="bg-sheet border-2 border-stampRed p-6 space-y-3">
          <p className="text-sm text-stampRed">{error}</p>
          <button
            type="button"
            onClick={load}
            className="btn-editorial-outline px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            {t.stateRetry}
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-sheet border border-ink p-10 text-center text-sm text-inkMuted">
          {t.notifEmpty}
        </div>
      ) : (
        <div className="bg-sheet border border-ink divide-y rule-hairline">
          {items.map((n) => (
            <div
              key={n.id}
              className={`p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                n.readAt ? 'opacity-70' : 'bg-paper/40'
              }`}
            >
              <div className="space-y-1">
                <p className="text-sm font-medium text-ink">{n.message}</p>
                <p className="font-mono bn-mono text-[11px] text-inkMuted tabular-nums">
                  {formatDhakaDateTime(n.createdAt, lang)}
                </p>
              </div>
              {!n.readAt && (
                <button
                  type="button"
                  disabled={Boolean(markingIds[n.id])}
                  onClick={() => handleMarkRead(n.id)}
                  className="btn-editorial-outline px-3.5 py-1.5 text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {markingIds[n.id] ? t.stateLoading : t.notifMarkRead}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  if (isAdmin) {
    return <AdminLayout title={t.navNotifications}>{content}</AdminLayout>;
  }

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
        {content}
      </main>
      <Footer />
    </div>
  );
}
