import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props {
  icon: LucideIcon;
  iconClassName?: string;
  title: string;
  subtitle?: string;
  className?: string;
  children: ReactNode;
}

export function SectionCard({
  icon: Icon,
  iconClassName,
  title,
  subtitle,
  className,
  children,
}: Props) {
  return (
    <section
      className={cn(
        "flex flex-col rounded-2xl border border-border bg-card p-5 shadow-card",
        className,
      )}
    >
      <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <Icon className={cn("size-6 shrink-0 text-heat-hot", iconClassName)} />
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold text-foreground">{title}</h2>
          {subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}
        </div>
      </header>
      <div className="mt-4 flex-1">{children}</div>
    </section>
  );
}
