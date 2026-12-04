import { useEffect, useMemo, useState } from "react";
import { MessageSquare, Send, ThumbsUp, Trash2 } from "lucide-react";

import { Panel, PanelTitle } from "./ui";

/**
 * Community comments — fully client side, persisted in localStorage.
 * No backend required; the storage key is overridable so several
 * awareness pages can each keep their own thread.
 */

export type Comment = {
  id: string;
  name: string;
  message: string;
  createdAt: number;
  likes: number;
  liked: boolean;
};

const DEFAULT_KEY = "eco-conscious:microfiber:comments";

function load(key: string): Comment[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c): c is Comment =>
        !!c && typeof (c as Comment).id === "string" && typeof (c as Comment).message === "string",
    );
  } catch {
    return [];
  }
}

function timeAgo(ts: number) {
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  return new Date(ts).toLocaleDateString();
}

export function CommunityComments({
  storageKey = DEFAULT_KEY,
}: {
  storageKey?: string | undefined;
}) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    setComments(load(storageKey));
    setHydrated(true);
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(comments));
    } catch {
      /* storage full or unavailable — comments stay in memory */
    }
  }, [comments, hydrated, storageKey]);

  const sorted = useMemo(() => [...comments].sort((a, b) => b.createdAt - a.createdAt), [comments]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = message.trim();
    if (trimmed.length < 3) {
      setError("Please write at least 3 characters.");
      return;
    }
    setError("");
    const entry: Comment = {
      id: crypto.randomUUID(),
      name: name.trim() || "Anonymous",
      message: trimmed,
      createdAt: Date.now(),
      likes: 0,
      liked: false,
    };
    setComments((prev) => [entry, ...prev]);
    setMessage("");
    setStatus("Your comment was posted.");
  }

  function toggleLike(id: string) {
    setComments((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, liked: !c.liked, likes: c.likes + (c.liked ? -1 : 1) } : c,
      ),
    );
  }

  function remove(id: string) {
    setComments((prev) => prev.filter((c) => c.id !== id));
    setStatus("Comment deleted.");
  }

  return (
    <Panel>
      <PanelTitle icon={MessageSquare}>Community Comments</PanelTitle>
      <p className="mt-2 text-sm text-mf-body">
        Share how you are reducing microfiber pollution. Comments are saved on this device only.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3" noValidate>
        <div>
          <label htmlFor="mf-name" className="block text-sm font-semibold text-mf-ink">
            Your name <span className="font-normal text-mf-body">(optional)</span>
          </label>
          <input
            id="mf-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            placeholder="Anonymous"
            className="mt-1 w-full rounded-xl border border-mf-line bg-mf-panel px-3 py-2.5 text-sm text-mf-ink placeholder:text-mf-body/70 focus-visible:border-mf-blue focus-visible:ring-2 focus-visible:ring-mf-blue/30 focus-visible:outline-none"
          />
        </div>
        <div>
          <label htmlFor="mf-message" className="block text-sm font-semibold text-mf-ink">
            Your comment
          </label>
          <textarea
            id="mf-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            maxLength={500}
            required
            aria-describedby={error ? "mf-message-error" : "mf-message-hint"}
            aria-invalid={error ? true : undefined}
            placeholder="What will you change about how you wash your clothes?"
            className="mt-1 w-full resize-y rounded-xl border border-mf-line bg-mf-panel px-3 py-2.5 text-sm text-mf-ink placeholder:text-mf-body/70 focus-visible:border-mf-blue focus-visible:ring-2 focus-visible:ring-mf-blue/30 focus-visible:outline-none"
          />
          {error ? (
            <p id="mf-message-error" className="mt-1 text-xs font-medium text-mf-rose">
              {error}
            </p>
          ) : (
            <p id="mf-message-hint" className="mt-1 text-xs text-mf-body">
              {message.length}/500 characters
            </p>
          )}
        </div>
        <button
          type="submit"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-mf-blue px-5 text-sm font-semibold text-mf-panel transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-mf-blue focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <Send className="size-4" aria-hidden />
          Post comment
        </button>
      </form>

      <p aria-live="polite" className="sr-only">
        {status}
      </p>

      <h3 className="mt-8 text-sm font-bold text-mf-ink">
        {sorted.length} {sorted.length === 1 ? "comment" : "comments"}
      </h3>
      {sorted.length === 0 ? (
        <p className="mt-2 rounded-xl bg-mf-tint p-4 text-sm text-mf-body">
          No comments yet — be the first to share your microfiber pledge.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {sorted.map((c) => (
            <li key={c.id} className="rounded-xl border border-mf-line p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="flex size-9 items-center justify-center rounded-full bg-mf-tint text-sm font-bold text-mf-blue"
                    aria-hidden
                  >
                    {c.name.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-mf-ink">{c.name}</p>
                    <p className="text-xs text-mf-body">{timeAgo(c.createdAt)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => remove(c.id)}
                  aria-label={`Delete comment by ${c.name}`}
                  className="flex size-11 items-center justify-center rounded-xl text-mf-body transition-colors hover:bg-mf-tint-rose hover:text-mf-rose focus-visible:ring-2 focus-visible:ring-mf-blue focus-visible:outline-none"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed break-words text-mf-body">{c.message}</p>
              <button
                type="button"
                onClick={() => toggleLike(c.id)}
                aria-pressed={c.liked}
                className={`mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-mf-blue focus-visible:outline-none ${
                  c.liked ? "bg-mf-tint text-mf-blue" : "text-mf-body hover:bg-mf-tint"
                }`}
              >
                <ThumbsUp className="size-4" aria-hidden />
                Helpful
                <span className="tabular-nums">{c.likes}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
