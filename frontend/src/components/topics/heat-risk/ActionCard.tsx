import { useState } from "react";
import { ArrowRight, ChevronDown, Circle, CircleCheck, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ActionGroup } from "@/data/heatRisk";

interface Props {
  group: ActionGroup;
  icon: LucideIcon;
  tone: "leaf" | "sky" | "violet";
}

const TONE = {
  leaf: {
    card: "bg-tone-leaf border-tone-leaf-border",
    icon: "text-leaf",
    cta: "bg-tone-leaf-cta text-leaf-ink hover:bg-tone-leaf-cta-strong",
  },
  sky: {
    card: "bg-tone-sky border-tone-sky-border",
    icon: "text-sky-accent",
    cta: "bg-tone-sky-cta text-sky-ink hover:bg-tone-sky-cta-strong",
  },
  violet: {
    card: "bg-tone-violet border-tone-violet-border",
    icon: "text-violet-accent",
    cta: "bg-tone-violet-cta text-violet-ink hover:bg-tone-violet-cta-strong",
  },
} as const;

export function ActionCard({ group, icon: Icon, tone }: Props) {
  const [expanded, setExpanded] = useState(false);
  const styles = TONE[tone];
  const items = expanded ? [...group.items, ...group.extraItems] : group.items;

  return (
    <section className={cn("flex flex-col rounded-2xl border p-5", styles.card)}>
      <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <Icon className={cn("size-6 shrink-0", styles.icon)} />
        <h3 className="min-w-0 text-base font-bold text-foreground">{group.title}</h3>
      </header>

      <ul className="mt-4 flex-1 space-y-2.5">
        {items.map((item, i) => (
          <li key={item} className="flex items-start gap-2.5">
            {tone === "leaf" ? (
              <CircleCheck className={cn("mt-0.5 size-4 shrink-0", styles.icon)} />
            ) : (
              <Circle className={cn("mt-0.5 size-4 shrink-0", styles.icon)} />
            )}
            <span
              className={cn(
                "min-w-0 text-sm text-foreground",
                i >= group.items.length && "text-muted-foreground",
              )}
            >
              {item}
            </span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="mt-4 flex items-center gap-1.5 self-start text-xs font-semibold text-muted-foreground hover:text-foreground"
      >
        {expanded ? "Show less" : "Show more ideas"}
        <ChevronDown className={cn("size-4 transition-transform", expanded && "rotate-180")} />
      </button>

      <button
        type="button"
        className={cn(
          "mt-3 flex items-center justify-center gap-2 self-center rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors",
          styles.cta,
        )}
      >
        {group.ctaLabel}
        <ArrowRight className="size-4" />
      </button>
    </section>
  );
}
