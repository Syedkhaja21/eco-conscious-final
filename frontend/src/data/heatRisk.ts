// Heat Risk page data: adapter from the live Eco Report + action ideas.
import { formatHour, type EcoReport } from "@/lib/api";

export type RiskLevel = "Low Risk" | "Moderate Risk" | "High Risk" | "Extreme Risk";

export interface CurrentConditions {
  temperatureC: number | null;
  humidityPct: number | null;
  ndvi: number;
  builtUpPct: number;
  elevationM: number;
  landSurfaceTempC: number | null;
}

export interface HourlyTemp {
  hour: string;
  temp: number | null;
  feels: number | null;
}

export interface KeyFactor {
  label: string;
  value: number;
  colorVar: string;
}

export interface CityUhi {
  city: string;
  uhi: number;
  tone: "hot" | "warm" | "mild";
}

export interface HeatRiskReport {
  country: string;
  city: string;
  conditions: CurrentConditions;
  uhiDeltaC: number;
  riskLevel: RiskLevel;
  riskSummary: string;
  impacts: string[];
  hourly: HourlyTemp[];
  keyFactors: KeyFactor[];
  comparison: CityUhi[];
}

const IMPACTS_HIGH = [
  "Heat stress and dehydration",
  "Higher risk for elderly, children and outdoor workers",
  "Increased energy demand",
  "Worsening air quality",
];

const IMPACTS_MODERATE = [
  "Fatigue during peak afternoon hours",
  "Discomfort for outdoor workers and children",
  "Higher cooling demand in dense areas",
  "Reduced night-time cooling",
];

const LEVEL_TO_RISK: Record<string, RiskLevel> = {
  Low: "Low Risk",
  Moderate: "Moderate Risk",
  High: "High Risk",
  "Very high": "Extreme Risk",
};

const FACTOR_COLORS = [
  "var(--heat-hot)",
  "var(--leaf)",
  "var(--heat-warm)",
  "var(--heat-mid)",
  "var(--neutral-slice)",
];

/**
 * Turn a live Eco Report (backend /api/report) into the shape the Heat Risk
 * cards use. Weather is live (Open-Meteo); the heat island comes from the
 * Eco Conscious ML model; land data from the nearest dataset city.
 */
export function toHeatRiskReport(report: EcoReport): HeatRiskReport | null {
  if (!report.heat.ok) return null;
  const heat = report.heat.data;
  const weather = report.weather.ok ? report.weather.data : null;
  const f = heat.features;
  const risk = LEVEL_TO_RISK[heat.level] ?? "Moderate Risk";
  const feels = weather?.today_feels_max_c ?? weather?.feels_like_c ?? null;

  const importance = Object.entries(heat.model.feature_importance).sort((a, b) => b[1] - a[1]);
  const top = importance.slice(0, 4);
  const other = importance.slice(4).reduce((sum, [, v]) => sum + v, 0);
  const keyFactors: KeyFactor[] = [
    ...top.map(([key, v], i) => ({
      label: `${heat.model.feature_labels[key] ?? key} (${Math.round(v * 100)}%)`,
      value: Math.round(v * 100),
      colorVar: FACTOR_COLORS[i] ?? "var(--neutral-slice)",
    })),
    ...(other > 0
      ? [
          {
            label: `Other (${Math.round(other * 100)}%)`,
            value: Math.round(other * 100),
            colorVar: "var(--neutral-slice)",
          },
        ]
      : []),
  ];

  return {
    country: report.location.country ?? "",
    city: report.location.label,
    conditions: {
      temperatureC: weather?.temperature_c ?? null,
      humidityPct: weather?.humidity_pct ?? null,
      ndvi: f["ndvi"] ?? 0,
      builtUpPct: Math.round(f["built_up"] ?? 0),
      elevationM: Math.round(f["elevation"] ?? 0),
      landSurfaceTempC: f["lst"] ?? null,
    },
    uhiDeltaC: heat.uhi_c,
    riskLevel: risk,
    riskSummary:
      heat.advice + (feels != null ? ` Today it feels like up to ${Math.round(feels)} °C.` : ""),
    impacts: heat.uhi_c >= 2.5 || (feels ?? 0) >= 39 ? IMPACTS_HIGH : IMPACTS_MODERATE,
    hourly: (weather?.next_24h ?? []).map((h) => ({
      hour: formatHour(h.time),
      temp: h.temp_c,
      feels: h.feels_c,
    })),
    keyFactors,
    comparison: [
      { city: "Here (predicted)", uhi: heat.uhi_c, tone: "hot" as const },
      ...heat.nearby_cities.slice(0, 5).map((c) => ({
        city: `${c.name} (${Math.round(c.distance_km)} km)`,
        uhi: c.measured_uhi_c,
        tone: (c.measured_uhi_c >= 2.5
          ? "hot"
          : c.measured_uhi_c >= 1
            ? "warm"
            : "mild") as CityUhi["tone"],
      })),
    ],
  };
}

export interface ActionGroup {
  id: string;
  title: string;
  items: string[];
  extraItems: string[];
  ctaLabel: string;
}

export const ACTION_GROUPS: ActionGroup[] = [
  {
    id: "individuals",
    title: "Actions for Individuals",
    items: [
      "Stay hydrated and avoid outdoor activities during peak heat hours",
      "Use shaded areas and wear light clothing",
      "Plant trees and support green spaces",
      "Conserve energy to reduce heat emissions",
    ],
    extraItems: [
      "Check on elderly neighbours during hot spells",
      "Keep blinds closed on sun-facing windows",
    ],
    ctaLabel: "Learn More",
  },
  {
    id: "communities",
    title: "Actions for Communities",
    items: [
      "Create and maintain urban green spaces",
      "Use cool roofs and reflective materials",
      "Develop heat action plans",
      "Support vulnerable populations",
    ],
    extraItems: [
      "Open shaded cooling spots in public buildings",
      "Organise neighbourhood tree-planting days",
    ],
    ctaLabel: "Get Involved",
  },
  {
    id: "governments",
    title: "Actions for Governments",
    items: [
      "Implement sustainable urban planning",
      "Increase green cover and reduce uncontrolled urbanization",
      "Invest in heat-resilient infrastructure",
      "Establish early warning systems",
    ],
    extraItems: [
      "Fund cool-pavement and shading pilot projects",
      "Require heat impact reviews for new developments",
    ],
    ctaLabel: "Policy Insights",
  },
];

export interface CommunityPost {
  id: string;
  author: string;
  initials: string;
  timeAgo: string;
  body: string;
  hashtag?: string;
}

export const COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: "1",
    author: "Aarav S.",
    initials: "AS",
    timeAgo: "2 days ago",
    body: "Our community planted 50 trees this month! Already feeling the difference in local temperatures.",
  },
  {
    id: "2",
    author: "Priya M.",
    initials: "PM",
    timeAgo: "4 days ago",
    body: "Let's make our cities cooler and healthier for everyone! Small actions can create big change.",
    hashtag: "#CoolerTomorrows",
  },
  {
    id: "3",
    author: "Daniel O.",
    initials: "DO",
    timeAgo: "1 week ago",
    body: "We painted our school roof white before summer — classrooms felt noticeably cooler.",
    hashtag: "#CoolRoofs",
  },
];
