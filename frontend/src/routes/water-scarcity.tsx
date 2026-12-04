import { createFileRoute } from "@tanstack/react-router";

import { WaterPage } from "@/components/topics/water/WaterPage";

const title = "Water Scarcity | Eco Conscious";
const description =
  "Why fresh water is running short, how it affects people in India and worldwide, and a calculator for your daily water footprint.";

export const Route = createFileRoute("/water-scarcity")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
    ],
  }),
  component: WaterPage,
});
