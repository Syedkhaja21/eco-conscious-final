import {
  ShieldCheck,
  AlertTriangle,
  Thermometer,
  Users,
  Zap,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { SectionCard } from "./SectionCard";
import type { HeatRiskReport } from "@/data/heatRisk";

const IMPACT_ICONS: LucideIcon[] = [Thermometer, Users, Zap, Wind];

export function HeatRiskLevelCard({ report }: { report: HeatRiskReport }) {
  return (
    <SectionCard
      icon={ShieldCheck}
      iconClassName="text-leaf"
      title="Heat Risk Level"
      subtitle="Based on the predicted heat island and today's feels-like temperature"
    >
      <div className="rounded-xl bg-risk-soft p-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <h3 className="text-2xl font-extrabold text-risk">{report.riskLevel}</h3>
          <AlertTriangle className="size-7 shrink-0 text-risk" />
        </div>
        <p className="mt-2 text-sm text-risk-ink">{report.riskSummary}</p>
      </div>

      <div className="mt-4">
        <h4 className="text-sm font-bold text-foreground">Possible Impacts</h4>
        <ul className="mt-2 space-y-2.5">
          {report.impacts.map((impact, i) => {
            const Icon = IMPACT_ICONS[i % IMPACT_ICONS.length]!;
            return (
              <li key={impact} className="flex items-start gap-3">
                <Icon className="mt-0.5 size-4 shrink-0 text-heat-hot" />
                <span className="min-w-0 text-sm text-foreground">{impact}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </SectionCard>
  );
}
