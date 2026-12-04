import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { TOPICS } from "@/data/topics";

export const Route = createFileRoute("/topics")({
  head: () => ({
    meta: [
      { title: "Environmental Topics | Eco Conscious" },
      {
        name: "description",
        content: "Explore key environmental topics and understand the changes shaping our planet.",
      },
    ],
  }),
  component: TopicsPage,
});

function TopicsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold text-primary">
            <ArrowLeft size={17} />
            Back to Home
          </Link>

          <h1 className="text-xl font-extrabold text-primary">Eco Conscious</h1>
        </div>
      </header>

      {/* Page heading */}
      <main className="mx-auto max-w-7xl px-5 py-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">EXPLORE</p>

          <h2 className="mt-3 text-4xl font-extrabold tracking-tight">Environmental Topics</h2>

          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Explore key environmental topics and understand the changes shaping our planet.
          </p>
        </div>

        {/* Topics (order comes from src/data/topics.ts) */}
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TOPICS.map((topic) => (
            <article
              key={topic.id}
              className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <img src={topic.image} alt={topic.title} className="h-52 w-full object-cover" />

              <div className="p-5">
                <h3 className="text-xl font-bold">{topic.title}</h3>

                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {topic.description}
                </p>

                {topic.href ? (
                  <a
                    href={topic.href}
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary"
                  >
                    Learn More
                    <ArrowRight size={15} />
                  </a>
                ) : (
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                    Page coming soon
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
