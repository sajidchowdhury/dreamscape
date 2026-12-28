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
├── docker-compose.yml  # local Docker test stack (web + api + mysql) — see DOCKER.md
├── apps/
│   ├── web/            # Next.js 16 (App Router) — world (Phase 1) + Feni city (Phase 2)
│   └── api/            # Laravel 13 — versioned /api/v1 + Filament admin
├── packages/
│   ├── shared-types/   # TS types mirroring the API contract
│   ├── api-client/     # the only place the frontend talks HTTP
│   └── design-tokens/  # single source of truth for colors + motion
├── infrastructure/
│   ├── scripts/geo/    # Natural Earth -> scene-unit world data pipeline (ADR-003)
│   ├── nginx/          # deployment-time config (later)
│   └── deployment/     # (later)
├── docs/               # BUILD-PLAN, ADRs, geo-sources, PHASE-1/2 reports
└── .github/workflows/  # CI: web + api
```

## Prerequisites

- Node.js >= 24, npm >= 11
- PHP >= 8.3, Composer >= 2
- MySQL 8 for local API development (automated tests use SQLite in-memory)
- Optional: Redis 7 (cache/queues) — off by default

## Docker — one-command local test

Got Docker? Skip the prerequisites entirely:

```bash
docker compose up --build     # web :3000 · api :8000 · admin :8000/admin · mysql :3306
```

Full guide — [DOCKER.md](DOCKER.md).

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

Filament admin: `http://localhost:8000/admin` — local only. Credentials come from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `apps/api/.env`; the dev-admin seeder refuses to run when `APP_ENV` is not `local`. The Phase 2 content resources (points of interest, properties, buildings, floors, units) are manageable there; world config is served by `GET /api/v1/world/config` and edited via seeders for now.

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
- Phase 2: Feni city environment — Gate C (PR #4, see [docs/PHASE-2-REPORT.md](docs/PHASE-2-REPORT.md)).
- Next (BUILD-PLAN §14): real building/interior models, listings/search/auth, S3 asset pipeline, deployment.

## Phase 2 — Feni city environment (`/city/feni`)

Real OpenStreetMap city fabric (11.8k building footprints, roads, water) with
real POIs served from the API. The ground plate is a documented decorative
diorama base; the prototype tower/interior are clearly watermarked (spec §13).

| Route | What it is |
|---|---|
| `/city/feni` | city miniature (3D) + MapLibre 2D map toggle + POI overlay |
| `/city/feni/interior` | first-person prototype interior walkthrough (WASD + mouse) |

Controls: pointer parallax, scroll to zoom, click a POI marker or the overlay
list to fly there. Reduced-motion snaps instead of flying.

### API additions (`/api/v1`)

```
GET /api/v1/cities/{slug}/pois         # real OSM POIs (provenance in meta)
GET /api/v1/cities/{slug}/properties   # published + labeled prototype listings
GET /api/v1/properties/{id}            # buildings -> floors -> units
```

New Filament admin resources: Points of interest, Properties, Buildings,
Floors, Units. Seeders: `FeniPoiSeeder` (real OSM snapshot), 
`Phase2PrototypeSeeder` (labeled prototype content, no invented coordinates).

### Regenerating the city data

```bash
python3 infrastructure/scripts/geo/fetch-feni-osm.py        # OSM tiles -> /tmp/feni-osm/raw
curl -s "https://api.openstreetmap.org/api/0.6/relation/14326698/full" -o /tmp/feni-upazila-boundary.xml
python3 infrastructure/scripts/geo/stitch-feni-osm.py       # -> /tmp/feni-osm/feni-layers.geojson
node infrastructure/scripts/geo/build-feni-data.mjs --layers /tmp/feni-osm/feni-layers.geojson
```

See docs/geo-sources.md (provenance + checksums), docs/PHASE-2-REPORT.md
(Gate C report) and docs/architecture/ADR-004-maplibre-city-map.md (basemap
policy).
