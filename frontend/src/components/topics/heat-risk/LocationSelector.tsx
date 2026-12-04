import { useState } from "react";
import { MapPin, Search } from "lucide-react";
import { LOCATIONS } from "@/data/heatRisk";

interface Props {
  country: string;
  city: string;
  onAnalyze: (country: string, city: string) => void;
}

export function LocationSelector({ country, city, onAnalyze }: Props) {
  const [draftCountry, setDraftCountry] = useState(country);
  const [draftCity, setDraftCity] = useState(city);

  const cities = LOCATIONS[draftCountry] ?? [];

  return (
    <div className="relative z-10 mx-auto -mt-20 max-w-[1180px] px-4 md:px-8">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onAnalyze(draftCountry, draftCity);
        }}
        className="rounded-2xl border border-border bg-panel p-4 shadow-panel md:p-5"
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="flex min-w-0 items-center gap-2 md:pr-2">
            <MapPin className="size-5 shrink-0 text-heat-hot" />
            <span className="truncate text-sm font-semibold text-foreground">
              Select a Location
            </span>
          </div>

          <label className="min-w-0 flex-1">
            <span className="sr-only">Country</span>
            <select
              value={draftCountry}
              onChange={(e) => {
                const next = e.target.value;
                setDraftCountry(next);
                setDraftCity(LOCATIONS[next]?.[0] ?? "");
              }}
              className="w-full rounded-xl border border-input bg-card px-3 py-2.5 text-sm text-foreground outline-none focus:border-heat-hot"
            >
              {Object.keys(LOCATIONS).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="min-w-0 flex-1">
            <span className="sr-only">City</span>
            <select
              value={draftCity}
              onChange={(e) => setDraftCity(e.target.value)}
              className="w-full rounded-xl border border-input bg-card px-3 py-2.5 text-sm text-foreground outline-none focus:border-heat-hot"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-heat-hot px-5 py-2.5 text-sm font-semibold text-hero-ink transition-colors hover:bg-heat-hot-strong"
          >
            <Search className="size-4" />
            Get Heat Risk Analysis
          </button>
        </div>
      </form>
    </div>
  );
}
