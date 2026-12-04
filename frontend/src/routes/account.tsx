import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import {
  Bell,
  BellRing,
  CloudSun,
  Droplets,
  Flame,
  Leaf,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Recycle,
  ShieldCheck,
  Trash2,
  Trophy,
  User as UserIcon,
} from "lucide-react";

import { SiteFooter, SiteHeader } from "@/components/layout/SiteHeader";
import { LocationSearch } from "@/components/location/LocationSearch";
import { iconFor } from "@/components/account/icons";
import { deleteAccount, getStats, setToken, type UserStats } from "@/lib/api";
import { useAlerts } from "@/lib/alerts";
import { initials, useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "My account | Eco Conscious" },
      { name: "description", content: "Your eco challenges, points, badges and pollution alerts." },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { user, loading } = useAuth();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader active="/account" />
      <main className="mx-auto max-w-6xl px-5 py-10">
        {loading ? (
          <div className="grid place-items-center py-24">
            <Loader2 className="size-8 animate-spin text-emerald-600 dark:text-emerald-400" />
          </div>
        ) : user ? (
          <Dashboard />
        ) : (
          <SignIn />
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Signed out                                                          */
/* ------------------------------------------------------------------ */

function SignIn() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "signup") await register(name, email, password);
      else await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const perks = [
    {
      icon: <Trophy className="size-5" />,
      title: "Eco challenges",
      text: "Daily green actions earn points, levels and badges.",
    },
    {
      icon: <BellRing className="size-5" />,
      title: "Pollution alerts",
      text: "Get warned when the air or heat at home turns bad.",
    },
    {
      icon: <Flame className="size-5" />,
      title: "Streaks & leaderboard",
      text: "Keep your streak alive and climb the leaderboard.",
    },
    {
      icon: <Droplets className="size-5" />,
      title: "Your impact",
      text: "See the water, CO₂ and plastic your actions save.",
    },
  ];

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_1fr]">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">
          Join Eco Conscious
        </p>
        <h1 className="mt-2 font-display text-4xl font-extrabold leading-tight">
          Turn small actions into{" "}
          <span className="text-emerald-600 dark:text-emerald-400">real impact.</span>
        </h1>
        <p className="mt-3 max-w-lg text-muted-foreground">
          Create a free account to track your eco challenges and get alerts for your neighbourhood.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {perks.map((p) => (
            <div key={p.title} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                {p.icon}
              </span>
              <h2 className="mt-3 font-bold text-lg">{p.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{p.text}</p>
            </div>
          ))}
        </div>
      </div>

      <form
        onSubmit={submit}
        className="rounded-3xl border border-border bg-card p-6 shadow-lg md:p-8"
      >
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1 text-sm font-semibold">
          {(["signup", "signin"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError("");
              }}
              className={cn(
                "rounded-lg py-2",
                mode === m ? "bg-card shadow" : "text-muted-foreground",
              )}
            >
              {m === "signup" ? "Create account" : "Sign in"}
            </button>
          ))}
        </div>
        {mode === "signup" && (
          <Field icon={<UserIcon className="size-4" />} label="Your name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={80}
              autoComplete="name"
              placeholder="e.g. Aammat Ul Fatima"
            />
          </Field>
        )}
        <Field icon={<Mail className="size-4" />} label="Email">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="you@example.com"
          />
        </Field>
        <Field icon={<Lock className="size-4" />} label="Password">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={mode === "signup" ? 8 : 1}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
          />
        </Field>
        {error && (
          <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          {mode === "signup" ? "Create my account" : "Sign in"}
        </button>
        <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          Your password is stored securely hashed on your own Eco Conscious server. Leaderboards
          only show your first name and initial.
        </p>
      </form>
    </div>
  );
}

function Field({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactElement;
}) {
  return (
    <label className="mt-4 block text-sm font-semibold">
      {label}
      <span className="mt-1.5 flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2.5 focus-within:border-emerald-500 [&>input]:w-full [&>input]:bg-transparent [&>input]:text-sm [&>input]:font-normal [&>input]:outline-none">
        <span className="text-muted-foreground">{icon}</span>
        {children}
      </span>
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Signed in                                                           */
/* ------------------------------------------------------------------ */

function Dashboard() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<UserStats | null>(null);

  useEffect(() => {
    getStats()
      .then(setStats)
      .catch(() => setStats(null));
  }, []);

  if (!user) return null;
  const level = stats?.level;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-800 p-6 text-white shadow-lg md:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-5">
          <span className="grid size-20 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 text-2xl font-extrabold shadow-lg">
            {initials(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">
              {level?.name ?? "Seedling"}
            </p>
            <h1 className="font-display text-3xl font-extrabold text-white">{user.name}</h1>
            {level && (
              <div className="mt-3 max-w-md">
                <div className="h-2 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all"
                    style={{ width: `${level.progress_pct}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-emerald-100/80">
                  {level.next_name
                    ? `${(level.next_points ?? 0) - (stats?.points ?? 0)} points to ${level.next_name}`
                    : "Top level reached – Earth Guardian! 🌍"}
                </p>
              </div>
            )}
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <HeroStat value={stats?.points ?? 0} label="points" />
            <HeroStat value={`${stats?.streak ?? 0}🔥`} label="day streak" />
            <HeroStat value={stats?.rank ? `#${stats.rank}` : "–"} label="rank" />
          </div>
        </div>
        <div className="relative mt-6 flex flex-wrap gap-2">
          <a
            href="/challenges"
            className="rounded-full bg-emerald-400 px-4 py-2 text-sm font-bold text-emerald-950 hover:bg-emerald-300"
          >
            Do today's challenges
          </a>
          <a
            href="/report"
            className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold hover:bg-white/10"
          >
            My Eco Report
          </a>
        </div>
      </section>

      {stats && (
        <section className="grid gap-4 sm:grid-cols-4">
          <Impact
            icon={<Droplets className="size-5" />}
            value={`${stats.impact.water_l.toLocaleString()} L`}
            label="water saved"
            tone="sky"
          />
          <Impact
            icon={<CloudSun className="size-5" />}
            value={`${stats.impact.co2_kg} kg`}
            label="CO₂ avoided"
            tone="emerald"
          />
          <Impact
            icon={<Recycle className="size-5" />}
            value={`${stats.impact.plastic}`}
            label="plastic items avoided"
            tone="amber"
          />
          <Impact
            icon={<Leaf className="size-5" />}
            value={`${stats.completed}`}
            label="actions completed"
            tone="lime"
          />
          <p className="text-[11px] text-muted-foreground sm:col-span-4">
            Impact figures are rough, conservative estimates.
          </p>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        {stats && (
          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="font-bold text-lg">Last 30 days</h2>
            <div className="mt-3 h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.history}>
                  <XAxis
                    dataKey="date"
                    tickFormatter={(d: string) => d.slice(8)}
                    tick={{ fontSize: 10 }}
                    interval={4}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(v: number) => [`${v} points`, ""]}
                    contentStyle={{ borderRadius: 12, fontSize: 12 }}
                  />
                  <Bar dataKey="points" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <h2 className="mt-5 font-bold text-lg">Badges</h2>
            <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {stats.badges.map((b) => {
                const Icon = iconFor(b.icon);
                return (
                  <li
                    key={b.id}
                    title={b.description}
                    className={cn(
                      "rounded-xl border p-3 text-center",
                      b.earned
                        ? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
                        : "border-border bg-secondary/40 text-muted-foreground opacity-60 grayscale",
                    )}
                  >
                    <Icon className="mx-auto size-6" />
                    <p className="mt-1 text-xs font-bold leading-tight">{b.title}</p>
                    <p className="mt-0.5 text-[10px] leading-tight">{b.description}</p>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <AlertSettings />
      </div>

      <AccountSettings onLogout={logout} />
    </div>
  );
}

function HeroStat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-2xl bg-white/10 px-4 py-3">
      <div className="text-2xl font-extrabold">{value}</div>
      <div className="text-[11px] text-emerald-100/80">{label}</div>
    </div>
  );
}

const IMPACT_TONES: Record<string, string> = {
  sky: "bg-sky-50 text-sky-800 dark:bg-sky-950 dark:text-sky-200",
  emerald: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  amber: "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  lime: "bg-lime-50 text-lime-800 dark:bg-lime-950 dark:text-lime-200",
};

function Impact({
  icon,
  value,
  label,
  tone,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  tone: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <span className={cn("grid size-9 place-items-center rounded-xl", IMPACT_TONES[tone])}>
        {icon}
      </span>
      <div className="mt-3 text-2xl font-extrabold">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

const THRESHOLDS = [
  { value: 101, label: "Moderate or worse (AQI 101+)" },
  { value: 201, label: "Poor or worse (AQI 201+)" },
  { value: 301, label: "Very Poor or worse (AQI 301+)" },
  { value: 401, label: "Severe only (AQI 401+)" },
] as const;

function AlertSettings() {
  const { user, update } = useAuth();
  const { latest, checkNow, notificationsAllowed, enableNotifications } = useAlerts();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  if (!user) return null;

  const save = async (body: Parameters<typeof update>[0], done = "Saved.") => {
    setSaving(true);
    setMessage("");
    try {
      const r = await update(body);
      setMessage(
        r.points_awarded ? `${done} +${r.points_awarded} points for setting up alerts! 🎉` : done,
      );
      await checkNow();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      id="alerts"
      className="scroll-mt-24 rounded-2xl border border-border bg-card p-5 shadow-sm"
    >
      <h2 className="flex items-center gap-2 font-bold text-lg">
        <Bell className="size-5 text-emerald-600 dark:text-emerald-400" /> Pollution & heat alerts
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        We check your home location when you open the site and every 30 minutes.
      </p>

      <div className="mt-4 rounded-xl bg-secondary/60 p-3">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <MapPin className="size-3.5" /> Home location
        </p>
        <p className="mt-0.5 text-sm font-bold">{user.home ? user.home.label : "Not set yet"}</p>
        {latest?.aqi && (
          <p className="mt-1 text-xs">
            Right now: AQI <strong>{latest.aqi.value}</strong> ({latest.aqi.category})
            {latest.feels_like_c != null && ` · feels like ${Math.round(latest.feels_like_c)} °C`}
          </p>
        )}
        <div className="mt-3">
          <LocationSearch
            compact
            examples={[]}
            onSelect={(sel) =>
              void save(
                sel.q ? { home_query: sel.q } : { home_lat: sel.lat ?? 0, home_lon: sel.lon ?? 0 },
                "Home location saved.",
              )
            }
          />
        </div>
        {user.home && (
          <button
            type="button"
            onClick={() => void save({ clear_home: true }, "Home location removed.")}
            className="mt-2 text-xs text-red-600 dark:text-red-400 underline"
          >
            Remove home location
          </button>
        )}
      </div>

      <label className="mt-4 block text-sm font-semibold">
        Alert me when air quality is
        <select
          value={user.aqi_threshold}
          disabled={saving}
          onChange={(e) =>
            void save({ aqi_threshold: Number(e.target.value) as 101 | 201 | 301 | 401 })
          }
          className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-normal"
        >
          {THRESHOLDS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </label>

      <Toggle
        label="Heat alerts"
        hint="When it feels like 33 °C or hotter"
        checked={user.heat_alerts}
        disabled={saving}
        onChange={(v) => void save({ heat_alerts: v })}
      />
      <Toggle
        label="Email alerts"
        hint={
          user.email_available
            ? `Sent to ${user.email}, even when the site is closed`
            : "Needs SMTP settings in backend/.env (see README)"
        }
        checked={user.email_alerts}
        disabled={saving || !user.email_available}
        onChange={(v) => void save({ email_alerts: v })}
      />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={async () =>
            setMessage(
              (await enableNotifications())
                ? "Browser notifications are on."
                : "Notifications were blocked in the browser.",
            )
          }
          disabled={notificationsAllowed}
          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:bg-emerald-100 disabled:text-emerald-800 dark:disabled:bg-emerald-950 dark:disabled:text-emerald-200"
        >
          <BellRing className="size-4" />{" "}
          {notificationsAllowed ? "Browser notifications on" : "Turn on browser notifications"}
        </button>
        {user.home && (
          <button
            type="button"
            onClick={async () => {
              await checkNow();
              setMessage("Checked just now.");
            }}
            className="rounded-full border border-border px-3.5 py-2 text-xs font-semibold hover:bg-secondary"
          >
            Check now
          </button>
        )}
      </div>
      {(saving || message) && (
        <p className="mt-3 text-xs text-emerald-700 dark:text-emerald-300">
          {saving ? "Saving…" : message}
        </p>
      )}
    </section>
  );
}

function Toggle({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className={cn("mt-4 flex items-center justify-between gap-3", disabled && "opacity-60")}>
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition",
          checked ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-600",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-5 rounded-full bg-white dark:bg-card shadow transition",
            checked ? "left-[22px]" : "left-0.5",
          )}
        />
      </button>
    </label>
  );
}

function AccountSettings({ onLogout }: { onLogout: () => Promise<void> }) {
  const { user, update, refresh } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  return (
    <section className="grid gap-6 rounded-2xl border border-border bg-card p-5 shadow-sm md:grid-cols-2">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await update({ name });
            setMessage("Name updated.");
          } catch (err) {
            setMessage(err instanceof Error ? err.message : "Could not save.");
          }
        }}
      >
        <h2 className="font-bold text-lg">Account</h2>
        <p className="mt-1 text-xs text-muted-foreground">{user?.email}</p>
        <label className="mt-3 block text-sm font-semibold">
          Display name
          <span className="mt-1.5 flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm font-normal"
            />
            <button
              type="submit"
              className="rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Save
            </button>
          </span>
        </label>
        {message && (
          <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-300">{message}</p>
        )}
        <button
          type="button"
          onClick={() => void onLogout()}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-sm font-semibold hover:bg-secondary"
        >
          <LogOut className="size-4" /> Sign out
        </button>
      </form>

      <div>
        <h2 className="font-bold text-red-700 dark:text-red-400 text-lg">Delete account</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Removes your profile, points, badges and alerts permanently. Community posts stay, without
          your name link.
        </p>
        {!deleting ? (
          <button
            type="button"
            onClick={() => setDeleting(true)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-red-200 px-3.5 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950"
          >
            <Trash2 className="size-4" /> Delete my account
          </button>
        ) : (
          <form
            className="mt-3 flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await deleteAccount(password);
                setToken(null);
                await refresh();
              } catch (err) {
                setMessage(err instanceof Error ? err.message : "Could not delete.");
              }
            }}
          >
            <input
              type="password"
              placeholder="Confirm with your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-red-200 bg-background px-3 py-2 text-sm dark:border-red-900"
            />
            <button
              type="submit"
              className="rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700"
            >
              Delete
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
