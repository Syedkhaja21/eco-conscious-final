# Issues found & changes made

This document compares the original **EarthAware** folder with the reorganized
**EarthAware2 / Eco Conscious** project.

---

## Part A — Requested changes

| # | Request | What was done |
|---|---------|---------------|
| 1 | Rename project to **Eco Conscious** | Every visible "EarthAware" (page titles, headers, footers, meta tags, AI prompt, API title, package name, localStorage keys) is now "Eco Conscious". Internal names too (`EarthAwareHome` → `EcoConsciousHome`, `.earthaware-page` → `.eco-page`, `components/earthaware` → `components/topics/heat-risk`, DB file → `eco_conscious.db`). |
| 2 | Remove **Heat Impact** and **Tyre Dust** | Deleted the *AC Heat Impact* page (`/ac-heat-impact`), its backup copy (`/heat-risk-ac-backup`), the whole `components/ac/` folder, the *Tyre Dust Pollution* page (`/tyre-dust`) and their images (`hero-ac-city`, `tyre-hero`, `city-*`, `sustainable-city`). Removed their cards from Home and Topics. The *Heat Risk* (urban heat island) page was kept; it is a different topic. |
| 3 | **AQI last, Microfiber first** | One shared topic list (`frontend/src/data/topics.ts`) now drives Home, Topics, About and the Heat Risk navbar. Order: **Microfiber Pollution → Deforestation → Soil Health → Water Scarcity → Heat Risk → Air Quality**. In the Home "Tools" section, *Check Heat Risk* now comes before *Check AQI*. Microfiber was missing from the Home grid before; it is now first. |
| 4 | Add **Soil Health** | New page `/soil-health` (`routes/soil-health.tsx` + `components/topics/soil-health/`). It includes key facts, five signs of healthy soil, threats, impacts, an interactive *Quick Soil Health Check* quiz, solution tabs (home / farmers / government) and a community "share your action" board. Added a "Soil Degradation" issue to the backend seed data. |
| 5 | **About page** with team names | New page `/about` with mission, topics covered, tech stack and team cards for **Aammat Ul Fatima, Syed Khaja Moinuddin and Nizamuddin**. The "About" links in the Home navbar, Home footer and Heat Risk footer now open it (before they just scrolled to the footer). |

---

## Part B — Problems found in the original project

### Organisation / structure

1. **Two copies of the app.** The project root contained a second, older Lovable project
   (`src/`, `public/`, `package.json`, `package-lock.json`, `bun.lock`, `vite.config.ts`,
   `tsconfig.json`, `eslint.config.js` …) next to the real app in `frontend/`. The root copy only had
   an early microfiber page. It was unclear which one to run. → **Removed;** only `frontend/` is left.
2. **Python code scattered.** `backend/` and `ai/` sat at the root, with a root `test_ai_response.py`
   and **two different `requirements.txt` files** (root = pinned versions; backend = unpinned +
   `psycopg2-binary`, which is not needed for SQLite). → Now one `backend/` folder:
   `app/` (main, database, models, `services/`, `ai/`), `scripts/`, `tests/` and one `requirements.txt`.
3. **Imports that could not all work together.** `main.py` used `from backend.database …`
   (run from the root), while `seed.py` and `migrate_news.py` used `from database …`
   (run from inside `backend/`). → Everything now uses `from app.…` and runs from `backend/`.
4. **Generated / tool files committed.** `frontend/.output/` (old build that still contained the
   tyre and AC pages), `frontend/.wrangler/`, two `.lovable/` folders, `__pycache__/` folders,
   Lovable `AGENTS.md` notes, and a duplicate `bun.lock` + `bunfig.toml`. → Removed; `.gitignore` updated.
5. **Backup files shipped as real pages.** `routes/air-quality.backup.tsx` became a live
   `/air-quality/backup` URL and `routes/heat-risk-ac-backup.tsx` a duplicate AC page. → Removed.
6. **Dead code.** `src/App.jsx` (old plain-React homepage, imports a missing `App.css`) and
   `src/topics/topics.ts` (a copy of it, with JSX inside a `.ts` file). → Removed.
7. **Flat, mixed folders.** `components/` mixed `ac/`, `earthaware/`, `microfiber/` and a loose
   `AqiGauge.tsx`; `assets/` had 24 images in one folder, 6 of them never used
   (`news-coral`, `news-forest`, `news-water`, `topic-climate`, …). → `components/topics/<topic>/`
   and `assets/images/<page>/`; unused images dropped.
8. **Topic list duplicated** in `index.tsx` and `topics.tsx` with different orders, and `topics.tsx`
   used a long `if / else` chain to pick each link. → Single `data/topics.ts`.
9. **~400 lines of CSS inside `index.tsx`** (an inline `<style>` block). → Moved to
   `src/styles/home.css`. Duplicate `lucide-react` import removed.
10. **Wrong project description.** The README described "EcoFabric Viewer" (a Lovable prompt) and
    the package was named `tanstack_start_ts`. → New README with structure and run steps;
    package renamed `eco-conscious`.

### Bugs

11. **Backend crashed at start-up without a Gemini key.** `genai.Client()` ran on import, so
    *every* endpoint failed if `GEMINI_API_KEY` was missing. → Client is now created only when an AI
    request is made; the AI endpoint returns a clear **503** message instead of a 500 crash.
12. **Backend crashed without `DATABASE_URL`,** but `.env.example` did not even mention it (it listed
    unused `MAPBOX_TOKEN` / `SUPABASE_*` keys). → Defaults to `backend/eco_conscious.db`; new
    `backend/.env.example` documents the real settings.
13. **Seeding was fragile.** Seed scripts did not create tables first, and `seed_issues` added
    duplicates on every run. `migrate_news.py` added columns that the models already define (it
    fails on a fresh DB). → Seeds create tables and skip if data exists; migration script removed.
    The included database was empty (all tables 0 rows); the new one is seeded, so news shows at once.
14. **"Check Heat Risk" button did nothing** except show a toast. → Now opens `/heat-risk`.
15. **Heat Risk navbar and footer links all pointed to `#`.** → Real links to every topic page.
16. **Water Scarcity card linked to `#news`** although no page exists. → Shown as "Page coming soon".
17. **Hard-coded values:** "© 2024" and "5 Key Topics". → Current year and the real topic count.
18. **Tailwind source path:** after moving the stylesheet into `styles/`, the `@source` path was
    corrected so Tailwind still scans all components (otherwise most styling would disappear).

### Known limitations (not changed)

* The **Heat Risk** page shows *mock* data (`data/heatRisk.ts`). The `ml/` folder only has a dataset,
  no training code or model.
* On the Home page, the **"Your City at a Glance"** search, "Watch Our Story", "Get Started" and the
  social icons are placeholders.
* Each topic page still has its own header/footer design (they were built separately). A shared
  layout component would be a good next step.
* Community posts on Deforestation, Microfiber and Soil Health pages are saved in the browser only;
  the Home page and Air Quality page use the backend.
* `frontend/.env` with your real API URL / `backend/.env` with keys are **not** included; copy the
  `.env.example` files.

---

## Part C — Old → new file map (main files)

| Old location | New location |
|---|---|
| `frontend/src/routes/*.tsx` (kept pages) | `frontend/src/routes/` |
| `frontend/src/components/earthaware/*` | `frontend/src/components/topics/heat-risk/` |
| `frontend/src/components/microfiber/*` | `frontend/src/components/topics/microfiber/` |
| `frontend/src/components/AqiGauge.tsx` | `frontend/src/components/topics/air-quality/AqiGauge.tsx` |
| `frontend/src/styles.css` | `frontend/src/styles/global.css` (+ `home.css`) |
| `frontend/src/assets/*.jpg` | `frontend/src/assets/images/<page>/` |
| `backend/main.py`, `database.py`, `models.py` | `backend/app/` |
| `backend/aqi.py`, `aqi_service.py` | `backend/app/services/` |
| `ai/*.py` | `backend/app/ai/` |
| `backend/seed_issues.py`, `seed.py` | `backend/scripts/seed_issues.py`, `seed_sources.py` |
| `test_ai_response.py` | `backend/tests/test_ai_models.py` |
| `requirements.txt` (root) | `backend/requirements.txt` |
| `ml/data/processed/EarthAware_heat_dataset_V4.csv` | `ml/data/processed/heat_dataset_v4.csv` |
| `AI_INTEGRATION.md` | `docs/AI_INTEGRATION.md` |
| *(new)* | `routes/about.tsx`, `routes/soil-health.tsx`, `components/topics/soil-health/`, `data/topics.ts` |

---

## Part D — Version 2: new features

| Area | What was added |
|---|---|
| **Location search** | One search box everywhere: 6-digit pincode, coordinates (`17.385, 78.487`, also `17.38N 78.48E`), place names, or GPS ("My location"). Pincodes come from the bundled official India Post directory (`backend/data/pincodes.db`, built by `scripts/build_pincode_db.py`; swapped and misplaced coordinates cleaned, junk codes like 999999 removed). |
| **Eco Report Card** (`/report`) | Eco Score 0–100 (air 40%, heat 30%, soil 15%, greenery 15% – formula shown on the page), CPCB AQI now + 5-day forecast, hourly PM chart with the **cleanest 3-hour window to go outside**, weather & heat-stress band, UV, soil moisture/temperature, rain in the last 7 days, SoilGrids pH / organic carbon / nitrogen / texture, ML heat island, plain-language summary, download as PNG, copy link, compare two places, "pick your post office" for a closer pincode point. Each data source can fail on its own without breaking the page. |
| **Heat-island ML model** | `ml/train_heat_model.py` trains a Gradient Boosting model on the 6,021-city dataset (5-fold CV R² 0.38, MAE 1.09 °C vs 1.40 °C baseline) and exports it as JSON, so the backend needs no scikit-learn. What-if simulator (built-up area, vegetation) with honest notes on what the model learned. |
| **Heat Risk page** | Was 100% mock data with a fixed city list. Now uses live weather, the ML prediction, the model's real feature importance, nearby measured cities and the what-if simulator; any pincode/place/GPS. |
| **AI assistant** | Floating button at the bottom-right of every page. Knowledge base of the whole project, live data via tool calling (`get_location_report`, `heat_what_if`), photos, voice input, read-aloud, multilingual. Providers: Gemini, OpenRouter, NVIDIA NIM, OmniRoute, Ollama – auto-selection, per-chat switching, automatic fallback, and an offline mode. |
| **Live map** (`/map`) | Leaflet + OpenStreetMap, 6,021 cities coloured by heat island, click anywhere for a live mini report. |
| **Live Earth globe** | WebGL globe (cobe) on the home page with the strongest heat islands and a location search. |
| **Water Scarcity page** | Was "coming soon". Facts (WHO/UNICEF, World Bank, FAO, CGWB), causes, impacts, India focus, daily water-footprint calculator vs the 135 L/day norm, solutions, rain check for your area. |
| **Ctrl+K quick search** | Pages, topics, pincodes and coordinates from anywhere. |
| **Home page** | "Your City at a Glance" now shows real AQI, heat island, feels-like and Eco Score; new nav links (Eco Report, Live Map). |
| **Installable** | Web-app manifest + icons. |

### More problems found and fixed in version 2

1. **Heat Risk colours were never defined.** Classes such as `bg-heat-hot`, `text-leaf`, `bg-panel`,
   `text-hero-ink` had no matching theme colours, so the gauge and pie chart were black, chart lines and the
   hero title invisible and the location bar transparent. The palette is now defined in `styles/global.css`.
2. **Anyone could delete any community post.** Each new post now gets a secret delete token that only the
   creating browser keeps; the API refuses deletes without it (an optional `ADMIN_KEY` can delete anything).
   Existing databases are upgraded automatically (`ensure_schema()`).
3. **Heat Risk navbar/footer had dead links and an "About/Resources/Contact" set that went nowhere** – now real links.
4. **AI only worked with Gemini** – now five providers with fallback; the AI endpoint returns a clear 503 instead of a crash.
5. **The start script never updated packages once `node_modules` existed**, so new libraries would never be
   installed. It now re-installs when `package-lock.json` or `requirements.txt` change, and creates `backend\.env`.

### Known limitations

* Air quality values are CAMS model estimates (~45 km grid), not ground-station readings.
* Pincode positions are approximate (median of post-office records; some official coordinates are wrong).
* The heat-island model explains about 38% of the variation between cities; for places far from any
  dataset city its confidence is shown as "fair" or "low".
* Photo questions need a vision-capable model (Gemini works; for Ollama use e.g. a `-vl` model).

---

## Part E — Version 3: accounts, eco challenges, alerts, dark mode

| Area | What was added |
|---|---|
| **Accounts** | Register / sign in / sign out / edit name / delete account. Passwords: PBKDF2-HMAC-SHA256 with a random salt and 240,000 iterations (Python standard library). Sessions: random token in the browser, only its SHA-256 hash in the database, 30-day expiry. Wrong-password rate limit (8 tries / 15 min). The old unused `users` table is reused and upgraded automatically. |
| **Eco challenges** | 20 challenges (10 daily, 6 weekly, 4 one-time) across water, waste, transport, energy, food, microfibre, soil, air and community; points, 6 levels, streaks, 11 badges, estimated impact (water, CO₂, plastic), 30-day activity chart, weekly / all-time leaderboard (first name + initial only). A database constraint prevents counting the same challenge twice in a period. Setting up alerts and posting on the community board award their challenges automatically. |
| **Pollution & heat alerts** | Home location (pincode / coordinates / GPS), AQI level (101 / 201 / 301 / 401), heat alerts (feels like ≥ 33 °C, danger ≥ 39 °C), tomorrow's forecast alerts. Shown in a header bell, as pop-ups and as browser notifications; checked on page load and every 30 minutes. Optional e-mail via SMTP with a background checker. One alert per kind per day. |
| **Dark mode** | Toggle in every header and in Ctrl+K, remembered per browser, follows the computer setting by default, applied before the first paint (no white flash). New forest-green dark palette; the microfibre, heat-risk and home styles got dark values; hard-coded colours on the other pages got matching dark variants. |
| **Tests** | `tests/test_accounts.py` (9 tests): hashing, sessions, logout, rate limit, account deletion, challenge points / double counting / undo, streaks, badges, leaderboard, alerts, de-duplication, danger levels, e-mail. Shared mocks moved to `tests/conftest.py`. |
