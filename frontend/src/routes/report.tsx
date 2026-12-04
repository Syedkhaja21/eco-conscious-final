import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Check,
  Download,
  Link2,
  Loader2,
  Map as MapIcon,
  MapPinned,
  Radar,
  Thermometer,
} from "lucide-react";

import { SiteFooter, SiteHeader } from "@/components/layout/SiteHeader";
import { LocationSearch, type PlaceSelection } from "@/components/location/LocationSearch";
import { WhatIfSimulator } from "@/components/heat/WhatIfSimulator";
import { ComparePanel } from "@/components/report/ComparePanel";
import {
  AirCard,
  Card,
  HighlightsCard,
  ScoreCard,
  SoilCard,
  Unavailable,
  WeatherCard,
} from "@/components/report/ReportCards";
import { getReport, recallPlace, rememberPlace, type EcoReport } from "@/lib/api";

type ReportSearch = {
  q?: string | undefined;
  lat?: number | undefined;
  lon?: number | undefined;
  office?: string | undefined;
};

export const Route = createFileRoute("/report")({
  validateSearch: (search: Record<string, unknown>): ReportSearch => {
    const num = (v: unknown) => {
      const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
      return Number.isFinite(n) ? n : undefined;
    };
    return {
      q:
        typeof search["q"] === "string"
          ? search["q"]
          : typeof search["q"] === "number"
            ? String(search["q"])
            : undefined,
      lat: num(search["lat"]),
      lon: num(search["lon"]),
      office: typeof search["office"] === "string" ? search["office"] : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "Eco Report Card | Eco Conscious" },
      {
        name: "description",
        content:
          "Air quality, heat, soil and an Eco Score for any pincode, coordinates or your current location.",
      },
    ],
  }),
  component: ReportPage,
});

function ReportPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/report" });
  const [report, setReport] = useState<EcoReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastPlace, setLastPlace] = useState<ReturnType<typeof recallPlace>>(null);
  const hasQuery = Boolean(search.q) || (search.lat !== undefined && search.lon !== undefined);

  useEffect(() => setLastPlace(recallPlace()), []);

  useEffect(() => {
    if (!hasQuery) {
      setReport(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError("");
    getReport({
      ...(search.q ? { q: search.q } : {}),
      ...(search.lat !== undefined && search.lon !== undefined
        ? { lat: search.lat, lon: search.lon }
        : {}),
      ...(search.office ? { office: search.office } : {}),
    })
      .then((r) => {
        if (cancelled) return;
        setReport(r);
        rememberPlace({
          latitude: r.location.latitude,
          longitude: r.location.longitude,
          label: r.location.label,
          query: search.q ?? `${r.location.latitude}, ${r.location.longitude}`,
        });
      })
      .catch((e: Error) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [search.q, search.lat, search.lon, search.office, hasQuery]);

  const go = (sel: PlaceSelection) => {
    void navigate({
      search: sel.q ? { q: sel.q } : { lat: sel.lat, lon: sel.lon },
    });
  };

  return (
    <div className="min-h-screen bg-[#f6f8f4] dark:bg-[#121310] text-foreground">
      <SiteHeader active="/report" />

      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(52,211,153,0.25),transparent_45%)]" />
        <div className="relative mx-auto max-w-5xl px-5 py-10">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">
            <Radar className="size-4" /> Eco Report Card
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-white md:text-4xl">
            How healthy is the environment where you are?
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-emerald-100/90">
            Air quality, heat, soil and an Eco Score for any Indian pincode, any coordinates on
            Earth, or your exact location.
          </p>
          <div className="mt-5 max-w-3xl">
            <LocationSearch
              key={search.q ?? `${search.lat},${search.lon}`}
              dark
              initialValue={search.q ?? ""}
              onSelect={go}
            />
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-5 py-8">
        {!hasQuery && <EmptyState lastPlace={lastPlace} onPick={(q) => go({ q })} />}

        {loading && (
          <div className="grid place-items-center gap-3 py-24 text-muted-foreground">
            <Loader2 className="size-8 animate-spin text-emerald-700 dark:text-emerald-300" />
            <p className="text-sm">Collecting live air, weather and soil data…</p>
          </div>
        )}

        {error && !loading && (
          <div className="mx-auto max-w-xl">
            <Unavailable message={error} />
          </div>
        )}

        {report && !loading && (
          <ReportView
            report={report}
            onOffice={(office) => void navigate({ search: { q: search.q, office } })}
          />
        )}
      </main>

      <SiteFooter />
    </div>
  );
}

function EmptyState({
  lastPlace,
  onPick,
}: {
  lastPlace: ReturnType<typeof recallPlace>;
  onPick: (q: string) => void;
}) {
  const items = [
    {
      icon: <Radar className="size-5" />,
      title: "Eco Score",
      text: "One 0–100 number for air, heat, soil and greenery.",
    },
    {
      icon: <Thermometer className="size-5" />,
      title: "Heat + ML",
      text: "Heat stress now and the predicted urban heat island.",
    },
    {
      icon: <MapPinned className="size-5" />,
      title: "Any place",
      text: "19,300 Indian pincodes, coordinates or GPS.",
    },
  ];
  return (
    <div className="mx-auto max-w-4xl text-center">
      {lastPlace && (
        <button
          type="button"
          onClick={() => onPick(lastPlace.query ?? `${lastPlace.latitude}, ${lastPlace.longitude}`)}
          className="mb-8 inline-flex items-center gap-2 rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-4 py-2 text-sm font-semibold text-emerald-900 dark:text-emerald-200 hover:bg-emerald-200 dark:hover:bg-emerald-900/50"
        >
          <MapPinned className="size-4" /> Open your last place: {lastPlace.label}
        </button>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        {items.map((i) => (
          <div
            key={i.title}
            className="rounded-2xl border border-border bg-card p-5 text-left shadow-sm"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
              {i.icon}
            </span>
            <h2 className="mt-3 font-bold text-lg">{i.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{i.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReportView({
  report,
  onOffice,
}: {
  report: EcoReport;
  onOffice: (office: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const loc = report.location;
  const weather = report.weather.ok ? report.weather.data : null;

  const download = async () => {
    if (!ref.current) return;
    setSaving(true);
    try {
      const { toPng } = await import("html-to-image");
      const url = await toPng(ref.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#f6f8f4",
        filter: (node) => !(node instanceof HTMLElement && node.dataset["noExport"] !== undefined),
      });
      const a = document.createElement("a");
      a.href = url;
      a.download = `eco-report-${(loc.pincode ?? loc.label).replace(/[^\w-]+/g, "-").slice(0, 40)}.png`;
      a.click();
    } finally {
      setSaving(false);
    }
  };

  const askAi = () =>
    window.dispatchEvent(
      new CustomEvent("eco:ask", {
        detail: {
          text: `Explain the Eco Report for ${loc.label} in simple words. What should I be careful about today?`,
          location: { latitude: loc.latitude, longitude: loc.longitude, label: loc.label },
        },
      }),
    );

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-end gap-2" data-no-export>
        <ToolbarButton
          onClick={askAi}
          icon={<Bot className="size-4" />}
          label="Ask AI about this place"
          primary
        />
        <ToolbarButton
          onClick={download}
          icon={
            saving ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />
          }
          label="Download image"
        />
        <ToolbarButton
          onClick={async () => {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
          }}
          icon={copied ? <Check className="size-4" /> : <Link2 className="size-4" />}
          label={copied ? "Copied!" : "Copy link"}
        />
        <a
          href={`/map?lat=${loc.latitude}&lon=${loc.longitude}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-sm font-semibold hover:bg-secondary"
        >
          <MapIcon className="size-4" /> Open on map
        </a>
      </div>

      <div ref={ref} className="space-y-5">
        <ScoreCard score={report.score} location={loc} />

        {loc.approximate && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
            <span>📍 {loc.note}</span>
            {loc.offices && loc.offices.length > 1 && (
              <select
                data-no-export
                className="rounded-lg border border-amber-300 dark:border-amber-700/60 bg-white dark:bg-card px-2 py-1 text-sm"
                value={loc.area ?? ""}
                onChange={(e) => e.target.value && onOffice(e.target.value)}
              >
                <option value="">Pick your area for a closer point…</option>
                {loc.offices.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <AirCard
              now={report.air.ok ? report.air.data : null}
              forecast={report.air_forecast.ok ? report.air_forecast.data : null}
            />
          </div>
          {weather ? (
            <WeatherCard weather={weather} />
          ) : (
            <Card icon={<Thermometer className="size-5" />} title="Weather & heat stress">
              <Unavailable message={report.weather.ok ? "" : report.weather.error} />
            </Card>
          )}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <SoilCard soil={report.soil.ok ? report.soil.data : null} weather={weather} />
          <HighlightsCard items={report.highlights} />
        </div>

        {report.heat.ok ? (
          <WhatIfSimulator
            latitude={loc.latitude}
            longitude={loc.longitude}
            baseline={report.heat.data}
            placeLabel={loc.label}
          />
        ) : (
          <Unavailable message={report.heat.error} />
        )}

        <p className="text-[11px] text-muted-foreground">
          Sources: {report.sources.join(" · ")}. Generated{" "}
          {new Date(report.generated_at).toLocaleString()}.
        </p>
      </div>

      <div className="mt-6" data-no-export>
        <ComparePanel report={report} />
      </div>
    </div>
  );
}

function ToolbarButton({
  onClick,
  icon,
  label,
  primary,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        primary
          ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          : "inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-sm font-semibold hover:bg-secondary"
      }
    >
      {icon}
      {label}
    </button>
  );
}
