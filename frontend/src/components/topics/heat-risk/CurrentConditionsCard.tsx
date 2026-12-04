import {
  Sun,
  Thermometer,
  Droplet,
  Sprout,
  Building2,
  Mountain,
  Flame,
  type LucideIcon,
} from "lucide-react";
import { SectionCard } from "./SectionCard";
import type { CurrentConditions } from "@/data/heatRisk";

interface Row {
  icon: LucideIcon;
  label: string;
  value: string;
}

export function CurrentConditionsCard({ data }: { data: CurrentConditions }) {
  const rows: Row[] = [
    {
      icon: Thermometer,
      label: "Temperature (now)",
      value: data.temperatureC != null ? `${data.temperatureC} °C` : "–",
    },
    {
      icon: Droplet,
      label: "Humidity (now)",
      value: data.humidityPct != null ? `${data.humidityPct} %` : "–",
    },
    { icon: Sprout, label: "NDVI (Vegetation)", value: data.ndvi.toFixed(2) },
    { icon: Building2, label: "Built-up Area", value: `${data.builtUpPct} %` },
    { icon: Mountain, label: "Elevation", value: `${data.elevationM} m` },
    {
      icon: Flame,
      label: "Land Surface Temp. (avg)",
      value: data.landSurfaceTempC != null ? `${data.landSurfaceTempC.toFixed(1)} °C` : "–",
    },
  ];

  return (
    <SectionCard
      icon={Sun}
      iconClassName="text-heat-warm"
      title="Current Conditions"
      subtitle="Live weather (Open-Meteo) + land data of the nearest dataset city"
    >
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
        {rows.map((row) => (
          <li
            key={row.label}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5"
          >
            <row.icon className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 truncate text-sm text-foreground">{row.label}</span>
            <span className="text-sm font-bold text-foreground">{row.value}</span>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
