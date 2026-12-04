import { createFileRoute } from "@tanstack/react-router";

import { SoilHealthPage } from "@/components/topics/soil-health/SoilHealthPage";

const title = "Soil Health | Eco Conscious";
const description =
  "Learn what makes soil healthy, why soils are degrading, and how individuals, farmers and communities can restore them.";

export const Route = createFileRoute("/soil-health")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
    ],
  }),
  component: SoilHealthPage,
});
