import { Leaf } from "lucide-react";

import { CommunityComments } from "./CommunityComments";
import { Hero } from "./Hero";
import {
  ByRegion,
  DailyLife,
  EnergyEconomy,
  GlobalSituation,
  Impacts,
  InterestingFacts,
  MicrofiberMap,
  PlanetImpact,
  PollutionLevel,
  Solutions,
  TopCountries,
  WhereIsItWorst,
  WhyDoesItHappen,
} from "./Sections";
import { SOURCES } from "./data";

/**
 * Standalone "Microfiber from Clothes" awareness page.
 * Self-contained: no routing, data fetching, or app-level providers required.
 * Drop it into any Eco Conscious route and optionally pass `onBack`.
 */
export function MicrofiberPage({
  onBack,
  commentsStorageKey,
}: {
  onBack?: (() => void) | undefined;
  commentsStorageKey?: string | undefined;
}) {
  return (
    <div className="min-h-dvh bg-mf-page font-sans antialiased">
      <main className="mx-auto max-w-6xl space-y-5 px-3 py-4 sm:px-5 sm:py-6">
        <Hero onBack={onBack} />

        <div className="grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <PollutionLevel />
          </div>
          <GlobalSituation />
          <ByRegion />
        </div>

        <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-2">
          <WhyDoesItHappen />
          <Impacts />
          <WhereIsItWorst />
          <PlanetImpact />
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr_1fr]">
          <DailyLife />
          <EnergyEconomy />
          <Solutions />
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[1.3fr_1fr_1fr]">
          <InterestingFacts />
          <TopCountries />
          <MicrofiberMap />
        </div>

        <CommunityComments storageKey={commentsStorageKey} />

        <footer className="border-t border-mf-line pt-5 pb-8 text-center">
          <p className="flex items-center justify-center gap-2 text-sm font-semibold text-mf-ink">
            <Leaf className="size-4 text-mf-teal" aria-hidden />
            Cleaner clothes. Healthier oceans. A sustainable tomorrow.
          </p>
          <p className="mt-2 text-xs text-mf-body/80">{SOURCES}</p>
        </footer>
      </main>
    </div>
  );
}

export default MicrofiberPage;
