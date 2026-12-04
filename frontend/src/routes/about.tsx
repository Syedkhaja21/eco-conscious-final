import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Database,
  Globe2,
  HeartHandshake,
  Leaf,
  Sparkles,
  Users,
} from "lucide-react";

import heroImage from "@/assets/images/home/hero.jpg";
import { TOPICS } from "@/data/topics";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About | Eco Conscious" },
      {
        name: "description",
        content:
          "About Eco Conscious: an environmental awareness project and the team who built it.",
      },
    ],
  }),
  component: AboutPage,
});

/** Project team. Edit this list to update the About page. */
const TEAM = [
  { name: "Aammat Ul Fatima" },
  { name: "Syed Khaja Moinuddin" },
  { name: "Nizamuddin" },
];

const PILLARS = [
  {
    icon: BookOpen,
    title: "Learn",
    text: "Clear, visual explanations of environmental problems: what is happening, why, and who is affected.",
  },
  {
    icon: Database,
    title: "Measure",
    text: "Live tools such as the Air Quality checker and the Heat Risk explorer turn data into something you can read.",
  },
  {
    icon: HeartHandshake,
    title: "Act",
    text: "Practical steps for individuals, communities and governments, plus a community space to share what works.",
  },
];

const STACK = [
  "React + TanStack Start",
  "Tailwind CSS",
  "FastAPI (Python)",
  "SQLite / SQLAlchemy",
  "Google Gemini AI",
  "Open-Meteo Air Quality API",
];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function AboutPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold text-primary">
            <ArrowLeft size={17} />
            Back to Home
          </Link>

          <span className="flex items-center gap-2 font-display text-xl font-extrabold text-primary">
            <Leaf size={20} />
            Eco Conscious
          </span>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <img
            src={heroImage}
            alt="Mountain lake surrounded by forest"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/45 to-black/10" />

          <div className="relative mx-auto max-w-6xl px-5 py-20 text-white md:py-28">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">
              About the project
            </p>
            <h1 className="mt-4 max-w-2xl text-white font-display text-4xl font-extrabold leading-tight md:text-6xl">
              Awareness is where change begins.
            </h1>
            <p className="mt-6 max-w-xl text-sm leading-7 text-white/90 md:text-base">
              Eco Conscious is an environmental awareness platform built as a college mini project.
              It brings together real data, simple explanations and community action so anyone can
              understand the problems facing our planet and do something about them.
            </p>
          </div>
        </section>

        {/* Mission */}
        <section className="mx-auto max-w-6xl px-5 py-14">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Our mission</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight">
            Learn. Measure. Act.
          </h2>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {PILLARS.map(({ icon: Icon, title, text }) => (
              <article
                key={title}
                className="rounded-2xl border border-border bg-card p-6 shadow-sm"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sage text-forest">
                  <Icon size={21} />
                </span>
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Topics covered */}
        <section className="bg-sage-light">
          <div className="mx-auto max-w-6xl px-5 py-14">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              What we cover
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight">
              {TOPICS.length} environmental topics
            </h2>

            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {TOPICS.map(({ id, title, icon: Icon, href }) => {
                const inner = (
                  <>
                    <Icon size={20} className="text-forest" />
                    <span className="flex-1 font-semibold">{title}</span>
                    {href ? (
                      <ArrowRight size={16} className="text-muted-foreground" />
                    ) : (
                      <span className="text-xs text-muted-foreground">Coming soon</span>
                    )}
                  </>
                );
                const cls =
                  "flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-4 transition";
                return href ? (
                  <a
                    key={id}
                    href={href}
                    className={`${cls} hover:-translate-y-0.5 hover:shadow-md`}
                  >
                    {inner}
                  </a>
                ) : (
                  <div key={id} className={cls}>
                    {inner}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Team */}
        <section className="mx-auto max-w-6xl px-5 py-14">
          <div className="flex items-center gap-3">
            <Users size={22} className="text-primary" />
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">The team</p>
          </div>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight">
            The people behind Eco Conscious
          </h2>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TEAM.map((member) => (
              <article
                key={member.name}
                className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-8 text-center shadow-sm"
              >
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-forest font-display text-2xl font-extrabold text-white">
                  {initials(member.name)}
                </span>
                <h3 className="mt-5 text-lg font-bold">{member.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">Team Member</p>
              </article>
            ))}
          </div>
        </section>

        {/* Tech stack */}
        <section className="mx-auto max-w-6xl px-5 pb-16">
          <div className="rounded-2xl border border-border bg-card p-6 md:p-8">
            <div className="flex items-center gap-3">
              <Sparkles size={20} className="text-primary" />
              <h2 className="text-lg font-bold">Built with</h2>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {STACK.map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-border bg-sage-light px-3 py-1.5 text-xs font-semibold text-ink-soft"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-6 text-sm text-muted-foreground md:flex-row">
          <span className="flex items-center gap-2 font-semibold text-foreground">
            <Globe2 size={16} /> Eco Conscious
          </span>
          <span>© {new Date().getFullYear()} Eco Conscious. People. Planet. Positive Change.</span>
        </div>
      </footer>
    </div>
  );
}
