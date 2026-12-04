import { useState } from "react";
import { ArrowLeftRight, Loader2 } from "lucide-react";

import { LocationSearch } from "@/components/location/LocationSearch";
import { aqiColor, getReport, scoreColor, type EcoReport } from "@/lib/api";

type Row = {
  label: string;
  pick: (r: EcoReport) => number | null;
  unit?: string;
  better: "low" | "high" | "neutral";
  color?: (v: number) => string;
};

const ROWS: Row[] = [
  { label: "Eco Score", pick: (r) => r.score.score, better: "high", color: (v) => scoreColor(v) },
  {
    label: "AQI now",
    pick: (r) => (r.air.ok ? r.air.data.aqi.value : null),
    better: "low",
    color: (v) => aqiColor(v),
  },
  {
    label: "Feels like",
    pick: (r) => (r.weather.ok ? r.weather.data.feels_like_c : null),
    unit: "°C",
    better: "low",
  },
  {
    label: "Heat island",
    pick: (r) => (r.heat.ok ? r.heat.data.uhi_c : null),
    unit: "°C",
    better: "low",
  },
  {
    label: "UV index",
    pick: (r) => (r.weather.ok ? r.weather.data.uv_index : null),
    better: "low",
  },
  { label: "Soil pH", pick: (r) => (r.soil.ok ? r.soil.data.ph : null), better: "neutral" },
  {
    label: "Organic carbon",
    pick: (r) => (r.soil.ok ? r.soil.data.organic_carbon_g_kg : null),
    unit: "g/kg",
    better: "high",
  },
  {
    label: "Rain, last 7 days",
    pick: (r) => (r.weather.ok ? r.weather.data.rain_last_7_days_mm : null),
    unit: "mm",
    better: "high",
  },
];

export function ComparePanel({ report }: { report: EcoReport }) {
  const [other, setOther] = useState<EcoReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-base font-extrabold">
        <ArrowLeftRight className="size-5 text-primary" /> Compare with another place
      </h2>
      <div className="mt-3 max-w-xl">
        <LocationSearch
          compact
          examples={[]}
          onSelect={async (sel) => {
            setLoading(true);
            setError("");
            try {
              setOther(
                await getReport({
                  ...(sel.q ? { q: sel.q } : {}),
                  ...(sel.lat !== undefined && sel.lon !== undefined
                    ? { lat: sel.lat, lon: sel.lon }
                    : {}),
                }),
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
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading…
        </p>
      )}
      {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
      {other && !loading && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="py-2 font-medium" />
                <th className="py-2 font-semibold text-foreground">{report.location.label}</th>
                <th className="py-2 font-semibold text-foreground">{other.location.label}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ROWS.map((row) => {
                const a = row.pick(report);
                const b = row.pick(other);
                const rank = (v: number) =>
                  row.better === "high" ? v : row.better === "low" ? -v : -Math.abs(v - 6.8);
                const winner =
                  a == null || b == null || a === b ? null : rank(a) > rank(b) ? "a" : "b";
                return (
                  <tr key={row.label}>
                    <td className="py-2 text-muted-foreground">{row.label}</td>
                    {[a, b].map((v, i) => (
                      <td
                        key={i}
                        className="py-2 font-bold tabular-nums"
                        style={v != null && row.color ? { color: row.color(v) } : undefined}
                      >
                        {v ?? "–"}
                        {v != null && row.unit ? ` ${row.unit}` : ""}
                        {winner === (i === 0 ? "a" : "b") && (
                          <span className="ml-1 text-xs text-emerald-600 dark:text-emerald-400">
                            ✓
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-muted-foreground">
            ✓ marks the better value. Soil pH is better closer to neutral.
          </p>
        </div>
      )}
    </section>
  );
}
