import { useState } from "react";
import { Command, Leaf, Menu, X } from "lucide-react";

import { HeaderTools } from "@/components/account/HeaderTools";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/topics", label: "Topics" },
  { href: "/report", label: "Eco Report" },
  { href: "/map", label: "Live Map" },
  { href: "/challenges", label: "Challenges" },
  { href: "/about", label: "About" },
];

/** Shared header for the newer pages (Eco Report, Map, Water, About). */
export function SiteHeader({ active }: { active?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3">
        <a href="/" className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <Leaf className="size-5" />
          </span>
          <span>
            <span className="block font-display text-lg font-extrabold leading-none text-emerald-900 dark:text-emerald-200">
              Eco Conscious
            </span>
            <span className="block text-[10px] text-muted-foreground">
              People. Planet. Positive Change.
            </span>
          </span>
        </a>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground",
                active === l.href &&
                  "bg-emerald-50 font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
              )}
            >
              {l.label}
            </a>
          ))}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("eco:command"))}
            className="ml-2 inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground hover:bg-secondary"
            title="Quick search"
          >
            <Command className="size-3.5" /> Ctrl K
          </button>
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <HeaderTools compact />
          <button
            type="button"
            className="grid size-9 place-items-center rounded-full lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-border px-5 pb-3 lg:hidden" aria-label="Main mobile">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className={cn(
                "block rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground",
                active === l.href &&
                  "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
              )}
            >
              {l.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-card">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <span className="flex items-center gap-2 font-semibold text-foreground">
          <Leaf className="size-4 text-emerald-700 dark:text-emerald-300" /> Eco Conscious
        </span>
        <nav className="flex flex-wrap gap-4">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="hover:text-foreground">
              {l.label}
            </a>
          ))}
        </nav>
        <span>© {new Date().getFullYear()} Eco Conscious</span>
      </div>
    </footer>
  );
}
