import { Sun } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { SectionCard } from "./SectionCard";
import type { KeyFactor } from "@/data/heatRisk";

export function KeyFactorsCard({ factors }: { factors: KeyFactor[] }) {
  return (
    <SectionCard
      icon={Sun}
      title="What Drives Heat Islands"
      subtitle="Feature importance of the Eco Conscious ML model"
    >
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
        <div className="h-48 w-48 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid var(--border)",
                  fontSize: 12,
                }}
                formatter={(value: number) => `${value}%`}
              />
              <Pie
                data={factors}
                dataKey="value"
                nameKey="label"
                outerRadius="100%"
                stroke="none"
                isAnimationActive={false}
              >
                {factors.map((f) => (
                  <Cell key={f.label} fill={f.colorVar} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        <ul className="space-y-3">
          {factors.map((f) => (
            <li key={f.label} className="flex items-center gap-3">
              <span
                className="size-3 shrink-0 rounded-full"
                style={{ backgroundColor: f.colorVar }}
              />
              <span className="text-sm font-medium text-foreground">{f.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </SectionCard>
  );
}
