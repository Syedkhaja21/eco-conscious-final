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
