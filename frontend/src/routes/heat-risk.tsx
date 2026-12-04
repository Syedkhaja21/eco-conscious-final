import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Landmark, Loader2, User, Users } from "lucide-react";

import { Navbar } from "@/components/topics/heat-risk/Navbar";
import { Hero } from "@/components/topics/heat-risk/Hero";
import { LocationSelector } from "@/components/topics/heat-risk/LocationSelector";
import { CurrentConditionsCard } from "@/components/topics/heat-risk/CurrentConditionsCard";
import { UhiGaugeCard } from "@/components/topics/heat-risk/UhiGaugeCard";
import { HeatRiskLevelCard } from "@/components/topics/heat-risk/HeatRiskLevelCard";
import { TemperatureComparisonCard } from "@/components/topics/heat-risk/TemperatureComparisonCard";
import { KeyFactorsCard } from "@/components/topics/heat-risk/KeyFactorsCard";
import { CityComparisonCard } from "@/components/topics/heat-risk/CityComparisonCard";
import { ActionCard } from "@/components/topics/heat-risk/ActionCard";
import { CommunityVoicesCard } from "@/components/topics/heat-risk/CommunityVoicesCard";
import { Footer } from "@/components/topics/heat-risk/Footer";
import { WhatIfSimulator } from "@/components/heat/WhatIfSimulator";
import type { PlaceSelection } from "@/components/location/LocationSearch";

import { ACTION_GROUPS, toHeatRiskReport } from "@/data/heatRisk";
import { getReport, recallPlace, rememberPlace, type EcoReport, type ReportQuery } from "@/lib/api";

export const Route = createFileRoute("/heat-risk")({
  head: () => ({
    meta: [
      { title: "Heat Risk | Eco Conscious" },
      {
        name: "description",
        content:
          "Live heat stress, predicted urban heat island (ML), contributing factors and actions for people, communities and governments.",
      },
    ],
  }),
  component: HeatRiskPage,
});

const ACTION_META = [
  { icon: User, tone: "leaf" as const },
  { icon: Users, tone: "sky" as const },
  { icon: Landmark, tone: "violet" as const },
];

function HeatRiskPage() {
  const [query, setQuery] = useState<ReportQuery | null>(null);
  const [report, setReport] = useState<EcoReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Start with the last place the user looked at, or Delhi.
  useEffect(() => {
    const last = recallPlace();
    setQuery(last ? { lat: last.latitude, lon: last.longitude } : { q: "Delhi" });
  }, []);

  useEffect(() => {
    if (!query) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    getReport(query)
      .then((r) => {
        if (cancelled) return;
        setReport(r);
        rememberPlace({
          latitude: r.location.latitude,
          longitude: r.location.longitude,
          label: r.location.label,
        });
      })
      .catch((e: Error) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [query]);

  const heat = useMemo(() => (report ? toHeatRiskReport(report) : null), [report]);

  const onSelect = (sel: PlaceSelection) =>
    setQuery(
      sel.q
        ? { q: sel.q }
        : sel.lat !== undefined && sel.lon !== undefined
          ? { lat: sel.lat, lon: sel.lon }
          : null,
    );

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-background">
        <div className="mx-auto max-w-[1440px] px-4 py-3 md:px-8">
          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary transition hover:opacity-75"
          >
            <ArrowLeft size={17} />
            Back
          </button>
        </div>
      </div>

      <Navbar />

      <main>
        <Hero />
        <LocationSelector onSelect={onSelect} />

        <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-8 md:px-8">
          {loading && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Loading live heat data…
            </p>
          )}
          {error && !loading && (
            <p className="rounded-xl bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-900 dark:text-amber-200">
              {error} The Heat Risk dashboard needs the backend for live weather and the ML model.
            </p>
          )}

          {report && heat && !loading && (
            <>
              <p className="text-sm text-muted-foreground">
                Showing live analysis for{" "}
                <span className="font-semibold text-foreground">{report.location.label}</span> ·{" "}
                <a
                  className="font-semibold text-primary"
                  href={`/report?lat=${report.location.latitude}&lon=${report.location.longitude}`}
                >
                  Full Eco Report →
                </a>
              </p>

              <div className="grid gap-5 lg:grid-cols-3">
                <CurrentConditionsCard data={heat.conditions} />
                <UhiGaugeCard uhi={heat.uhiDeltaC} />
                <HeatRiskLevelCard report={heat} />
              </div>

              <div className="grid gap-5 lg:grid-cols-3">
                <TemperatureComparisonCard data={heat.hourly} />
                <KeyFactorsCard factors={heat.keyFactors} />
                <CityComparisonCard cities={heat.comparison} />
              </div>

              {report.heat.ok && (
                <WhatIfSimulator
                  latitude={report.location.latitude}
                  longitude={report.location.longitude}
                  baseline={report.heat.data}
                  placeLabel={report.location.label}
                />
              )}
            </>
          )}

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {ACTION_GROUPS.map((group, i) => (
              <ActionCard
                key={group.id}
                group={group}
                icon={ACTION_META[i]!.icon}
                tone={ACTION_META[i]!.tone}
              />
            ))}
            <CommunityVoicesCard />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
