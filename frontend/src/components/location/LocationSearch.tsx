import { useState, type FormEvent } from "react";
import { Loader2, LocateFixed, MapPin, Search } from "lucide-react";

import { searchLocations, type EcoLocation } from "@/lib/api";
import { cn } from "@/lib/utils";

export type PlaceSelection = {
  q?: string;
  lat?: number;
  lon?: number;
  label?: string;
};

const PINCODE = /^\s*[1-9]\d{2}\s?\d{3}\s*$/;
const COORDS =
  /^\s*[-+]?\d{1,2}(\.\d+)?\s*°?\s*[NS]?\s*[,;\s]\s*[-+]?\d{1,3}(\.\d+)?\s*°?\s*[EW]?\s*$/i;

/**
 * One search box for everything: 6-digit pincode, "lat, lon", a place name,
 * or the browser's GPS ("My location").
 */
export function LocationSearch({
  onSelect,
  initialValue = "",
  compact = false,
  dark = false,
  examples = ["500032", "110001", "17.385, 78.487", "Mumbai"],
  className,
}: {
  onSelect: (selection: PlaceSelection) => void;
  initialValue?: string;
  compact?: boolean;
  dark?: boolean;
  examples?: string[];
  className?: string;
}) {
  const [value, setValue] = useState(initialValue);
  const [busy, setBusy] = useState<"search" | "gps" | null>(null);
  const [error, setError] = useState("");
  const [choices, setChoices] = useState<EcoLocation[]>([]);

  const submit = async (event?: FormEvent, text = value) => {
    event?.preventDefault();
    const q = text.trim();
    setError("");
    setChoices([]);
    if (!q) {
      setError("Type a pincode, coordinates or a place name.");
      return;
    }
    if (PINCODE.test(q) || COORDS.test(q)) {
      onSelect({ q });
      return;
    }
    if (/^\d+$/.test(q)) {
      setError("An Indian pincode has exactly 6 digits, e.g. 500032.");
      return;
    }
    setBusy("search");
    try {
      const results = await searchLocations(q);
      const [first] = results;
      if (results.length === 1 && first) {
        onSelect({ lat: first.latitude, lon: first.longitude, label: first.label });
      } else {
        setChoices(results);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed.");
    } finally {
      setBusy(null);
    }
  };

  const useGps = () => {
    setError("");
    setChoices([]);
    if (!("geolocation" in navigator)) {
      setError("Your browser does not support location access.");
      return;
    }
    setBusy("gps");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(null);
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lon = Number(pos.coords.longitude.toFixed(5));
        setValue(`${lat}, ${lon}`);
        onSelect({ lat, lon });
      },
      (err) => {
        setBusy(null);
        setError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission was denied. Allow it in the browser, or type a pincode."
            : "Couldn't get your location. Try again or type a pincode.",
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 300000 },
    );
  };

  return (
    <div className={cn("relative w-full", className)}>
      <form
        onSubmit={submit}
        className={cn(
          "flex w-full items-center gap-2 rounded-2xl border p-1.5 shadow-sm",
          dark ? "border-white/15 bg-white/10 backdrop-blur" : "border-border bg-card",
        )}
      >
        <MapPin
          className={cn("ml-2 size-5 shrink-0", dark ? "text-emerald-300" : "text-primary")}
        />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={
            compact
              ? "Pincode, coordinates or place"
              : "Pincode (500032), coordinates (17.38, 78.48) or a place"
          }
          aria-label="Pincode, coordinates or place name"
          className={cn(
            "min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none",
            dark
              ? "text-white placeholder:text-white/50"
              : "text-foreground placeholder:text-muted-foreground",
          )}
        />
        <button
          type="button"
          onClick={useGps}
          disabled={busy !== null}
          title="Use my location"
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition disabled:opacity-60",
            dark
              ? "bg-white/10 text-white hover:bg-white/20"
              : "bg-secondary text-foreground hover:bg-secondary/70",
          )}
        >
          {busy === "gps" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <LocateFixed className="size-4" />
          )}
          {!compact && <span className="hidden sm:inline">My location</span>}
        </button>
        <button
          type="submit"
          disabled={busy !== null}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
        >
          {busy === "search" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Search className="size-4" />
          )}
          {!compact && <span>Check</span>}
        </button>
      </form>

      {examples.length > 0 && !compact && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          <span className={dark ? "text-white/60" : "text-muted-foreground"}>Try:</span>
          {examples.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => {
                setValue(ex);
                void submit(undefined, ex);
              }}
              className={cn(
                "rounded-full border px-2.5 py-0.5 font-medium transition",
                dark
                  ? "border-white/15 text-white/80 hover:bg-white/10"
                  : "border-border text-muted-foreground hover:border-primary hover:text-primary",
              )}
            >
              {ex}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p
          role="alert"
          className={cn(
            "mt-2 text-xs font-medium",
            dark ? "text-amber-300" : "text-red-600 dark:text-red-400",
          )}
        >
          {error}
        </p>
      )}

      {choices.length > 0 && (
        <ul className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-xl">
          {choices.map((c) => (
            <li key={`${c.latitude},${c.longitude}`}>
              <button
                type="button"
                onClick={() => {
                  setChoices([]);
                  setValue(c.label);
                  onSelect({ lat: c.latitude, lon: c.longitude, label: c.label });
                }}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm hover:bg-secondary"
              >
                <MapPin className="size-4 shrink-0 text-primary" />
                {c.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
