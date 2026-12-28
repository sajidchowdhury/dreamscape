# DREAMSCAPE

An immersive 3D real estate discovery platform — a cinematic, interactive 3D world for exploring property, starting with **Feni, Bangladesh** (map anchors: Feni · Dhaka · Chattogram).

| | |
|---|---|
| Frontend | Next.js 16 · React 19 · TypeScript (strict) · Tailwind CSS v4 |
| 3D (Phase 1) | three.js · React Three Fiber v9 · drei v10 · GSAP · Zustand |
| Backend | Laravel 13 · MySQL 8 · Sanctum · Filament 4 |
| Geo data | Natural Earth / geoBoundaries → build pipeline → scene geometry (nothing fabricated) |
| Build plan | [docs/BUILD-PLAN.md](docs/BUILD-PLAN.md) |

## Repository layout

```
dreamscape/
├── apps/
│   ├── web/            # Next.js 16 (App Router) — marketing shell now, 3D world in Phase 1
│   └── api/            # Laravel 13 — versioned /api/v1 + Filament admin
├── packages/
│   ├── shared-types/   # TS types mirroring the API contract
│   ├── api-client/     # the only place the frontend talks HTTP
│   └── design-tokens/  # single source of truth for colors + motion
├── infrastructure/
│   ├── scripts/geo/    # geo pipeline (Phase 1, STEP 5)
│   ├── nginx/          # deployment-time config (later)
│   └── deployment/     # (later)
├── docs/               # BUILD-PLAN, ADRs, geo-sources, PHASE-1-REPORT (STEP 12)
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

The home page performs a live contract check against `GET /api/v1/cities` and demonstrates the reusable Loading / Error / Empty states.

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

Filament admin: `http://localhost:8000/admin` — local only. Credentials come from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `apps/api/.env`; the dev-admin seeder refuses to run when `APP_ENV` is not `local`.

## CI (GitHub Actions)

- **web** — Node 24: install → typecheck → ESLint → production build.
- **api** — matrix PHP 8.3/8.4: PHPUnit (SQLite in-memory) + a MySQL 8 job running `migrate:fresh --seed`.

## Phase status

- Phase 0 (this): foundation — Gate A.
- Phase 1 next: Bangladesh 3D world (see docs/BUILD-PLAN.md §7 and §11 for the strict step order).
