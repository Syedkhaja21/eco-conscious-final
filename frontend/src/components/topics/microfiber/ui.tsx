import type { ReactNode } from "react";
import { Info } from "lucide-react";

import { cn } from "@/lib/utils";

/** Shared presentational primitives for the microfiber infographic. */

export function Panel({
  children,
  className,
  as: Tag = "section",
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
}) {
  return (
    <Tag
      className={cn(
        "rounded-2xl border border-mf-line bg-mf-panel p-5 shadow-[0_1px_2px_oklch(0.28_0.09_258/0.06)] sm:p-6",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export function PanelTitle({
  icon: Icon,
  children,
  level = 2,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  children: ReactNode;
  level?: 2 | 3;
}) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-mf-tint text-mf-blue">
        <Icon className="size-5" aria-hidden />
      </span>
      <Heading className="text-xl font-bold leading-tight tracking-tight text-mf-ink">
        {children}
      </Heading>
    </div>
  );
}

export function Caption({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-sm leading-relaxed text-mf-body">{children}</p>;
}

export function Bullet({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-3 text-[15px] leading-relaxed text-mf-body">
      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-mf-blue" aria-hidden />
      <span>{children}</span>
    </li>
  );
}

export function InfoNote({
  children,
  tone = "blue",
  icon = true,
}: {
  children: ReactNode;
  tone?: "blue" | "green";
  icon?: boolean;
}) {
  return (
    <div
      className={cn(
        "mt-4 flex gap-3 rounded-xl p-4 text-[15px] leading-relaxed text-mf-ink",
        tone === "green" ? "bg-mf-tint-green" : "bg-mf-tint",
      )}
    >
      {icon && <Info className="mt-0.5 size-4 shrink-0 text-mf-blue" aria-hidden />}
      <div>{children}</div>
    </div>
  );
}

export function Source({ children }: { children: ReactNode }) {
  return <p className="mt-3 text-xs text-mf-body/80">{children}</p>;
}

/** Horizontal bar row used by the region and country rankings. */
export function BarRow({
  label,
  value,
  max,
  color,
  rank,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  rank?: number;
}) {
  const pct = Math.round((value / max) * 100);
  return (
    <li className="flex items-center gap-3 py-1.5">
      {rank !== undefined && (
        <span className="w-5 text-[15px] font-semibold text-mf-ink">{rank}.</span>
      )}
      <span className="w-24 shrink-0 text-[15px] text-mf-ink sm:w-28">{label}</span>
      <span className="h-5 flex-1 overflow-hidden rounded-md bg-mf-tint">
        <span
          className="block h-full rounded-md transition-[width] duration-700"
          style={{ width: `${pct}%`, background: color }}
        />
      </span>
      <span className="w-12 text-right text-[15px] font-semibold tabular-nums text-mf-ink">
        {value}%
      </span>
    </li>
  );
}

export function IconCircle({
  icon: Icon,
  className,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-xl bg-mf-tint text-mf-blue",
        className,
      )}
    >
      <Icon className="size-5" aria-hidden />
    </span>
  );
}
