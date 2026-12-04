import { useState } from "react";
import { ArrowRight, MessageSquare, MoreHorizontal, Link2, Flag, Share2, X } from "lucide-react";
import { COMMUNITY_POSTS, type CommunityPost } from "@/data/heatRisk";

export function CommunityVoicesCard() {
  const [showAll, setShowAll] = useState(false);
  const [activePost, setActivePost] = useState<CommunityPost | null>(null);
  const [copied, setCopied] = useState(false);

  const posts = showAll ? COMMUNITY_POSTS : COMMUNITY_POSTS.slice(0, 2);

  return (
    <section className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-card">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <MessageSquare className="size-6 shrink-0 text-sky-accent" />
          <h3 className="min-w-0 truncate text-base font-bold text-foreground">Community Voices</h3>
        </div>
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="flex shrink-0 items-center gap-1 text-xs font-semibold text-sky-accent hover:underline"
        >
          {showAll ? "Show less" : "View All"}
          <ArrowRight className="size-3.5" />
        </button>
      </header>

      <ul className="mt-4 flex-1 space-y-3">
        {posts.map((post) => (
          <li key={post.id} className="rounded-xl border border-border p-3">
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-muted-foreground">
                {post.initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{post.author}</p>
                <p className="text-xs text-muted-foreground">{post.timeAgo}</p>
              </div>
              <button
                type="button"
                aria-label={`Share options for ${post.author}'s post`}
                onClick={() => {
                  setActivePost(post);
                  setCopied(false);
                }}
                className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary"
              >
                <MoreHorizontal className="size-4" />
              </button>
            </div>
            <p className="mt-2 text-sm text-foreground">{post.body}</p>
            {post.hashtag ? (
              <p className="mt-1 text-sm font-medium text-sky-accent">{post.hashtag}</p>
            ) : null}
          </li>
        ))}
      </ul>

      <p className="mt-3 text-xs text-muted-foreground">
        Mock community posts for prototype purposes.
      </p>

      {activePost ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Post actions"
          className="fixed inset-0 z-50 grid place-items-center bg-foreground/40 p-4"
          onClick={() => setActivePost(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-card p-5 shadow-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <h4 className="text-base font-bold text-foreground">Share this voice</h4>
                <p className="mt-1 text-xs text-muted-foreground">
                  From {activePost.author} — mock post, no data leaves this prototype.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setActivePost(null)}
                className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => setCopied(true)}
                className="flex w-full items-center gap-3 rounded-xl border border-border px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
              >
                <Link2 className="size-4 text-muted-foreground" />
                {copied ? "Link copied (mock)" : "Copy link"}
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-xl border border-border px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
              >
                <Share2 className="size-4 text-muted-foreground" />
                Share to community feed
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-xl border border-border px-3 py-2.5 text-sm font-medium text-risk hover:bg-risk-soft"
              >
                <Flag className="size-4" />
                Report post
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
