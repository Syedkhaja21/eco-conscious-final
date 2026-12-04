import type { LucideIcon } from "lucide-react";
import { Droplets, Shirt, Sprout, Sun, TreePine, Wind } from "lucide-react";

import microfiberImage from "@/assets/images/topics/topic-microfiber.jpg";
import forestImage from "@/assets/images/topics/topic-forest.jpg";
import soilImage from "@/assets/images/topics/topic-soil.jpg";
import waterImage from "@/assets/images/topics/topic-water.jpg";
import heatImage from "@/assets/images/topics/topic-heat.jpg";
import airImage from "@/assets/images/topics/topic-air-quality.jpg";

/**
 * Single source of truth for every environmental topic in Eco Conscious.
 * The home page grid and the /topics page both render from this list,
 * so the ORDER here is the order users see (Microfiber first, Air Quality last).
 */
export type Topic = {
  id: string;
  title: string;
  /** Short text used on the home page cards. */
  summary: string;
  /** Longer text used on the /topics page. */
  description: string;
  icon: LucideIcon;
  image: string;
  /** CSS tone class used by the home page icon bubble. */
  tone: string;
  /** Route path of the topic page, or null if the page is not built yet. */
  href: string | null;
};

export const TOPICS: Topic[] = [
  {
    id: "microfiber",
    title: "Microfiber Pollution",
    summary: "See how tiny fibres shed from synthetic clothes end up in rivers and oceans.",
    description:
      "Learn how tiny synthetic fibres released from clothing and textiles enter water systems and affect ecosystems.",
    icon: Shirt,
    image: microfiberImage,
    tone: "topic-blue",
    href: "/microfiber-pollution",
  },
  {
    id: "deforestation",
    title: "Deforestation",
    summary: "Track forest loss and its effects on people, wildlife and climate.",
    description:
      "Discover the importance of forests, deforestation and how forest loss affects people, wildlife and ecosystems.",
    icon: TreePine,
    image: forestImage,
    tone: "topic-sage",
    href: "/deforestation",
  },
  {
    id: "soil-health",
    title: "Soil Health",
    summary: "Understand the living ground beneath us and why healthy soil feeds the world.",
    description:
      "Explore what makes soil healthy, why soils are degrading, and how farmers, communities and individuals can restore them.",
    icon: Sprout,
    image: soilImage,
    tone: "topic-soil",
    href: "/soil-health",
  },
  {
    id: "water-scarcity",
    title: "Water Scarcity",
    summary: "Understand water stress and the need for conservation.",
    description:
      "Understand water stress, declining availability and ways to protect our most important natural resource.",
    icon: Droplets,
    image: waterImage,
    tone: "topic-blue",
    href: "/water-scarcity",
  },
  {
    id: "heat-risk",
    title: "Heat Risk",
    summary: "Explore urban heat, rising temperatures, and their impact.",
    description:
      "Understand extreme heat, urban heat and how rising temperatures can affect people and communities.",
    icon: Sun,
    image: heatImage,
    tone: "topic-peach",
    href: "/heat-risk",
  },
  {
    id: "air-quality",
    title: "Air Quality",
    summary: "Check air quality, understand pollution levels, and breathe easier.",
    description:
      "Learn about air pollution, air quality levels and how they affect people and the environment.",
    icon: Wind,
    image: airImage,
    tone: "topic-mint",
    href: "/air-quality",
  },
];
