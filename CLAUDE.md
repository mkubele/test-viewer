# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Backend
```bash
npm install          # install backend dependencies
npm run dev          # run backend with --watch (auto-restart on changes)
node src/index.js    # run backend in production mode
```

### Frontend
```bash
cd frontend && npm install   # install frontend dependencies
cd frontend && npm run dev   # Vite dev server on port 5173, proxies /api to localhost:3000
```

### Build (production)
```bash
npm run build        # builds frontend into frontend/dist, then serve with backend
node src/index.js
```

### Docker
```bash
docker compose up -d
```

## Architecture

This is a full-stack Node.js application — a single Express server serves both the REST API and the built React frontend.

### Backend (`src/`)

- **`src/index.js`** — Express entry point. Mounts auth middleware on `/api/*` (excluding `/api/docs` and `/api/health`), serves the frontend's `dist/` folder as static files, and falls back to `index.html` for SPA routing.
- **`src/middleware/auth.js`** — Single-user Basic Auth using `express-basic-auth`, credentials from `ADMIN_USER`/`ADMIN_PASS` env vars.
- **`src/db/database.js`** — SQLite via `better-sqlite3`. Initializes the schema on startup and runs additive ALTER TABLE migrations (wrapped in try/catch to handle already-existing columns).
- **`src/routes/projects.js`** — All REST endpoints under `/api/projects`. Includes Swagger JSDoc annotations used to generate the OpenAPI spec.
- **`src/utils/allureParser.js`** — Parses Allure result ZIPs (adm-zip). Reads `*-result.json` files and `*-attachment.html` files, groups tests by suite label, maps `broken` → `error` status, and inlines HTML attachment content directly into the `steps` JSON.
- **`src/swagger.js`** — Builds the OpenAPI spec from JSDoc annotations; exposed at `/api/docs`.

### Database Schema

Four tables with cascading deletes: `projects` → `test_runs` → `test_suites` → `test_cases`. Test cases store `steps` and `parameters` as JSON strings. `history_id` and `full_name` are Allure-specific fields used to correlate the same test across runs.

### Frontend (`frontend/src/`)

- **React 18 + React Router v6** — SPA with four routes: `/login`, `/dashboard`, `/projects/:projectId`, `/projects/:projectId/runs/:runId`.
- **`src/api/client.js`** — Axios instance with a request interceptor that attaches Basic Auth from `localStorage` (`rv_user`/`rv_pass`).
- **`src/api/projects.js`** — All API calls as named async functions, consumed by pages via TanStack Query.
- **`src/context/ThemeContext.jsx`** — Light/dark theme toggle persisted to localStorage.
- **Pages:** `Dashboard` (project list + stats), `ProjectDetail` (runs list + trends + test history tabs), `RunDetail` (suite/test case tree with step expansion).
- **Charts:** `recharts`-based components in `src/components/charts/` for pass rate trends, duration trends, and test status breakdown.
- **`StepTree`** — Recursive component that renders Allure test steps and expands inline HTML attachments (HTTP request/response bodies).

### Key Data Flow

1. User uploads a ZIP via the UI (`UploadDialog`) or `upload-results.sh` → `POST /api/projects/:id/runs`.
2. Backend parses the ZIP with `allureParser.js`, stores suites/cases in SQLite in a single transaction.
3. Frontend queries via TanStack Query; credentials travel as Basic Auth headers on every request.
4. In development, Vite proxies `/api` to `localhost:3000` so the frontend dev server on `5173` talks to the backend directly.

### Environment Variables

| Variable   | Default           | Description          |
|------------|-------------------|----------------------|
| ADMIN_USER | admin             | Basic auth username  |
| ADMIN_PASS | changeme          | Basic auth password  |
| PORT       | 3000              | HTTP port            |
| DB_PATH    | ./data/results.db | SQLite database path |