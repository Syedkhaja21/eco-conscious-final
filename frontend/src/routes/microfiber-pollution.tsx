import { createFileRoute } from "@tanstack/react-router";
import { MicrofiberPage } from "@/components/topics/microfiber/MicrofiberPage";
const title = "Microfiber Pollution | Eco Conscious";
const description =
  "Understand how synthetic clothes shed microfibers into water, who is affected, and what you can do about it.";

export const Route = createFileRoute("/microfiber-pollution")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MicrofiberPollution,
});

function MicrofiberPollution() {
  return <MicrofiberPage onBack={() => window.history.back()} />;
}
