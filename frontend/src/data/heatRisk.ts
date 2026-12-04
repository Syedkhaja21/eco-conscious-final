// Mock data for the Eco Conscious Heat Risk prototype.
// All values are illustrative / prototype-only. Nothing here is official or live data.

export type RiskLevel = "Low Risk" | "Moderate Risk" | "High Risk" | "Extreme Risk";

export interface CurrentConditions {
  temperatureC: number;
  humidityPct: number;
  ndvi: number;
  builtUpPct: number;
  elevationM: number;
  populationDensity: number;
}

export interface HourlyTemp {
  hour: string;
  urban: number;
  rural: number;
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

export const LOCATIONS: Record<string, string[]> = {
  India: ["Delhi", "Mumbai", "Chennai", "Ahmedabad"],
  "United States": ["Phoenix", "New York", "Houston"],
  Japan: ["Tokyo", "Osaka"],
  "United Kingdom": ["London", "Manchester"],
  Australia: ["Sydney", "Melbourne"],
};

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

/** Deterministic pseudo-variation so each mock city feels distinct. */
function seed(text: string) {
  let n = 0;
  for (let i = 0; i < text.length; i += 1) n = (n * 31 + text.charCodeAt(i)) % 997;
  return n / 997;
}

export function buildMockReport(country: string, city: string): HeatRiskReport {
  const s = seed(`${country}-${city}`);
  const uhi = Number((1.4 + s * 2.8).toFixed(1));
  const temperature = Number((28 + s * 11).toFixed(1));
  const builtUp = Math.round(48 + s * 34);
  const vegetation = Math.round(14 + (1 - s) * 16);
  const other = Math.max(5, 100 - builtUp - vegetation);
  const risk: RiskLevel =
    uhi >= 3.4
      ? "Extreme Risk"
      : uhi >= 2.6
        ? "High Risk"
        : uhi >= 1.9
          ? "Moderate Risk"
          : "Low Risk";

  const hourLabels = [
    "12 AM",
    "2 AM",
    "4 AM",
    "6 AM",
    "8 AM",
    "10 AM",
    "12 PM",
    "2 PM",
    "4 PM",
    "6 PM",
    "8 PM",
    "10 PM",
  ];

  const hourly: HourlyTemp[] = hourLabels.map((hour, i) => {
    const curve = Math.sin(((i - 1) / 12) * Math.PI * 2 - Math.PI / 2);
    const urban = Number((temperature - 3 + curve * 5 + 3).toFixed(1));
    return {
      hour,
      urban,
      rural: Number((urban - uhi - 1.2).toFixed(1)),
    };
  });

  return {
    country,
    city,
    conditions: {
      temperatureC: temperature,
      humidityPct: Math.round(30 + (1 - s) * 45),
      ndvi: Number((0.12 + (1 - s) * 0.32).toFixed(2)),
      builtUpPct: builtUp,
      elevationM: Math.round(8 + s * 480),
      populationDensity: Math.round(2800 + s * 14000),
    },
    uhiDeltaC: uhi,
    riskLevel: risk,
    riskSummary:
      risk === "Low Risk"
        ? "Estimated heat stress is limited, though vulnerable groups should still take care."
        : "Higher temperatures may increase health risks, especially for vulnerable groups.",
    impacts: uhi >= 2.6 ? IMPACTS_HIGH : IMPACTS_MODERATE,
    hourly,
    keyFactors: [
      { label: `Built-up Area (${builtUp}%)`, value: builtUp, colorVar: "var(--heat-hot)" },
      { label: `Low Vegetation (${vegetation}%)`, value: vegetation, colorVar: "var(--leaf)" },
      { label: `Other Factors (${other}%)`, value: other, colorVar: "var(--neutral-slice)" },
    ],
    comparison: [
      { city: `${city} (You)`, uhi, tone: "hot" },
      { city: "New York", uhi: 2.9, tone: "hot" },
      { city: "Tokyo", uhi: 2.7, tone: "warm" },
      { city: "London", uhi: 1.9, tone: "mild" },
      { city: "Sydney", uhi: 1.6, tone: "mild" },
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
