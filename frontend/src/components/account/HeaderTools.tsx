import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Bell, LogOut, Settings, Trophy, User as UserIcon } from "lucide-react";

import { useAlerts } from "@/lib/alerts";
import { initials, useAuth } from "@/lib/auth";
import { ThemeToggle } from "@/lib/theme";
import { cn } from "@/lib/utils";

function useClickOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) =>
      ref.current && !ref.current.contains(e.target as Node) && close();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
  return ref;
}

/** Bell with unread pollution / heat alerts. */
export function AlertBell() {
  const { user } = useAuth();
  const { unread, history, loadHistory, markRead, latest } = useAlerts();
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(open, () => setOpen(false));
  if (!user) return null;

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      await loadHistory();
      if (unread > 0) await markRead();
    }
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => void toggle()}
        aria-label={`Alerts${unread ? ` (${unread} new)` : ""}`}
        className="relative grid size-9 place-items-center rounded-full border border-border text-muted-foreground transition hover:bg-secondary hover:text-foreground"
      >
        <Bell className="size-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(340px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-card text-left text-foreground shadow-2xl">
          <div className="border-b border-border px-4 py-3">
            <p className="text-sm font-bold">Pollution & heat alerts</p>
            <p className="text-xs text-muted-foreground">
              {user.home ? `Home: ${user.home.label}` : "Set your home location to get alerts."}
            </p>
            {latest?.aqi && (
              <p className="mt-1 text-xs">
                Now: AQI <strong>{latest.aqi.value}</strong> ({latest.aqi.category})
                {latest.feels_like_c != null &&
                  ` · feels like ${Math.round(latest.feels_like_c)}°C`}
              </p>
            )}
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {history.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-muted-foreground">
                No alerts yet – all clear. 🌿
              </li>
            )}
            {history.map((a) => (
              <li key={a.id} className="flex gap-3 border-b border-border px-4 py-3 last:border-0">
                <AlertTriangle
                  className={cn(
                    "mt-0.5 size-4 shrink-0",
                    a.level === "danger" ? "text-red-600" : "text-amber-500",
                  )}
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-snug">{a.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{a.message}</p>
                  <p className="mt-1 text-[10px] text-muted-foreground">{a.day}</p>
                </div>
              </li>
            ))}
          </ul>
          <a
            href="/account#alerts"
            className="block bg-secondary/60 px-4 py-2.5 text-center text-xs font-semibold text-primary"
          >
            Alert settings
          </a>
        </div>
      )}
    </div>
  );
}

/** "Sign in" button, or the user's avatar with a small menu. */
export function AccountButton({ compact = false }: { compact?: boolean }) {
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(open, () => setOpen(false));

  if (loading) return <span className="size-9" />;
  if (!user) {
    return (
      <a
        href="/account"
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-700 px-3.5 text-sm font-semibold text-white hover:bg-emerald-800"
      >
        <UserIcon className="size-4" />
        {!compact && "Sign in"}
      </a>
    );
  }
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Account menu"
        className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 text-xs font-bold text-white shadow"
      >
        {initials(user.name)}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-border bg-card text-left text-foreground shadow-2xl">
          <div className="border-b border-border px-4 py-3">
            <p className="truncate text-sm font-bold">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
          <MenuLink href="/account" icon={<UserIcon className="size-4" />} label="My profile" />
          <MenuLink
            href="/challenges"
            icon={<Trophy className="size-4" />}
            label="Eco challenges"
          />
          <MenuLink
            href="/account#alerts"
            icon={<Settings className="size-4" />}
            label="Alert settings"
          />
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              void logout();
            }}
            className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-secondary"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function MenuLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <a href={href} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-secondary">
      {icon} {label}
    </a>
  );
}

/** Theme toggle + alerts bell + account – used in every header. */
export function HeaderTools({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <ThemeToggle />
      <AlertBell />
      <AccountButton compact={compact} />
    </div>
  );
}
