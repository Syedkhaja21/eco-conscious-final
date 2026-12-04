/**
 * Typed client for the Eco Conscious backend (FastAPI, see ../backend).
 * Set VITE_API_BASE_URL in frontend/.env to point somewhere else.
 */

export const API_BASE_URL: string = import.meta.env["VITE_API_BASE_URL"] || "http://127.0.0.1:8000";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

/** Sign-in token (kept in this browser only). */
export const TOKEN_KEY = "eco-conscious:token";

export function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  const token = typeof window !== "undefined" ? getToken() : null;
  const headers = new Headers(init?.headers);
  if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(
      "Can't reach the Eco Conscious backend. Start it with start-eco-conscious.bat (or uvicorn).",
      0,
    );
  }
  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (body?.detail) detail = typeof body.detail === "string" ? body.detail : detail;
    } catch {
      /* not JSON */
    }
    throw new ApiError(detail, response.status);
  }
  return response.json() as Promise<T>;
}

/* ------------------------------------------------------------------ */
/* Location                                                            */
/* ------------------------------------------------------------------ */

export type EcoLocation = {
  kind: "pincode" | "coords" | "place" | "gps";
  label: string;
  latitude: number;
  longitude: number;
  pincode?: string | null;
  district?: string | null;
  state?: string | null;
  region?: string | null;
  country?: string | null;
  area?: string | null;
  offices?: string[];
  approximate: boolean;
  note?: string;
};

export const searchLocations = (q: string) =>
  request<{ results: EcoLocation[] }>(`/api/location/search?q=${encodeURIComponent(q)}`).then(
    (r) => r.results,
  );

export const reverseLocation = (lat: number, lon: number) =>
  request<EcoLocation>(`/api/location/reverse?lat=${lat}&lon=${lon}`);

/* ------------------------------------------------------------------ */
/* Eco Report                                                          */
/* ------------------------------------------------------------------ */

type Section<T> = { ok: true; data: T } | { ok: false; error: string };

export type AqiNow = {
  concentrations: Record<string, number | null>;
  aqi: {
    value: number;
    category: string;
    dominant_pollutant: string;
    sub_indices: Record<string, number>;
  };
};

export type AirForecast = {
  daily: { date: string; aqi: number; category: string; dominant_pollutant: string }[];
  hourly: {
    time: string;
    index: number;
    category: string;
    pm25: number | null;
    pm10: number | null;
  }[];
  best_time_outdoors: { start: string; end: string; index: number; category: string } | null;
};

export type Weather = {
  time: string;
  timezone: string;
  temperature_c: number | null;
  feels_like_c: number | null;
  humidity_pct: number | null;
  wind_kmh: number | null;
  uv_index: number | null;
  uv_band: string | null;
  condition: string;
  is_day: boolean;
  heat_stress: { level: string; color: string } | null;
  today_feels_max_c: number | null;
  rain_last_7_days_mm: number | null;
  forecast: {
    date: string;
    max_c: number | null;
    min_c: number | null;
    feels_max_c: number | null;
    rain_mm: number | null;
    uv_max: number | null;
  }[];
  next_24h: { time: string; temp_c: number | null; feels_c: number | null }[];
  soil_now: {
    temperature_surface_c: number | null;
    moisture_surface_m3m3: number | null;
    moisture_root_m3m3: number | null;
    moisture_level: string | null;
  };
};

export type Soil = {
  available: boolean;
  depth: string;
  ph: number | null;
  ph_label: string | null;
  organic_carbon_g_kg: number | null;
  organic_carbon_label: string | null;
  nitrogen_g_kg: number | null;
  clay_pct: number | null;
  sand_pct: number | null;
  silt_pct: number | null;
  texture: string | null;
  note: string | null;
};

export type HeatModelSummary = {
  version: string;
  metrics: { r2_cv: number; mae_cv: number; baseline_mae: number; n_cities: number };
  feature_importance: Record<string, number>;
  feature_labels: Record<string, string>;
  feature_ranges: Record<string, { min: number; max: number }>;
};

export type HeatPrediction = {
  uhi_c: number;
  level: string;
  color: string;
  advice: string;
  reference_city: { name: string; country: string; distance_km: number; measured_uhi_c: number };
  features: Record<string, number>;
  confidence: "good" | "fair" | "low";
  nearby_cities: { name: string; country: string; measured_uhi_c: number; distance_km: number }[];
  model: HeatModelSummary;
  scenario?: {
    features: { built_up: number; ndvi: number };
    uhi_c: number;
    change_c: number;
    level: string;
    color: string;
    advice: string;
    outside_training_range: string[];
  };
};

export type EcoScore = {
  score: number | null;
  label: string;
  parts: Record<string, { score: number; weight: number; why: string }>;
};

export type EcoReport = {
  location: EcoLocation;
  generated_at: string;
  score: EcoScore;
  highlights: string[];
  air: Section<AqiNow>;
  air_forecast: Section<AirForecast>;
  weather: Section<Weather>;
  soil: Section<Soil>;
  heat: Section<HeatPrediction>;
  sources: string[];
};

export type ReportQuery = { q?: string; lat?: number; lon?: number; office?: string };

export function reportQueryString(query: ReportQuery) {
  const p = new URLSearchParams();
  if (query.q) p.set("q", query.q);
  if (query.lat !== undefined && query.lon !== undefined) {
    p.set("lat", String(query.lat));
    p.set("lon", String(query.lon));
  }
  if (query.office) p.set("office", query.office);
  return p.toString();
}

export const getReport = (query: ReportQuery) =>
  request<EcoReport>(`/api/report?${reportQueryString(query)}`);

export const predictHeat = (lat: number, lon: number, builtUp?: number, ndvi?: number) => {
  const p = new URLSearchParams({ lat: String(lat), lon: String(lon) });
  if (builtUp !== undefined) p.set("built_up", String(builtUp));
  if (ndvi !== undefined) p.set("ndvi", String(ndvi));
  return request<HeatPrediction>(`/api/heat/predict?${p}`);
};

/* ------------------------------------------------------------------ */
/* AI assistant                                                        */
/* ------------------------------------------------------------------ */

export type AiProviderStatus = {
  id: string;
  label: string;
  model: string;
  available: boolean;
  reason: string;
  local: boolean;
};

export const getAiProviders = () =>
  request<{ default: string; providers: AiProviderStatus[] }>("/api/ai/providers");

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type ChatReply = {
  reply: string;
  mode: "ai" | "offline";
  provider: string | null;
  provider_label?: string;
  model: string | null;
  live_data: string[];
  notice?: string | null;
};

export const sendChat = (body: {
  messages: ChatTurn[];
  provider?: string;
  page?: string;
  location?: { latitude: number; longitude: number; label?: string };
  image?: { data: string; mime_type: string };
}) =>
  request<ChatReply>("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

/** CPCB AQI colours (Good → Severe). */
export function aqiColor(value: number | null | undefined) {
  if (value == null) return "#94a3b8";
  if (value <= 50) return "#16a34a";
  if (value <= 100) return "#84cc16";
  if (value <= 200) return "#eab308";
  if (value <= 300) return "#f97316";
  if (value <= 400) return "#dc2626";
  return "#7f1d1d";
}

export function scoreColor(score: number | null | undefined) {
  if (score == null) return "#94a3b8";
  if (score >= 75) return "#16a34a";
  if (score >= 50) return "#ca8a04";
  if (score >= 30) return "#ea580c";
  return "#dc2626";
}

export function uhiColor(uhi: number) {
  if (uhi < 1) return "#22c55e";
  if (uhi < 2.5) return "#eab308";
  if (uhi < 4) return "#f97316";
  return "#dc2626";
}

/** Remembers the last place the user looked at (for the assistant and home page). */
export const LAST_PLACE_KEY = "eco-conscious:last-place";

export function rememberPlace(loc: {
  latitude: number;
  longitude: number;
  label: string;
  query?: string;
}) {
  try {
    window.localStorage.setItem(LAST_PLACE_KEY, JSON.stringify(loc));
    window.dispatchEvent(new CustomEvent("eco:place", { detail: loc }));
  } catch {
    /* storage unavailable */
  }
}

export function recallPlace(): {
  latitude: number;
  longitude: number;
  label: string;
  query?: string;
} | null {
  try {
    const raw = window.localStorage.getItem(LAST_PLACE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function formatHour(iso: string) {
  const h = Number(iso.slice(11, 13));
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 === 0 ? 12 : h % 12} ${suffix}`;
}

export function formatDay(isoDate: string) {
  const d = new Date(`${isoDate}T12:00:00`);
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

/* ------------------------------------------------------------------ */
/* Accounts, challenges, alerts                                        */
/* ------------------------------------------------------------------ */

export type User = {
  id: number;
  name: string;
  email: string;
  created_at: string | null;
  home: { label: string; query: string; latitude: number; longitude: number } | null;
  aqi_threshold: 101 | 201 | 301 | 401;
  heat_alerts: boolean;
  email_alerts: boolean;
  email_available: boolean;
};

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
});

export const registerAccount = (name: string, email: string, password: string) =>
  request<{ token: string; user: User }>(
    "/api/auth/register",
    json("POST", { name, email, password }),
  );

export const loginAccount = (email: string, password: string) =>
  request<{ token: string; user: User }>("/api/auth/login", json("POST", { email, password }));

export const logoutAccount = () => request<{ ok: boolean }>("/api/auth/logout", json("POST"));

export const getMe = () => request<User>("/api/auth/me");

export type ProfileUpdate = {
  name?: string;
  home_query?: string;
  home_lat?: number;
  home_lon?: number;
  clear_home?: boolean;
  aqi_threshold?: 101 | 201 | 301 | 401;
  heat_alerts?: boolean;
  email_alerts?: boolean;
};

export const updateMe = (body: ProfileUpdate) =>
  request<{ user: User; points_awarded: number | null }>("/api/auth/me", json("PATCH", body));

export const deleteAccount = (password: string) =>
  request<{ ok: boolean }>("/api/auth/me", json("DELETE", { password }));

export type ChallengeItem = {
  id: string;
  title: string;
  description: string;
  category: string;
  frequency: "daily" | "weekly" | "once";
  points: number;
  icon: string;
  impact_text: string;
  done: boolean;
  times_completed: number;
};

export type Badge = {
  id: string;
  title: string;
  description: string;
  icon: string;
  earned: boolean;
};

export type UserStats = {
  points: number;
  week_points: number;
  level: {
    name: string;
    min_points: number;
    next_name: string | null;
    next_points: number | null;
    progress_pct: number;
  };
  streak: number;
  best_streak: number;
  completed: number;
  impact: { water_l: number; co2_kg: number; plastic: number };
  by_category: Record<string, number>;
  badges: Badge[];
  history: { date: string; points: number }[];
  rank: number | null;
};

export const getChallenges = () =>
  request<{ challenges: ChallengeItem[]; stats: UserStats | null }>("/api/challenges");

export const completeChallenge = (id: string) =>
  request<{ points: number; stats: UserStats }>(`/api/challenges/${id}/complete`, json("POST"));

export const undoChallenge = (id: string) =>
  request<{ stats: UserStats }>(`/api/challenges/${id}/complete`, json("DELETE"));

export type Leaderboard = {
  period: "all" | "week";
  top: { rank: number; name: string; points: number; level: string | null; is_you: boolean }[];
  you: { rank: number; points: number } | null;
  players: number;
};

export const getLeaderboard = (period: "all" | "week") =>
  request<Leaderboard>(`/api/challenges/leaderboard?period=${period}`);

export const getStats = () => request<UserStats>("/api/profile/stats");

export type UserAlert = {
  id: number;
  kind: "aqi_now" | "aqi_forecast" | "heat";
  level: "warning" | "danger";
  title: string;
  message: string;
  day: string;
  is_read: boolean;
  created_at: string | null;
};

export type AlertCheck = {
  configured: boolean;
  home?: string;
  aqi?: { value: number; category: string } | null;
  feels_like_c?: number | null;
  active: Omit<UserAlert, "id" | "day" | "is_read" | "created_at">[];
  new: UserAlert[];
  unread: number;
};

export const checkAlerts = () => request<AlertCheck>("/api/alerts/check");

export const getAlerts = () =>
  request<{ alerts: UserAlert[]; unread: number; email_available: boolean }>("/api/alerts");

export const markAlertsRead = () => request<{ unread: number }>("/api/alerts/read", json("POST"));
