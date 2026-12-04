import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, User, Users, Landmark } from "lucide-react";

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

import { ACTION_GROUPS, buildMockReport } from "@/data/heatRisk";

export const Route = createFileRoute("/heat-risk")({
  head: () => ({
    meta: [
      {
        title: "Eco Conscious Heat Risk",
      },
      {
        name: "description",
        content:
          "Explore urban heat conditions, heat island estimates, contributing factors and actions for people, communities and governments.",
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
  const [location, setLocation] = useState({
    country: "India",
    city: "Bengaluru",
  });

  const report = useMemo(
    () => buildMockReport(location.country, location.city),
    [location.country, location.city],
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

        <LocationSelector
          country={location.country}
          city={location.city}
          onAnalyze={(country, city) => {
            setLocation({ country, city });
          }}
        />

        <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-8 md:px-8">
          <p className="text-sm text-muted-foreground">
            Showing prototype analysis for{" "}
            <span className="font-semibold text-foreground">
              {report.city}, {report.country}
            </span>
          </p>

          <div className="grid gap-5 lg:grid-cols-3">
            <CurrentConditionsCard data={report.conditions} />
            <UhiGaugeCard uhi={report.uhiDeltaC} />
            <HeatRiskLevelCard report={report} />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <TemperatureComparisonCard data={report.hourly} />
            <KeyFactorsCard factors={report.keyFactors} />
            <CityComparisonCard cities={report.comparison} />
          </div>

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
