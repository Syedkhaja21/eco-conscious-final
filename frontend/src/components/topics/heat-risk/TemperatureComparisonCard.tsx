import { Activity } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SectionCard } from "./SectionCard";
import type { HourlyTemp } from "@/data/heatRisk";

export function TemperatureComparisonCard({ data }: { data: HourlyTemp[] }) {
  return (
    <SectionCard
      icon={Activity}
      title="Next 24 Hours"
      subtitle="Hourly temperature and how hot it feels (Open-Meteo)"
    >
      <div className="flex flex-wrap items-center gap-4 pb-2">
        <span className="flex items-center gap-2 text-xs font-medium text-foreground">
          <span className="size-2.5 rounded-full bg-heat-hot" /> Feels like
        </span>
        <span className="flex items-center gap-2 text-xs font-medium text-foreground">
          <span className="size-2.5 rounded-full bg-leaf" /> Air temperature
        </span>
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
            <XAxis
              dataKey="hour"
              interval={3}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={{ stroke: "var(--chart-grid)" }}
            />
            <YAxis
              unit="°"
              domain={["dataMin - 4", "dataMax + 3"]}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                borderRadius: 12,
                border: "1px solid var(--border)",
                fontSize: 12,
              }}
              formatter={(value: number, name: string) => [`${value} °C`, name]}
            />
            <Line
              type="monotone"
              dataKey="feels"
              name="Feels like"
              stroke="var(--heat-hot)"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="temp"
              name="Temperature"
              stroke="var(--leaf)"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        &ldquo;Feels like&rdquo; adds the effect of humidity and wind – it is what your body
        experiences.
      </p>
    </SectionCard>
  );
}
