import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  CloudSun,
  Droplets,
  Gauge,
  Leaf,
  MapPin,
  Sprout,
  Sun,
  Thermometer,
  Timer,
  Wind,
} from "lucide-react";

import {
  aqiColor,
  formatDay,
  formatHour,
  scoreColor,
  type AirForecast,
  type AqiNow,
  type EcoLocation,
  type EcoScore,
  type Soil,
  type Weather,
} from "@/lib/api";
import { cn } from "@/lib/utils";

export function Card({
  icon,
  title,
  subtitle,
  children,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card p-5 shadow-sm", className)}>
      <header className="mb-4 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
          {icon}
        </span>
        <div>
          <h2 className="text-base font-extrabold leading-tight">{title}</h2>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

export function Unavailable({ message }: { message: string }) {
  return (
    <p className="flex items-center gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 p-3 text-sm text-amber-900 dark:text-amber-200">
      <AlertTriangle className="size-4 shrink-0" /> {message}
    </p>
  );
}

/* ------------------------------------------------------------------ */

const PART_LABELS: Record<string, string> = {
  air: "Air quality",
  heat: "Heat",
  soil: "Soil",
  green: "Greenery",
};

export function ScoreCard({ score, location }: { score: EcoScore; location: EcoLocation }) {
  const value = score.score ?? 0;
  const color = scoreColor(score.score);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-800 p-6 text-white shadow-lg">
      <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-emerald-400/10 blur-2xl" />
      <div className="relative grid items-center gap-6 sm:grid-cols-[auto_1fr]">
        <div className="relative mx-auto size-40">
          <svg viewBox="0 0 128 128" className="size-40 -rotate-90">
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="12"
            />
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - value / 100)}
              style={{ transition: "stroke-dashoffset 1s ease" }}
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <div className="text-4xl font-extrabold">{score.score ?? "–"}</div>
              <div className="text-xs font-semibold uppercase tracking-widest text-emerald-200">
                {score.label}
              </div>
            </div>
          </div>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">Eco Score</p>
          <h1 className="mt-1 flex items-start gap-2 text-2xl font-extrabold leading-tight text-white md:text-3xl">
            <MapPin className="mt-1 size-6 shrink-0 text-emerald-300" />
            {location.label}
          </h1>
          <p className="mt-1 text-xs text-emerald-100/80">
            {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
            {location.approximate && " · approximate pincode location"}
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {Object.entries(score.parts).map(([key, part]) => (
              <li key={key} className="rounded-xl bg-white/10 px-3 py-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">
                    {PART_LABELS[key] ?? key}{" "}
                    <span className="text-emerald-200/80">({part.weight}%)</span>
                  </span>
                  <span className="font-bold">{part.score}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${part.score}%`, background: scoreColor(part.score) }}
                  />
                </div>
                <div className="mt-1 truncate text-[11px] text-emerald-100/80">{part.why}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const POLLUTANT_NAMES: Record<string, string> = {
  pm25: "PM2.5",
  pm10: "PM10",
  no2: "NO₂",
  so2: "SO₂",
  o3: "O₃",
  co: "CO",
};

const AQI_ADVICE: Record<string, string> = {
  Good: "Great day to be outside.",
  Satisfactory: "Fine for most people; very sensitive people take it easy.",
  Moderate: "Sensitive groups (asthma, elderly, children) should limit long outdoor exertion.",
  Poor: "Limit outdoor activity; wear an N95 mask outdoors if you must go.",
  "Very Poor": "Avoid outdoor exercise; keep windows closed during peak hours.",
  Severe: "Stay indoors where possible and follow health advisories.",
};

export function AirCard({ now, forecast }: { now: AqiNow | null; forecast: AirForecast | null }) {
  const hours = forecast?.hourly ?? [];
  const best = forecast?.best_time_outdoors;
  return (
    <Card
      icon={<Wind className="size-5" />}
      title="Air quality"
      subtitle="CPCB AQI · Open-Meteo / CAMS model estimates"
    >
      {now ? (
        <div className="flex flex-wrap items-center gap-4">
          <div
            className="grid size-24 place-items-center rounded-2xl text-white shadow-inner"
            style={{ background: aqiColor(now.aqi.value) }}
          >
            <div className="text-center">
              <div className="text-3xl font-extrabold">{now.aqi.value}</div>
              <div className="text-[10px] font-bold uppercase">AQI</div>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-lg font-extrabold">{now.aqi.category}</div>
            <div className="text-xs text-muted-foreground">
              Main pollutant:{" "}
              {POLLUTANT_NAMES[now.aqi.dominant_pollutant] ?? now.aqi.dominant_pollutant}
            </div>
            <p className="mt-1 text-sm">{AQI_ADVICE[now.aqi.category] ?? ""}</p>
          </div>
        </div>
      ) : (
        <Unavailable message="Current air quality is unavailable right now." />
      )}

      {now && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {Object.entries(now.aqi.sub_indices).map(([p, v]) => (
            <span key={p} className="rounded-full border border-border px-2.5 py-1 text-xs">
              <span className="font-semibold">{POLLUTANT_NAMES[p] ?? p}</span>{" "}
              <span style={{ color: aqiColor(v) }} className="font-bold">
                {v}
              </span>
            </span>
          ))}
        </div>
      )}

      {forecast && forecast.daily.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-bold">Next days</h3>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {forecast.daily.slice(0, 5).map((d) => (
              <div key={d.date} className="rounded-xl border border-border p-2 text-center">
                <div className="text-[11px] text-muted-foreground">{formatDay(d.date)}</div>
                <div className="text-lg font-extrabold" style={{ color: aqiColor(d.aqi) }}>
                  {d.aqi}
                </div>
                <div className="truncate text-[10px] font-semibold">{d.category}</div>
              </div>
            ))}
          </div>
        </>
      )}

      {hours.length > 0 && (
        <>
          <h3 className="mt-5 flex items-center gap-2 text-sm font-bold">
            <Timer className="size-4" /> Next 48 hours (PM level, hourly)
          </h3>
          {best && (
            <p className="mt-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-200">
              🌿 Cleanest time to go outside:{" "}
              <strong>
                {formatHour(best.start)} – {formatHour(best.end)}
              </strong>{" "}
              on {formatDay(best.start.slice(0, 10))} ({best.category}).
            </p>
          )}
          <div className="mt-2 h-40">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hours} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="aqiFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f97316" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#22c55e" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#e5e7eb" />
                <XAxis
                  dataKey="time"
                  interval={5}
                  tickFormatter={(t: string) => formatHour(t)}
                  tick={{ fontSize: 10 }}
                  tickLine={false}
                />
                <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                {best && (
                  <ReferenceArea x1={best.start} x2={best.end} fill="#22c55e" fillOpacity={0.15} />
                )}
                <Tooltip
                  contentStyle={{ borderRadius: 12, fontSize: 12 }}
                  formatter={(v: number) => [`${v}`, "PM index"]}
                  labelFormatter={(_, p) => (p?.[0]?.payload?.time ?? "").replace("T", " ")}
                />
                <Area
                  type="monotone"
                  dataKey="index"
                  stroke="#ea580c"
                  strokeWidth={2}
                  fill="url(#aqiFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ */

const STRESS_STYLE: Record<string, string> = {
  green: "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200",
  yellow: "bg-yellow-100 dark:bg-yellow-950/60 text-yellow-800 dark:text-yellow-200",
  orange: "bg-orange-100 dark:bg-orange-950/60 text-orange-800 dark:text-orange-200",
  red: "bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-200",
  purple: "bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-200",
};

export function WeatherCard({ weather }: { weather: Weather }) {
  return (
    <Card
      icon={<CloudSun className="size-5" />}
      title="Weather & heat stress"
      subtitle={`Local time ${weather.time.replace("T", " ")}`}
    >
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <div className="text-4xl font-extrabold">{weather.temperature_c ?? "–"}°C</div>
          <div className="text-sm text-muted-foreground">
            {weather.condition} · feels like {weather.feels_like_c ?? "–"}°C
          </div>
        </div>
        {weather.heat_stress && (
          <span
            className={cn(
              "rounded-full px-3 py-1 text-xs font-bold",
              STRESS_STYLE[weather.heat_stress.color],
            )}
          >
            {weather.heat_stress.level}
          </span>
        )}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
        <Mini
          icon={<Droplets className="size-4" />}
          label="Humidity"
          value={`${weather.humidity_pct ?? "–"}%`}
        />
        <Mini
          icon={<Wind className="size-4" />}
          label="Wind"
          value={`${weather.wind_kmh ?? "–"} km/h`}
        />
        <Mini
          icon={<Sun className="size-4" />}
          label="UV"
          value={`${weather.uv_index ?? "–"} ${weather.uv_band ? `(${weather.uv_band})` : ""}`}
        />
      </div>
      <h3 className="mt-5 text-sm font-bold">Forecast</h3>
      <ul className="mt-2 divide-y divide-border rounded-xl border border-border text-sm">
        {weather.forecast.slice(0, 5).map((d) => (
          <li key={d.date} className="grid grid-cols-[1fr_auto_auto] items-center gap-3 px-3 py-2">
            <span className="text-muted-foreground">{formatDay(d.date)}</span>
            <span className="text-xs text-sky-700 dark:text-sky-300">
              {d.rain_mm ? `${d.rain_mm} mm` : "dry"}
            </span>
            <span className="font-semibold tabular-nums">
              {Math.round(d.max_c ?? 0)}° / {Math.round(d.min_c ?? 0)}°
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Mini({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-secondary/70 p-2">
      <div className="flex justify-center text-muted-foreground">{icon}</div>
      <div className="mt-1 font-bold">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function SoilCard({ soil, weather }: { soil: Soil | null; weather: Weather | null }) {
  const now = weather?.soil_now;
  const phPos = soil?.ph != null ? Math.min(100, Math.max(0, ((soil.ph - 4) / 5) * 100)) : null;
  return (
    <Card
      icon={<Sprout className="size-5" />}
      title="Soil health"
      subtitle="SoilGrids (0–5 cm) · moisture from Open-Meteo"
    >
      {now && (
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <Mini
            icon={<Droplets className="size-4" />}
            label="Moisture"
            value={now.moisture_level ?? "–"}
          />
          <Mini
            icon={<Thermometer className="size-4" />}
            label="Soil temp"
            value={`${now.temperature_surface_c ?? "–"}°C`}
          />
          <Mini
            icon={<CloudSun className="size-4" />}
            label="Rain (7 days)"
            value={`${weather?.rain_last_7_days_mm ?? "–"} mm`}
          />
        </div>
      )}
      {soil?.available ? (
        <>
          <div className="mt-4">
            <div className="flex justify-between text-sm">
              <span className="font-semibold">pH {soil.ph}</span>
              <span className="text-muted-foreground">{soil.ph_label}</span>
            </div>
            <div className="relative mt-2 h-2.5 rounded-full bg-gradient-to-r from-red-400 via-emerald-400 to-violet-400">
              {phPos != null && (
                <span
                  className="absolute -top-1 size-4.5 -translate-x-1/2 rounded-full border-2 border-white bg-foreground shadow"
                  style={{ left: `${phPos}%`, width: 18, height: 18 }}
                />
              )}
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
              <span>4 acidic</span>
              <span>6.5–7.5 ideal</span>
              <span>9 alkaline</span>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl bg-secondary/70 p-3">
              <div className="text-[11px] text-muted-foreground">Organic carbon</div>
              <div className="font-bold">{soil.organic_carbon_g_kg ?? "–"} g/kg</div>
              <div className="text-[11px]">{soil.organic_carbon_label}</div>
            </div>
            <div className="rounded-xl bg-secondary/70 p-3">
              <div className="text-[11px] text-muted-foreground">Texture</div>
              <div className="font-bold">{soil.texture ?? "–"}</div>
              <div className="text-[11px]">Nitrogen {soil.nitrogen_g_kg ?? "–"} g/kg</div>
            </div>
          </div>
          {soil.clay_pct != null && soil.sand_pct != null && soil.silt_pct != null && (
            <div className="mt-3">
              <div className="flex h-3 overflow-hidden rounded-full text-[0px]">
                <span className="bg-amber-700" style={{ width: `${soil.clay_pct}%` }} />
                <span className="bg-amber-400" style={{ width: `${soil.silt_pct}%` }} />
                <span
                  className="bg-yellow-200 dark:bg-yellow-900/50"
                  style={{ width: `${soil.sand_pct}%` }}
                />
              </div>
              <div className="mt-1 flex gap-3 text-[11px] text-muted-foreground">
                <span>■ Clay {soil.clay_pct}%</span>
                <span>■ Silt {soil.silt_pct}%</span>
                <span>■ Sand {soil.sand_pct}%</span>
              </div>
            </div>
          )}
          <a
            href="/soil-health"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary"
          >
            <Leaf className="size-3.5" /> How to improve soil
          </a>
        </>
      ) : (
        <div className="mt-4">
          <Unavailable message={soil?.note ?? "Soil properties are unavailable right now."} />
        </div>
      )}
    </Card>
  );
}

export function HighlightsCard({ items }: { items: string[] }) {
  return (
    <Card icon={<Gauge className="size-5" />} title="In short" subtitle="Plain-language summary">
      <ul className="space-y-2 text-sm">
        {items.map((h) => (
          <li key={h} className="flex gap-2">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-emerald-600" />
            <span>{h}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
