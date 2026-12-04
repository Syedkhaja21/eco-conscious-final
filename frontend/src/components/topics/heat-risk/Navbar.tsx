import { useState } from "react";
import { Leaf, Search, Menu, X, Wind, Sun, Shirt } from "lucide-react";
import { cn } from "@/lib/utils";
import { HeaderTools } from "@/components/account/HeaderTools";

const NAV_ITEMS = [
  { label: "Home", icon: null, href: "/" },
  { label: "Microfiber", icon: Shirt, href: "/microfiber-pollution" },
  { label: "Deforestation", icon: null, href: "/deforestation" },
  { label: "Soil Health", icon: null, href: "/soil-health" },
  { label: "Heat Risk", icon: Sun, href: "/heat-risk" },
  { label: "Air Quality", icon: Wind, href: "/air-quality" },
  { label: "Challenges", icon: null, href: "/challenges" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const active = "Heat Risk";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card">
      <div className="mx-auto grid max-w-[1440px] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 md:px-8">
        <a href="/" className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-leaf-soft">
            <Leaf className="size-5 text-leaf" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xl font-extrabold tracking-tight text-foreground">
              Eco Conscious
            </span>
            <span className="block truncate text-[11px] text-muted-foreground">
              Smarter People. A Healthier Planet.
            </span>
          </span>
        </a>

        <div className="flex items-center gap-2">
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.label === active;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-1.5 border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                    isActive && "border-heat-hot font-semibold text-heat-hot",
                  )}
                >
                  {Icon ? <Icon className="size-4" /> : null}
                  {item.label}
                </a>
              );
            })}
          </nav>

          <button
            type="button"
            aria-label="Search"
            onClick={() => window.dispatchEvent(new CustomEvent("eco:command"))}
            className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <Search className="size-5" />
          </button>
          <HeaderTools compact />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="grid size-9 place-items-center rounded-full text-muted-foreground lg:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <nav className="border-t border-border px-4 pb-3 lg:hidden">
          {NAV_ITEMS.map((item) => {
            const isActive = item.label === active;
            return (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "block rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground",
                  isActive && "bg-heat-soft font-semibold text-heat-hot",
                )}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      ) : null}
    </header>
  );
}
