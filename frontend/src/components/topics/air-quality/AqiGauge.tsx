type Props = {
  aqi: number;
};

export function AqiGauge({ aqi }: Props) {
  const pct = Math.min(Math.max(aqi, 0), 500) / 500;
  const angle = -90 + pct * 180;

  const r = 78;
  const cx = 110;
  const cy = 110;

  const arc = (from: number, to: number, color: string, key: string) => {
    const p = (t: number) => {
      const a = Math.PI * (1 + t);
      return `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`;
    };

    return (
      <path
        key={key}
        d={`M ${p(from)} A ${r} ${r} 0 0 1 ${p(to)}`}
        stroke={color}
        strokeWidth={16}
        strokeLinecap="round"
        fill="none"
      />
    );
  };

  return (
    <div className="relative mx-auto w-[220px]">
      <svg viewBox="0 0 220 130" className="w-full">
        {arc(0.02, 0.16, "#22c55e", "good")}
        {arc(0.18, 0.32, "#84cc16", "satisfactory")}
        {arc(0.34, 0.48, "#eab308", "moderate")}
        {arc(0.5, 0.64, "#f97316", "poor")}
        {arc(0.66, 0.8, "#ef4444", "very-poor")}
        {arc(0.82, 0.98, "#991b1b", "severe")}

        <g transform={`rotate(${angle} ${cx} ${cy})`}>
          <line
            x1={cx}
            y1={cy}
            x2={cx}
            y2={cy - 58}
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            opacity={0.35}
          />
        </g>

        <circle cx={cx} cy={cy} r={5} fill="currentColor" opacity={0.35} />
      </svg>

      <div className="pointer-events-none absolute inset-x-0 bottom-1 text-center">
        <div className="font-display text-4xl font-semibold text-foreground">
          {aqi}
          <span className="text-base font-normal text-muted-foreground">/500</span>
        </div>

        <div className="text-xs tracking-wide text-muted-foreground">AQI</div>
      </div>
    </div>
  );
}
