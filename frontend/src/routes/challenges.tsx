import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Crown, Flame, Loader2, Medal, RotateCcw, Sparkles, Trophy } from "lucide-react";

import { SiteFooter, SiteHeader } from "@/components/layout/SiteHeader";
import { CATEGORY_STYLE, iconFor } from "@/components/account/icons";
import {
  completeChallenge,
  getChallenges,
  getLeaderboard,
  undoChallenge,
  type ChallengeItem,
  type Leaderboard,
  type UserStats,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/challenges")({
  head: () => ({
    meta: [
      { title: "Eco Challenges | Eco Conscious" },
      {
        name: "description",
        content: "Daily and weekly green actions that earn points, levels, streaks and badges.",
      },
    ],
  }),
  component: ChallengesPage,
});

const TABS = [
  { id: "daily", label: "Today" },
  { id: "weekly", label: "This week" },
  { id: "once", label: "One-time" },
] as const;

function ChallengesPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<ChallengeItem[] | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("daily");
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [boardPeriod, setBoardPeriod] = useState<"week" | "all">("week");
  const [board, setBoard] = useState<Leaderboard | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await getChallenges();
      setItems(r.challenges);
      setStats(r.stats);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load challenges.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, user]);

  useEffect(() => {
    getLeaderboard(boardPeriod)
      .then(setBoard)
      .catch(() => setBoard(null));
  }, [boardPeriod, stats?.points]);

  const toggle = async (c: ChallengeItem) => {
    if (!user) {
      window.location.href = "/account";
      return;
    }
    setBusy(c.id);
    try {
      if (c.done) {
        const r = await undoChallenge(c.id);
        setStats(r.stats);
      } else {
        const r = await completeChallenge(c.id);
        const before = stats?.level.name;
        setStats(r.stats);
        setToast(
          r.stats.level.name !== before && before
            ? `+${r.points} points – level up: ${r.stats.level.name}! 🎉`
            : `+${r.points} points! ${r.stats.streak > 1 ? `${r.stats.streak}-day streak 🔥` : "Great start 🌱"}`,
        );
        window.setTimeout(() => setToast(""), 3500);
      }
      setItems((list) => list?.map((x) => (x.id === c.id ? { ...x, done: !c.done } : x)) ?? null);
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Something went wrong.");
      window.setTimeout(() => setToast(""), 3500);
    } finally {
      setBusy(null);
    }
  };

  const visible = useMemo(() => (items ?? []).filter((c) => c.frequency === tab), [items, tab]);
  const doneToday = (items ?? []).filter((c) => c.frequency === "daily" && c.done).length;
  const dailyTotal = (items ?? []).filter((c) => c.frequency === "daily").length;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader active="/challenges" />

      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-teal-900 to-cyan-900 text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(250,204,21,0.18),transparent_45%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-6 px-5 py-10 md:grid-cols-[1.4fr_1fr] md:items-center">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
              <Trophy className="size-4" /> Eco challenges
            </p>
            <h1 className="mt-2 font-display text-4xl font-extrabold text-white">
              Small actions. Real points. Real impact.
            </h1>
            <p className="mt-2 max-w-xl text-sm text-emerald-100/90">
              Tick off green actions you really did today. Earn points, keep your streak alive,
              unlock badges and climb the leaderboard.
            </p>
            {!user && (
              <a
                href="/account"
                className="mt-5 inline-flex rounded-full bg-amber-300 px-5 py-2.5 text-sm font-bold text-amber-950 hover:bg-amber-200 dark:hover:bg-amber-900/50"
              >
                Create a free account to start
              </a>
            )}
          </div>
          {stats && (
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Points" value={stats.points} sub={`${stats.week_points} this week`} />
              <Stat
                label="Streak"
                value={`${stats.streak} 🔥`}
                sub={`best ${stats.best_streak} ${stats.best_streak === 1 ? "day" : "days"}`}
              />
              <div className="col-span-2 rounded-2xl bg-white/10 p-4 backdrop-blur">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold">{stats.level.name}</span>
                  <span className="text-emerald-100/80">
                    {stats.level.next_name ? `next: ${stats.level.next_name}` : "max level"}
                  </span>
                </div>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-300"
                    style={{ width: `${stats.level.progress_pct}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-emerald-100/80">
                  Today: {doneToday}/{dailyTotal} daily challenges done
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <main className="mx-auto grid max-w-7xl gap-6 px-5 py-8 lg:grid-cols-[1fr_340px]">
        <div>
          <div className="flex flex-wrap gap-2" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-semibold transition",
                  tab === t.id
                    ? "bg-emerald-700 text-white"
                    : "bg-secondary text-foreground hover:bg-secondary/70",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {error && (
            <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
              {error}
            </p>
          )}
          {!items && !error && (
            <div className="grid place-items-center py-20">
              <Loader2 className="size-7 animate-spin text-emerald-600 dark:text-emerald-400" />
            </div>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {visible.map((c) => {
              const Icon = iconFor(c.icon);
              const cat = CATEGORY_STYLE[c.category];
              return (
                <article
                  key={c.id}
                  className={cn(
                    "flex flex-col rounded-2xl border p-5 shadow-sm transition",
                    c.done
                      ? "border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/40"
                      : "border-border bg-card hover:-translate-y-0.5 hover:shadow-md",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "grid size-11 shrink-0 place-items-center rounded-xl",
                        c.done
                          ? "bg-emerald-600 text-white"
                          : "bg-secondary text-emerald-700 dark:text-emerald-300",
                      )}
                    >
                      {c.done ? <Check className="size-5" /> : <Icon className="size-5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold leading-snug">{c.title}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                      +{c.points}
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px]">
                    {cat && (
                      <span className={cn("rounded-full px-2 py-0.5 font-semibold", cat.chip)}>
                        {cat.label}
                      </span>
                    )}
                    {c.impact_text && (
                      <span className="text-muted-foreground">{c.impact_text}</span>
                    )}
                    {c.times_completed > 0 && (
                      <span className="text-muted-foreground">· done {c.times_completed}×</span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={busy === c.id}
                    onClick={() => void toggle(c)}
                    className={cn(
                      "mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-semibold transition disabled:opacity-60",
                      c.done
                        ? "border border-emerald-300 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:text-emerald-200 dark:hover:bg-emerald-900/40"
                        : "bg-emerald-700 text-white hover:bg-emerald-800",
                    )}
                  >
                    {busy === c.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : c.done ? (
                      <>
                        <RotateCcw className="size-3.5" /> Done – undo
                      </>
                    ) : (
                      <>
                        <Sparkles className="size-4" /> {user ? "I did this" : "Sign in to track"}
                      </>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Honour system: only tick what you really did. Impact numbers are rough estimates to show
            how small actions add up.
          </p>
        </div>

        <aside className="h-fit rounded-2xl border border-border bg-card p-5 shadow-sm lg:sticky lg:top-24">
          <h2 className="flex items-center gap-2 font-bold text-lg">
            <Crown className="size-5 text-amber-500" /> Leaderboard
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1 text-xs font-semibold">
            {(["week", "all"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setBoardPeriod(p)}
                className={cn(
                  "rounded-lg py-1.5",
                  boardPeriod === p ? "bg-card shadow" : "text-muted-foreground",
                )}
              >
                {p === "week" ? "This week" : "All time"}
              </button>
            ))}
          </div>
          <ol className="mt-3 space-y-1.5">
            {board?.top.length === 0 && (
              <li className="py-6 text-center text-sm text-muted-foreground">
                No points yet – be the first! 🌱
              </li>
            )}
            {board?.top.map((row) => (
              <li
                key={`${row.rank}-${row.name}`}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2 text-sm",
                  row.is_you ? "bg-emerald-50 font-bold dark:bg-emerald-950/60" : "bg-secondary/50",
                )}
              >
                <span className="w-6 text-center">
                  {row.rank <= 3 ? (
                    <Medal
                      className={cn(
                        "mx-auto size-4",
                        [
                          "text-amber-500",
                          "text-slate-400 dark:text-muted-foreground",
                          "text-orange-700 dark:text-orange-300",
                        ][row.rank - 1],
                      )}
                    />
                  ) : (
                    row.rank
                  )}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {row.name}
                  {row.is_you && " (you)"}
                </span>
                {row.level && (
                  <span className="hidden text-[10px] text-muted-foreground sm:inline">
                    {row.level}
                  </span>
                )}
                <span className="tabular-nums font-bold">{row.points}</span>
              </li>
            ))}
          </ol>
          {board?.you && !board.top.some((r) => r.is_you) && (
            <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm dark:bg-emerald-950/60">
              You: #{board.you.rank} with {board.you.points} points
            </p>
          )}
          {board && (
            <p className="mt-3 text-[11px] text-muted-foreground">
              {board.players} {board.players === 1 ? "player" : "players"} · names shown as first
              name + initial
            </p>
          )}
          {stats && (
            <div className="mt-5 border-t border-border pt-4">
              <h3 className="flex items-center gap-1.5 text-sm font-bold">
                <Flame className="size-4 text-orange-500" /> Your badges
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {stats.badges.filter((b) => b.earned).length === 0 && (
                  <span className="text-xs text-muted-foreground">
                    Complete a challenge to earn your first badge.
                  </span>
                )}
                {stats.badges
                  .filter((b) => b.earned)
                  .map((b) => {
                    const Icon = iconFor(b.icon);
                    return (
                      <span
                        key={b.id}
                        title={b.description}
                        className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-100"
                      >
                        <Icon className="size-3.5" /> {b.title}
                      </span>
                    );
                  })}
              </div>
              <a href="/account" className="mt-3 inline-block text-xs font-semibold text-primary">
                See all badges & impact →
              </a>
            </div>
          )}
        </aside>
      </main>

      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-[80] -translate-x-1/2 rounded-full bg-slate-900 dark:bg-secondary px-5 py-3 text-sm font-semibold text-white shadow-2xl"
        >
          {toast}
        </div>
      )}

      <SiteFooter />
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string | number; sub: string }) {
  return (
    <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
      <div className="text-xs text-emerald-100/80">{label}</div>
      <div className="text-3xl font-extrabold">{value}</div>
      <div className="text-[11px] text-emerald-100/70">{sub}</div>
    </div>
  );
}
