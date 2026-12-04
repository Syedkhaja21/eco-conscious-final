import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle, X } from "lucide-react";

import { checkAlerts, getAlerts, markAlertsRead, type AlertCheck, type UserAlert } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const CHECK_EVERY_MS = 30 * 60 * 1000;

type AlertsState = {
  unread: number;
  latest: AlertCheck | null;
  history: UserAlert[];
  loadHistory: () => Promise<void>;
  markRead: () => Promise<void>;
  checkNow: () => Promise<void>;
  notificationsAllowed: boolean;
  enableNotifications: () => Promise<boolean>;
};

const AlertsContext = createContext<AlertsState | null>(null);

/**
 * Checks pollution / heat alerts for the signed-in user's home location when
 * the site opens and every 30 minutes, shows a toast and a browser
 * notification for new alerts, and feeds the bell icon.
 */
export function AlertsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);
  const [latest, setLatest] = useState<AlertCheck | null>(null);
  const [history, setHistory] = useState<UserAlert[]>([]);
  const [toasts, setToasts] = useState<UserAlert[]>([]);
  const [notificationsAllowed, setNotificationsAllowed] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setNotificationsAllowed(
      typeof Notification !== "undefined" && Notification.permission === "granted",
    );
  }, []);

  const checkNow = useCallback(async () => {
    if (!user?.home) return;
    try {
      const result = await checkAlerts();
      setLatest(result);
      setUnread(result.unread);
      if (result.new.length) {
        setToasts((t) => [...result.new, ...t].slice(0, 3));
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          for (const a of result.new) {
            try {
              new Notification(a.title, {
                body: a.message,
                icon: "/icon-192.png",
                tag: `eco-${a.kind}-${a.day}`,
              });
            } catch {
              /* some browsers only allow notifications from a service worker */
            }
          }
        }
      }
    } catch {
      /* backend offline – try again later */
    }
  }, [user?.home]);

  useEffect(() => {
    window.clearInterval(timer.current);
    if (!user) {
      setUnread(0);
      setLatest(null);
      setHistory([]);
      return;
    }
    getAlerts()
      .then((r) => setUnread(r.unread))
      .catch(() => undefined);
    void checkNow();
    timer.current = window.setInterval(() => void checkNow(), CHECK_EVERY_MS);
    return () => window.clearInterval(timer.current);
  }, [user, checkNow]);

  const value = useMemo<AlertsState>(
    () => ({
      unread,
      latest,
      history,
      checkNow,
      notificationsAllowed,
      loadHistory: async () => {
        const r = await getAlerts();
        setHistory(r.alerts);
        setUnread(r.unread);
      },
      markRead: async () => {
        await markAlertsRead();
        setUnread(0);
        setHistory((h) => h.map((a) => ({ ...a, is_read: true })));
      },
      enableNotifications: async () => {
        if (typeof Notification === "undefined") return false;
        const permission = await Notification.requestPermission();
        const ok = permission === "granted";
        setNotificationsAllowed(ok);
        return ok;
      },
    }),
    [unread, latest, history, checkNow, notificationsAllowed],
  );

  return (
    <AlertsContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div className="fixed left-5 top-20 z-[80] flex w-[min(360px,calc(100vw-2.5rem))] flex-col gap-2">
          {toasts.map((a) => (
            <div
              key={a.id}
              role="alert"
              className={`flex gap-3 rounded-2xl border p-3.5 shadow-xl backdrop-blur ${
                a.level === "danger"
                  ? "border-red-200 bg-red-50/95 text-red-900 dark:border-red-900 dark:bg-red-950/90 dark:text-red-100"
                  : "border-amber-200 bg-amber-50/95 text-amber-900 dark:border-amber-900 dark:bg-amber-950/90 dark:text-amber-100"
              }`}
            >
              <AlertTriangle className="mt-0.5 size-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">{a.title}</p>
                <p className="mt-0.5 text-xs">{a.message}</p>
                <a href="/report" className="mt-1 inline-block text-xs font-semibold underline">
                  Open my Eco Report
                </a>
              </div>
              <button
                type="button"
                aria-label="Dismiss alert"
                onClick={() => setToasts((t) => t.filter((x) => x.id !== a.id))}
                className="h-fit rounded-full p-1 hover:bg-black/5"
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </AlertsContext.Provider>
  );
}

export function useAlerts(): AlertsState {
  const ctx = useContext(AlertsContext);
  if (!ctx) throw new Error("useAlerts must be used inside <AlertsProvider>");
  return ctx;
}

