import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  ChevronDown,
  CircleUserRound,
  Factory,
  Heart,
  Leaf,
  MapPin,
  MessageCircle,
  Send,
  Settings2,
  ShieldCheck,
  Sprout,
  TreePine,
  Users,
} from "lucide-react";

export const Route = createFileRoute("/deforestation")({
  component: DeforestationPage,
});

const forestImage =
  "https://images.pexels.com/photos/12499039/pexels-photo-12499039.jpeg?auto=compress&cs=tinysrgb&h=650&w=940";

const clearedImage =
  "https://images.pexels.com/photos/36546460/pexels-photo-36546460.jpeg?auto=compress&cs=tinysrgb&h=650&w=940";

type IconComponent = typeof TreePine;

type AccordItem = {
  title: string;
  summary: string;
  detail: string;
  icon: IconComponent;
  tone: "green" | "blue";
};

const learnItems: AccordItem[] = [
  {
    title: "What's Happening?",
    summary:
      "Forests are still being cleared around the world, although the global rate of deforestation has slowed compared with previous decades.",
    detail:
      "Every year, forests are converted for farming, roads, mining and growing communities. The loss is uneven, but it affects forests and the people who rely on them across every region.",
    icon: TreePine,
    tone: "green",
  },
  {
    title: "Why Is It Happening?",
    summary:
      "The causes differ by region, but agriculture, infrastructure, mining and expanding human settlements are among the major pressures on forests.",
    detail:
      "Understanding the local drivers helps communities choose better solutions: protecting intact areas, restoring damaged land and supporting livelihoods that do not depend on clearing more forest.",
    icon: Settings2,
    tone: "blue",
  },
  {
    title: "Why Does It Matter?",
    summary:
      "When forests disappear, we lose much more than trees. Biodiversity, carbon storage, water cycles and communities can all be affected.",
    detail:
      "Healthy forests cool the air, hold soil in place, filter water and provide homes for wildlife. They also support millions of people with food, materials, medicine and cultural connection.",
    icon: Leaf,
    tone: "green",
  },
];

const actionItems: AccordItem[] = [
  {
    title: "What Can I Do?",
    summary: "Individual choices can influence the demand, waste and pressure behind forest loss.",
    detail:
      "Choose products with responsible sourcing, reduce waste, learn where everyday materials come from and support organizations and leaders working to protect forests.",
    icon: CircleUserRound,
    tone: "green",
  },
  {
    title: "What Can Communities Do?",
    summary:
      "Communities can protect forests through local stewardship, restoration, monitoring and collective action.",
    detail:
      "Local groups can plant native species, restore waterways, watch over nearby forests and make sure decisions include the people who know and care for the land.",
    icon: Users,
    tone: "blue",
  },
  {
    title: "What Can Governments Do?",
    summary:
      "Large-scale change depends on land-use planning, enforcement, sustainable development and policies that protect forests.",
    detail:
      "Effective policies combine strong protections with fair economic opportunities, transparent supply chains and funding for restoration and Indigenous-led conservation.",
    icon: Factory,
    tone: "green",
  },
];

const communityPosts = [
  {
    name: "Aarav",
    place: "Bengaluru, India",
    time: "2 days ago",
    text: "Our neighborhood started composting kitchen waste so less organic waste goes to landfill and more people think about how much we consume.",
    likes: "24",
    comments: "5",
  },
  {
    name: "Maya",
    place: "Nairobi, Kenya",
    time: "4 days ago",
    text: "We planted native trees around our community space and made a simple watering schedule so the young trees actually survive.",
    likes: "31",
    comments: "8",
  },
  {
    name: "Daniel",
    place: "São Paulo, Brazil",
    time: "1 week ago",
    text: "Our local group now checks where the wood products we buy come from and chooses responsibly sourced alternatives whenever possible.",
    likes: "18",
    comments: "4",
  },
];

function AccordionList({ items }: { items: AccordItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="space-y-4">
      {items.map((item, index) => {
        const Icon = item.icon;
        const isOpen = openIndex === index;

        return (
          <article
            key={item.title}
            className={`overflow-hidden rounded-2xl border bg-card shadow-sm transition ${
              isOpen ? "border-primary/30 shadow-md" : "border-border"
            }`}
          >
            <button
              type="button"
              className="flex w-full items-center gap-4 p-5 text-left"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : index)}
            >
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
                  item.tone === "green"
                    ? "bg-primary/10 text-primary"
                    : "bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300"
                }`}
              >
                <Icon size={23} />
              </span>

              <span className="min-w-0 flex-1">
                <strong className="block text-base font-bold">{item.title}</strong>

                <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                  {item.summary}
                </span>
              </span>

              <ChevronDown
                size={21}
                className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
              />
            </button>

            {isOpen && (
              <div className="border-t border-border px-5 pb-5 pt-4">
                <p className="pl-16 text-sm leading-7 text-muted-foreground">{item.detail}</p>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

function DeforestationPage() {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [content, setContent] = useState("");
  const [showThanks, setShowThanks] = useState(false);

  const handleSubmit = () => {
    if (!name.trim() || !location.trim() || !content.trim()) {
      return;
    }

    setShowThanks(true);
    setName("");
    setLocation("");
    setContent("");

    window.setTimeout(() => {
      setShowThanks(false);
    }, 4000);
  };

  return (
    <main className="min-h-screen bg-[#f5f3ea] dark:bg-[#16140e] text-[#18352c] dark:text-[#b7d8cc]">
      {/* HEADER */}
      <header className="relative z-10 flex items-center justify-center px-5 py-6">
        <Link
          to="/"
          className="absolute left-5 flex h-11 w-11 items-center justify-center rounded-full bg-white/80 text-[#18352c] dark:bg-card/80 dark:text-[#b7d8cc] shadow-sm backdrop-blur transition hover:bg-white dark:hover:bg-card"
          aria-label="Back to Eco Conscious"
        >
          <ArrowLeft size={19} />
        </Link>

        <div className="text-center">
          <div className="flex items-center justify-center gap-2">
            <Leaf size={25} />
            <span className="text-xl font-bold tracking-tight">Eco Conscious</span>
          </div>

          <p className="mt-1 text-[10px] tracking-[0.18em] text-[#71847c] dark:text-[#a9bdb5]">
            KNOW THE EARTH. CHANGE THE FUTURE.
          </p>
        </div>
      </header>

      {/* HERO */}
      <section className="relative mx-4 mt-2 min-h-[610px] overflow-hidden rounded-[28px]">
        <div
          className="absolute inset-y-0 left-0 w-1/2 bg-cover bg-center"
          style={{ backgroundImage: `url(${forestImage})` }}
        />

        <div
          className="absolute inset-y-0 right-0 w-1/2 bg-cover bg-center"
          style={{ backgroundImage: `url(${clearedImage})` }}
        />

        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/15 to-black/35" />

        <div className="absolute bottom-8 right-8 hidden rounded-xl bg-white/90 px-5 py-4 text-sm shadow-lg md:block">
          <span className="block text-xs uppercase tracking-[0.15em] text-[#71847c] dark:text-[#a9bdb5]">
            A shared responsibility
          </span>
          <strong className="mt-1 block">
            Forests today.
            <br />
            Brighter tomorrows.
          </strong>
        </div>

        <div className="relative flex min-h-[610px] items-end px-7 py-12 text-white md:px-14 md:py-16">
          <div className="max-w-3xl">
            <div className="mb-5 flex items-center gap-3 text-xs font-semibold tracking-[0.2em]">
              <span>DEFORESTATION</span>
              <span className="h-px w-10 bg-white/70" />
            </div>

            <h1 className="text-5xl font-bold text-white leading-[0.98] tracking-tight md:text-7xl">
              Forests Are
              <br />
              <span className="font-serif italic font-normal">More Than Trees.</span>
            </h1>

            <p className="mt-7 max-w-2xl text-sm leading-7 text-white/90 md:text-base">
              They are ecosystems, climate regulators, homes, and livelihoods — and they are under
              growing pressure.
            </p>
          </div>
        </div>
      </section>

      {/* STATISTICS */}
      <section className="mx-auto max-w-7xl px-5 py-10 md:px-8">
        <div className="grid overflow-hidden rounded-2xl border border-[#dce1d9] dark:border-[#333731] bg-white dark:bg-card md:grid-cols-4">
          <Stat
            icon={<TreePine size={22} />}
            value="4.14 billion ha"
            text="Forests cover about 32% of the world's land area."
          />

          <Stat
            icon={<BarChart3 size={22} />}
            value="10.9 million ha/year"
            text="Estimated global deforestation rate during 2015–2025."
          />

          <Stat
            icon={<Leaf size={22} />}
            value="4.12 million ha/year"
            text="Average annual net forest loss during 2015–2025."
          />

          <Stat
            icon={<BarChart3 size={22} />}
            value="17.6 → 10.9 million"
            text="Deforestation has slowed substantially since 1990–2000."
          />
        </div>

        <p className="mt-3 text-right text-[11px] text-[#71847c] dark:text-[#a9bdb5]">
          Source: FAO Global Forest Resources Assessment 2025
        </p>
      </section>

      {/* UNDERSTANDING */}
      <section className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-20">
        <div className="mb-10 max-w-3xl">
          <Eyebrow text="LEARN" />

          <h2 className="mt-4 text-4xl font-bold tracking-tight md:text-5xl">
            Understanding Deforestation
          </h2>

          <p className="mt-5 text-sm leading-7 text-[#65776f] dark:text-[#adc1b8] md:text-base">
            Deforestation is more than the loss of trees. It is the permanent conversion of forest
            land to another land use, affecting ecosystems, climate, biodiversity, and people who
            depend on forests.
          </p>
        </div>

        <AccordionList items={learnItems} />
      </section>

      {/* ACTION */}
      <section className="border-y border-[#dce1d9] dark:border-[#333731] bg-[#e8eee8] dark:bg-[#141814]">
        <div className="mx-auto max-w-7xl px-5 py-14 md:px-8 md:py-20">
          <div className="mb-10">
            <Eyebrow text="TAKE ACTION" />

            <h2 className="mt-4 text-4xl font-bold tracking-tight md:text-5xl">What Can We Do?</h2>

            <p className="mt-5 max-w-2xl text-sm leading-7 text-[#65776f] dark:text-[#adc1b8] md:text-base">
              Deforestation is a global problem, but meaningful action happens at many levels.
            </p>
          </div>

          <AccordionList items={actionItems} />
        </div>
      </section>

      {/* COMMUNITY */}
      <section className="mx-auto max-w-7xl px-5 py-14 md:px-8 md:py-20">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_0.8fr]">
          <div>
            <Eyebrow text="OUR COMMUNITY" />

            <h2 className="mt-4 text-4xl font-bold tracking-tight md:text-5xl">
              Small Actions,
              <br />
              Big Change.
            </h2>

            <p className="mt-5 text-sm text-[#65776f] dark:text-[#adc1b8]">
              What are people doing in their own communities?
            </p>

            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {communityPosts.map((post) => (
                <PostCard key={post.name} {...post} />
              ))}
            </div>
          </div>

          {/* SHARE */}
          <aside className="h-fit rounded-3xl border border-[#d8ded8] dark:border-[#323732] bg-white dark:bg-card p-6 shadow-sm md:p-7">
            <div className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e5eee7] dark:bg-[#131914] text-[#315d4d] dark:text-[#a1d0bd]">
                <Leaf size={22} />
              </span>

              <div>
                <h3 className="text-xl font-bold">Share Your Action</h3>
                <p className="mt-2 text-sm leading-6 text-[#718079] dark:text-[#adbdb5]">
                  Have you done something that helps protect forests? Share it so someone else can
                  try it too.
                </p>
              </div>
            </div>

            <div className="mt-7 space-y-3">
              <InputField
                icon={<CircleUserRound size={16} />}
                placeholder="Your name"
                value={name}
                onChange={setName}
              />

              <InputField
                icon={<MapPin size={16} />}
                placeholder="Your location"
                value={location}
                onChange={setLocation}
              />

              <div className="relative rounded-xl border border-[#dce2dc] dark:border-[#323732] bg-[#fafbf8] dark:bg-[#11110f] p-3">
                <div className="flex items-start gap-2 text-[#718079] dark:text-[#adbdb5]">
                  <MessageCircle size={16} className="mt-1 shrink-0" />

                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    maxLength={500}
                    rows={5}
                    placeholder="What did you do to help protect forests?"
                    className="w-full resize-none bg-transparent text-sm text-[#18352c] dark:text-[#b7d8cc] outline-none placeholder:text-[#9aa7a1]"
                  />
                </div>

                <span className="absolute bottom-3 right-3 text-[10px] text-[#9aa7a1]">
                  {content.length}/500
                </span>
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#285442] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#1d4534]"
              >
                <Send size={16} />
                Share My Action
              </button>

              {showThanks && (
                <div className="flex items-center gap-2 rounded-xl bg-[#e8f2e9] dark:bg-[#111812] p-3 text-sm text-[#315d4d] dark:text-[#a1d0bd]">
                  <ShieldCheck size={20} />
                  Thanks for sharing your action!
                </div>
              )}
            </div>
          </aside>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#dce1d9] dark:border-[#333731] bg-[#18352c] px-5 py-12 text-white md:px-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <div className="flex items-center gap-2">
              <Leaf size={28} />
              <span className="text-xl font-bold">Eco Conscious</span>
            </div>

            <p className="mt-2 text-xs tracking-wide text-white/55">
              KNOW THE EARTH. CHANGE THE FUTURE.
            </p>
          </div>

          <p className="text-sm text-white/70">
            A greener, <span className="font-serif italic text-white">more hopeful tomorrow.</span>
          </p>
        </div>
      </footer>
    </main>
  );
}

function Stat({ icon, value, text }: { icon: React.ReactNode; value: string; text: string }) {
  return (
    <div className="border-b border-[#e2e6e1] dark:border-[#333633] p-6 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e8f0e9] dark:bg-[#131813] text-[#315d4d] dark:text-[#a1d0bd]">
        {icon}
      </div>

      <strong className="mt-4 block text-lg">{value}</strong>

      <p className="mt-2 text-xs leading-5 text-[#718079] dark:text-[#adbdb5]">{text}</p>
    </div>
  );
}

function Eyebrow({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-3 text-xs font-bold tracking-[0.2em] text-[#547467] dark:text-[#a4c6b8]">
      <span>{text}</span>
      <span className="h-px w-8 bg-[#9db1a6] dark:bg-[#26372e]" />
    </div>
  );
}

function PostCard({
  name,
  place,
  time,
  text,
  likes,
  comments,
}: {
  name: string;
  place: string;
  time: string;
  text: string;
  likes: string;
  comments: string;
}) {
  return (
    <article className="rounded-2xl border border-[#dce2dc] dark:border-[#323732] bg-white dark:bg-card p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#dfece2] dark:bg-[#121b14] text-sm font-bold text-[#315d4d] dark:text-[#a1d0bd]">
          {name.charAt(0)}
        </span>

        <div>
          <strong className="block text-sm">{name}</strong>
          <span className="text-xs text-[#84938c]">
            {place} · {time}
          </span>
        </div>
      </div>

      <blockquote className="mt-5 text-sm leading-6 text-[#52655d] dark:text-[#b1c6bd]">
        “{text}”
      </blockquote>

      <div className="mt-5 flex gap-5 text-xs text-[#84938c]">
        <span className="flex items-center gap-1.5">
          <Heart size={14} />
          {likes}
        </span>

        <span className="flex items-center gap-1.5">
          <MessageCircle size={14} />
          {comments}
        </span>
      </div>
    </article>
  );
}

function InputField({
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
    <label className="flex items-center gap-2 rounded-xl border border-[#dce2dc] dark:border-[#323732] bg-[#fafbf8] dark:bg-[#11110f] px-3 py-3 text-[#718079] dark:text-[#adbdb5]">
      {icon}

      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent text-sm text-[#18352c] dark:text-[#b7d8cc] outline-none placeholder:text-[#9aa7a1]"
      />
    </label>
  );
}
