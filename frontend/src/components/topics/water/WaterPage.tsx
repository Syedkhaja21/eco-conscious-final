import { useMemo, useState } from "react";
import { CheckCircle2, CloudRain, Droplets, Loader2, Lightbulb, MapPin } from "lucide-react";

import waterImage from "@/assets/images/topics/topic-water.jpg";
import { SiteFooter, SiteHeader } from "@/components/layout/SiteHeader";
import { LocationSearch } from "@/components/location/LocationSearch";
import { formatDay, getReport, type EcoReport } from "@/lib/api";
import {
  BENCHMARK_LPCD,
  CAUSES,
  HIDDEN_WATER,
  IMPACTS,
  INDIA_FACTS,
  RATES,
  SOLUTIONS,
  SOURCES,
  STATS,
  type IconItem,
} from "./data";

export function WaterPage() {
  return (
    <div className="min-h-screen bg-[#f2f7fb] dark:bg-[#101316] text-slate-900 dark:text-foreground">
      <SiteHeader />

      <section className="relative overflow-hidden">
        <img
          src={waterImage}
          alt="Cracked dry riverbed"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-sky-950/90 via-sky-950/60 to-sky-900/10" />
        <div className="relative mx-auto max-w-7xl px-5 py-20 text-white md:py-28">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-sky-300">
            <Droplets className="size-4" /> Water Scarcity
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl font-extrabold leading-[1.02] text-white md:text-7xl">
            Every drop <span className="font-serif font-normal italic text-sky-200">counts.</span>
          </h1>
          <p className="mt-6 max-w-xl text-sm leading-7 text-white/85 md:text-base">
            Water feels endless when it flows from a tap – but clean, fresh water is limited,
            unevenly shared and under growing pressure.
          </p>
          <a
            href="#calculator"
            className="mt-6 inline-flex rounded-full bg-sky-400 px-5 py-2.5 text-sm font-bold text-sky-950 hover:bg-sky-300"
          >
            Calculate my water footprint
          </a>
        </div>
      </section>

      <main className="mx-auto max-w-7xl space-y-14 px-5 py-12">
        <section className="grid overflow-hidden rounded-2xl border border-sky-100 dark:border-sky-900/50 bg-white dark:bg-card shadow-sm md:grid-cols-4">
          {STATS.map((s) => (
            <div
              key={s.value}
              className="border-b border-sky-50 p-6 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0"
            >
              <strong className="block font-display text-3xl font-extrabold text-sky-800 dark:text-sky-200">
                {s.value}
              </strong>
              <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-muted-foreground">
                {s.text}
              </p>
            </div>
          ))}
        </section>

        <Section eyebrow="WHY IT IS HAPPENING" title="Why are we running out of water?">
          <Grid items={CAUSES} tone="warn" cols="lg:grid-cols-3" />
        </Section>

        <Section eyebrow="WHY IT MATTERS" title="Who feels it first?">
          <Grid items={IMPACTS} tone="info" cols="lg:grid-cols-4" />
        </Section>

        <section className="grid gap-6 rounded-3xl bg-gradient-to-br from-sky-900 to-cyan-800 p-6 text-white md:grid-cols-[1fr_1.2fr] md:p-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-300">
              Focus: India
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-white">
              A groundwater nation
            </h2>
            <p className="mt-3 text-sm leading-7 text-sky-100/90">
              Most Indian farms and cities depend on water pumped from underground. When pumping is
              faster than the monsoon can refill aquifers, wells dry up and people have to dig
              deeper every year.
            </p>
          </div>
          <ul className="space-y-3">
            {INDIA_FACTS.map((f) => (
              <li key={f} className="flex gap-3 rounded-xl bg-white/10 p-3 text-sm">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-sky-300" /> {f}
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          <FootprintCalculator />
          <div className="space-y-6">
            <Solutions />
            <RainCheck />
          </div>
        </div>

        <section className="rounded-2xl border border-sky-100 dark:border-sky-900/50 bg-white dark:bg-card p-6 shadow-sm">
          <h2 className="font-display text-2xl font-extrabold">Hidden water in everyday things</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-muted-foreground">
            Most of our water footprint is &ldquo;virtual&rdquo; – used to grow and make the things
            we buy.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {HIDDEN_WATER.map((h) => (
              <div key={h.item} className="rounded-xl bg-sky-50 dark:bg-sky-950/40 p-4 text-center">
                <div className="text-2xl font-extrabold text-sky-800 dark:text-sky-200">
                  {h.litres}
                </div>
                <div className="mt-1 text-sm text-slate-600 dark:text-muted-foreground">
                  {h.item}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-muted-foreground">
            Buying fewer new clothes and wasting less food saves far more water than you might think
            – and fewer synthetic clothes also means less{" "}
            <a
              href="/microfiber-pollution"
              className="font-semibold text-sky-700 dark:text-sky-300"
            >
              microfiber pollution
            </a>
            .
          </p>
        </section>

        <p className="border-t border-sky-100 dark:border-sky-900/50 pt-6 text-center text-xs text-slate-500 dark:text-muted-foreground">
          {SOURCES}
        </p>
      </main>

      <SiteFooter />
    </div>
  );
}

function Section({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <p className="text-xs font-bold tracking-[0.2em] text-sky-700 dark:text-sky-300">{eyebrow}</p>
      <h2 className="mb-6 mt-2 font-display text-3xl font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

function Grid({ items, tone, cols }: { items: IconItem[]; tone: "warn" | "info"; cols: string }) {
  return (
    <div className={`grid gap-4 sm:grid-cols-2 ${cols}`}>
      {items.map(({ icon: Icon, title, text }) => (
        <article
          key={title}
          className="rounded-2xl border border-sky-100 dark:border-sky-900/50 bg-white dark:bg-card p-5 shadow-sm"
        >
          <span
            className={`grid size-10 place-items-center rounded-xl ${tone === "warn" ? "bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400" : "bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300"}`}
          >
            <Icon className="size-5" />
          </span>
          <h3 className="mt-4 font-bold">{title}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-muted-foreground">{text}</p>
        </article>
      ))}
    </div>
  );
}

/* ---------------------- Water footprint calculator ---------------------- */

type Inputs = {
  people: number;
  showerMin: number;
  buckets: number;
  flushes: number;
  brushTap: boolean;
  dishMin: number;
  loadsPerWeek: number;
  gardenMin: number;
  carWashesPerMonth: number;
};

const DEFAULTS: Inputs = {
  people: 4,
  showerMin: 8,
  buckets: 0,
  flushes: 5,
  brushTap: true,
  dishMin: 15,
  loadsPerWeek: 4,
  gardenMin: 5,
  carWashesPerMonth: 2,
};

function FootprintCalculator() {
  const [v, setV] = useState<Inputs>(DEFAULTS);
  const set = <K extends keyof Inputs>(k: K, value: Inputs[K]) =>
    setV((old) => ({ ...old, [k]: value }));

  const result = useMemo(() => {
    const perPerson = {
      Bathing: v.showerMin * RATES.showerPerMin + v.buckets * RATES.bucket,
      Toilet: v.flushes * RATES.flush,
      "Brushing teeth": v.brushTap ? 2 * 2 * RATES.tapPerMin : 2 * 0.5,
      "Drinking & cooking": RATES.drinkingCooking,
    };
    const household = {
      Dishes: v.dishMin * RATES.tapPerMin,
      Laundry: (v.loadsPerWeek * RATES.washLoad) / 7,
      Garden: v.gardenMin * RATES.hosePerMin,
      "Car washing": (v.carWashesPerMonth * 150) / 30,
    };
    const people = Math.max(1, v.people);
    const parts = [
      ...Object.entries(perPerson).map(([k, l]) => ({ k, l })),
      ...Object.entries(household).map(([k, l]) => ({ k, l: l / people })),
    ];
    const total = Math.round(parts.reduce((s, p) => s + p.l, 0));
    const tips: string[] = [];
    if (v.showerMin > 5)
      tips.push(
        `Cutting your shower to 5 minutes saves about ${(v.showerMin - 5) * RATES.showerPerMin} L a day.`,
      );
    if (v.brushTap)
      tips.push("Turning the tap off while brushing saves about 20 L per person a day.");
    if (v.dishMin > 10) tips.push("Fill a basin for washing dishes instead of a running tap.");
    if (v.gardenMin > 0) tips.push("Water the garden with a can or drip line in the evening.");
    if (v.carWashesPerMonth > 0)
      tips.push("Wash the car with a bucket instead of a hose – about 130 L less each time.");
    return { parts: parts.sort((a, b) => b.l - a.l), total, tips: tips.slice(0, 3) };
  }, [v]);

  const pct = Math.min(100, (result.total / (BENCHMARK_LPCD * 1.6)) * 100);
  const over = result.total > BENCHMARK_LPCD;

  return (
    <section
      id="calculator"
      className="scroll-mt-24 rounded-2xl border border-sky-100 dark:border-sky-900/50 bg-white dark:bg-card p-6 shadow-sm"
    >
      <p className="text-xs font-bold tracking-[0.2em] text-sky-700 dark:text-sky-300">TRY IT</p>
      <h2 className="mt-1 font-display text-2xl font-extrabold">Your daily water footprint</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-muted-foreground">
        Direct water use at home, per person. Move the sliders.
      </p>

      <div className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <Range
          label="People at home"
          value={v.people}
          min={1}
          max={10}
          unit=""
          onChange={(n) => set("people", n)}
        />
        <Range
          label="Shower time"
          value={v.showerMin}
          min={0}
          max={30}
          unit="min"
          onChange={(n) => set("showerMin", n)}
        />
        <Range
          label="Bucket baths (instead)"
          value={v.buckets}
          min={0}
          max={4}
          unit="buckets"
          onChange={(n) => set("buckets", n)}
        />
        <Range
          label="Toilet flushes"
          value={v.flushes}
          min={0}
          max={12}
          unit="/day"
          onChange={(n) => set("flushes", n)}
        />
        <Range
          label="Washing dishes (tap on)"
          value={v.dishMin}
          min={0}
          max={60}
          unit="min/day"
          onChange={(n) => set("dishMin", n)}
        />
        <Range
          label="Washing-machine loads"
          value={v.loadsPerWeek}
          min={0}
          max={14}
          unit="/week"
          onChange={(n) => set("loadsPerWeek", n)}
        />
        <Range
          label="Watering the garden"
          value={v.gardenMin}
          min={0}
          max={60}
          unit="min/day"
          onChange={(n) => set("gardenMin", n)}
        />
        <Range
          label="Car washes (hose)"
          value={v.carWashesPerMonth}
          min={0}
          max={10}
          unit="/month"
          onChange={(n) => set("carWashesPerMonth", n)}
        />
      </div>
      <label className="mt-4 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={v.brushTap}
          onChange={(e) => set("brushTap", e.target.checked)}
          className="accent-sky-600"
        />
        I keep the tap running while brushing
      </label>

      <div className="mt-6 rounded-2xl bg-sky-50 dark:bg-sky-950/40 p-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-sky-800 dark:text-sky-200">
              Estimated use per person
            </div>
            <div className="font-display text-4xl font-extrabold text-sky-900 dark:text-sky-200">
              {result.total} L/day
            </div>
          </div>
          <div
            className={`rounded-full px-3 py-1 text-xs font-bold ${over ? "bg-orange-100 dark:bg-orange-950/60 text-orange-800 dark:text-orange-200" : "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200"}`}
          >
            {over
              ? `${result.total - BENCHMARK_LPCD} L above`
              : `${BENCHMARK_LPCD - result.total} L below`}{" "}
            the {BENCHMARK_LPCD} L norm
          </div>
        </div>
        <div className="relative mt-3 h-3 rounded-full bg-white dark:bg-card">
          <div
            className={`h-full rounded-full ${over ? "bg-orange-400" : "bg-sky-500"}`}
            style={{ width: `${pct}%` }}
          />
          <div
            className="absolute -top-1 h-5 w-0.5 bg-slate-700 dark:bg-secondary"
            style={{ left: `${(BENCHMARK_LPCD / (BENCHMARK_LPCD * 1.6)) * 100}%` }}
            title="135 L norm"
          />
        </div>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-muted-foreground">
          Line = 135 L per person per day, India's urban water-supply norm (CPHEEO).
        </p>
        <ul className="mt-4 grid gap-1.5 text-sm sm:grid-cols-2">
          {result.parts
            .filter((p) => p.l > 0.5)
            .map((p) => (
              <li
                key={p.k}
                className="flex justify-between gap-2 rounded-lg bg-white dark:bg-card px-3 py-1.5"
              >
                <span>{p.k}</span>
                <span className="font-semibold tabular-nums">{Math.round(p.l)} L</span>
              </li>
            ))}
        </ul>
        {result.tips.length > 0 && (
          <ul className="mt-4 space-y-1.5 text-sm">
            {result.tips.map((t) => (
              <li key={t} className="flex gap-2">
                <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-500" /> {t}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Range({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block text-sm">
      <span className="flex justify-between font-medium">
        <span>{label}</span>
        <span className="tabular-nums text-sky-800 dark:text-sky-200">
          {value} {unit}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full accent-sky-600"
      />
    </label>
  );
}

/* ---------------------------- Solutions ----------------------------- */

function Solutions() {
  const [active, setActive] = useState(SOLUTIONS[0]!.id);
  const group = SOLUTIONS.find((g) => g.id === active) ?? SOLUTIONS[0]!;
  return (
    <section className="rounded-2xl border border-sky-100 dark:border-sky-900/50 bg-white dark:bg-card p-6 shadow-sm">
      <p className="text-xs font-bold tracking-[0.2em] text-sky-700 dark:text-sky-300">SOLUTIONS</p>
      <h2 className="mt-1 font-display text-2xl font-extrabold">What we can do</h2>
      <div className="mt-4 flex flex-wrap gap-2" role="tablist">
        {SOLUTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={active === id}
            type="button"
            onClick={() => setActive(id)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold ${active === id ? "bg-sky-700 text-white" : "bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-200"}`}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>
      <ul className="mt-4 space-y-2.5">
        {group.items.map((item) => (
          <li key={item} className="flex gap-2.5 text-sm leading-6">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-sky-600 dark:text-sky-400" />{" "}
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* --------------------- Rain check for your place --------------------- */

function RainCheck() {
  const [report, setReport] = useState<EcoReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const weather = report?.weather.ok ? report.weather.data : null;
  const soil = weather?.soil_now;

  return (
    <section className="rounded-2xl border border-sky-100 dark:border-sky-900/50 bg-white dark:bg-card p-6 shadow-sm">
      <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
        <CloudRain className="size-5 text-sky-600 dark:text-sky-400" /> Rain check for your area
      </h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-muted-foreground">
        Recent rain, the forecast and how moist the ground is.
      </p>
      <div className="mt-3">
        <LocationSearch
          compact
          examples={[]}
          onSelect={async (sel) => {
            setLoading(true);
            setError("");
            try {
              setReport(
                await getReport(
                  sel.q
                    ? { q: sel.q }
                    : sel.lat !== undefined && sel.lon !== undefined
                      ? { lat: sel.lat, lon: sel.lon }
                      : {},
                ),
              );
            } catch (e) {
              setError(e instanceof Error ? e.message : "Could not load that place.");
            } finally {
              setLoading(false);
            }
          }}
        />
      </div>
      {loading && (
        <p className="mt-3 flex items-center gap-2 text-sm text-slate-500 dark:text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading…
        </p>
      )}
      {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
      {report && weather && !loading && (
        <div className="mt-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <MapPin className="size-4 text-sky-600 dark:text-sky-400" /> {report.location.label}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-center text-sm">
            <div className="rounded-xl bg-sky-50 dark:bg-sky-950/40 p-3">
              <div className="text-[11px] text-slate-500 dark:text-muted-foreground">
                Rain, last 7 days
              </div>
              <div className="text-xl font-extrabold text-sky-800 dark:text-sky-200">
                {weather.rain_last_7_days_mm ?? "–"} mm
              </div>
            </div>
            <div className="rounded-xl bg-sky-50 dark:bg-sky-950/40 p-3">
              <div className="text-[11px] text-slate-500 dark:text-muted-foreground">
                Topsoil moisture
              </div>
              <div className="text-xl font-extrabold text-sky-800 dark:text-sky-200">
                {soil?.moisture_level ?? "–"}
              </div>
            </div>
          </div>
          <ul className="mt-3 flex gap-2 overflow-x-auto text-center text-xs">
            {weather.forecast.slice(0, 5).map((d) => (
              <li
                key={d.date}
                className="min-w-16 flex-1 rounded-lg border border-sky-100 dark:border-sky-900/50 p-2"
              >
                <div className="text-slate-500 dark:text-muted-foreground">
                  {formatDay(d.date).split(",")[0]}
                </div>
                <div className="font-bold text-sky-800 dark:text-sky-200">{d.rain_mm ?? 0} mm</div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
