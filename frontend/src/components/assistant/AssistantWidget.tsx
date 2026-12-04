import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Bot,
  ChevronDown,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

import {
  getAiProviders,
  recallPlace,
  sendChat,
  type AiProviderStatus,
  type ChatReply,
  type ChatTurn,
} from "@/lib/api";
import { cn } from "@/lib/utils";

type Message = ChatTurn & {
  meta?: Pick<ChatReply, "mode" | "provider_label" | "model" | "live_data" | "notice">;
  image?: string;
};

const STORAGE_KEY = "eco-conscious:assistant";
const PROVIDER_KEY = "eco-conscious:assistant-provider";

const SUGGESTIONS = [
  "What is Eco Conscious about?",
  "How is the air at 500032 today?",
  "How do my clothes pollute the ocean?",
  "What if Delhi had 20% more buildings?",
  "How can I save water at home?",
  "Who built this project?",
];

const HERE_WORDS =
  /\b(here|my (area|city|location|place|pincode)|near me|nearby|this place|outside today)\b/i;

/* Minimal typing for the browser speech API (not in TypeScript's DOM lib everywhere). */
type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getSpeechRecognition(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  return (w["SpeechRecognition"] ?? w["webkitSpeechRecognition"] ?? null) as
    (new () => SpeechRecognitionLike) | null;
}

/** Floating AI assistant, bottom-right on every page. */
export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [providers, setProviders] = useState<AiProviderStatus[] | null>(null);
  const [provider, setProvider] = useState("auto");
  const [image, setImage] = useState<{ data: string; mime_type: string; preview: string } | null>(
    null,
  );
  const [listening, setListening] = useState(false);
  const [speak, setSpeak] = useState(false);
  const [backendDown, setBackendDown] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const pendingLocation = useRef<{ latitude: number; longitude: number; label?: string } | null>(
    null,
  );

  // restore conversation + provider choice
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(STORAGE_KEY);
      if (saved) setMessages(JSON.parse(saved));
      setProvider(window.localStorage.getItem(PROVIDER_KEY) ?? "auto");
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(messages.map(({ image: _i, ...m }) => m).slice(-30)),
      );
    } catch {
      /* ignore */
    }
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  // load providers when opened
  useEffect(() => {
    if (!open || providers) return;
    getAiProviders()
      .then((r) => {
        setProviders(r.providers);
        setBackendDown(false);
      })
      .catch(() => setBackendDown(true));
  }, [open, providers]);

  // "Ask AI about this place" buttons elsewhere on the site
  useEffect(() => {
    const onAsk = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          text: string;
          location?: { latitude: number; longitude: number; label?: string };
        }>
      ).detail;
      setOpen(true);
      pendingLocation.current = detail.location ?? null;
      void send(detail.text);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("eco:ask", onAsk);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("eco:ask", onAsk);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, provider, image, speak]);

  const send = async (text: string) => {
    const content = text.trim() || (image ? "What can you tell me about this photo?" : "");
    if (!content || busy) return;
    const userMsg: Message = { role: "user", content, ...(image ? { image: image.preview } : {}) };
    const history = [...messages, userMsg];
    setMessages(history);
    setInput("");
    setBusy(true);

    const path = window.location.pathname;
    let location = pendingLocation.current;
    pendingLocation.current = null;
    if (!location) {
      const last = recallPlace();
      if (last && (path.startsWith("/report") || HERE_WORDS.test(content))) {
        location = { latitude: last.latitude, longitude: last.longitude, label: last.label };
      }
    }

    try {
      const reply = await sendChat({
        messages: history.map(({ role, content: c }) => ({ role, content: c })).slice(-12),
        page: path,
        ...(provider !== "auto" ? { provider } : {}),
        ...(location ? { location } : {}),
        ...(image ? { image: { data: image.data, mime_type: image.mime_type } } : {}),
      });
      setImage(null);
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: reply.reply,
          meta: {
            mode: reply.mode,
            model: reply.model,
            live_data: reply.live_data,
            ...(reply.provider_label ? { provider_label: reply.provider_label } : {}),
            ...(reply.notice ? { notice: reply.notice } : {}),
          },
        },
      ]);
      if (speak) speakText(reply.reply);
    } catch (e) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content:
            e instanceof Error && e.message.includes("backend")
              ? "I can't reach the Eco Conscious backend. Start it with **start-eco-conscious.bat** and try again."
              : `Sorry, something went wrong: ${e instanceof Error ? e.message : "unknown error"}`,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const toggleMic = () => {
    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: "Voice input works in Chrome and Edge. Please type your question instead.",
        },
      ]);
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const rec = new Recognition();
    rec.lang = navigator.language || "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => {
      const text = Array.from(e.results)
        .map((r) => r[0]?.transcript ?? "")
        .join(" ");
      setInput(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const onPickImage = async (file: File | undefined) => {
    if (!file) return;
    const resized = await resizeImage(file, 1024);
    setImage(resized);
  };

  const activeProvider =
    provider === "auto"
      ? providers?.find((p) => p.available)
      : providers?.find((p) => p.id === provider);
  const anyReady = providers?.some((p) => p.available);

  return (
    <>
      {/* Floating button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close AI assistant" : "Open AI assistant"}
        className="group fixed bottom-5 right-5 z-[70] grid size-14 place-items-center rounded-full bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 text-white shadow-[0_10px_30px_rgba(13,148,136,0.45)] transition hover:scale-105"
      >
        {!open && <span className="absolute inset-0 animate-ping rounded-full bg-teal-400/30" />}
        {open ? <X className="relative size-6" /> : <Bot className="relative size-7" />}
        {!open && (
          <span className="pointer-events-none absolute right-16 hidden whitespace-nowrap rounded-full bg-slate-900 dark:bg-secondary px-3 py-1 text-xs font-semibold text-white shadow group-hover:block">
            Ask Eco AI
          </span>
        )}
      </button>

      {/* Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Eco AI assistant"
          className="fixed bottom-24 right-5 z-[70] flex h-[min(620px,calc(100vh-8rem))] w-[min(410px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-3xl border border-white/10 bg-white dark:bg-card shadow-2xl"
        >
          <header className="bg-gradient-to-br from-slate-950 via-emerald-950 to-teal-900 px-4 pb-3 pt-4 text-white">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-2xl bg-white/10">
                <Sparkles className="size-5 text-emerald-300" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-display text-base font-extrabold leading-tight">Eco AI</div>
                <div className="truncate text-[11px] text-emerald-100/80">
                  {backendDown
                    ? "Backend offline"
                    : providers
                      ? anyReady
                        ? `${activeProvider?.label ?? "Auto"} · ${activeProvider?.model ?? "best available"}`
                        : "Offline mode – add an AI key in backend/.env"
                      : "Connecting…"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSpeak((v) => !v)}
                title={speak ? "Stop reading answers aloud" : "Read answers aloud"}
                className="rounded-full p-2 hover:bg-white/10"
              >
                {speak ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
              </button>
              <button
                type="button"
                onClick={() => setMessages([])}
                title="Clear chat"
                className="rounded-full p-2 hover:bg-white/10"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
            {providers && (
              <label className="mt-3 flex items-center gap-2 text-[11px] text-emerald-100/80">
                AI provider
                <span className="relative flex-1">
                  <select
                    value={provider}
                    onChange={(e) => {
                      setProvider(e.target.value);
                      try {
                        window.localStorage.setItem(PROVIDER_KEY, e.target.value);
                      } catch {
                        /* ignore */
                      }
                    }}
                    className="w-full appearance-none rounded-lg border border-white/15 bg-white/10 px-2 py-1 pr-6 text-xs text-white outline-none"
                  >
                    <option value="auto" className="text-slate-900 dark:text-foreground">
                      Auto (first ready)
                    </option>
                    {providers.map((p) => (
                      <option
                        key={p.id}
                        value={p.id}
                        disabled={!p.available}
                        className="text-slate-900 dark:text-foreground"
                      >
                        {p.available ? "● " : "○ "}
                        {p.label}
                        {p.available ? ` – ${p.model}` : ` – ${p.reason}`}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-1.5 top-1.5 size-3.5" />
                </span>
              </label>
            )}
          </header>

          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto bg-slate-50 dark:bg-background px-4 py-4"
          >
            {messages.length === 0 && (
              <div>
                <p className="rounded-2xl rounded-tl-sm bg-white dark:bg-card p-3 text-sm shadow-sm">
                  Hi! I'm <strong>Eco</strong> 🌱 Ask me about the environment, this project, or
                  live conditions for any pincode or place. You can also send a photo or use your
                  voice.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void send(s)}
                      className="rounded-full border border-emerald-200 dark:border-emerald-800/60 bg-white dark:bg-card px-3 py-1.5 text-xs font-medium text-emerald-900 dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div
                key={i}
                className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm",
                    m.role === "user"
                      ? "rounded-br-sm bg-emerald-700 text-white"
                      : "rounded-tl-sm bg-white dark:bg-card text-slate-800 dark:text-foreground",
                  )}
                >
                  {m.image && (
                    <img src={m.image} alt="Attached" className="mb-2 max-h-40 rounded-lg" />
                  )}
                  {m.role === "assistant" ? <RichText text={m.content} /> : m.content}
                  {m.meta && (
                    <div className="mt-2 border-t border-slate-100 dark:border-border pt-1.5 text-[10px] text-slate-400 dark:text-muted-foreground">
                      {m.meta.mode === "ai"
                        ? `via ${m.meta.provider_label} · ${m.meta.model}`
                        : "offline answer"}
                      {m.meta.live_data &&
                        m.meta.live_data.length > 0 &&
                        ` · live data: ${m.meta.live_data.join(", ")}`}
                      {m.meta.notice && (
                        <div className="text-amber-600 dark:text-amber-400">{m.meta.notice}</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {busy && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-muted-foreground">
                <Loader2 className="size-4 animate-spin text-emerald-600 dark:text-emerald-400" />{" "}
                Eco is thinking…
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
            className="border-t border-slate-200 dark:border-border bg-white dark:bg-card p-3"
          >
            {image && (
              <div className="mb-2 flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-secondary p-1.5 pr-2 text-xs">
                <img
                  src={image.preview}
                  alt="To send"
                  className="size-10 rounded-lg object-cover"
                />
                <span className="flex-1">Photo attached</span>
                <button
                  type="button"
                  onClick={() => setImage(null)}
                  aria-label="Remove photo"
                  className="rounded-full p-1 hover:bg-slate-200 dark:hover:bg-secondary"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}
            <div className="flex items-end gap-1.5">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                title="Attach a photo (clothes label, soil, waste…)"
                className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-500 dark:text-muted-foreground hover:bg-slate-100 dark:hover:bg-secondary"
              >
                <ImagePlus className="size-5" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  void onPickImage(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={toggleMic}
                title={listening ? "Stop listening" : "Speak your question"}
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-xl hover:bg-slate-100 dark:hover:bg-secondary",
                  listening
                    ? "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400"
                    : "text-slate-500 dark:text-muted-foreground",
                )}
              >
                {listening ? <MicOff className="size-5" /> : <Mic className="size-5" />}
              </button>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
                rows={1}
                placeholder={listening ? "Listening…" : "Ask about air, heat, soil, water…"}
                className="max-h-28 min-h-10 flex-1 resize-none rounded-xl border border-slate-200 dark:border-border px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={busy || (!input.trim() && !image)}
                aria-label="Send"
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-40"
              >
                <Send className="size-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

/** Tiny, safe markdown: **bold**, _italic_, `code`, bullet lists and paragraphs. */
function RichText({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) {
      blocks.push(
        <ul key={`l${blocks.length}`} className="my-1 list-disc space-y-0.5 pl-5">
          {list.map((item, i) => (
            <li key={i}>{inline(item)}</li>
          ))}
        </ul>,
      );
      list = [];
    }
  };
  for (const line of lines) {
    const bullet = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (bullet) {
      list.push(bullet[1] ?? "");
      continue;
    }
    flush();
    if (line.trim()) {
      const heading = line.match(/^\s*#{1,4}\s+(.*)$/);
      blocks.push(
        <p key={`p${blocks.length}`} className={cn("my-1", heading && "font-bold")}>
          {inline(heading ? (heading[1] ?? "") : line)}
        </p>,
      );
    }
  }
  flush();
  return <div>{blocks}</div>;
}

function inline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|_[^_]+_)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**"))
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`"))
      return (
        <code key={i} className="rounded bg-slate-100 dark:bg-secondary px-1 text-[12px]">
          {part.slice(1, -1)}
        </code>
      );
    if (part.startsWith("_") && part.endsWith("_") && part.length > 2)
      return <em key={i}>{part.slice(1, -1)}</em>;
    return <span key={i}>{part}</span>;
  });
}

function speakText(text: string) {
  try {
    window.speechSynthesis.cancel();
    const clean = text.replace(/[*_`#>]/g, "");
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = navigator.language || "en-IN";
    window.speechSynthesis.speak(utterance);
  } catch {
    /* not supported */
  }
}

/** Shrink photos before upload (max side `max` px, JPEG). */
function resizeImage(
  file: File,
  max: number,
): Promise<{ data: string; mime_type: string; preview: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      URL.revokeObjectURL(url);
      resolve({ data: dataUrl.split(",")[1] ?? "", mime_type: "image/jpeg", preview: dataUrl });
    };
    img.onerror = () => reject(new Error("Could not read that image."));
    img.src = url;
  });
}
