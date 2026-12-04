import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CirclePlay,
  Heart,
  Leaf,
  Menu,
  MessageCircle,
  Search,
  Send,
  Trash2,
  Sun,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import heroImage from "@/assets/images/home/hero.jpg";
import treesImage from "@/assets/images/home/community-trees.jpg";
import beachImage from "@/assets/images/home/community-beach.jpg";
import gardenImage from "@/assets/images/home/community-garden.jpg";
import { TOPICS } from "@/data/topics";
import { LiveEarth } from "@/components/home/LiveEarth";
import { HeaderTools } from "@/components/account/HeaderTools";
import {
  aqiColor,
  getReport,
  rememberPlace,
  scoreColor,
  uhiColor,
  type EcoReport,
} from "@/lib/api";

/** Delete tokens of posts created in this browser (only the author may delete). */
const OWN_POSTS_KEY = "eco-conscious:own-posts";

function readOwnPosts(): Record<string, string> {
  try {
    return JSON.parse(window.localStorage.getItem(OWN_POSTS_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function writeOwnPosts(posts: Record<string, string>) {
  try {
    window.localStorage.setItem(OWN_POSTS_KEY, JSON.stringify(posts));
  } catch {
    /* storage unavailable */
  }
}

const API_BASE_URL = import.meta.env["VITE_API_BASE_URL"] || "http://127.0.0.1:8000";
type NewsItem = {
  id: number;
  organization: string;
  title: string;
  description: string | null;
  url: string | null;
  image_url: string | null;
  published_date: string | null;
  category: string;
};
type CommunityPost = {
  id: number;
  name: string;
  city: string | null;
  text: string;
  likes: number;
  comments: number;
  created_at: string;
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Eco Conscious | People. Planet. Positive Change." },
      {
        name: "description",
        content:
          "Explore real environmental data, understand what is happening around the world, and take action for a healthier planet.",
      },
      {
        property: "og:title",
        content: "Eco Conscious | People. Planet. Positive Change.",
      },
      {
        property: "og:description",
        content: "Real environmental data, stories, and practical ways to create positive change.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EcoConsciousHome,
});

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <a href="#top" className="brand-mark" aria-label="Eco Conscious home">
      <span className="brand-leaf" aria-hidden="true">
        <Leaf size={compact ? 17 : 22} strokeWidth={1.8} />
      </span>
      <span className="brand-copy">
        <span className={compact ? "brand-name text-sm" : "brand-name"}>Eco Conscious</span>
        <span className="brand-tagline">People. Planet. Positive Change.</span>
      </span>
    </a>
  );
}

function SectionIntro({
  eyebrow,
  title,
  description,
  action,
  actionHref = "#top",
}: {
  eyebrow: string;
  title: string;
  description: string;
  action: string;
  actionHref?: string;
}) {
  return (
    <div className="section-intro">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
        <p className="section-description">{description}</p>
      </div>

      <a href={actionHref} className="section-link">
        {action} <ArrowRight size={15} />
      </a>
    </div>
  );
}

function EcoConsciousHome() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [city, setCity] = useState("");
  const [glance, setGlance] = useState<EcoReport | null>(null);
  const [glanceLoading, setGlanceLoading] = useState(false);
  const [ownPosts, setOwnPosts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [postName, setPostName] = useState("");
  const [postLocation, setPostLocation] = useState("");
  const [postText, setPostText] = useState("");
  const [news, setNews] = useState<NewsItem[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsError, setNewsError] = useState("");
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [communityLoading, setCommunityLoading] = useState(true);
  const [communityError, setCommunityError] = useState("");
  const [likedPosts, setLikedPosts] = useState<number[]>([]);
  const [openComments, setOpenComments] = useState<number | null>(null);
  const [postComments, setPostComments] = useState<Record<number, string[]>>({});
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentSubmitting, setCommentSubmitting] = useState<number | null>(null);
  const [newComment, setNewComment] = useState("");
  useEffect(() => {
    const fetchNews = async () => {
      try {
        setNewsLoading(true);
        setNewsError("");

        const response = await fetch(`${API_BASE_URL}/sources`);

        if (!response.ok) {
          throw new Error("Failed to fetch news");
        }

        const data: NewsItem[] = await response.json();

        setNews(data);
      } catch (error) {
        console.error("Error fetching news:", error);
        setNewsError("Unable to load environmental news.");
      } finally {
        setNewsLoading(false);
      }
    };

    fetchNews();
  }, []);
  useEffect(() => {
    const fetchCommunityPosts = async () => {
      try {
        setCommunityLoading(true);
        setCommunityError("");

        const response = await fetch(`${API_BASE_URL}/api/community/actions`);

        if (!response.ok) {
          throw new Error("Failed to fetch community posts");
        }

        const data: CommunityPost[] = await response.json();

        setCommunityPosts(data);
      } catch (error) {
        console.error("Error fetching community posts:", error);
        setCommunityError("Unable to load community posts.");
      } finally {
        setCommunityLoading(false);
      }
    };

    fetchCommunityPosts();
  }, []);

  useEffect(() => setOwnPosts(readOwnPosts()), []);

  const loadGlance = async (query: { q?: string; lat?: number; lon?: number }) => {
    setGlanceLoading(true);
    try {
      const report = await getReport(query);
      setGlance(report);
      rememberPlace({
        latitude: report.location.latitude,
        longitude: report.location.longitude,
        label: report.location.label,
        query: query.q ?? `${report.location.latitude}, ${report.location.longitude}`,
      });
    } catch (error) {
      setGlance(null);
      setNotice(error instanceof Error ? error.message : "Could not load that place.");
    } finally {
      setGlanceLoading(false);
    }
  };

  const handleSearch = () => {
    const value = city.trim();

    if (!value) {
      setNotice("Enter a pincode, coordinates or a city to see its live snapshot.");
      return;
    }

    void loadGlance({ q: value });
  };

  const handleGps = () => {
    if (!("geolocation" in navigator)) {
      setNotice("Your browser does not support location access.");
      return;
    }
    setGlanceLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lon = Number(pos.coords.longitude.toFixed(5));
        setCity(`${lat}, ${lon}`);
        void loadGlance({ lat, lon });
      },
      () => {
        setGlanceLoading(false);
        setNotice("Location permission was denied. Type a pincode instead.");
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };
  const handleLike = async (actionId: number) => {
    if (likedPosts.includes(actionId)) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/community/actions/${actionId}/like`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_id: null,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to like post");
      }

      setLikedPosts((previous) => [...previous, actionId]);

      setCommunityPosts((previous) =>
        previous.map((post) => (post.id === actionId ? { ...post, likes: post.likes + 1 } : post)),
      );
    } catch (error) {
      console.error("Error liking post:", error);
    }
  };
  const handleDeletePost = async (actionId: number) => {
    const confirmed = window.confirm("Are you sure you want to delete this community post?");

    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/community/actions/${actionId}`, {
        method: "DELETE",
        headers: { "X-Delete-Token": ownPosts[String(actionId)] ?? "" },
      });

      if (!response.ok) {
        throw new Error("Failed to delete post");
      }

      setCommunityPosts((previous) => previous.filter((post) => post.id !== actionId));
      const remaining = { ...ownPosts };
      delete remaining[String(actionId)];
      setOwnPosts(remaining);
      writeOwnPosts(remaining);

      setNotice("Community post deleted successfully!");
    } catch (error) {
      console.error("Error deleting post:", error);
      setNotice("Unable to delete the post. Please try again.");
    }
  };
  const handleComments = async (actionId: number) => {
    if (openComments === actionId) {
      setOpenComments(null);
      return;
    }

    setOpenComments(actionId);
    setCommentsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/community/actions/${actionId}/comments`);

      if (!response.ok) {
        throw new Error("Failed to fetch comments");
      }

      const data = await response.json();

      setPostComments((previous) => ({
        ...previous,
        [actionId]: data.map((comment: { text: string }) => comment.text),
      }));
    } catch (error) {
      console.error("Error fetching comments:", error);

      setPostComments((previous) => ({
        ...previous,
        [actionId]: [],
      }));
    } finally {
      setCommentsLoading(false);
    }
  };
  const handleAddComment = async (actionId: number) => {
    const text = newComment.trim();

    if (!text || commentSubmitting === actionId) {
      return;
    }

    try {
      setCommentSubmitting(actionId);

      const response = await fetch(`${API_BASE_URL}/api/community/actions/${actionId}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text,
          user_id: null,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Comment API error:", errorText);
        throw new Error("Failed to add comment");
      }

      setPostComments((previous) => ({
        ...previous,
        [actionId]: [...(previous[actionId] ?? []), text],
      }));

      setCommunityPosts((previous) =>
        previous.map((post) =>
          post.id === actionId ? { ...post, comments: post.comments + 1 } : post,
        ),
      );

      setNewComment("");
      setNotice("Comment added successfully!");
    } catch (error) {
      console.error("Error adding comment:", error);
      setNotice("Unable to add your comment. Please try again.");
    } finally {
      setCommentSubmitting(null);
    }
  };

  const handleSharePost = async () => {
    const name = postName.trim();
    const location = postLocation.trim();
    const text = postText.trim();

    if (!name || !location || !text) {
      setNotice("Please fill in your name, location, and action.");
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/community/actions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          city: location,
          text,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to share post");
      }

      const { delete_token: deleteToken, ...newPost } = await response.json();

      setCommunityPosts((previous) => [newPost, ...previous]);
      if (deleteToken) {
        const updated = { ...readOwnPosts(), [String(newPost.id)]: deleteToken };
        setOwnPosts(updated);
        writeOwnPosts(updated);
      }

      setPostName("");
      setPostLocation("");
      setPostText("");

      setNotice("Your action was shared successfully!");
    } catch (error) {
      console.error("Error sharing post:", error);
      setNotice("Unable to share your action. Please try again.");
    }
  };
  const handleAction = (message: string) => setNotice(message);

  return (
    <div id="top" className="eco-page">
      <header className="site-header">
        <div className="site-shell nav-shell">
          <Brand />

          <nav
            className={mobileOpen ? "main-nav mobile-visible" : "main-nav"}
            aria-label="Primary navigation"
          >
            {[
              ["Home", "#top"],
              ["Explore", "#topics"],
              ["Eco Report", "/report"],
              ["Live Map", "/map"],
              ["Challenges", "/challenges"],
              ["Community", "#community"],
              ["About", "/about"],
            ].map(([label, href], index) => (
              <a
                key={label}
                href={href}
                className={index === 0 ? "active" : ""}
                onClick={() => setMobileOpen(false)}
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="nav-actions">
            <button
              className="icon-button nav-search"
              aria-label="Quick search (Ctrl+K)"
              onClick={() => window.dispatchEvent(new CustomEvent("eco:command"))}
            >
              <Search size={20} strokeWidth={1.7} />
            </button>

            <HeaderTools compact />

            <button
              className="icon-button menu-button"
              aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((value) => !value)}
            >
              {mobileOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero-section site-shell" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">A CLEANER. SAFER. GREENER TOMORROW</p>

            <h1 id="hero-title">
              A Healthier Planet
              <br />
              Starts with Awareness
            </h1>

            <p className="hero-description">
              Explore real environmental data, understand what’s happening around the world, and
              take action for a better tomorrow.
            </p>

            <div className="hero-actions">
              <Button className="button-primary" asChild>
                <a href="#topics">
                  Explore the Earth <ArrowRight size={16} />
                </a>
              </Button>

              <Button
                className="button-outline"
                onClick={() =>
                  handleAction("Our story is being prepared for the Eco Conscious community.")
                }
              >
                <CirclePlay size={16} fill="currentColor" /> Watch Our Story
              </Button>
            </div>

            <div className="hero-stats" aria-label="Eco Conscious highlights">
              <div>
                <strong>{TOPICS.length}</strong>
                <span>Key Topics</span>
              </div>

              <div>
                <strong>Real-Time</strong>
                <span>Data Insights</span>
              </div>

              <div>
                <strong>A Growing</strong>
                <span>Community</span>
              </div>

              <div>
                <strong>Real</strong>
                <span>Impact</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <img
              src={heroImage}
              alt="Mountain lake surrounded by a forest"
              width={1440}
              height={760}
            />

            <div className="hero-note hero-note-top">
              Small
              <br />
              Actions
              <br />
              <em>Big Change</em>
              <Leaf size={28} />
            </div>

            <div className="hero-note hero-note-bottom">
              <Leaf size={18} /> A greener tomorrow is a brighter future.
            </div>
          </div>
        </section>

        <section id="topics" className="content-section site-shell" aria-labelledby="topics-title">
          <SectionIntro
            eyebrow="EXPLORE"
            title="Explore Key Environmental Topics"
            description="Learn, explore and understand the changes shaping our planet."
            action="View All Topics"
            actionHref="/topics"
          />

          <div className="topic-grid">
            {TOPICS.map((topic) => {
              const Icon = topic.icon;

              const content = (
                <>
                  <div className={`topic-icon ${topic.tone}`}>
                    <Icon size={23} strokeWidth={1.7} />
                  </div>

                  <h3>{topic.title}</h3>

                  <img
                    src={topic.image}
                    alt={`${topic.title} environmental story`}
                    loading="lazy"
                    width={1000}
                    height={700}
                  />

                  <p>{topic.summary}</p>

                  {topic.href ? (
                    <span className="card-link">
                      Learn More <ArrowRight size={14} />
                    </span>
                  ) : (
                    <span className="coming-soon">Page coming soon</span>
                  )}
                </>
              );

              return topic.href ? (
                <a href={topic.href} className="topic-card" key={topic.id}>
                  {content}
                </a>
              ) : (
                <div className="topic-card" key={topic.id}>
                  {content}
                </div>
              );
            })}
          </div>
        </section>

        <section id="tools" className="tools-section site-shell" aria-labelledby="tools-title">
          <div className="tools-copy">
            <p className="eyebrow">PRACTICAL TOOLS</p>

            <h2 id="tools-title">Tools for a Better Tomorrow</h2>

            <p>Get real data, explore insights, and understand your environment.</p>

            <div className="tools-actions">
              <Button className="button-soft" asChild>
                <a href="/heat-risk">
                  Check Heat Risk <ArrowRight size={15} />
                </a>
              </Button>
              <Button className="button-primary" asChild>
                <a href="/air-quality">
                  Check AQI <ArrowRight size={15} />
                </a>
              </Button>
              <Button className="button-soft" asChild>
                <a href="/report">
                  Eco Report Card <ArrowRight size={15} />
                </a>
              </Button>
            </div>
          </div>

          <div className="city-panel-wrap">
            <div className="city-panel">
              <h3>Your City at a Glance</h3>

              <form
                className="city-search"
                onSubmit={(event) => {
                  event.preventDefault();
                  handleSearch();
                }}
              >
                <input
                  id="city-search"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  placeholder="Pincode, coordinates or city…"
                  aria-label="Pincode, coordinates or city"
                />

                <button type="submit" aria-label="Search city">
                  <Search size={18} />
                </button>
              </form>

              <button type="button" className="glance-gps" onClick={handleGps}>
                📍 Use my location
              </button>

              <div className="result-grid">
                <div className="result-card result-aqi">
                  <Leaf size={20} />

                  <span>
                    AQI
                    <strong
                      style={
                        glance?.air.ok ? { color: aqiColor(glance.air.data.aqi.value) } : undefined
                      }
                    >
                      {glanceLoading ? "…" : glance?.air.ok ? glance.air.data.aqi.value : "--"}
                    </strong>
                    <small>
                      {glance?.air.ok ? glance.air.data.aqi.category : "Air Quality Index"}
                    </small>
                  </span>
                </div>

                <div className="result-card result-heat">
                  <Sun size={20} />

                  <span>
                    Heat Risk
                    <strong
                      style={
                        glance?.heat.ok ? { color: uhiColor(glance.heat.data.uhi_c) } : undefined
                      }
                    >
                      {glanceLoading
                        ? "…"
                        : glance?.heat.ok
                          ? `${glance.heat.data.uhi_c > 0 ? "+" : ""}${glance.heat.data.uhi_c.toFixed(1)} °C`
                          : "-- °C"}
                    </strong>
                    <small>
                      {glance?.weather.ok && glance.weather.data.feels_like_c != null
                        ? `Feels like ${Math.round(glance.weather.data.feels_like_c)}°C`
                        : "Predicted UHI"}
                    </small>
                  </span>
                </div>
              </div>

              {glance && !glanceLoading && (
                <a
                  className="glance-report"
                  href={`/report?lat=${glance.location.latitude}&lon=${glance.location.longitude}`}
                >
                  <span>
                    Eco Score{" "}
                    <strong style={{ color: scoreColor(glance.score.score) }}>
                      {glance.score.score ?? "–"}
                    </strong>
                    /100 · {glance.score.label}
                  </span>
                  <span>
                    Full report <ArrowRight size={14} />
                  </span>
                </a>
              )}

              <p className="search-status" aria-live="polite">
                {glanceLoading
                  ? "Fetching live data…"
                  : glance
                    ? `Live snapshot for ${glance.location.label}`
                    : "Try 500032, 17.38, 78.48 or Mumbai"}
              </p>
            </div>

            <div className="leaf-decoration leaf-decoration-one">
              <Leaf size={44} />
            </div>

            <div className="leaf-decoration leaf-decoration-two">
              <Leaf size={31} />
            </div>
          </div>
        </section>

        <LiveEarth />

        <section id="news" className="content-section site-shell" aria-labelledby="news-title">
          <SectionIntro
            eyebrow="STAY INFORMED"
            title="What’s Happening to Earth?"
            description="Real stories. Real changes. A real planet."
            action="View All News"
          />

          <div className="news-grid">
            {newsLoading && <p className="section-description">Loading environmental news...</p>}

            {!newsLoading && newsError && <p className="section-description">{newsError}</p>}

            {!newsLoading && !newsError && news.length === 0 && (
              <p className="section-description">No environmental news available right now.</p>
            )}

            {!newsLoading &&
              !newsError &&
              news.map((item) => (
                <a
                  href={item.url || "#footer"}
                  className="news-card"
                  key={item.id}
                  target={item.url ? "_blank" : undefined}
                  rel={item.url ? "noopener noreferrer" : undefined}
                >
                  <img
                    src={item.image_url || heroImage}
                    alt={`${item.category.toLowerCase()} environmental news`}
                    loading="lazy"
                    width={1000}
                    height={700}
                  />

                  <div className="news-body">
                    <span className="category-tag">{item.category}</span>

                    <h3>{item.title}</h3>

                    <p>{item.description || "No description available."}</p>

                    <div className="news-meta">
                      <span>
                        {item.published_date
                          ? new Date(item.published_date).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "Date unavailable"}
                      </span>

                      <span className="card-link">
                        Read More <ArrowRight size={14} />
                      </span>
                    </div>
                  </div>
                </a>
              ))}
          </div>
        </section>

        <section
          id="community"
          className="content-section site-shell"
          aria-labelledby="community-title"
        >
          <SectionIntro
            eyebrow="PEOPLE. IDEAS. IMPACT."
            title="Join a Growing Community"
            description="Share ideas, post solutions, and be part of a movement for a healthier planet."
            action="View Community"
          />

          <div className="community-grid">
            {communityLoading && (
              <p className="section-description community-status">Loading community posts...</p>
            )}

            {!communityLoading && communityError && (
              <p className="section-description community-status">{communityError}</p>
            )}

            {!communityLoading && !communityError && communityPosts.length === 0 && (
              <p className="section-description community-status">
                No community posts yet. Be the first to share an action!
              </p>
            )}

            {!communityLoading &&
              !communityError &&
              communityPosts.map((post, index) => (
                <article className="community-card" key={post.id}>
                  <div className="post-author">
                    <span className="avatar" aria-hidden="true">
                      {post.name
                        .split(" ")
                        .map((part) => part[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </span>

                    <span className="post-author-copy">
                      <strong>{post.name}</strong>
                      <small>
                        {post.city || "Location unavailable"} ·{" "}
                        {new Date(post.created_at).toLocaleDateString()}
                      </small>
                    </span>
                  </div>

                  <img
                    src={[treesImage, beachImage, gardenImage][index % 3]}
                    alt={`${post.name}'s environmental community post`}
                    loading="lazy"
                    width={1000}
                    height={700}
                  />

                  <p className="community-post-text">{post.text}</p>

                  <div className="post-reactions">
                    <button
                      type="button"
                      className={`reaction-button ${likedPosts.includes(post.id) ? "liked" : ""}`}
                      onClick={() => handleLike(post.id)}
                      aria-label={`Like ${post.name}'s post`}
                    >
                      <Heart size={15} />
                      <span>{post.likes}</span>
                    </button>

                    <button
                      type="button"
                      className={`reaction-button ${openComments === post.id ? "active" : ""}`}
                      onClick={() => handleComments(post.id)}
                      aria-expanded={openComments === post.id}
                      aria-label={`Show comments for ${post.name}'s post`}
                    >
                      <MessageCircle size={15} />
                      <span>{post.comments}</span>
                    </button>
                    {ownPosts[String(post.id)] && (
                      <button
                        type="button"
                        className="delete-post-button"
                        onClick={() => handleDeletePost(post.id)}
                        aria-label={`Delete your post`}
                      >
                        <Trash2 size={18} />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>

                  {openComments === post.id && (
                    <div className="comments-section">
                      <div className="comments-heading">
                        <strong>Comments</strong>
                        <span>{post.comments}</span>
                      </div>

                      {commentsLoading ? (
                        <div className="comments-status">Loading comments...</div>
                      ) : postComments[post.id]?.length ? (
                        <div className="comments-list">
                          {(postComments[post.id] ?? []).map((comment, commentIndex) => (
                            <div className="comment-item" key={`${post.id}-${commentIndex}`}>
                              <span className="comment-avatar" aria-hidden="true">
                                Y
                              </span>
                              <p>{comment}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="comments-status">
                          No comments yet. Start the conversation.
                        </div>
                      )}

                      <form
                        className="comment-input"
                        onSubmit={(event) => {
                          event.preventDefault();
                          handleAddComment(post.id);
                        }}
                      >
                        <input
                          type="text"
                          placeholder="Write a comment..."
                          value={newComment}
                          onChange={(event) => setNewComment(event.target.value)}
                          maxLength={300}
                          aria-label="Write a comment"
                        />

                        <button
                          type="submit"
                          disabled={commentSubmitting === post.id || !newComment.trim()}
                        >
                          {commentSubmitting === post.id ? "Posting..." : "Comment"}
                        </button>
                      </form>
                    </div>
                  )}
                </article>
              ))}

            <aside className="community-promo">
              <div className="promo-leaves" aria-hidden="true">
                <Leaf size={52} />
                <Leaf size={33} />
              </div>

              <h3>Share Your Action</h3>

              <p>
                Have you done something that helps protect the environment? Share it so someone else
                can try it too.
              </p>

              <input
                type="text"
                placeholder="Your name"
                value={postName}
                onChange={(event) => setPostName(event.target.value)}
                maxLength={80}
                aria-label="Your name"
              />

              <input
                type="text"
                placeholder="Your location"
                value={postLocation}
                onChange={(event) => setPostLocation(event.target.value)}
                maxLength={100}
                aria-label="Your location"
              />

              <textarea
                placeholder="What did you do to help protect the environment?"
                value={postText}
                onChange={(event) => setPostText(event.target.value)}
                maxLength={500}
                aria-label="Your environmental action"
              />

              <Button
                className="button-primary"
                onClick={handleSharePost}
                disabled={!postName.trim() || !postLocation.trim() || !postText.trim()}
              >
                <Send size={14} />
                Share My Action
              </Button>
            </aside>
          </div>
        </section>

        <section className="final-cta" aria-labelledby="cta-title">
          <img
            src={heroImage}
            alt="Sunlit mountain valley and forest"
            loading="lazy"
            width={1440}
            height={760}
          />

          <div className="final-cta-content">
            <p className="eyebrow">BE PART OF THE CHANGE</p>

            <h2 id="cta-title">Together for a Healthier Planet</h2>

            <p>Awareness today. A brighter tomorrow.</p>

            <Button className="button-primary" asChild>
              <a href="/challenges">
                Get Started <ArrowRight size={15} />
              </a>
            </Button>
          </div>
        </section>
      </main>

      <footer id="footer" className="site-footer">
        <div className="site-shell footer-grid">
          <Brand compact />

          <nav className="footer-nav" aria-label="Footer navigation">
            <a href="#top">Home</a>
            <a href="#topics">Explore</a>
            <a href="/report">Eco Report</a>
            <a href="/map">Live Map</a>
            <a href="#community">Community</a>
            <Link to="/about">About</Link>
          </nav>

          <div className="social-links" aria-label="Social links">
            <a href="#footer" aria-label="Instagram">
              ig
            </a>

            <a href="#footer" aria-label="X">
              x
            </a>

            <a href="#footer" aria-label="LinkedIn">
              in
            </a>

            <a href="#footer" aria-label="YouTube">
              ▶
            </a>
          </div>

          <p className="copyright">
            © {new Date().getFullYear()} Eco Conscious. All rights reserved.
          </p>
        </div>
      </footer>

      {notice && (
        <button className="notice-toast" onClick={() => setNotice("")} aria-label="Dismiss message">
          {notice} <X size={14} />
        </button>
      )}
    </div>
  );
}
