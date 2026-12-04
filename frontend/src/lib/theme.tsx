import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

import { cn } from "@/lib/utils";

export const THEME_KEY = "eco-conscious:theme";

/**
 * Runs before the page paints (inlined in <head>) so dark mode never flashes
 * white. Uses the saved choice, otherwise the computer's setting.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('${THEME_KEY}');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark');}catch(e){}})();`;

export function isDark() {
  return typeof document !== "undefined" && document.documentElement.classList.contains("dark");
}

export function setTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  try {
    window.localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent("eco:theme", { detail: dark }));
}

export function useDarkMode(): [boolean, (dark: boolean) => void] {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(isDark());
    const onChange = () => setDark(isDark());
    window.addEventListener("eco:theme", onChange);
    return () => window.removeEventListener("eco:theme", onChange);
  }, []);
  return [dark, setTheme];
}

/** Sun / moon button that switches between light and dark mode. */
export function ThemeToggle({ className }: { className?: string }) {
  const [dark, set] = useDarkMode();
  return (
    <button
      type="button"
      onClick={() => set(!dark)}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition hover:bg-secondary hover:text-foreground",
        className,
      )}
    >
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}
