# 🌱 Eco Conscious

**People. Planet. Positive Change.**

Eco Conscious is an environmental awareness web app (college mini project). It explains key
environmental problems with visual pages, gives **live environmental data for any pincode, coordinates
or GPS location**, predicts urban heat islands with a **machine-learning model**, and has an
**AI assistant** that answers questions about the project and your surroundings.

**Team:** Aammat Ul Fatima · Syed Khaja Moinuddin · Nizamuddin

---

## ✨ Features

| Feature | Where | What it does |
|---|---|---|
| **Eco Report Card** | `/report` | Type a 6-digit pincode (500032), coordinates (17.385, 78.487), a place, or press **My location**. Shows an **Eco Score (0–100)**, air quality now + 5-day forecast, the **cleanest time to go outside**, weather & heat stress, soil moisture, soil pH / carbon / texture and the predicted heat island. Download as image, copy link, compare two places. |
| **AI assistant "Eco"** | floating button, bottom-right of every page | Answers questions about the topics and the project, fetches **live data** for any pincode/place, runs the heat what-if, understands **photos** (clothing labels, soil, waste), voice input and read-aloud, replies in your language. Works with **Gemini, OpenRouter, NVIDIA NIM, OmniRoute or Ollama**. |
| **Heat-island ML model** | `/heat-risk`, Eco Report | Gradient-boosting model trained on 6,021 cities (R² 0.38, ±1.09 °C). **What-if simulator**: change built-up area / vegetation and see the predicted change. |
| **Live map** | `/map` | World map of 6,021 cities coloured by heat island. Click anywhere for a live mini report. |
| **Live Earth globe** | Home | Rotating 3D WebGL globe of the strongest heat islands + location search. |
| **Quick search** | `Ctrl + K` anywhere | Jump to any page or topic, or type a pincode to open its report. |
| **Water footprint calculator** | `/water-scarcity` | Daily litres per person vs India's 135 L norm, with personal tips; rain check for your area. |
| **Soil Health Check** | `/soil-health` | 6-question quiz + solutions. |
| **Accounts** | `/account` | Free sign-up (passwords stored hashed). Profile with level, points, streak, rank, badges, 30-day activity and your estimated impact (water, CO₂, plastic). |
| **Eco challenges** | `/challenges` | 20 daily / weekly / one-time green actions → points, 6 levels (Seedling → Earth Guardian), streaks, 11 badges, weekly and all-time leaderboard. |
| **Pollution & heat alerts** | bell icon + `/account#alerts` | Save a home pincode / GPS point and an AQI level. Alerts appear in the bell, as a pop-up and as browser notifications; optional e-mail alerts even when the site is closed. |
| **Dark mode** | sun/moon button in the header, or Ctrl+K | Remembers your choice; follows your computer's setting by default. |
| **Community** | Home | Share actions, like and comment. Only the browser that posted can delete a post. Signed-in users earn the "Inspire someone" challenge. |
| **Installable** | browser menu → *Install* | Web-app manifest, so the site can be added to a phone home screen. |

## Topics (in this order everywhere)

| # | Topic | Page |
|---|-------|------|
| 1 | Microfiber Pollution | `/microfiber-pollution` |
| 2 | Deforestation | `/deforestation` |
| 3 | Soil Health | `/soil-health` |
| 4 | Water Scarcity | `/water-scarcity` |
| 5 | Heat Risk | `/heat-risk` |
| 6 | Air Quality (live AQI) | `/air-quality` |

The order comes from **one file**: `frontend/src/data/topics.ts`.

---

## ▶️ How to run

### Quickest way (Windows): double-click `start-eco-conscious.bat`

It checks for Node.js, installs (or updates) everything, creates `backend\.env` on the first run,
starts the backend in a second window, starts the website and opens **http://localhost:8080**.
The first run takes a few minutes; later runs start in seconds.

### Turn on the AI assistant

Open `backend\.env` (created on the first run) and fill in **any one** of these, then restart:

| Provider | What to put in `backend/.env` |
|---|---|
| Google Gemini | `GEMINI_API_KEY=your-key` |
| OpenRouter | `OPENROUTER_API_KEY=sk-or-...` (default model `openrouter/free` is free) |
| NVIDIA NIM | `NVIDIA_API_KEY=nvapi-...` |
| OmniRoute | nothing – just run `omniroute` (uses `http://localhost:20128/v1`) |
| Ollama | nothing – just run Ollama with a model, e.g. `ollama pull llama3.2` |

`AI_PROVIDER=auto` uses the first one that is ready (in the order above); you can also pick a provider in
the chat panel. If one provider fails, the next ready one answers. With no provider at all, the assistant
still answers from the project's knowledge base ("offline mode"). For photo questions use a vision-capable
model (Gemini works out of the box).

### E-mail alerts (optional)

In-site and browser-notification alerts work out of the box. For e-mails, fill the `SMTP_...` lines in
`backend/.env` (for Gmail use an *App Password*), restart, then switch on **Email alerts** in your account.
The backend then checks every user's home location every hour (`ALERT_CHECK_MINUTES`).

### Manual way

```bash
# Backend (Python 3.11+)
cd backend
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env            # macOS/Linux: cp .env.example .env
uvicorn app.main:app --reload     # http://127.0.0.1:8000  (API docs at /docs)

# Website (Node.js 20+) – in a second terminal
cd frontend
npm install
npm run dev                       # http://localhost:8080
```

### Share the project

Double-click **`create-share-zip.bat`**. It saves a zip next to the project folder (for example
`Desktop\EarthAware2_share_2026-12-03_1105.zip`) without `node_modules`, virtual environments, caches and
`.env` files (which hold your API keys).

---

## 📁 Folder structure

```
EarthAware2/
├── README.md
├── start-eco-conscious.bat     ← double-click to run everything (Windows)
├── create-share-zip.bat        ← double-click to make a zip to share
├── docs/
│   ├── ISSUES_AND_CHANGES.md   ← problems found, what changed, new features
│   └── AI_INTEGRATION.md       ← AI module details
│
├── frontend/                   ← React website (TanStack Start + Vite + Tailwind)
│   ├── public/
│   │   ├── data/heat-cities.json   city list for the globe and map (from the ML step)
│   │   └── manifest.webmanifest    installable web-app settings
│   └── src/
│       ├── routes/             ← one file = one page
│       │   ├── index.tsx  topics.tsx  about.tsx
│       │   ├── report.tsx      Eco Report Card
│       │   ├── map.tsx         live map
│       │   ├── account.tsx     sign in / profile / alert settings
│       │   ├── challenges.tsx  eco challenges + leaderboard
│       │   ├── microfiber-pollution.tsx  deforestation.tsx  soil-health.tsx
│       │   ├── water-scarcity.tsx  heat-risk.tsx  air-quality.tsx
│       │   └── __root.tsx      app shell (adds the AI assistant + Ctrl+K on every page)
│       ├── components/
│       │   ├── account/        header bell, account menu, icons
│       │   ├── assistant/      AI chat widget
│       │   ├── report/         Eco Report cards + compare
│       │   ├── heat/           what-if simulator
│       │   ├── location/       pincode / coordinates / GPS search box
│       │   ├── home/           Live Earth globe
│       │   ├── layout/         shared header + footer
│       │   ├── topics/         per-topic components (microfiber, soil-health, water, heat-risk, air-quality)
│       │   ├── CommandPalette.tsx   Ctrl+K
│       │   └── ui/             reusable UI kit
│       ├── data/               topics list, heat-risk adapter
│       ├── lib/
│       │   ├── api.ts          typed client for the backend
│       │   ├── auth.tsx        signed-in user (whole site)
│       │   ├── alerts.tsx      alert checks, pop-ups, browser notifications
│       │   └── theme.tsx       dark mode
│       ├── styles/             global.css (theme) + home.css
│       └── assets/images/      images grouped by page
│
├── backend/                    ← FastAPI REST API (Python)
│   ├── .env.example            all settings (AI keys, database, admin key)
│   ├── requirements.txt        (+ requirements-dev.txt for tests)
│   ├── eco_conscious.db        SQLite database (seeded)
│   ├── data/pincodes.db        India Post pincode directory (19,299 pincodes, read-only)
│   ├── app/
│   │   ├── main.py             API routes
│   │   ├── routers/accounts.py accounts, challenges, leaderboard, alerts
│   │   ├── database.py  models.py
│   │   ├── services/
│   │   │   ├── geo.py          pincode / coordinates / place search
│   │   │   ├── environment.py  weather, air forecast, soil (Open-Meteo, SoilGrids)
│   │   │   ├── report.py       Eco Report + Eco Score
│   │   │   ├── heat_model.py   ML predictions (pure Python)
│   │   │   ├── auth.py         password hashing + login sessions
│   │   │   ├── challenges.py   challenge catalogue, points, levels, badges
│   │   │   ├── alerts.py       pollution / heat alerts + e-mail
│   │   │   └── aqi.py  aqi_service.py   CPCB AQI
│   │   ├── ml/                 heat_model.json + heat_cities.json (exported model)
│   │   └── ai/
│   │       ├── assistant.py    chat, tools, offline answers
│   │       ├── providers.py    Gemini / OpenRouter / NVIDIA / OmniRoute / Ollama
│   │       └── knowledge/      what the assistant knows about the project
│   ├── scripts/                seed_issues.py, seed_sources.py, build_pincode_db.py
│   └── tests/                  conftest.py, test_api.py, test_accounts.py (no internet needed)
│
└── ml/
    ├── train_heat_model.py     trains + exports the heat-island model
    ├── data/processed/heat_dataset_v4.csv
    └── reports/metrics.json
```

## 🔌 Main API endpoints

| Endpoint | Purpose |
|---|---|
| `GET /api/report?q=500032` · `?lat=17.38&lon=78.48` | Full Eco Report |
| `GET /api/location/search?q=...` | Pincode / coordinates / place search |
| `GET /api/heat/predict?lat=&lon=&built_up=&ndvi=` | Heat-island prediction + what-if |
| `GET /api/ai/providers` · `POST /api/ai/chat` | AI assistant |
| `POST /api/auth/register` · `/login` · `/logout`, `GET/PATCH/DELETE /api/auth/me` | Accounts |
| `GET /api/challenges`, `POST/DELETE /api/challenges/{id}/complete`, `GET /api/challenges/leaderboard` | Eco challenges |
| `GET /api/alerts`, `GET /api/alerts/check`, `POST /api/alerts/read` | Pollution & heat alerts |
| `GET /api/aqi`, `/api/community/...`, `/sources` | Air quality page, community, news |

## 🧪 Tests

```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest -q          # 20 tests, no internet or API keys needed
```

## 📚 Data sources

Open-Meteo (air quality from CAMS, weather, soil moisture) · ISRIC SoilGrids 2.0 · India Post
"All India Pincode Directory" (data.gov.in, GODL-India) · OpenStreetMap (map tiles) · WHO/UNICEF, World Bank,
FAO, CGWB, IUCN and others for topic facts (listed on each page). Air values are model estimates, not
readings from ground monitoring stations; pincode locations are approximate.
