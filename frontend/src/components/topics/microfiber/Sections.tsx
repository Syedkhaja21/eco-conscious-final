import {
  Building2,
  Check,
  Droplet,
  Factory,
  Fish,
  Globe2,
  Leaf,
  Lightbulb,
  MapPin,
  Recycle,
  Shirt,
  Sprout,
  WashingMachine,
  Waves,
  Wind,
  Zap,
  BarChart3,
  Calendar,
  Wrench,
  Flame,
  Heart,
  PawPrint,
  ArrowRight,
} from "lucide-react";

import worldTeal from "@/assets/images/microfiber/world-teal.jpg";
import worldHeat from "@/assets/images/microfiber/world-heat.jpg";
import {
  DAILY_LIFE,
  ENERGY_ECONOMY,
  FACTS,
  GLOBAL_SITUATION,
  IMPACTS,
  PLANET_IMPACT,
  POLLUTION_LEVEL,
  REGIONS,
  SOLUTIONS,
  TOP_COUNTRIES,
  WHERE_WORST,
  WHY_IT_HAPPENS,
} from "./data";
import { BarRow, Bullet, Caption, IconCircle, InfoNote, Panel, PanelTitle, Source } from "./ui";

const BLUES = [
  "oklch(0.42 0.14 258)",
  "oklch(0.55 0.15 250)",
  "oklch(0.66 0.13 245)",
  "oklch(0.75 0.11 175)",
  "oklch(0.8 0.1 155)",
  "oklch(0.86 0.08 150)",
];

/* ---------------------------------------------- Global pollution level */

function Donut({ percent }: { percent: number }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto w-[140px]">
      <svg
        viewBox="0 0 140 140"
        className="w-full -rotate-90"
        role="img"
        aria-label={`${percent} percent of ocean microplastics come from synthetic clothes`}
      >
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--mf-line)" strokeWidth="16" />
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke="var(--mf-blue)"
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={`${(percent / 100) * c} ${c}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
        <span className="text-3xl font-extrabold text-mf-blue">{percent}%</span>
        <span className="mt-1 text-[10px] leading-snug text-mf-body">
          {POLLUTION_LEVEL.donutNote}
        </span>
      </div>
    </div>
  );
}

export function PollutionLevel() {
  const icons = [Shirt, Waves, Droplet];
  return (
    <Panel>
      <PanelTitle icon={MapPin}>Global Microfiber Pollution Level</PanelTitle>
      <Caption>{POLLUTION_LEVEL.caption}</Caption>
      <div className="mt-4 grid gap-5 sm:grid-cols-[140px_1fr]">
        <Donut percent={POLLUTION_LEVEL.percent} />
        <ul className="space-y-3">
          {POLLUTION_LEVEL.stats.map((s, i) => {
            const Icon = icons[i]!;
            return (
              <li key={s.label} className="flex gap-3 rounded-xl border border-mf-line p-3 text-sm">
                <IconCircle icon={Icon} />
                <span className="text-mf-body">
                  {s.label} <strong className="font-bold text-mf-ink">{s.value}</strong>{" "}
                  {s.note && <span className="text-mf-body/80">{s.note}</span>}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <InfoNote tone="green" icon={false}>
        <span className="flex gap-3">
          <Leaf className="mt-0.5 size-4 shrink-0 text-mf-teal" aria-hidden />
          <span>
            {POLLUTION_LEVEL.footnote}
            <Source>{POLLUTION_LEVEL.source}</Source>
          </span>
        </span>
      </InfoNote>
    </Panel>
  );
}

/* ---------------------------------------------- Global situation */

export function GlobalSituation() {
  const legendColor = { high: BLUES[0]!, mid: BLUES[2]!, low: BLUES[4]! };
  return (
    <Panel>
      <PanelTitle icon={Globe2}>Global Situation</PanelTitle>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
        <img
          src={worldTeal}
          alt="World map shading regions by estimated microfiber pollution contribution"
          width={1088}
          height={608}
          loading="lazy"
          className="min-w-0 flex-1 rounded-xl"
        />
        <ul className="flex gap-4 text-xs text-mf-body sm:flex-col sm:gap-2">
          {GLOBAL_SITUATION.legend.map((l) => (
            <li key={l.label} className="flex items-center gap-2">
              <span
                className="size-3 rounded-sm"
                style={{ background: legendColor[l.tone] }}
                aria-hidden
              />
              {l.label} impact
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-4 text-2xl font-extrabold text-mf-blue">{GLOBAL_SITUATION.headline}</p>
      <p className="text-sm text-mf-body">{GLOBAL_SITUATION.sub}</p>
      <InfoNote>
        {GLOBAL_SITUATION.note}
        <Source>{GLOBAL_SITUATION.source}</Source>
      </InfoNote>
    </Panel>
  );
}

/* ---------------------------------------------- Regions */

export function ByRegion() {
  const max = Math.max(...REGIONS.map((r) => r.value));
  return (
    <Panel>
      <PanelTitle icon={BarChart3}>Microfiber by Region</PanelTitle>
      <Caption>
        Estimated contribution to total microplastic pollution from clothing (percentage)
      </Caption>
      <ul className="mt-4">
        {REGIONS.map((r, i) => (
          <BarRow key={r.name} label={r.name} value={r.value} max={max} color={BLUES[i]!} />
        ))}
      </ul>
      <InfoNote tone="green" icon={false}>
        <span className="flex gap-3">
          <Leaf className="mt-0.5 size-4 shrink-0 text-mf-teal" aria-hidden />
          <span>
            Asia has the highest contribution, followed by Europe and North America.
            <Source>(Source: IUCN, 2017)</Source>
          </span>
        </span>
      </InfoNote>
    </Panel>
  );
}

/* ---------------------------------------------- Why / Impacts / Where / Planet */

export function WhyDoesItHappen() {
  return (
    <Panel>
      <PanelTitle icon={Lightbulb}>Why Does It Happen?</PanelTitle>
      <ul className="mt-4 space-y-3">
        {WHY_IT_HAPPENS.map((t) => (
          <Bullet key={t}>{t}</Bullet>
        ))}
      </ul>
    </Panel>
  );
}

export function Impacts() {
  const meta = {
    rose: { bg: "bg-mf-tint-rose", icon: Heart, text: "text-mf-rose" },
    green: { bg: "bg-mf-tint-green", icon: Leaf, text: "text-mf-teal" },
    blue: { bg: "bg-mf-tint", icon: PawPrint, text: "text-mf-blue" },
  };
  return (
    <Panel>
      <PanelTitle icon={Leaf}>What Are the Impacts?</PanelTitle>
      <div className="mt-4 space-y-3">
        {IMPACTS.map((group) => {
          const m = meta[group.tone];
          const Icon = m.icon;
          return (
            <div key={group.title} className={`rounded-xl ${m.bg} p-4`}>
              <h3 className={`flex items-center gap-2 text-sm font-bold ${m.text}`}>
                <Icon className="size-4" aria-hidden />
                {group.title}
              </h3>
              <ul className="mt-2 space-y-1.5 pl-1">
                {group.points.map((p) => (
                  <li key={p} className="flex gap-2 text-sm leading-relaxed text-mf-body">
                    <span aria-hidden>•</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

export function WhereIsItWorst() {
  const icons = [Building2, Building2, Factory, Recycle];
  return (
    <Panel>
      <PanelTitle icon={MapPin}>Where Is It Worst?</PanelTitle>
      <Caption>{WHERE_WORST.lead}</Caption>
      <ul className="mt-4 space-y-3">
        {WHERE_WORST.places.map((p, i) => (
          <li key={p} className="flex items-center gap-3 text-sm text-mf-body">
            <IconCircle icon={icons[i]!} />
            <span>{p}</span>
          </li>
        ))}
      </ul>
      <InfoNote tone="green" icon={false}>
        <span className="flex gap-3">
          <Leaf className="mt-0.5 size-4 shrink-0 text-mf-teal" aria-hidden />
          <span>
            <strong className="font-bold">Cities with the highest levels:</strong>{" "}
            {WHERE_WORST.cities}
            <Source>{WHERE_WORST.source}</Source>
          </span>
        </span>
      </InfoNote>
    </Panel>
  );
}

export function PlanetImpact() {
  const icons = [Fish, Sprout, Droplet, Waves];
  return (
    <Panel>
      <PanelTitle icon={Globe2}>Real Impact on Our Planet</PanelTitle>
      <ul className="mt-4 space-y-4">
        {PLANET_IMPACT.map((item, i) => (
          <li key={item.title} className="flex gap-3">
            <IconCircle icon={icons[i]!} className="size-11 rounded-full" />
            <div>
              <h3 className="text-sm font-bold text-mf-ink">{item.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-mf-body">{item.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* ---------------------------------------------- Daily life flow */

export function DailyLife() {
  const icons = [Shirt, WashingMachine, Wind, Droplet];
  return (
    <Panel>
      <PanelTitle icon={Shirt}>How Does It Affect Our Daily Life?</PanelTitle>
      <Caption>{DAILY_LIFE.lead}</Caption>
      <ol className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {DAILY_LIFE.steps.map((step, i) => {
          const Icon = icons[i]!;
          return (
            <li key={step.title} className="relative text-center">
              <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-mf-tint text-mf-blue">
                <Icon className="size-7" aria-hidden />
              </span>
              {i < DAILY_LIFE.steps.length - 1 && (
                <ArrowRight
                  className="absolute top-5 -right-3 size-4 text-mf-blue-soft"
                  aria-hidden
                />
              )}
              <h3 className="mt-3 text-sm font-bold text-mf-ink">{step.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-mf-body">{step.body}</p>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

export function EnergyEconomy() {
  const icons = [Factory, Wrench, Flame];
  return (
    <Panel>
      <PanelTitle icon={Zap}>Energy &amp; Economy</PanelTitle>
      <Caption>{ENERGY_ECONOMY.lead}</Caption>
      <ul className="mt-4 space-y-3">
        {ENERGY_ECONOMY.points.map((p, i) => (
          <li key={p} className="flex items-center gap-3 text-sm text-mf-body">
            <IconCircle icon={icons[i]!} className="rounded-full" />
            <span>{p}</span>
          </li>
        ))}
      </ul>
      <InfoNote tone="green">
        <strong className="font-bold">{ENERGY_ECONOMY.note}</strong>
        <p className="text-xs text-mf-body">{ENERGY_ECONOMY.noteSub}</p>
        <Source>{ENERGY_ECONOMY.source}</Source>
      </InfoNote>
    </Panel>
  );
}

export function Solutions() {
  return (
    <Panel>
      <PanelTitle icon={Leaf}>Solutions</PanelTitle>
      <ul className="mt-4 space-y-3">
        {SOLUTIONS.items.map((s) => (
          <li key={s} className="flex gap-3 text-sm leading-relaxed text-mf-body">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-mf-tint-green text-mf-teal">
              <Check className="size-4" aria-hidden />
            </span>
            <span>{s}</span>
          </li>
        ))}
      </ul>
      <InfoNote tone="green" icon={false}>
        <span className="flex gap-3">
          <Leaf className="mt-0.5 size-4 shrink-0 text-mf-teal" aria-hidden />
          <strong className="font-bold">{SOLUTIONS.note}</strong>
        </span>
      </InfoNote>
    </Panel>
  );
}

/* ---------------------------------------------- Facts / countries / map */

export function InterestingFacts() {
  const icons = [WashingMachine, Calendar, Waves, Globe2];
  return (
    <Panel>
      <PanelTitle icon={Lightbulb}>Interesting Facts</PanelTitle>
      <ul className="mt-5 grid grid-cols-2 gap-5 lg:grid-cols-4">
        {FACTS.map((f, i) => {
          const Icon = icons[i]!;
          return (
            <li
              key={f.title}
              className="border-mf-line text-center lg:border-r lg:pr-4 lg:last:border-r-0"
            >
              <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-mf-tint text-mf-blue">
                <Icon className="size-6" aria-hidden />
              </span>
              <p className="mt-3 text-xs leading-relaxed text-mf-body">
                {f.title}{" "}
                {f.highlight && <strong className="font-bold text-mf-ink">{f.highlight}</strong>}{" "}
                {f.body}
              </p>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

export function TopCountries() {
  const max = Math.max(...TOP_COUNTRIES.map((c) => c.value));
  return (
    <Panel>
      <PanelTitle icon={BarChart3}>
        Top 5 Countries with Highest Microfiber Release from Clothes
      </PanelTitle>
      <ul className="mt-4">
        {TOP_COUNTRIES.map((c, i) => (
          <BarRow
            key={c.name}
            rank={i + 1}
            label={c.name}
            value={c.value}
            max={max}
            color="linear-gradient(90deg, oklch(0.68 0.19 32), oklch(0.62 0.21 25))"
          />
        ))}
      </ul>
      <Source>(PM2.5 contribution, IUCN, 2017)</Source>
    </Panel>
  );
}

export function MicrofiberMap() {
  const legend = [
    { label: "High", color: "oklch(0.62 0.21 25)" },
    { label: "Medium", color: "oklch(0.85 0.17 92)" },
    { label: "Low", color: "oklch(0.78 0.18 140)" },
  ];
  return (
    <Panel>
      <PanelTitle icon={MapPin}>Microfiber Map</PanelTitle>
      <div className="relative mt-4 overflow-hidden rounded-xl">
        <img
          src={worldHeat}
          alt="Heat map of the world showing microfiber release intensity by region"
          width={1024}
          height={640}
          loading="lazy"
          className="w-full"
        />
        <ul className="absolute right-3 bottom-3 space-y-1 rounded-lg bg-mf-ink/70 px-3 py-2 text-xs text-mf-panel">
          {legend.map((l) => (
            <li key={l.label} className="flex items-center gap-2">
              <span className="size-2.5 rounded-full" style={{ background: l.color }} aria-hidden />
              {l.label}
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}
