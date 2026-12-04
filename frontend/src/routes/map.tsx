import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CircleMarker, LayerGroup, Map as LeafletMap } from "leaflet";
import leafletCss from "leaflet/dist/leaflet.css?url";
import { Bot, Layers, Loader2, MapPin, Radar, X } from "lucide-react";

import { SiteHeader } from "@/components/layout/SiteHeader";
import { LocationSearch, type PlaceSelection } from "@/components/location/LocationSearch";
import {
  aqiColor,
  getReport,
  rememberPlace,
  scoreColor,
  searchLocations,
  uhiColor,
  type EcoReport,
} from "@/lib/api";

type MapSearch = { lat?: number | undefined; lon?: number | undefined };

type City = { c: string; n: string; la: number; lo: number; u: number };

export const Route = createFileRoute("/map")({
  validateSearch: (s: Record<string, unknown>): MapSearch => {
    const n = (v: unknown) =>
      typeof v === "number" ? v : typeof v === "string" && v !== "" ? Number(v) : NaN;
    const lat = n(s["lat"]);
    const lon = n(s["lon"]);
    return Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : {};
  },
  head: () => ({
    meta: [
      { title: "Live Map | Eco Conscious" },
      {
        name: "description",
        content:
          "World map of urban heat islands in 6,021 cities. Click anywhere for live air, heat and soil data.",
      },
    ],
    links: [{ rel: "stylesheet", href: leafletCss }],
  }),
  component: MapPage,
});

const LEGEND = [
  { label: "< 1 °C · Low", color: uhiColor(0) },
  { label: "1–2.5 °C · Moderate", color: uhiColor(1.5) },
  { label: "2.5–4 °C · High", color: uhiColor(3) },
  { label: "> 4 °C · Very high", color: uhiColor(5) },
];

function MapPage() {
  const search = Route.useSearch();
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const pinRef = useRef<CircleMarker | null>(null);
  const cityLayer = useRef<LayerGroup | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const [showCities, setShowCities] = useState(true);
  const [cityCount, setCityCount] = useState(0);
  const [selected, setSelected] = useState<{ lat: number; lon: number; city?: City } | null>(null);
  const [report, setReport] = useState<EcoReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const inspect = useCallback(async (lat: number, lon: number, city?: City) => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    pinRef.current?.remove();
    pinRef.current = L.circleMarker([lat, lon], {
      radius: 10,
      color: "#ffffff",
      weight: 3,
      fillColor: "#0f766e",
      fillOpacity: 1,
    }).addTo(map);
    setSelected({ lat, lon, ...(city ? { city } : {}) });
    setReport(null);
    setError("");
    setLoading(true);
    try {
      const r = await getReport({ lat: Number(lat.toFixed(5)), lon: Number(lon.toFixed(5)) });
      setReport(r);
      rememberPlace({
        latitude: r.location.latitude,
        longitude: r.location.longitude,
        label: r.location.label,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load data here.");
    } finally {
      setLoading(false);
    }
  }, []);

  // create the map once (Leaflet only runs in the browser)
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const L = await import("leaflet");
      if (cancelled || !mapEl.current || mapRef.current) return;
      leafletRef.current = L;
      const start: [number, number] =
        search.lat !== undefined && search.lon !== undefined
          ? [search.lat, search.lon]
          : [22.5, 79];
      const map = L.map(mapEl.current, {
        worldCopyJump: true,
        preferCanvas: true,
        zoomControl: false,
      }).setView(start, search.lat !== undefined ? 9 : 5);
      L.control.zoom({ position: "bottomleft" }).addTo(map);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      mapRef.current = map;
      map.on("click", (e) => void inspect(e.latlng.lat, e.latlng.lng));

      const layer = L.layerGroup().addTo(map);
      cityLayer.current = layer;
      try {
        const cities: City[] = await fetch("/data/heat-cities.json").then((r) => r.json());
        if (cancelled) return;
        const renderer = L.canvas({ padding: 0.5 });
        for (const c of cities) {
          L.circleMarker([c.la, c.lo], {
            renderer,
            radius: 4.5,
            weight: 0,
            fillColor: uhiColor(c.u),
            fillOpacity: 0.85,
          })
            .bindTooltip(
              `<strong>${c.c}</strong>, ${c.n}<br/>Heat island ${c.u > 0 ? "+" : ""}${c.u} °C`,
            )
            .on("click", (e) => {
              L.DomEvent.stopPropagation(e);
              void inspect(c.la, c.lo, c);
            })
            .addTo(layer);
        }
        setCityCount(cities.length);
      } catch {
        /* city layer is optional */
      }
      if (search.lat !== undefined && search.lon !== undefined)
        void inspect(search.lat, search.lon);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = cityLayer.current;
    if (!map || !layer) return;
    if (showCities) layer.addTo(map);
    else layer.remove();
  }, [showCities]);

  const flyTo = async (sel: PlaceSelection) => {
    let lat = sel.lat;
    let lon = sel.lon;
    if ((lat === undefined || lon === undefined) && sel.q) {
      try {
        const [first] = await searchLocations(sel.q);
        if (first) {
          lat = first.latitude;
          lon = first.longitude;
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Place not found.");
        return;
      }
    }
    if (lat === undefined || lon === undefined) return;
    mapRef.current?.flyTo([lat, lon], 10, { duration: 1.2 });
    void inspect(lat, lon);
  };

  return (
    <div className="flex h-screen flex-col bg-slate-950 dark:bg-secondary">
      <SiteHeader active="/map" />
      <div className="relative flex-1">
        <div ref={mapEl} className="absolute inset-0 z-0" aria-label="Interactive map" />

        {/* control panel */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[500] p-3 sm:p-4">
          <div className="pointer-events-auto max-w-md rounded-2xl border border-white/10 bg-slate-950/85 p-4 text-white shadow-2xl backdrop-blur">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
              <Layers className="size-4" /> Live heat-island map
            </p>
            <p className="mt-1 text-xs text-white/70">
              {cityCount ? `${cityCount.toLocaleString()} cities` : "Cities"} coloured by measured
              urban heat island. Click anywhere for live data.
            </p>
            <div className="mt-3">
              <LocationSearch dark compact examples={[]} onSelect={(sel) => void flyTo(sel)} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
              {LEGEND.map((l) => (
                <span key={l.label} className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full" style={{ background: l.color }} />{" "}
                  {l.label}
                </span>
              ))}
              <label className="ml-auto flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showCities}
                  onChange={(e) => setShowCities(e.target.checked)}
                />
                Show cities
              </label>
            </div>
          </div>
        </div>

        {/* inspector */}
        {selected && (
          <aside className="absolute bottom-24 right-3 z-[500] w-[min(360px,calc(100vw-1.5rem))] rounded-2xl border border-border bg-card p-4 shadow-2xl sm:bottom-auto sm:top-4">
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                pinRef.current?.remove();
              }}
              className="absolute right-3 top-3 rounded-full p-1 hover:bg-secondary"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
            <p className="flex items-center gap-1.5 pr-6 text-sm font-bold">
              <MapPin className="size-4 text-emerald-700 dark:text-emerald-300" />
              {report?.location.label ??
                selected.city?.c ??
                `${selected.lat.toFixed(3)}, ${selected.lon.toFixed(3)}`}
            </p>
            {selected.city && (
              <p className="mt-1 text-xs text-muted-foreground">
                Measured heat island in dataset: {selected.city.u > 0 ? "+" : ""}
                {selected.city.u} °C
              </p>
            )}
            {loading && (
              <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Fetching live data…
              </p>
            )}
            {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
            {report && (
              <>
                <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                  <Tile
                    label="Eco Score"
                    value={report.score.score ?? "–"}
                    color={scoreColor(report.score.score)}
                    sub={report.score.label}
                  />
                  <Tile
                    label="AQI now"
                    value={report.air.ok ? report.air.data.aqi.value : "–"}
                    color={aqiColor(report.air.ok ? report.air.data.aqi.value : null)}
                    sub={report.air.ok ? report.air.data.aqi.category : "unavailable"}
                  />
                  <Tile
                    label="Feels like"
                    value={
                      report.weather.ok && report.weather.data.feels_like_c != null
                        ? `${Math.round(report.weather.data.feels_like_c)}°`
                        : "–"
                    }
                    sub={
                      report.weather.ok
                        ? (report.weather.data.heat_stress?.level ?? "")
                        : "unavailable"
                    }
                  />
                  <Tile
                    label="Heat island (ML)"
                    value={
                      report.heat.ok
                        ? `${report.heat.data.uhi_c > 0 ? "+" : ""}${report.heat.data.uhi_c.toFixed(1)}°`
                        : "–"
                    }
                    color={report.heat.ok ? uhiColor(report.heat.data.uhi_c) : undefined}
                    sub={report.heat.ok ? report.heat.data.level : ""}
                  />
                </div>
                <div className="mt-3 flex gap-2">
                  <a
                    href={`/report?lat=${report.location.latitude}&lon=${report.location.longitude}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                  >
                    <Radar className="size-4" /> Full report
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent("eco:ask", {
                          detail: {
                            text: `Tell me about the environment at ${report.location.label}.`,
                            location: {
                              latitude: report.location.latitude,
                              longitude: report.location.longitude,
                              label: report.location.label,
                            },
                          },
                        }),
                      )
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-semibold hover:bg-secondary"
                  >
                    <Bot className="size-4" /> Ask AI
                  </button>
                </div>
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

function Tile({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string | number;
  sub?: string;
  color?: string | undefined;
}) {
  return (
    <div className="rounded-xl bg-secondary/70 p-2">
      <div className="text-[10px] text-muted-foreground">{label}</div>
      <div className="text-xl font-extrabold" style={color ? { color } : undefined}>
        {value}
      </div>
      {sub && <div className="truncate text-[10px] font-semibold">{sub}</div>}
    </div>
  );
}
