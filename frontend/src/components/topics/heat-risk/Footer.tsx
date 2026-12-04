import { Leaf, Github, Linkedin, Twitter, Instagram } from "lucide-react";

const SOCIALS = [
  { label: "GitHub", icon: Github },
  { label: "LinkedIn", icon: Linkedin },
  { label: "Twitter", icon: Twitter },
  { label: "Instagram", icon: Instagram },
];

export function Footer() {
  return (
    <footer className="mt-10 border-t border-border bg-card">
      <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 md:grid-cols-3 md:items-center md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-leaf-soft">
            <Leaf className="size-4 text-leaf" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-base font-extrabold text-foreground">
              Eco Conscious
            </span>
            <span className="block truncate text-[11px] text-muted-foreground">
              Smarter People. A Healthier Planet.
            </span>
          </span>
        </div>

        <p className="text-sm text-muted-foreground md:text-center">
          Together for a Cooler, Greener, Healthier Tomorrow.
        </p>

        <div className="flex flex-wrap items-center gap-4 md:justify-end">
          <a href="/about" className="text-sm text-muted-foreground hover:text-foreground">
            About
          </a>
          <a href="/topics" className="text-sm text-muted-foreground hover:text-foreground">
            Topics
          </a>
          {SOCIALS.map((s) => (
            <a
              key={s.label}
              href="#"
              aria-label={s.label}
              className="text-muted-foreground hover:text-foreground"
            >
              <s.icon className="size-4" />
            </a>
          ))}
        </div>
      </div>
      <p className="mx-auto max-w-[1440px] px-4 pb-6 text-xs text-muted-foreground md:px-8">
        Weather is live (Open-Meteo); heat-island values are predictions from our student ML model –
        not official heat warnings. Always follow guidance from local authorities.
      </p>
    </footer>
  );
}
