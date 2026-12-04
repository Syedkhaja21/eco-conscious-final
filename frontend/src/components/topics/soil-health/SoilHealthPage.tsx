import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  Heart,
  Leaf,
  MapPin,
  RotateCcw,
  Send,
  Sprout,
  User,
} from "lucide-react";

import soilImage from "@/assets/images/topics/topic-soil.jpg";
import {
  CHECK_QUESTIONS,
  IMPACTS,
  INDICATORS,
  SOLUTIONS,
  SOURCES,
  STATS,
  THREATS,
  type IconItem,
} from "./data";

/** Shared colour palette for the soil page (earthy browns + leaf green). */
const C = {
  page: "bg-[#f7f2e9]",
  ink: "text-[#3a2a1c]",
  soft: "text-[#7a6a58]",
  card: "rounded-2xl border border-[#e6dccb] bg-white shadow-sm",
  chip: "bg-[#efe5d4] text-[#6b4a2b]",
  green: "text-[#4d7a45]",
};

export function SoilHealthPage() {
  return (
    <div className={`min-h-screen ${C.page} ${C.ink}`}>
      <Header />

      <main className="mx-auto max-w-7xl space-y-14 px-5 pb-16 md:px-8">
        <Hero />
        <Stats />

        <Section eyebrow="THE BASICS" title="What makes soil healthy?">
          <p className={`max-w-3xl text-sm leading-7 ${C.soft}`}>
            Soil is not just dirt. It is a living system of minerals, water, air, organic matter and
            countless organisms. Healthy soil grows our food, filters our water and stores carbon.
            These are the five signs scientists look for:
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {INDICATORS.map((item) => (
              <IconCard key={item.title} item={item} />
            ))}
          </div>
        </Section>

        <Section eyebrow="WHY IT IS HAPPENING" title="What is damaging our soils?">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {THREATS.map((item) => (
              <IconCard key={item.title} item={item} tone="warn" />
            ))}
          </div>
        </Section>

        <Section eyebrow="WHY IT MATTERS" title="When soil suffers, everything above it does too">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {IMPACTS.map((item) => (
              <IconCard key={item.title} item={item} />
            ))}
          </div>
        </Section>

        <div className="grid gap-6 lg:grid-cols-2">
          <SoilCheck />
          <Solutions />
        </div>

        <CommunityActions />

        <p className={`border-t border-[#e6dccb] pt-6 text-center text-xs ${C.soft}`}>{SOURCES}</p>
      </main>

      <Footer />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Header() {
  return (
    <header className="relative flex items-center justify-center px-5 py-6">
      <Link
        to="/"
        aria-label="Back to Eco Conscious"
        className="absolute left-5 flex h-11 w-11 items-center justify-center rounded-full bg-white/80 shadow-sm transition hover:bg-white"
      >
        <ArrowLeft size={19} />
      </Link>
      <div className="text-center">
        <div className="flex items-center justify-center gap-2">
          <Leaf size={24} className={C.green} />
          <span className="text-xl font-bold tracking-tight">Eco Conscious</span>
        </div>
        <p className={`mt-1 text-[10px] tracking-[0.18em] ${C.soft}`}>
          PEOPLE. PLANET. POSITIVE CHANGE.
        </p>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative min-h-[460px] overflow-hidden rounded-[28px]">
      <img
        src={soilImage}
        alt="Rooftop vegetable garden growing in rich soil"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#2b1d10]/85 via-[#2b1d10]/50 to-transparent" />
      <div className="relative flex min-h-[460px] items-end px-7 py-12 text-white md:px-14">
        <div className="max-w-2xl">
          <div className="mb-5 flex items-center gap-3 text-xs font-semibold tracking-[0.2em]">
            <span>SOIL HEALTH</span>
            <span className="h-px w-10 bg-white/70" />
          </div>
          <h1 className="text-5xl font-bold text-white leading-[1] tracking-tight md:text-7xl">
            The Ground
            <br />
            <span className="font-serif font-normal italic">Beneath Our Feet.</span>
          </h1>
          <p className="mt-6 max-w-xl text-sm leading-7 text-white/90 md:text-base">
            Healthy soil feeds the world, cleans our water and stores carbon. Yet it is being lost
            far faster than nature can rebuild it.
          </p>
        </div>
      </div>
    </section>
  );
}

function Stats() {
  return (
    <section className={`grid overflow-hidden md:grid-cols-4 ${C.card}`}>
      {STATS.map((stat) => (
        <div
          key={stat.value}
          className="border-b border-[#efe6d8] p-6 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0"
        >
          <strong className="block font-display text-3xl font-extrabold text-[#6b4a2b]">
            {stat.value}
          </strong>
          <p className={`mt-2 text-xs leading-5 ${C.soft}`}>{stat.text}</p>
        </div>
      ))}
    </section>
  );
}

function Section({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="flex items-center gap-3 text-xs font-bold tracking-[0.2em] text-[#8a6a48]">
        <span>{eyebrow}</span>
        <span className="h-px w-8 bg-[#c9b394]" />
      </div>
      <h2 className="mt-3 mb-6 font-display text-3xl font-extrabold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function IconCard({ item, tone = "good" }: { item: IconItem; tone?: "good" | "warn" }) {
  const Icon = item.icon;
  return (
    <article className={`${C.card} p-5`}>
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-xl ${
          tone === "warn" ? "bg-[#f6e3d6] text-[#a4532b]" : "bg-[#e5eedf] text-[#4d7a45]"
        }`}
      >
        <Icon size={20} />
      </span>
      <h3 className="mt-4 font-bold">{item.title}</h3>
      <p className={`mt-2 text-sm leading-6 ${C.soft}`}>{item.text}</p>
    </article>
  );
}

/* ---------------------- Interactive soil check ---------------------- */

function SoilCheck() {
  const [answers, setAnswers] = useState<(boolean | null)[]>(() => CHECK_QUESTIONS.map(() => null));
  const answered = answers.filter((a) => a !== null).length;
  const score = answers.filter((a) => a === true).length;
  const done = answered === CHECK_QUESTIONS.length;

  const result =
    score >= 5
      ? {
          label: "Healthy soil",
          tone: "bg-[#e5eedf] text-[#3f6a38]",
          icon: CheckCircle2,
          text: "Your soil shows most signs of good health. Keep it covered and keep adding organic matter.",
        }
      : score >= 3
        ? {
            label: "Fair, room to improve",
            tone: "bg-[#fbf0d9] text-[#8a6417]",
            icon: Sprout,
            text: "Try adding compost, mulching bare ground and avoiding walking or driving on wet soil.",
          }
        : {
            label: "Needs care",
            tone: "bg-[#f6e3d6] text-[#a4532b]",
            icon: CircleAlert,
            text: "Start with compost and ground cover, reduce chemicals, and consider a soil test for nutrients and pH.",
          };
  const ResultIcon = result.icon;

  return (
    <section className={`${C.card} p-6`}>
      <p className="text-xs font-bold tracking-[0.2em] text-[#8a6a48]">TRY IT</p>
      <h2 className="mt-2 font-display text-2xl font-extrabold">Quick Soil Health Check</h2>
      <p className={`mt-2 text-sm ${C.soft}`}>
        Go outside, dig a small hole in a garden or park, and answer these questions.
      </p>

      <ol className="mt-5 space-y-3">
        {CHECK_QUESTIONS.map((q, i) => (
          <li key={q} className="rounded-xl bg-[#faf6ef] p-3">
            <p className="text-sm font-medium">
              {i + 1}. {q}
            </p>
            <div className="mt-2 flex gap-2">
              {[true, false].map((value) => (
                <button
                  key={String(value)}
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => prev.map((a, idx) => (idx === i ? value : a)))
                  }
                  className={`rounded-full border px-4 py-1 text-xs font-semibold transition ${
                    answers[i] === value
                      ? "border-[#4d7a45] bg-[#4d7a45] text-white"
                      : "border-[#e0d5c3] bg-white hover:border-[#4d7a45]"
                  }`}
                >
                  {value ? "Yes" : "No"}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-5" aria-live="polite">
        {done ? (
          <div className={`flex gap-3 rounded-xl p-4 ${result.tone}`}>
            <ResultIcon size={22} className="shrink-0" />
            <div>
              <strong>
                {result.label} ({score}/{CHECK_QUESTIONS.length})
              </strong>
              <p className="mt-1 text-sm">{result.text}</p>
            </div>
          </div>
        ) : (
          <p className={`text-sm ${C.soft}`}>
            {answered}/{CHECK_QUESTIONS.length} answered
          </p>
        )}
        {answered > 0 && (
          <button
            type="button"
            onClick={() => setAnswers(CHECK_QUESTIONS.map(() => null))}
            className={`mt-3 inline-flex items-center gap-1.5 text-xs font-semibold ${C.soft} hover:text-[#3a2a1c]`}
          >
            <RotateCcw size={13} /> Start again
          </button>
        )}
      </div>
    </section>
  );
}

/* ---------------------------- Solutions ----------------------------- */

function Solutions() {
  const [active, setActive] = useState(SOLUTIONS[0]!.id);
  const group = SOLUTIONS.find((g) => g.id === active) ?? SOLUTIONS[0]!;

  return (
    <section className={`${C.card} p-6`}>
      <p className="text-xs font-bold tracking-[0.2em] text-[#8a6a48]">SOLUTIONS</p>
      <h2 className="mt-2 font-display text-2xl font-extrabold">How we can restore soil</h2>

      <div className="mt-5 flex flex-wrap gap-2" role="tablist">
        {SOLUTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={active === id}
            type="button"
            onClick={() => setActive(id)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              active === id ? "bg-[#4d7a45] text-white" : C.chip
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      <ul className="mt-5 space-y-3">
        {group.items.map((item) => (
          <li key={item} className="flex gap-3 text-sm leading-6">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#4d7a45]" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------- Community actions (localStorage) ------------------- */

type Post = {
  id: string;
  name: string;
  place: string;
  text: string;
  likes: number;
  liked?: boolean;
};

const STORAGE_KEY = "eco-conscious:soil-health:posts";

const SEED_POSTS: Post[] = [
  {
    id: "s1",
    name: "Ayesha",
    place: "Hyderabad",
    text: "Started a compost bin on our balcony. Six weeks later our plants have never looked better!",
    likes: 24,
  },
  {
    id: "s2",
    name: "Rahul",
    place: "Pune",
    text: "Our college club mulches the campus garden beds every monsoon to stop the topsoil washing away.",
    likes: 17,
  },
];

function loadPosts(): Post[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Post[];
  } catch {
    /* storage unavailable: fall back to seed posts */
  }
  return SEED_POSTS;
}

function CommunityActions() {
  const [posts, setPosts] = useState<Post[]>(SEED_POSTS);
  const [name, setName] = useState("");
  const [place, setPlace] = useState("");
  const [text, setText] = useState("");

  // Load saved posts on the client only (avoids SSR/localStorage mismatch).
  useEffect(() => setPosts(loadPosts()), []);

  const save = (next: Post[]) => {
    setPosts(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !text.trim()) return;
    save([
      {
        id: String(Date.now()),
        name: name.trim(),
        place: place.trim() || "Somewhere on Earth",
        text: text.trim(),
        likes: 0,
      },
      ...posts,
    ]);
    setName("");
    setPlace("");
    setText("");
  };

  const like = (id: string) =>
    save(
      posts.map((p) => (p.id === id && !p.liked ? { ...p, likes: p.likes + 1, liked: true } : p)),
    );

  return (
    <section>
      <div className="flex items-center gap-3 text-xs font-bold tracking-[0.2em] text-[#8a6a48]">
        <span>COMMUNITY</span>
        <span className="h-px w-8 bg-[#c9b394]" />
      </div>
      <h2 className="mt-3 mb-6 font-display text-3xl font-extrabold tracking-tight">
        What are you doing for the soil?
      </h2>

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="grid gap-4 sm:grid-cols-2">
          {posts.map((post) => (
            <article key={post.id} className={`${C.card} p-5`}>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#efe5d4] text-sm font-bold text-[#6b4a2b]">
                  {post.name.charAt(0).toUpperCase()}
                </span>
                <div>
                  <strong className="block text-sm">{post.name}</strong>
                  <span className={`text-xs ${C.soft}`}>{post.place}</span>
                </div>
              </div>
              <p className={`mt-4 text-sm leading-6 ${C.soft}`}>“{post.text}”</p>
              <button
                type="button"
                onClick={() => like(post.id)}
                className={`mt-4 inline-flex items-center gap-1.5 text-xs font-semibold ${
                  post.liked ? "text-[#a4532b]" : C.soft
                }`}
                aria-label={`Like ${post.name}'s post`}
              >
                <Heart size={14} fill={post.liked ? "currentColor" : "none"} /> {post.likes}
              </button>
            </article>
          ))}
        </div>

        <form onSubmit={submit} className={`${C.card} space-y-3 p-6`}>
          <h3 className="text-lg font-bold">Share your action</h3>
          <Field
            icon={<User size={16} />}
            placeholder="Your name"
            value={name}
            onChange={setName}
          />
          <Field
            icon={<MapPin size={16} />}
            placeholder="Your city"
            value={place}
            onChange={setPlace}
          />
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. I started composting kitchen waste"
            maxLength={400}
            className="min-h-28 w-full rounded-xl border border-[#e0d5c3] bg-[#faf6ef] p-3 text-sm outline-none focus:border-[#4d7a45]"
          />
          <button
            type="submit"
            disabled={!name.trim() || !text.trim()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#4d7a45] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#3f6a38] disabled:opacity-50"
          >
            <Send size={15} /> Post action
          </button>
          <p className={`text-[11px] ${C.soft}`}>Posts are saved in this browser only.</p>
        </form>
      </div>
    </section>
  );
}

function Field({
  icon,
  placeholder,
  value,
  onChange,
}: {
  icon: React.ReactNode;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center gap-2 rounded-xl border border-[#e0d5c3] bg-[#faf6ef] px-3 py-3 text-[#7a6a58]">
      {icon}
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={80}
        className="w-full bg-transparent text-sm text-[#3a2a1c] outline-none placeholder:text-[#a89a88]"
      />
    </label>
  );
}

function Footer() {
  return (
    <footer className="bg-[#3a2a1c] px-5 py-10 text-white md:px-8">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <div className="flex items-center gap-2">
            <Leaf size={26} />
            <span className="text-xl font-bold">Eco Conscious</span>
          </div>
          <p className="mt-2 text-xs tracking-wide text-white/55">
            PEOPLE. PLANET. POSITIVE CHANGE.
          </p>
        </div>
        <p className="text-sm text-white/70">
          Healthy soil. <span className="font-serif italic text-white">Healthy planet.</span>
        </p>
      </div>
    </footer>
  );
}

export default SoilHealthPage;
