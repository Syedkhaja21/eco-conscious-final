import { useEffect, useState } from "react";
import {
  Bot,
  FileText,
  Globe2,
  Info,
  LayoutGrid,
  MapPin,
  Moon,
  Radar,
  Trophy,
  User,
} from "lucide-react";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { TOPICS } from "@/data/topics";
import { isDark, setTheme } from "@/lib/theme";

const PAGES = [
  { label: "Home", href: "/", icon: Globe2 },
  { label: "All topics", href: "/topics", icon: LayoutGrid },
  { label: "Eco Report (pincode / GPS)", href: "/report", icon: Radar },
  { label: "Live heat-island map", href: "/map", icon: MapPin },
  { label: "Eco challenges & leaderboard", href: "/challenges", icon: Trophy },
  { label: "My account & alerts", href: "/account", icon: User },
  { label: "About the project", href: "/about", icon: Info },
];

const PINCODE = /^\s*[1-9]\d{2}\s?\d{3}\s*$/;
const COORDS = /^\s*[-+]?\d{1,2}(\.\d+)?\s*[,\s]\s*[-+]?\d{1,3}(\.\d+)?\s*$/;

/** Ctrl+K / Cmd+K quick search: pages, topics, pincodes and coordinates. */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("eco:command", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("eco:command", onOpen);
    };
  }, []);

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    window.location.href = href;
  };

  const q = query.trim();
  const isPlace = PINCODE.test(q) || COORDS.test(q);

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput
        placeholder="Search pages, topics, or type a pincode / coordinates…"
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>
          {q.length > 2 ? (
            <button
              type="button"
              className="text-sm text-emerald-700 dark:text-emerald-300 underline"
              onClick={() => go(`/report?q=${encodeURIComponent(q)}`)}
            >
              Open Eco Report for “{q}”
            </button>
          ) : (
            "No results."
          )}
        </CommandEmpty>

        {isPlace && (
          <CommandGroup heading="Location">
            <CommandItem
              value={`report ${q}`}
              onSelect={() => go(`/report?q=${encodeURIComponent(q)}`)}
            >
              <Radar className="mr-2 size-4" /> Eco Report for {q}
            </CommandItem>
            <CommandItem
              value={`ask ${q}`}
              onSelect={() => {
                setOpen(false);
                window.dispatchEvent(
                  new CustomEvent("eco:ask", {
                    detail: { text: `What are the environmental conditions at ${q} today?` },
                  }),
                );
              }}
            >
              <Bot className="mr-2 size-4" /> Ask Eco AI about {q}
            </CommandItem>
          </CommandGroup>
        )}

        <CommandGroup heading="Pages">
          {PAGES.map((p) => (
            <CommandItem key={p.href} value={p.label} onSelect={() => go(p.href)}>
              <p.icon className="mr-2 size-4" /> {p.label}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Topics">
          {TOPICS.map((t) => (
            <CommandItem
              key={t.id}
              value={`${t.title} ${t.summary}`}
              disabled={!t.href}
              onSelect={() => t.href && go(t.href)}
            >
              <t.icon className="mr-2 size-4" /> {t.title}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Assistant">
          <CommandItem
            value="ask eco ai assistant chat"
            onSelect={() => {
              setOpen(false);
              window.dispatchEvent(
                new CustomEvent("eco:ask", { detail: { text: "What can you help me with?" } }),
              );
            }}
          >
            <Bot className="mr-2 size-4" /> Open Eco AI assistant
          </CommandItem>
          <CommandItem
            value="dark mode light mode theme toggle"
            onSelect={() => {
              setOpen(false);
              setTheme(!isDark());
            }}
          >
            <Moon className="mr-2 size-4" /> Toggle dark mode
          </CommandItem>
          <CommandItem
            value="water footprint calculator"
            onSelect={() => go("/water-scarcity#calculator")}
          >
            <FileText className="mr-2 size-4" /> Water footprint calculator
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
