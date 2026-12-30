import { useCallback, useEffect, useState } from 'react';
import { ApiClientError, api } from '../api/client';
import type { NotificationItem } from '../api/types';
import { useI18n } from '../i18n/I18nContext';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

export function NotificationsPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listNotifications();
      setItems(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? t.errCodes[err.code] || err.message : t.errCodes.UNKNOWN_ERROR);
    } finally {
      setLoading(false);
    }
  }, [t.errCodes]);

  useEffect(() => {
    document.title = `${t.navNotifications} — SmartChukti`;
    load();
  }, [load, t.navNotifications]);

  const handleMarkRead = async (id: string) => {
    try {
      const updated = await api.markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? updated : n)));
    } catch {
      // Keep current list on transient error
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-6">
        <div className="pb-5 border-b border-ink flex items-end justify-between gap-4">
          <h1 className="editorial-h2 font-condensed text-4xl sm:text-5xl font-extrabold uppercase text-ink">
            {t.navNotifications}
          </h1>
          <span className="px-2 py-0.5 bg-amber text-ink border border-ink/40 font-mono text-[10px] font-semibold">
            {t.demoBadge}
          </span>
        </div>

        {loading ? (
          <div className="bg-sheet border border-ink p-8 font-mono text-sm text-inkMuted">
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
                  <p className="font-mono text-[11px] text-inkMuted">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                {!n.readAt && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n.id)}
                    className="btn-editorial-outline px-3.5 py-1.5 text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    {t.notifMarkRead}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
