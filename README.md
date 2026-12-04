# 🌱 Eco Conscious

**People. Planet. Positive Change.**

Eco Conscious is an environmental awareness web app (college mini project). It explains key
environmental problems with visual pages, live tools and a community space.

**Team:** Aammat Ul Fatima · Syed Khaja Moinuddin · Nizamuddin

## Topics

| # | Topic | Page |
|---|-------|------|
| 1 | Microfiber Pollution | `/microfiber-pollution` |
| 2 | Deforestation | `/deforestation` |
| 3 | Soil Health *(new)* | `/soil-health` |
| 4 | Water Scarcity | coming soon |
| 5 | Heat Risk | `/heat-risk` |
| 6 | Air Quality (live AQI) | `/air-quality` |

Other pages: Home `/`, All topics `/topics`, About `/about`.
The order of topics everywhere comes from **one file**: `frontend/src/data/topics.ts`.

---

## Folder structure

```
EarthAware2/
├── README.md                  ← you are here
├── start-eco-conscious.bat    ← double-click to run everything (Windows)
├── create-share-zip.bat       ← double-click to make a zip to share (no node_modules)
├── .gitignore
├── docs/
│   ├── ISSUES_AND_CHANGES.md  ← problems found in the old project + what was changed
│   └── AI_INTEGRATION.md      ← how the Gemini AI module works
│
├── frontend/                  ← React website (TanStack Start + Vite + Tailwind)
│   ├── package.json
│   ├── vite.config.ts
│   ├── .env.example
│   ├── public/                ← favicon, robots.txt, static files
│   └── src/
│       ├── routes/            ← one file = one page (file-based routing)
│       │   ├── __root.tsx         app shell (html, head, fonts)
│       │   ├── index.tsx          /
│       │   ├── topics.tsx         /topics
│       │   ├── about.tsx          /about
│       │   ├── microfiber-pollution.tsx
│       │   ├── deforestation.tsx
│       │   ├── soil-health.tsx
│       │   ├── heat-risk.tsx
│       │   └── air-quality.tsx
│       ├── components/
│       │   ├── ui/                reusable UI kit (buttons, cards, dialogs …)
│       │   └── topics/            components used by each topic page
│       │       ├── microfiber/
│       │       ├── soil-health/
│       │       ├── heat-risk/
│       │       └── air-quality/
│       ├── data/              ← topics list + Heat Risk mock data
│       ├── lib/               ← API client and helpers
│       ├── hooks/
│       ├── styles/            ← global.css (theme) + home.css
│       ├── assets/images/     ← images grouped by page (home, topics, microfiber …)
│       ├── router.tsx, start.ts, server.ts   (framework entry files – don't move)
│       └── routeTree.gen.ts   (auto-generated – don't edit)
│
├── backend/                   ← FastAPI REST API (Python)
│   ├── requirements.txt
│   ├── .env.example
│   ├── eco_conscious.db       ← SQLite database (already seeded)
│   ├── app/
│   │   ├── main.py            API routes
│   │   ├── database.py        DB connection
│   │   ├── models.py          SQLAlchemy tables
│   │   ├── services/          AQI calculation + Open-Meteo client
│   │   └── ai/                Gemini AI assistant
│   ├── scripts/               seed_issues.py, seed_sources.py
│   └── tests/
│
└── ml/                        ← Heat-risk dataset
    ├── data/processed/heat_dataset_v4.csv
    └── requirements.txt
```

---

## How to run

### Quickest way (Windows): double-click `start-eco-conscious.bat`

It checks for Node.js, installs everything on the first run (website packages and, if Python is
installed, the backend), starts the backend in a second window, starts the website and opens
**http://localhost:8080** in your browser. The first run takes a few minutes; later runs start
in seconds. Close the windows (or press Ctrl+C) to stop.

### Manual way

You need **Node.js 20+** (22 recommended) and, for the backend, **Python 3.11+**.

### 1. Frontend (the website)

```bash
cd frontend
npm install
npm run dev
```

Open the URL printed in the terminal (usually **http://localhost:8080**).

The website works on its own. Only the news feed, community posts on the home page and the live
Air Quality check need the backend below; without it those sections show a friendly
"unable to load" message.

### 2. Backend (API) – optional but recommended

Windows (PowerShell / CMD):

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

macOS / Linux: same, but activate with `source .venv/bin/activate`.

The API runs at **http://127.0.0.1:8000** (interactive docs at `/docs`).
No configuration is required: a ready-seeded SQLite database (`eco_conscious.db`) is included.

* To use AI explanations on the Air Quality page, copy `backend/.env.example` to `backend/.env`
  and set `GEMINI_API_KEY`.
* To rebuild the database from scratch: delete `eco_conscious.db`, then run
  `python -m scripts.seed_issues` and `python -m scripts.seed_sources` from the `backend` folder.

### Other frontend commands

| Command | What it does |
|---|---|
| `npm run build` | production build into `frontend/.output` |
| `npm run preview` | preview the production build |
| `npm run lint` | run ESLint |
| `npm run format` | format code with Prettier |

---

## Sharing the project

Double-click **`create-share-zip.bat`**. It makes a clean copy of the project and saves a zip
next to the project folder (for example `Desktop\EarthAware2_share_2026-12-03_1105.zip`).
The zip leaves out `node_modules`, Python virtual environments, build output, caches and
`.env` files (which can contain your API keys). Whoever receives it just unzips it and runs
`start-eco-conscious.bat`.

