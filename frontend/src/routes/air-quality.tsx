import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import {
  MapPin,
  Wind,
  Leaf,
  ListChecks,
  User,
  Users,
  ArrowLeft,
  Loader2,
  Heart,
  MessageCircle,
  ArrowRight,
} from "lucide-react";

import skyline from "@/assets/images/air-quality/skyline.jpg";
import { AqiGauge } from "@/components/topics/air-quality/AqiGauge";
import {
  fetchAqi,
  getAirQualityAI,
  searchCity,
  fetchCommunityActions,
  createCommunityAction,
  fetchCommunityComments,
  likeCommunityAction,
  type CommunityComment,
  type AqiResult,
  type AirQualityAIResponse,
  type LocationResult,
  type CommunityAction,
} from "@/lib/air-quality-api";

export const Route = createFileRoute("/air-quality")({
  component: AirQualityPage,
});

type Band = {
  label: string;
  advice: string;
};

function bandFor(category: string): Band {
  switch (category.toLowerCase()) {
    case "good":
      return {
        label: "Good",
        advice: "Air quality is satisfactory for most people.",
      };

    case "satisfactory":
      return {
        label: "Satisfactory",
        advice: "Air quality is generally acceptable for most people.",
      };

    case "moderate":
      return {
        label: "Moderate",
        advice: "Sensitive people should consider reducing prolonged outdoor activity.",
      };

    case "poor":
      return {
        label: "Poor",
        advice:
          "Everyone may experience some health effects. Consider limiting prolonged outdoor activity.",
      };

    case "very poor":
      return {
        label: "Very Poor",
        advice: "Avoid prolonged outdoor activity and reduce exposure to polluted air.",
      };

    case "severe":
      return {
        label: "Severe",
        advice: "Avoid outdoor exposure where possible and follow health precautions.",
      };

    default:
      return {
        label: category,
        advice: "Check local health guidance based on current air-quality conditions.",
      };
  }
}

const PERSONAL_ACTIONS = [
  "Use public transport, walk or cycle when possible",
  "Avoid unnecessary vehicle use and idling",
  "Avoid open burning of waste",
  "Check air quality before outdoor exercise",
  "Keep indoor spaces protected from outdoor pollution",
  "Plant and care for trees in your surroundings",
];

const COMMUNITY_ACTIONS = [
  "Improve public transport and non-motorized mobility",
  "Control construction dust and enforce regulations",
  "Create and protect green spaces",
  "Promote cleaner household and industrial practices",
  "Manage waste responsibly and prevent open burning",
  "Raise awareness about air quality and health",
];

const SEED_POSTS = [
  {
    name: "Aisha",
    city: "Bengaluru",
    text: "I've started using public transport for my daily commute!",
    likes: 42,
    comments: 8,
  },
  {
    name: "Rohan",
    city: "Pune",
    text: "Our college is running a no-idling campaign on campus.",
    likes: 35,
    comments: 6,
  },
  {
    name: "Maya",
    city: "Chennai",
    text: "We planted 20 native trees in our neighborhood this month!",
    likes: 51,
    comments: 12,
  },
];

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section
      className={`rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${className}`}
    >
      {children}
    </section>
  );
}

function AirQualityPage() {
  const [query, setQuery] = useState("Bengaluru");
  const [location, setLocation] = useState<LocationResult | null>(null);
  const [aqiData, setAqiData] = useState<AqiResult | null>(null);
  const [aiData, setAiData] = useState<AirQualityAIResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [posts, setPosts] = useState<CommunityAction[]>([]);
  const [draft, setDraft] = useState("");
  const [expandedComments, setExpandedComments] = useState<number | null>(null);
  const [communityComments, setCommunityComments] = useState<Record<number, CommunityComment[]>>(
    {},
  );
  useEffect(() => {
    fetchCommunityActions()
      .then((actions) => {
        setPosts(actions);
      })
      .catch((error) => {
        console.error("Failed to load community actions:", error);
      });
  }, []);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const cityName = query.trim();

    if (!cityName) {
      setError("Please enter a city name.");
      return;
    }

    setLoading(true);
    setError("");
    setLocation(null);
    setAqiData(null);
    setAiData(null);

    try {
      const foundLocation = await searchCity(cityName);
      setLocation(foundLocation);

      const result = await fetchAqi(foundLocation.latitude, foundLocation.longitude);

      setAqiData(result);

      const aiResult = await getAirQualityAI(foundLocation.name, result);

      setAiData(aiResult);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : "Unable to fetch air-quality data.",
      );
    } finally {
      setLoading(false);
    }
  };

  const band = aqiData ? bandFor(aqiData.aqi.category) : null;

  const pollutantRows = aqiData
    ? [
        ["PM2.5", aqiData.concentrations.pm25, "µg/m³"],
        ["PM10", aqiData.concentrations.pm10, "µg/m³"],
        ["NO₂", aqiData.concentrations.no2, "µg/m³"],
        ["SO₂", aqiData.concentrations.so2, "µg/m³"],
        ["O₃", aqiData.concentrations.o3, "µg/m³"],
        ["CO", aqiData.concentrations.co, "mg/m³"],
      ]
    : [];

  const aiCauses = aiData?.causes ?? [];

  const aiIndividualActions = aiData?.solutions?.individual ?? [];

  const aiCommunityActions = aiData?.solutions?.community ?? [];

  const handleShare = async (event: FormEvent) => {
    event.preventDefault();

    const text = draft.trim();

    if (!text) return;

    try {
      const newAction = await createCommunityAction("You", location?.name ?? "Your city", text);

      setPosts((currentPosts) => [newAction, ...currentPosts]);

      setDraft("");
    } catch (error) {
      console.error("Failed to share community action:", error);
    }
  };

  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      <header className="flex items-center justify-between border-b border-border bg-card px-6 py-4 md:px-10">
        <div className="flex items-center gap-2">
          <Leaf className="h-6 w-6 text-primary" />

          <div>
            <div className="font-display text-xl font-bold leading-none">Eco Conscious</div>

            <div className="text-[10px] text-muted-foreground">
              People. Planet. Positive Change.
            </div>
          </div>
        </div>

        <Link
          to="/"
          className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Eco Conscious
        </Link>
      </header>

      <div className="relative overflow-hidden">
        <img
          src={skyline}
          alt="Hazy city skyline at sunrise"
          width={1920}
          height={700}
          className="absolute inset-y-0 right-0 h-full w-full object-cover md:w-3/5"
        />

        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/95 to-transparent md:to-background/0" />

        <div className="relative px-6 py-12 md:px-10">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 text-sm font-semibold tracking-widest text-primary">
              <Wind className="h-5 w-5" />
              AIR QUALITY
            </p>

            <h1 className="mt-3 font-display text-4xl font-bold leading-tight md:text-5xl">
              Check the Air Quality for Any City
            </h1>

            <p className="mt-3 text-muted-foreground">
              Explore real air-quality data, key pollutants, and understand how current conditions
              affect your environment.
            </p>

            <form className="mt-6 flex flex-col gap-3 sm:flex-row" onSubmit={handleSearch}>
              <div className="relative flex-1">
                <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />

                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search a city (e.g. Bengaluru, Delhi, New York...)"
                  className="w-full rounded-xl border border-border bg-card py-3 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-8 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Loading..." : "Search"}
              </button>
            </form>
          </div>
        </div>
      </div>

      {error && (
        <div className="mx-auto max-w-7xl px-6 pt-6 md:px-10">
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            {error}
          </div>
        </div>
      )}

      <main className="mx-auto grid max-w-7xl gap-5 px-6 py-8 md:px-10 lg:grid-cols-3">
        {!aqiData && !loading && !error && (
          <Card className="lg:col-span-3">
            <div className="py-12 text-center">
              <Wind className="mx-auto h-10 w-10 text-primary" />

              <h2 className="mt-4 font-display text-xl font-semibold">Search for a city</h2>

              <p className="mt-2 text-sm text-muted-foreground">
                Enter a city above to retrieve real-time air-quality data from the Eco Conscious
                backend.
              </p>
            </div>
          </Card>
        )}

        {loading && (
          <Card className="lg:col-span-3">
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          </Card>
        )}

        {location && aqiData && band && (
          <>
            <Card>
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                  <MapPin className="h-4 w-4 text-primary" />
                  {location.name}, {location.country}
                </h2>

                <span className="text-xs text-muted-foreground">Live data</span>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-accent/40 p-5 text-center">
                  <div className="text-sm text-muted-foreground">AQI</div>

                  <div className="mt-1 font-display text-6xl font-bold">{aqiData.aqi.value}</div>

                  <div className="mt-2 inline-block rounded-lg bg-accent px-4 py-1.5 font-medium">
                    {band.label}
                  </div>

                  <p className="mx-auto mt-3 max-w-xs text-sm text-muted-foreground">
                    {band.advice}
                  </p>
                </div>

                <dl className="divide-y divide-border text-sm">
                  {pollutantRows.map(([name, value, unit]) => (
                    <div key={String(name)} className="flex items-center justify-between py-2.5">
                      <dt className="text-muted-foreground">{name}</dt>

                      <dd className="font-semibold text-primary">
                        {value === null ? "N/A" : Number(value).toFixed(2)}{" "}
                        <span className="text-xs font-normal text-muted-foreground">{unit}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </Card>

            <Card>
              <h2 className="font-display text-lg font-semibold">Air Quality Level</h2>

              <div className="mt-3 text-center">
                <div className="inline-block rounded-lg bg-accent px-4 py-1.5 font-medium">
                  {band.label}
                </div>
              </div>

              <div className="mt-2">
                <AqiGauge aqi={aqiData.aqi.value} />
              </div>

              <div className="mt-2 rounded-xl bg-accent/40 p-4 text-center">
                <div className="text-xs text-muted-foreground">Main Pollutant</div>

                <div className="mt-1 font-semibold">
                  {aqiData.aqi.dominant_pollutant.toUpperCase()} (
                  {(() => {
                    const pollutant = aqiData.aqi.dominant_pollutant.toLowerCase();

                    const value =
                      aqiData.concentrations[pollutant as keyof typeof aqiData.concentrations];

                    return value === null || value === undefined
                      ? "N/A"
                      : `${Number(value).toFixed(2)} ${pollutant === "co" ? "mg/m³" : "µg/m³"}`;
                  })()}
                  )
                </div>

                <div className="mt-1 text-xs text-muted-foreground">
                  Largest contributor to current AQI
                </div>
              </div>
            </Card>

            <Card>
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                <ListChecks className="h-5 w-5 text-primary" />
                Current Air Quality
              </h2>

              <div className="mt-4 space-y-3">
                <div className="rounded-xl bg-accent/40 p-4">
                  <div className="text-sm text-muted-foreground">Coordinates</div>

                  <div className="mt-1 font-semibold">
                    {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
                  </div>
                </div>

                <div className="rounded-xl bg-accent/40 p-4">
                  <div className="text-sm text-muted-foreground">Source</div>

                  <div className="mt-1 text-sm font-semibold">{aqiData.source}</div>
                </div>
              </div>
            </Card>

            <Card className="lg:col-span-2">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                <ListChecks className="h-5 w-5 text-primary" />
                Pollutant Breakdown
              </h2>

              <p className="mt-1 text-xs text-muted-foreground">
                Current pollutant concentrations used by the AQI calculation.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {pollutantRows.map(([name, value, unit]) => (
                  <div key={String(name)} className="rounded-xl border border-border p-4">
                    <div className="text-sm text-muted-foreground">{name}</div>

                    <div className="mt-1 text-2xl font-semibold">
                      {value === null ? "N/A" : Number(value).toFixed(2)}
                    </div>

                    <div className="text-xs text-muted-foreground">{unit}</div>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                <Wind className="h-5 w-5 text-primary" />
                Why Is Air Quality Poor Here?
              </h2>

              <p className="mt-1 text-xs text-muted-foreground">
                AI-generated explanations based on the current air-quality conditions.
              </p>

              <ul className="mt-4 space-y-3 text-sm">
                {aiCauses.length > 0 ? (
                  aiCauses.map((cause) => (
                    <li key={cause} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      {cause}
                    </li>
                  ))
                ) : (
                  <li className="text-muted-foreground">AI insights are being generated...</li>
                )}
              </ul>
            </Card>

            <Card>
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                <User className="h-5 w-5 text-primary" />
                What You Can Do
              </h2>

              <p className="mt-1 text-xs text-muted-foreground">
                AI-recommended personal actions for the current conditions.
              </p>

              <ul className="mt-3 space-y-2 text-sm">
                {(aiIndividualActions.length > 0 ? aiIndividualActions : PERSONAL_ACTIONS).map(
                  (action) => (
                    <li key={action} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      {action}
                    </li>
                  ),
                )}
              </ul>
            </Card>

            <Card>
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                <Users className="h-5 w-5 text-primary" />
                What Communities Can Do
              </h2>

              <p className="mt-1 text-xs text-muted-foreground">
                Community-level actions recommended for improving local air quality.
              </p>

              <ul className="mt-3 space-y-2 text-sm">
                {(aiCommunityActions.length > 0 ? aiCommunityActions : COMMUNITY_ACTIONS).map(
                  (action) => (
                    <li key={action} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      {action}
                    </li>
                  ),
                )}
              </ul>
            </Card>

            {aiData && (
              <>
                <Card>
                  <h2 className="font-display text-lg font-semibold">AI Air Quality Summary</h2>

                  <p className="mt-3 text-sm leading-6 text-muted-foreground">{aiData.summary}</p>
                </Card>

                <Card>
                  <h2 className="font-display text-lg font-semibold">
                    Health & Environmental Impacts
                  </h2>

                  <ul className="mt-3 space-y-2 text-sm">
                    {aiData.impacts.map((impact) => (
                      <li key={impact} className="flex gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        {impact}
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card className="lg:col-span-2">
                  <h2 className="font-display text-lg font-semibold">Recommended Actions</h2>

                  <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                    {aiData.recommended_actions.map((action) => (
                      <li key={action} className="rounded-xl bg-accent/40 p-4 text-sm">
                        {action}
                      </li>
                    ))}
                  </ul>
                </Card>
              </>
            )}

            <Card className="lg:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold">Community Actions</h2>

                  <p className="mt-1 text-xs text-muted-foreground">
                    See how people are taking action for cleaner air.
                  </p>
                </div>

                <ArrowRight className="h-5 w-5 text-primary" />
              </div>

              <div className="mt-4 space-y-3">
                {posts.map((post, index) => (
                  <div
                    key={`${post.name}-${index}`}
                    className="rounded-xl border border-border p-4"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-semibold">{post.name}</div>

                        <div className="text-xs text-muted-foreground">{post.city}</div>
                      </div>
                    </div>

                    <p className="mt-2 text-sm">{post.text}</p>

                    <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                      <button
                        type="button"
                        onClick={() => console.log("Like clicked:", post.id)}
                        className="flex items-center gap-1 hover:text-red-500 transition-colors"
                      >
                        <Heart className="h-3.5 w-3.5" />
                        {post.likes}
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          if (expandedComments === post.id) {
                            setExpandedComments(null);
                            return;
                          }

                          try {
                            const comments = await fetchCommunityComments(post.id);

                            setCommunityComments((current) => ({
                              ...current,
                              [post.id]: comments,
                            }));

                            setExpandedComments(post.id);
                          } catch (error) {
                            console.error("Failed to load comments:", error);
                          }
                        }}
                        className="flex items-center gap-1 hover:text-blue-500 transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        {post.comments}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h2 className="font-display text-lg font-semibold">Share What You're Doing</h2>

              <p className="mt-1 text-xs text-muted-foreground">
                Share an action you're taking to improve your local environment.
              </p>

              <form onSubmit={handleShare} className="mt-4 space-y-3">
                <textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="What are you doing for cleaner air?"
                  rows={4}
                  className="w-full resize-none rounded-xl border border-border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                />

                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Share Action
                </button>
              </form>
            </Card>
          </>
        )}
      </main>

      <footer className="mt-6 border-t border-border bg-card px-6 py-6 md:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-primary" />

            <div>
              <div className="font-display font-bold">Eco Conscious</div>

              <div className="text-[10px] text-muted-foreground">
                People. Planet. Positive Change.
              </div>
            </div>
          </div>

          <p className="font-display text-sm italic text-muted-foreground">
            A cleaner planet is a kinder planet.
          </p>
        </div>
      </footer>
    </div>
  );
}
