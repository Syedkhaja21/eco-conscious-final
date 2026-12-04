import { BarChart3 } from "lucide-react";
import { SectionCard } from "./SectionCard";

const MAX_UHI = 5;

export function UhiGaugeCard({ uhi }: { uhi: number }) {
  const radius = 88;
  const circumference = Math.PI * radius;
  const filled = Math.min(Math.max(uhi, 0) / MAX_UHI, 1) * circumference;

  return (
    <SectionCard
      icon={BarChart3}
      iconClassName="text-heat-warm"
      title="Urban Heat Impact (UHI)"
      subtitle="Predicted by the Eco Conscious ML model (6,021 cities)"
    >
      <div className="flex flex-col items-center">
        <div className="relative w-full max-w-[240px]">
          <svg
            viewBox="0 0 220 120"
            className="w-full"
            role="img"
            aria-label={`Estimated urban heat island effect ${uhi} degrees Celsius`}
          >
            <defs>
              <linearGradient id="uhiGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="var(--heat-warm)" />
                <stop offset="100%" stopColor="var(--heat-hot-strong)" />
              </linearGradient>
            </defs>
            <path
              d="M 22 108 A 88 88 0 0 1 198 108"
              fill="none"
              stroke="var(--gauge-track)"
              strokeWidth="22"
              strokeLinecap="round"
            />
            <path
              d="M 22 108 A 88 88 0 0 1 198 108"
              fill="none"
              stroke="url(#uhiGradient)"
              strokeWidth="22"
              strokeLinecap="round"
              strokeDasharray={`${filled} ${circumference}`}
            />
          </svg>
          <div className="absolute inset-x-0 bottom-0 text-center">
            <p className="text-3xl font-extrabold text-foreground">
              {uhi >= 0 ? "+" : ""}
              {uhi.toFixed(1)} °C
            </p>
          </div>
        </div>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Urban Heat Island Effect (predicted)
        </p>

        <p className="mt-6 rounded-xl bg-heat-soft px-4 py-3 text-center text-sm text-heat-hot-strong">
          {uhi >= 0
            ? `This area is predicted to be about ${uhi.toFixed(1)} °C warmer than its surroundings – mostly because of concrete, traffic and waste heat.`
            : "This area is predicted to be slightly cooler than its surroundings."}
        </p>
      </div>
    </SectionCard>
  );
}
