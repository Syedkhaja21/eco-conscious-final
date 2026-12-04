/**
 * Content for the Soil Health topic page.
 * Kept separate from the UI so text can be edited without touching layout code.
 */
import type { LucideIcon } from "lucide-react";
import {
  Bug,
  CloudRain,
  Droplets,
  Factory,
  FlaskConical,
  Layers,
  Leaf,
  Mountain,
  Recycle,
  Shovel,
  Sprout,
  Tractor,
  Trees,
  Waves,
  Wheat,
  Wind,
} from "lucide-react";

export type IconItem = { icon: LucideIcon; title: string; text: string };

export const STATS = [
  { value: "~95%", text: "of the food we eat is produced directly or indirectly on soils." },
  { value: "1/3", text: "of the world's soils are already moderately to highly degraded." },
  { value: "1,000 yrs", text: "can be needed to form just 1 cm of new topsoil." },
  { value: "More C", text: "is stored in soils than in the atmosphere and all plants combined." },
];

export const INDICATORS: IconItem[] = [
  {
    icon: Leaf,
    title: "Organic matter",
    text: "Decomposed plant and animal material that feeds soil life, holds nutrients and gives soil its dark, crumbly texture.",
  },
  {
    icon: Bug,
    title: "Living organisms",
    text: "Earthworms, fungi and billions of bacteria recycle nutrients and build soil structure. A handful of healthy soil is alive.",
  },
  {
    icon: Layers,
    title: "Good structure",
    text: "Loose, crumbly soil lets roots grow deep and lets air and water move through it instead of running off.",
  },
  {
    icon: Droplets,
    title: "Water holding",
    text: "Healthy soil acts like a sponge, soaking up rain, reducing floods and keeping moisture for dry spells.",
  },
  {
    icon: FlaskConical,
    title: "Balanced nutrients & pH",
    text: "Nitrogen, phosphorus, potassium and micronutrients in balance, with a pH that lets plants actually use them.",
  },
];

export const THREATS: IconItem[] = [
  {
    icon: Wind,
    title: "Erosion",
    text: "Wind and rain strip away bare topsoil, especially after ploughing, overgrazing or clearing vegetation.",
  },
  {
    icon: FlaskConical,
    title: "Chemical overuse",
    text: "Heavy, repeated use of synthetic fertilisers and pesticides can acidify soil and harm the organisms that keep it fertile.",
  },
  {
    icon: Tractor,
    title: "Compaction",
    text: "Heavy machinery and constant tilling squeeze out air spaces, so roots and water can no longer penetrate.",
  },
  {
    icon: Waves,
    title: "Salinisation",
    text: "Poor irrigation and drainage leave salts behind, slowly making farmland unusable.",
  },
  {
    icon: Trees,
    title: "Deforestation",
    text: "Removing trees exposes soil to sun and rain and breaks the cycle of leaf litter that feeds it.",
  },
  {
    icon: Factory,
    title: "Pollution",
    text: "Industrial waste, heavy metals, plastics and microfibres contaminate soil and can enter the food chain.",
  },
];

export const IMPACTS: IconItem[] = [
  {
    icon: Wheat,
    title: "Food security",
    text: "Degraded soil produces lower yields and less nutritious crops, putting pressure on farmers and food prices.",
  },
  {
    icon: CloudRain,
    title: "Climate",
    text: "Damaged soils release stored carbon into the air; healthy soils can pull carbon back down and store it.",
  },
  {
    icon: Droplets,
    title: "Water",
    text: "Poor soil cannot absorb rain, increasing floods, drought stress and sediment in rivers.",
  },
  {
    icon: Mountain,
    title: "Biodiversity",
    text: "Soils are home to a huge share of life on Earth; when soil dies, the ecosystems above it suffer too.",
  },
];

/** Questions for the interactive "Soil Health Check". */
export const CHECK_QUESTIONS = [
  "Is the soil dark and crumbly when you dig into it?",
  "Can you find earthworms in a spade-full of soil?",
  "Does water soak in quickly instead of pooling or running off?",
  "Is the ground usually covered by plants, mulch or leaf litter?",
  "Do plant roots grow deep and spread easily?",
  "Is the soil free from a hard crust or compacted layer?",
];

export type SolutionGroup = {
  id: string;
  label: string;
  icon: LucideIcon;
  items: string[];
};

export const SOLUTIONS: SolutionGroup[] = [
  {
    id: "individual",
    label: "You at home",
    icon: Sprout,
    items: [
      "Compost kitchen and garden waste and return it to the soil.",
      "Keep garden soil covered with mulch or plants; avoid leaving it bare.",
      "Use fewer chemical fertilisers and pesticides in your garden.",
      "Choose food from farms that use soil-friendly practices when you can.",
      "Never dump oil, paint or batteries on the ground.",
    ],
  },
  {
    id: "farmers",
    label: "Farmers",
    icon: Shovel,
    items: [
      "Rotate crops and grow cover crops between seasons.",
      "Reduce tillage to protect soil structure and soil life.",
      "Test soil regularly and apply only the nutrients that are needed.",
      "Use drip irrigation and good drainage to prevent salt build-up.",
      "Plant trees and hedges as windbreaks against erosion.",
    ],
  },
  {
    id: "community",
    label: "Communities & government",
    icon: Recycle,
    items: [
      "Provide free or low-cost soil testing (for example, Soil Health Cards).",
      "Support farmers switching to organic and regenerative methods.",
      "Set up community composting for food and green waste.",
      "Protect forests, wetlands and grasslands from conversion.",
      "Regulate industrial waste and clean up contaminated land.",
    ],
  },
];

export const SOURCES =
  "Sources: Food and Agriculture Organization of the United Nations (FAO): Status of the World's Soil Resources (2015) and FAO soil facts; UNCCD Global Land Outlook.";
