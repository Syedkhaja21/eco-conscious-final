/**
 * Content for the Water Scarcity topic page (edit text here, not in the layout).
 */
import type { LucideIcon } from "lucide-react";
import {
  Building2,
  CloudRain,
  Factory,
  Droplets,
  HeartPulse,
  Home,
  Leaf,
  Sprout,
  Tractor,
  Users,
  Waves,
  Wheat,
} from "lucide-react";

export type IconItem = { icon: LucideIcon; title: string; text: string };

export const STATS = [
  {
    value: "2.1 billion",
    text: "people – 1 in 4 – still lack safely managed drinking water (WHO/UNICEF, 2025).",
  },
  {
    value: "18% vs 4%",
    text: "India has 18% of the world's people but only about 4% of its water resources (World Bank).",
  },
  {
    value: "~72%",
    text: "of the world's freshwater withdrawals go to agriculture (FAO AQUASTAT, 2025).",
  },
  {
    value: "−7%",
    text: "renewable water available per person fell by about 7% in a decade (FAO, 2025).",
  },
];

export const CAUSES: IconItem[] = [
  {
    icon: Tractor,
    title: "Over-pumping groundwater",
    text: "Borewells take water out faster than rain can refill aquifers, so water tables keep falling.",
  },
  {
    icon: Wheat,
    title: "Thirsty farming",
    text: "Flood irrigation and water-hungry crops in dry regions use far more water than needed.",
  },
  {
    icon: Factory,
    title: "Pollution",
    text: "Sewage, industrial waste and farm chemicals make rivers and lakes unsafe to use.",
  },
  {
    icon: CloudRain,
    title: "Changing climate",
    text: "Erratic monsoons, longer droughts and heavier floods make water supply less reliable.",
  },
  {
    icon: Building2,
    title: "Growing cities",
    text: "Concrete stops rain soaking in, lakes are built over, and demand keeps rising.",
  },
  {
    icon: Waves,
    title: "Leaks and waste",
    text: "Leaking pipes, running taps and wasted food all waste water that was hard to supply.",
  },
];

export const IMPACTS: IconItem[] = [
  {
    icon: HeartPulse,
    title: "Health",
    text: "Unsafe water spreads diseases like diarrhoea and cholera, hitting children hardest.",
  },
  {
    icon: Users,
    title: "Daily life",
    text: "Women and girls often spend hours collecting water instead of studying or working.",
  },
  {
    icon: Sprout,
    title: "Food",
    text: "Less irrigation water means lower harvests and higher food prices.",
  },
  {
    icon: Leaf,
    title: "Nature",
    text: "Dry rivers and wetlands lose fish, birds and the plants that depend on them.",
  },
];

export const INDIA_FACTS = [
  "India is the world's largest user of groundwater – roughly a quarter of all groundwater pumped on Earth.",
  "About 87% of the groundwater India extracts goes to agriculture (CGWB, 2025).",
  "About 11% of India's groundwater assessment units are 'over-exploited' – more is taken out than is recharged (CGWB, 2025).",
  "Programmes like Atal Bhujal Yojana and Jal Shakti Abhiyan support community water management and rainwater harvesting.",
];

export type SolutionGroup = { id: string; label: string; icon: LucideIcon; items: string[] };

export const SOLUTIONS: SolutionGroup[] = [
  {
    id: "home",
    label: "At home",
    icon: Home,
    items: [
      "Fix dripping taps and leaking toilets – a slow drip can waste thousands of litres a year.",
      "Take shorter showers or use a bucket; turn the tap off while brushing.",
      "Run washing machines only with full loads.",
      "Reuse RO reject water and AC condensate for mopping and plants.",
      "Water plants in the early morning or evening to reduce evaporation.",
    ],
  },
  {
    id: "farms",
    label: "Farms",
    icon: Tractor,
    items: [
      "Switch to drip or sprinkler irrigation.",
      "Grow crops that suit the local rainfall, such as millets in dry areas.",
      "Mulch fields to keep moisture in the soil.",
      "Build farm ponds and recharge pits to store monsoon rain.",
    ],
  },
  {
    id: "community",
    label: "Communities & government",
    icon: Users,
    items: [
      "Make rooftop rainwater harvesting standard in new buildings.",
      "Protect and desilt lakes, tanks and wetlands.",
      "Treat and reuse wastewater for industry and gardens.",
      "Meter water use and repair leaking city pipelines.",
      "Monitor groundwater and regulate over-pumping.",
    ],
  },
];

export const HIDDEN_WATER = [
  { item: "1 cotton T-shirt", litres: "≈ 2,700 L" },
  { item: "1 kg of rice", litres: "≈ 2,500 L" },
  { item: "1 cup of coffee", litres: "≈ 130 L" },
];

/** Typical flow rates used by the footprint calculator (litres). */
export const RATES = {
  showerPerMin: 9,
  bucket: 15,
  flush: 8,
  tapPerMin: 6,
  washLoad: 60,
  hosePerMin: 10,
  drinkingCooking: 10,
};

/** CPHEEO (India) urban water supply norm, litres per person per day. */
export const BENCHMARK_LPCD = 135;

export const SOURCES =
  "Sources: WHO/UNICEF JMP (2025), World Bank (2023), FAO AQUASTAT Water Data Snapshot (2025), Central Ground Water Board (2025), Water Footprint Network. Calculator uses typical flow rates – your real use may differ.";

export const DROP_ICON = Droplets;
