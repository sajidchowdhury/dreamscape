# DREAMSCAPE

An immersive 3D real estate discovery platform — a cinematic, interactive 3D world for exploring property, starting with **Feni, Bangladesh** (map anchors: Feni · Dhaka · Chattogram).

| | |
|---|---|
| Frontend | Next.js 16 · React 19 · TypeScript (strict) · Tailwind CSS v4 |
| 3D | three.js 0.188 · React Three Fiber v9 · drei v10 · GSAP · Zustand (ADR-002) |
| Backend | Laravel 13 · MySQL 8 · Sanctum · Filament 4 |
| Geo data | Natural Earth → build pipeline → scene geometry (nothing fabricated) |
| Build plan | [docs/BUILD-PLAN.md](docs/BUILD-PLAN.md) |

## Repository layout

```
dreamscape/
├── apps/
│   ├── web/            # Next.js 16 (App Router) — the Bangladesh 3D world (Phase 1)
│   └── api/            # Laravel 13 — versioned /api/v1 + Filament admin
├── packages/
│   ├── shared-types/   # TS types mirroring the API contract
│   ├── api-client/     # the only place the frontend talks HTTP
│   └── design-tokens/  # single source of truth for colors + motion
├── infrastructure/
│   ├── scripts/geo/    # Natural Earth -> scene-unit world data pipeline (ADR-003)
│   ├── nginx/          # deployment-time config (later)
│   └── deployment/     # (later)
├── docs/               # BUILD-PLAN, ADRs, geo-sources, PHASE-1-REPORT
└── .github/workflows/  # CI: web + api
```

## Prerequisites

- Node.js >= 24, npm >= 11
- PHP >= 8.3, Composer >= 2
- MySQL 8 for local API development (automated tests use SQLite in-memory)
- Optional: Redis 7 (cache/queues) — off by default

## Frontend — apps/web

```bash
npm install                       # from the repo root (npm workspaces)
cp apps/web/.env.example apps/web/.env
npm run dev                       # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | dev server |
| `npm run build` | production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | vitest (projection math, store transitions, GSAP driver, size budgets) |

The landing page **is** the 3D world (Phase 1): a real-silhouette Bangladesh
plate built from Natural Earth data at build time, city pins projected from the
API coordinates, drifting clouds / bird flocks / an airplane whose messages come
from `GET /api/v1/world/config`, and a GSAP cinematic fly-in when you select a
city. Loading, error (retry) and no-WebGL (accessible SVG map + city cards)
states are all first-class. Data is never hardcoded — with the API down you get
the retry panel, not fake content.

## Backend — apps/api

```bash
cd apps/api
composer install
cp .env.example .env
php artisan key:generate
mysql -e "CREATE DATABASE IF NOT EXISTS dreamscape CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
php artisan migrate --seed
php artisan serve                 # http://localhost:8000
```

API (v1):

| Endpoint | Purpose |
|---|---|
| `GET /api/v1/health` | service health |
| `GET /api/v1/cities` | visible cities (seeded: Feni, Dhaka, Chattogram) |
| `GET /api/v1/cities/{slug}` | single city by slug |
| `GET /api/v1/world/config` | scene config: camera, messages, intervals, attribution |
| `GET /up` | framework health probe |

Tests:

```bash
cd apps/api
php artisan test
```

Filament admin: `http://localhost:8000/admin` — local only. Credentials come from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `apps/api/.env`; the dev-admin seeder refuses to run when `APP_ENV` is not `local`. Cloud/airplane copy and camera constraints are editable in Filament (`WorldConfigResource`) without a redeploy.

## Regenerating world geometry

Sources are snapshotted (see [docs/geo-sources.md](docs/geo-sources.md) for
URLs, licenses and SHA-256 checksums), then packed deterministically:

```bash
node infrastructure/scripts/geo/build-world-data.mjs \
  --countries /path/ne_10m_admin_0_countries.geojson \
  --rivers /path/ne_10m_rivers_lake_centerlines.geojson \
  --lakes /path/ne_10m_lakes.geojson
```

## CI (GitHub Actions)

- **web** — Node 24: install → typecheck → ESLint → vitest → production build.
- **api** — matrix PHP 8.3/8.4: PHPUnit (SQLite in-memory) + a MySQL 8 job running `migrate:fresh --seed`.

## Phase status

- Phase 0: foundation — Gate A (PR #1).
- Phase 1: Bangladesh 3D world — Gate B (see [docs/PHASE-1-REPORT.md](docs/PHASE-1-REPORT.md)).
- Phase 2 next: Feni city environment, buildings/interiors, MapLibre (not started).
