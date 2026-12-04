import { BarChart3 } from "lucide-react";
import { SectionCard } from "./SectionCard";
import type { CityUhi } from "@/data/heatRisk";

const TONE_COLOR: Record<CityUhi["tone"], string> = {
  hot: "var(--heat-hot)",
  warm: "var(--heat-mid)",
  mild: "var(--heat-warm)",
};

export function CityComparisonCard({ cities }: { cities: CityUhi[] }) {
  const max = Math.max(...cities.map((c) => Math.abs(c.uhi)), 4);

  return (
    <SectionCard
      icon={BarChart3}
      iconClassName="text-leaf"
      title="How Does Your City Compare?"
      subtitle="Measured heat island of nearby cities (training dataset)"
    >
      <ul className="space-y-3">
        {cities.map((c) => (
          <li
            key={c.city}
            className="grid grid-cols-[minmax(0,130px)_minmax(0,1fr)_auto] items-center gap-3"
          >
            <span className="truncate text-right text-xs font-semibold text-foreground">
              {c.city}
            </span>
            <span className="h-3 overflow-hidden rounded-full bg-secondary">
              <span
                className="block h-full rounded-full"
                style={{
                  width: `${(Math.max(0, c.uhi) / max) * 100}%`,
                  backgroundColor: TONE_COLOR[c.tone],
                }}
              />
            </span>
            <span className="text-xs font-bold text-foreground">
              {c.uhi >= 0 ? "+" : ""}
              {c.uhi.toFixed(1)} °C
            </span>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
