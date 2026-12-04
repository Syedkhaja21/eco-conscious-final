/**
 * Static content for the "Microfiber from Clothes" awareness page.
 * Kept separate so the page can be dropped into the Eco Conscious app
 * and re-sourced or localised without touching presentation code.
 */

export const HERO = {
  eyebrow: "Clothing & Textiles Pollution",
  title: "Microfiber from Clothes",
  subtitle: "Tiny fibers. Big impact.",
  intro:
    "Microfibers are tiny plastic fibers that shed from our clothes, especially during washing, wearing and drying. These invisible particles enter our water systems, harm marine life, and threaten human health.",
  badge: "Invisible fibers. Real impact.",
};

export const POLLUTION_LEVEL = {
  percent: 35,
  caption: "Estimated contribution from clothing (global average)",
  donutNote:
    "of total microplastics in oceans come from synthetic clothes (major source: microfiber)",
  stats: [
    {
      label: "Washing clothes releases",
      value: "~700,000 fibres per wash",
      note: "(average household)",
    },
    {
      label: "Global annual release",
      value: "~500,000 – 1,000,000 tons/year",
      note: "",
    },
    {
      label: "Share of total microplastics in oceans",
      value: "~35%",
      note: "",
    },
  ],
  footnote:
    "Synthetic clothing (polyester, nylon, acrylic, etc.) releases the highest amount of microfibers.",
  source: "(Source: IUCN, 2017; De Falco et al., 2019)",
};

export const GLOBAL_SITUATION = {
  headline: "~500,000 – 1,000,000 tons/year",
  sub: "of microfiber released globally from clothes.",
  legend: [
    { label: "Higher", tone: "high" as const },
    { label: "Moderate", tone: "mid" as const },
    { label: "Lower", tone: "low" as const },
  ],
  note: "Highest levels are seen in coastal areas, North Pacific, North Atlantic and urban regions with high textile consumption.",
  source: "(Source: IUCN, 2017)",
};

export const REGIONS = [
  { name: "Asia", value: 35.8 },
  { name: "Europe", value: 28.1 },
  { name: "North America", value: 18.7 },
  { name: "Africa", value: 9.2 },
  { name: "South America", value: 6.4 },
  { name: "Oceania", value: 1.8 },
];

export const WHY_IT_HAPPENS = [
  "Synthetic fabrics (polyester, nylon, acrylic) lose fibers during washing, wearing and drying.",
  "Regular washing machines and dryers agitate the clothes, releasing microfibers.",
  "Friction from daily wear and tear increases fiber loss.",
  "Some fibers are too small to be filtered by wastewater treatment plants.",
];

export const IMPACTS = [
  {
    title: "On Human Health",
    tone: "rose" as const,
    points: [
      "May enter our food chain through seafood, water and air.",
      "Possible links to inflammation and hormonal disruption (still under research).",
    ],
  },
  {
    title: "On Environment",
    tone: "green" as const,
    points: [
      "Pollutes rivers, lakes and oceans.",
      "Harms marine life (ingestion and entanglement).",
      "Builds up in the food web.",
    ],
  },
  {
    title: "On Wildlife",
    tone: "blue" as const,
    points: [
      "Marine animals mistake it for food or get entangled in fibers.",
      "Affects fish, birds, and other aquatic life.",
    ],
  },
];

export const WHERE_WORST = {
  lead: "Higher concentration in:",
  places: [
    "Coastal areas and ocean gyres",
    "Urban areas (high textile use)",
    "Regions with intensive fashion industries",
    "Areas with poor wastewater infrastructure",
  ],
  cities: "Jakarta, Dhaka, Lagos, Manila, Los Angeles, London, Paris.",
  source: "(Source: IUCN, 2017; Ellen MacArthur Foundation)",
};

export const PLANET_IMPACT = [
  {
    title: "Marine Life",
    body: "Microfibers are found in fish, seabirds and other marine species, causing harm and bioaccumulation.",
  },
  {
    title: "Soil Contamination",
    body: "Fibers settle in soil, affecting soil health and fertility.",
  },
  {
    title: "Water Pollution",
    body: "Increases microplastic levels in rivers, lakes and oceans.",
  },
  {
    title: "Ecosystems",
    body: "Disrupts marine and freshwater ecosystems and biodiversity.",
  },
];

export const DAILY_LIFE = {
  lead: "The clothes we wear may look clean, but they shed tiny plastic fibers every time we wash them.",
  steps: [
    { title: "Wearing", body: "Fibers loosen from fabric." },
    { title: "Washing", body: "Releases most microfibers (especially in machines)." },
    { title: "Drying", body: "Tumble dryers increase fiber shedding." },
    { title: "Environment", body: "Fibers enter water systems and beyond." },
  ],
};

export const ENERGY_ECONOMY = {
  lead: "Indirectly affects energy use and economy through:",
  points: [
    "Higher production and washing energy (more frequent washes)",
    "Increased water and wastewater treatment costs",
    "Environmental cleanup costs (shorelines, oceans, ecosystems)",
  ],
  note: "Estimated global economic cost: ~$35 billion per year",
  noteSub: "(health and environmental impacts)",
  source: "(Source: Ellen MacArthur Foundation, 2017)",
};

export const SOLUTIONS = {
  items: [
    "Choose natural or low-shed fabrics (e.g., cotton, linen, hemp).",
    "Use a microfiber-catching laundry bag or filter.",
    "Wash clothes less frequently and at lower temperatures.",
    "Support better wastewater treatment and sustainable fashion.",
  ],
  note: "Wear smarter. Wash cleaner. Reduce microfiber pollution.",
};

export const FACTS = [
  {
    title: "A single polyester shirt can release",
    highlight: "~1.9 million",
    body: "microfibers per wash.",
  },
  {
    title: "Most fibers are released in the first few washes",
    highlight: "",
    body: "(especially new clothes).",
  },
  {
    title: "Microfibers can be as small as",
    highlight: "5–100 micrometers",
    body: "(less than a grain of sand).",
  },
  {
    title: "They are found in the deepest parts of the ocean",
    highlight: "",
    body: "and even in our food chain.",
  },
];

export const TOP_COUNTRIES = [
  { name: "India", value: 12.4 },
  { name: "China", value: 11.8 },
  { name: "Indonesia", value: 9.6 },
  { name: "Bangladesh", value: 7.8 },
  { name: "USA", value: 6.3 },
];

export const SOURCES =
  "Sources: IUCN (2017), De Falco et al. (2019), Ellen MacArthur Foundation (2017), UNEP (2021)";
