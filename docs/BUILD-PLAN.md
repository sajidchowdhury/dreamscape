# DREAMSCAPE — Step-by-Step Build Plan

**Project:** Immersive 3D Real Estate Platform · **Scope:** Phase Zero (foundation) + Phase One (Bangladesh 3D world)
**Plan version:** v1.0 · **Date:** 2026-12-27 · **First city:** Feni, Bangladesh · **Map anchors:** Feni, Dhaka, Chattogram
**Source:** MASTER ENGINEERING SPECIFICATION (client-approved) — this document converts it into an executable, gated plan. The spec's strict execution order (STEPS 1–12) is preserved in §11.

---

## 1. How to read this plan

- Every step has a concrete output and an acceptance gate. Nothing is declared complete until the gate check passes (spec rule: "Do not declare completion merely because the application compiles").
- Section §2 explains **how I (the agent) will build it with you** and what the current environment can and cannot do.
- Sections §6–§10 are the engineering detail for Phase Zero and Phase One.
- Section §11 is the strict build order you will see me follow, session by session.
- Nothing in Phase 2 (Feni city environment, buildings, interiors) is started automatically.

---

## 2. How I will build it — agent capabilities, environment, workflow

### 2.1 What I can do end-to-end

| Capability | Use in this project |
|---|---|
| Author the entire codebase | Every file: Next.js frontend, Laravel API, migrations, seeders, Filament admin, tests, docs, CI workflows |
| GitHub integration (plugin connected) | Create the `dreamscape` repository, push branches, open PRs per milestone, set up GitHub Actions CI on every push |
| Live visual verification | Run the Next.js app in this workspace; render the 3D Bangladesh world, inspect screenshots, iterate on the cinematic quality until it passes the art bar |
| Geographic data pipeline (code-first) | Download Natural Earth / geoBoundaries GeoJSON, simplify with mapshaper, pre-project to scene space, validate, pack to a small JSON asset |
| Procedural 3D assets | Phase 1 requires **no Blender**: country plate, pins, trees, clouds, birds and airplane are all generated in code (documented as designed prototypes, per spec §5) |
| Documentation & reporting | `AGENTS.md`, architecture decision records under `docs/architecture/`, `docs/PHASE-1-REPORT.md` |

### 2.2 Environment probe (this workspace, 2026-12-27)

| Tool | Status | Consequence for the plan |
|---|---|---|
| Node.js v24.23, npm 11.21 | Available | Frontend is built, run, type-checked and visually previewed here |
| Git 2.47 | Available | Full branch/commit workflow before pushing to GitHub |
| Python 3.12 | Available | Geo data processing scripts |
| PHP, Composer | Not installed here | Laravel code is authored 100% here; **execution & tests verified via GitHub Actions CI** (PHP 8.3/8.4 matrix + MySQL service container) and on your machine via the README |
| MySQL, Redis, Docker | Not installed here | Same as above; local dev uses your machine or CI |
| Blender | Not installed here | Not needed for Phase 1 (procedural assets). Phase 2 hero models require Blender — handled then, per spec §13 temporary-asset policy |

This split is honest and deliberate: **you see the 3D world running live in this workspace** (frontend), while backend correctness is proven by CI test runs you can inspect on GitHub.

### 2.3 Execution model

1. On your go signal I create the GitHub repo (I will confirm owner/name first, e.g. `your-org/dreamscape`), set branch protection on `main`, and push work as small PRs.
2. **Gate A** (after Phase 0): foundation demo — both apps boot, health endpoint works, CI green. You review before Phase 1 visuals begin.
3. **Gate B** (after Phase 1): visual QA session — you open the live preview and walk the checklist in §10.4.
4. Everything I need from you is listed in §14 (only repo name + go signal block Phase 0–1).

---

## 3. Technology stack (locked)

Verified current stable at plan time (2026-12-27). Exact minors are pinned at scaffold time and recorded in `docs/architecture/ADR-001-tech-stack.md`.

| Layer | Choice | Version note |
|---|---|---|
| Frontend framework | Next.js 16.x, App Router, TypeScript strict | 16.5.x current stable; Turbopack default |
| UI runtime | React 19.x | 19.3.x |
| 3D engine | three.js (latest stable compatible with R3F v9) | exact version pinned together with R3F |
| 3D framework | **@react-three/fiber v9 + @react-three/drei v10** | the React 19 compatible line — pinned by client spec; R3F v10 (WebGPU) deliberately not used (ADR-002) |
| Animation | GSAP 3.x | camera timelines driven on `gsap.ticker` to avoid double-RAF with R3F |
| Client state | Zustand v5 | experience state only |
| Mapping (later phases) | MapLibre GL JS 6.x + GeoJSON | city map views after Phase 1; the Phase 1 landing is R3F-first |
| Backend | **Laravel 13.x** (API + admin) | current stable, released 2026-03-17, requires PHP ≥ 8.3 |
| Admin | Filament 4.x | scaffold gate: confirm the released constraint supports `laravel/framework ^13.0`; fallback documented in ADR-001 |
| Auth | Laravel Sanctum (SPA mode) | |
| Database | MySQL 8.x | utf8mb4 |
| Cache / queues | Redis 7.x — only when needed | spec §2 |
| Storage | S3-compatible (MinIO in local dev; production bucket later) | 3D assets served from storage, not hardcoded |
| Styling | Tailwind CSS v4 | design tokens shared via `packages/design-tokens` |
| Geo tooling | mapshaper (CLI), d3-geo (build-time projection) | dev dependencies of the geo build script |
| Monorepo | npm workspaces | Turborepo intentionally deferred — spec principle 14 ("do not over-engineer Phase 1") |

---

## 4. Monorepo structure

```
dreamscape/
├── apps/
│   ├── web/                          # Next.js 16 (App Router)
│   │   ├── src/app/                  # routes (marketing shell, /world landing, /fallback)
│   │   ├── src/features/world/       # 3D feature modules (§7.1) — rendering only, no business data
│   │   ├── src/components/ui/        # design-system components (Button, Chip, Spinner, ErrorState…)
│   │   ├── src/lib/api/              # typed API access via packages/api-client
│   │   ├── src/data/world/           # generated bangladesh.json (from §6 pipeline, committed)
│   │   └── src/assets/prototype/     # clearly labeled temporary assets (§13)
│   └── api/                          # Laravel 13
│       ├── app/Models, app/Http/Controllers/Api/V1, app/Http/Resources, app/Http/Requests
│       ├── app/Services/             # business logic (controllers stay thin)
│       ├── app/Filament/Resources/   # admin (§9.3)
│       ├── database/migrations, database/seeders
│       ├── routes/api.php            # /api/v1 group
│       └── tests/Feature/            # feature tests
├── packages/
│   ├── shared-types/                 # TS types mirrored from API contract (cities, world config)
│   ├── api-client/                   # fetch wrapper: typed endpoints, error mapping, retry
│   └── design-tokens/                # colors, type scale, spacing, motion tokens
├── infrastructure/
│   ├── nginx/                        # production reverse proxy config (later)
│   ├── deployment/                   # deploy notes (later)
│   ├── scripts/geo/build-world-data.mjs   # the §6 pipeline
│   └── ci/                           # GitHub Actions workflows
├── docs/
│   ├── architecture/                 # ADR-001 tech stack, ADR-002 R3F v9, ADR-003 geo pipeline…
│   ├── geo-sources.md                # every dataset: URL, license, snapshot date (no fabricated data)
│   └── PHASE-1-REPORT.md             # final Phase 1 report (§12)
├── AGENTS.md                         # conventions for humans and AI contributors
├── README.md                         # local development instructions
└── .env.example                      # both apps documented
```

---

## 5. Ground truth — geographic data (spec §3.7: never fabricate geography)

### 5.1 Sources

| Dataset | Use | License |
|---|---|---|
| Natural Earth `ne_10m_admin_0_countries` | Bangladesh country silhouette (ISO `BGD`) | Public domain |
| Natural Earth `ne_10m_rivers_lake_centerlines` | Padma / Jamuna / Meghna / Karnaphuli centerlines | Public domain |
| Natural Earth `ne_10m_lakes` | Major water bodies | Public domain |
| geoBoundaries `BGD` ADM0/ADM1 (optional) | Cross-check boundary, division outlines | Open (CC BY 4.0 / open license) |

Every dataset used is recorded in `docs/geo-sources.md` with URL, license and snapshot date. Attribution also ships in the API (`/api/v1/world/config` → `attribution`).

### 5.2 Verified anchors (seeded into the database — the API is the source of truth)

| City | Latitude | Longitude | Division | Bengali name |
|---|---|---|---|---|
| Feni | 23.0159 | 91.3976 | Chattogram | ফেনী |
| Dhaka | 23.8103 | 90.4125 | Dhaka | ঢাকা |
| Chattogram | 22.3569 | 91.7832 | Chattogram | চট্টগ্রাম |

Standard published coordinates (GeoNames/OSM records); re-verified against the source datasets in the build script's unit test.

### 5.3 Data pipeline (`infrastructure/scripts/geo/build-world-data.mjs`)

```
Natural Earth / geoBoundaries GeoJSON
   │ 1. filter to ISO BGD        2. mapshaper: -simplify ~8% keep-shapes -clean
   │ 3. d3-geo geoMercator().fitSize(...) → pre-project to scene units
   │ 4. quantize coordinates (round to 0.01 units) + pack
   ▼
apps/web/src/data/world/bangladesh.json   (target ≤ 120 KB; rings + rivers + manifest)
```

- **Scene scale:** ≈ 1 scene unit = 5 km (country spans ≈ 475 × 670 km → fits a ~95 × 134 unit plate; exact fit via `fitSize`).
- City anchors are converted with the **same projection function** at runtime, so API lat/lng and geometry always agree — pins land exactly on the coast/land, never drift.
- A unit test asserts: anchor projection correctness, ring vertex budget, file size budget.

### 5.4 Accuracy rules (binding)

1. The country silhouette is **real data only** — never hand-drawn or invented.
2. Rivers are real Natural Earth lines; if a river is missing from the dataset it is omitted, not invented.
3. Stylized terrain displacement, tree placement and colors are explicitly artistic (miniature-landscape look) and are documented as non-geographic decoration.
4. The Feni city environment at the end of Phase 1 is a **designed prototype**, visibly labeled "Prototype", never presented as an accurate reconstruction (spec §5).

---

## 6. Phase Zero — foundation (spec §4, STEPS 1–4)

### 6.1 STEP 1–2: repo, docs, scaffold

- Create GitHub repo `dreamscape` (README, MIT or proprietary choice), protect `main`.
- Write `AGENTS.md` (folder rules, naming, commit style, "never hardcode property/geo data in frontend", test expectations) and `README.md` (prerequisites: Node 24, PHP ≥ 8.3, Composer, MySQL 8, optional Redis/MinIO; run commands for both apps).
- Scaffold `apps/web` via `create-next-app` (TS, App Router, Tailwind, ESLint) and `apps/api` via `composer create-project laravel/laravel`; wire npm workspaces; add `.env.example` for both.

### 6.2 STEP 3: backend foundation

- MySQL config; versioned API group `routes/api.php` under `/api/v1`; Sanctum SPA mode; CORS restricted to the web app origin.
- Filament 4 panel with the 4 implemented resources (§9.3) and migrations from §9.1.
- API Resources + Form Requests + thin controllers + Service classes; feature tests for every endpoint.
- Redis wired for cache/queues behind a config flag (off by default in dev).

### 6.3 STEP 4: frontend ↔ backend communication + design system

- `packages/api-client`: typed `getCities()`, `getCity(slug)`, `getWorldConfig()` with error mapping (`NetworkError`, `ApiError`).
- `packages/shared-types`: `City`, `WorldConfig`, `QualityTier` types matching the API contract exactly.
- Reusable `LoadingState`, `ErrorState`, `EmptyState` components.
- Design tokens: palette, type scale, spacing, motion durations/easings — consumed by Tailwind config.
- CI workflows: `web.yml` (install → tsc → eslint → `next build`), `api.yml` (PHP 8.3/8.4 matrix, MySQL service, `composer install`, `migrate:fresh --seed`, `php artisan test`).

### 6.4 Gate A — Phase 0 acceptance (all must pass)

- [ ] `npm run dev` (web) boots cleanly; `next build` succeeds.
- [ ] Laravel boots; `php artisan migrate:fresh --seed` works against MySQL (locally or in CI).
- [ ] `GET /api/v1/health` returns `{ "status": "ok" }`.
- [ ] Frontend fetches and renders the seeded city list from Laravel.
- [ ] GitHub Actions: both workflows green.
- [ ] Filament login works with the **local-only** seeded admin (credentials from `.env`, never committed).

---

## 7. Phase One — the Bangladesh 3D world (spec §5–§6, STEPS 5–10)

### 7.1 Scene module map (each is a separate file; no monolithic component)

| Module | Responsibility |
|---|---|
| `WorldScene` | Root `<Canvas>` composition, Suspense boundaries, quality-tier context, scene cleanup on unmount |
| `BangladeshGeometry` | Real-silhouette plate (`THREE.Shape` → `ExtrudeGeometry` with bevel), coastline glow (fat lines), rivers (tube/ribbon along real polylines), stylized terrain tint + instanced low-poly trees |
| `CityPin` | Glowing ring base + floating marker + SDF text label; hover scale/tooltip; click → store action; keyboard-accessible duplicate in the overlay |
| `CloudSystem` | 3 depth layers of instanced cloud puffs drifting on a wind vector; occasional message sprite |
| `BirdSystem` | 2 small flocks; looping wing-flap animation; occasional heading changes; a subset turns toward the camera |
| `AirplaneSystem` | One plane on a curved (`CatmullRomCurve3`) path with banking and contrail; occasional banner message |
| `Atmosphere` | Sky gradient dome, fog, sun + hemisphere light rig, soft shadows (desktop tiers only), ACES tone mapping |
| `CameraController` | State machine + parallax + scroll-zoom + GSAP cinematic transitions (§7.5) |
| `WorldNavigation` | DOM overlay: wordmark, hint chip, city list, attribution link |
| `SceneTransition` | Fade-to-white handoff stub for the future Feni environment |
| `QualityManager` | Device tier detection, DPR clamp, shadow/instance budgets, `prefers-reduced-motion` handling |

### 7.2 State architecture (rendering decoupled from business data)

- Zustand store (`useWorldStore`): `cameraState: INTRO → WORLD_VIEW → CITY_APPROACH → CITY_FOCUS`, `hoveredCitySlug`, `selectedCitySlug`, `qualityTier`, `reducedMotion`, `loadProgress`, `error`.
- **Rule:** no React `setState` inside `useFrame` — animation mutates refs; GSAP interpolates; DOM overlay subscribes with throttled selectors.
- City list, coordinates, display flags and message copy come from `/api/v1` at runtime — nothing hardcoded (spec §3.5–3.6).

### 7.3 City pins

- Design: soft pulsing ring on the ground + floating orb/lantern above it + crisp name label (SDF text).
- Idle: gentle bob (`sin(t)`), subtle glow. Hover: scale 1 → 1.15, tooltip (name + division). Click: `selectCity(slug)`.
- Positions: from API coordinates → shared projection → scene placement. Occlusion handled by elevation + render order.

### 7.4 Life systems (randomized but controlled, spec §5)

| System | Behavior |
|---|---|
| Clouds | Drift slowly, 3 depth layers, wrap-around bounds; message **"Go down and discover your dream home."** fades in on one cloud every 25–40 s (max 1 visible, fade 1.2 s) |
| Birds | Looping wing flap; direction changes at randomized intervals; a subset slerps its heading toward the camera; subtle, charming, never chaotic |
| Airplane | Curved crossing path with banking + fading contrail; message **"Hi dear, missed your country?"** every 45–70 s |
| Copy source | Both messages and their intervals are seeded in `world_configs` and served via `/api/v1/world/config` — editable in Filament without a redeploy |

### 7.5 Camera direction

- **Initial:** elevated oblique view from over the Bay of Bengal, full country framed with ~12% margin.
- **Parallax:** mouse moves camera ±0.35 strength, damped; disabled under `prefers-reduced-motion`.
- **Scroll:** gentle dolly, clamped (config: 55–150 scene units).
- **City selection:** GSAP timeline (~2.4 s, `power2.inOut`): dolly-in + slight orbit + look-at offset above the pin; ends in `CITY_FOCUS` showing the CTA ("Explore Feni — prototype" / "Back to world"). Reduced motion: short cross-fade instead of the fly.
- All GSAP work runs on `gsap.ticker` (single RAF with R3F).

### 7.6 Overlay UI & onboarding

Minimal, premium: wordmark top-left; hint chip bottom-center ("Scroll to zoom · Click a city to fly there"); right-side city list mirroring the pins (also the keyboard/AT path); attribution link bottom-right. Loading: progress from `useProgress` over a country-silhouette mark. Error: retry panel. **No-WebGL fallback:** a static SVG of Bangladesh (rendered from the same GeoJSON at build time) with city cards — same navigation, fully accessible.

### 7.7 City selection → Feni handoff (end of Phase 1)

Selecting Feni highlights it, flies the camera in, and `SceneTransition` stubs the handoff with a clearly watermarked **"Feni — prototype environment"** teaser. Full geographic Feni city data and buildings are Phase 2 (explicitly out of scope now).

---

## 8. Performance engineering (spec §10)

| Budget / technique | Target |
|---|---|
| Triangles, world scene | ≤ 60k |
| Draw calls | ≤ 80 |
| Instancing | trees, clouds, ring decals — `InstancedMesh` |
| Textures | ≤ 6, ≤ 1024 px; KTX2/Basis once real GLB models arrive (Phase 2) |
| Shadows | 1 directional (1024 map) on mid/high; off on low (blob AO instead) |
| DPR clamp | 2.0 desktop / 1.5 mobile |
| Life-system counts | clouds ≤ 180 puffs (low: 60) · birds ≤ 12 (low: 4) · airplane 1 |
| Scene loads | landing loads **only** world assets; future city/apartment models never load here |
| Loading strategy | code-split `<Canvas>` behind the marketing shell; progressive: silhouette → rivers → pins → life systems |
| First interactive | ≤ ~4 s on mid-range Android over 4G |
| Cleanup | full disposal of geometries/materials/textures on unmount |

---

## 9. Backend — database, API, admin

### 9.1 Migrations (schema created now; data only for current phase)

Standard Laravel tables (users, sessions, cache, jobs, personal_access_tokens) plus:

| Table | Purpose / key columns |
|---|---|
| `cities` | `slug` (unique), `name`, `name_bn`, `country_code`, `division`, `latitude decimal(10,7)`, `longitude decimal(10,7)`, `display_priority`, `is_visible`, `scene_config json` |
| `geographic_locations` | generic points: `city_id?`, `kind`, `name`, `lat`, `lng`, `meta json` |
| `city_assets` | `city_id`, `type`, `asset_url`, `quality_tier`, `is_active` |
| `three_d_assets` | `name`, `kind`, `url`, `size`, `checksum`, `quality_tier` |
| `world_configs` | `key`, `payload json` (messages, camera constraints, intervals, attribution) |
| `points_of_interest`, `properties`, `buildings`, `floors`, `units` | **migrations created, no seed data** — fully implemented in Phase 2 (spec §7) |

### 9.2 API (versioned `/api/v1`)

```
GET /api/v1/health            → { "status": "ok" }
GET /api/v1/cities            → City[]
GET /api/v1/cities/{slug}     → City (404 unknown slug)
GET /api/v1/world/config      → scene config + messages + attribution
```

Example `GET /api/v1/cities`:

```json
{ "data": [
  { "slug": "feni", "name": "Feni", "name_bn": "ফেনী", "division": "Chattogram",
    "coordinates": { "latitude": 23.0159, "longitude": 91.3976 },
    "display": { "priority": 10, "visible": true } },
  { "slug": "dhaka",       "name": "Dhaka",       "name_bn": "ঢাকা",
    "coordinates": { "latitude": 23.8103, "longitude": 90.4125 },
    "display": { "priority": 20, "visible": true } },
  { "slug": "chattogram",  "name": "Chattogram",  "name_bn": "চট্টগ্রাম",
    "coordinates": { "latitude": 22.3569, "longitude": 91.7832 },
    "display": { "priority": 30, "visible": true } }
] }
```

`world/config` seeds the exact spec copy: cloud message, airplane message, intervals, camera constraints, attribution. Every endpoint: Form Request validation (where applicable), API Resource shaping, Service class, Policy, feature test. No fake properties or facilities are seeded (spec §8).

### 9.3 Filament admin — fully implemented now

`CityResource` (CRUD, coordinates with map preview, visibility, priority), `GeographicLocationResource`, `ThreeDAssetResource`, `WorldConfigResource` (edit messages/intervals). The Phase 2 entities (properties/buildings/floors/units/POI) exist as migrations only; their admin modules are documented in the Phase 1 report, not shipped half-built.

### 9.4 Seeders & security

`CitySeeder` (§5.2 verified coordinates), `WorldConfigSeeder` (spec copy), `DevAdminSeeder` **gated to `APP_ENV=local`**, password from env — no credentials hardcoded or committed, ever.

---

## 10. Testing & QA matrix (spec §11)

### 10.1 Automated — frontend

`tsc --noEmit` · `eslint .` · `next build` · vitest (projection math, store transitions, api-client error mapping) · Playwright smoke (scene mounts; pin click reaches `CITY_FOCUS`; fallback page renders with WebGL disabled).

### 10.2 Automated — backend (CI, PHP 8.3/8.4 matrix)

`php artisan migrate:fresh --seed` · `php artisan test` (endpoint shapes, 404s, validation, policies, seeder assertions for the 3 cities).

### 10.3 Device matrix

Desktop Chrome/Edge/Safari/Firefox · iPhone SE class · mid-range Android (Redmi Note class) · iPad · no-WebGL browser context.

### 10.4 Manual visual gate (Gate B) — definition of done for Phase 1

- [ ] Bangladesh recognizable from real silhouette; stylized but premium
- [ ] Pins correctly positioned on Feni / Dhaka / Chattogram (cross-checked vs coordinates)
- [ ] Clouds, birds, airplane behave per §7.4; messages appear at controlled intervals
- [ ] Camera parallax, zoom clamp, cinematic city transition — no jumps
- [ ] City selection works from both pins and overlay list
- [ ] Mobile layout + quality tier reduce load correctly
- [ ] Loading, error, and no-WebGL fallback states all verified
- [ ] 60 fps-ish on desktop mid hardware; acceptable frame time on mobile mid tier

---

## 11. Strict execution order (spec §13 — followed exactly)

| Step | Content | Gate |
|---|---|---|
| 1 | Inspect environment, create GitHub repo + monorepo skeleton | repo live, CI scaffolding |
| 2 | Architecture docs (`AGENTS.md`, ADR-001/002/003, geo-sources) | docs committed |
| 3 | Initialize Next.js + Laravel | both boot locally/CI |
| 4 | Database + migrations + seeders + `/api/v1` + frontend fetch + design system | **GATE A** (§6.4) |
| 5 | Bangladesh geometry from real GeoJSON (pipeline + `BangladeshGeometry`) | silhouette renders, size budget met |
| 6 | City markers from API coordinates | 3 pins positioned correctly |
| 7 | Camera controller (parallax, zoom clamp, GSAP transitions) | smooth, no jumps |
| 8 | Clouds, birds, airplane + message system | behavior per §7.4 |
| 9 | City selection flow + `SceneTransition` stub | selection → `CITY_FOCUS` → Feni prototype teaser |
| 10 | Polish pass: lighting, typography, overlay, sound-free ambience, reduced-motion | art bar review |
| 11 | Full test suite, perf budgets, device matrix | §10 all green |
| 12 | `docs/PHASE-1-REPORT.md` + final PR | **GATE B** |

Phase 2 (Feni city environment, buildings, interiors, MapLibre integration) is **not** started automatically.

---

## 12. Deliverables checklist (spec §12 → where each lands)

| # | Deliverable | Location |
|---|---|---|
| 1–2 | Complete source code, monorepo | GitHub `dreamscape` (mirrored in workspace) |
| 3–4 | Migrations, seeders | `apps/api/database/` |
| 5 | API implementation | `apps/api` + `routes/api.php` |
| 6 | Filament admin foundation | `apps/api/app/Filament/` |
| 7–8 | 3D Bangladesh scene, city selection | `apps/web/src/features/world/` |
| 9 | Environmental animations | `CloudSystem`, `BirdSystem`, `AirplaneSystem` |
| 10 | Responsive implementation | quality tiers + mobile overlay layout |
| 11 | Documentation | `docs/`, `AGENTS.md`, ADRs |
| 12 | Installation instructions | `README.md` |
| 13 | Environment configuration example | `.env.example` (both apps) |
| 14–15 | Test results, production build results | CI runs on GitHub + `docs/PHASE-1-REPORT.md` |

---

## 13. Constraints & temporary-asset policy (honest limitations)

1. **Backend execution:** PHP/MySQL are not installed in this workspace, so Laravel runs on your machine / CI. All backend code, migrations, tests and CI config are written here and proven on GitHub Actions.
2. **Phase 1 assets are procedural by design** — no external GLB needed. If any visual needs a real authored model, I ship a clearly labeled temporary asset under `apps/web/src/assets/prototype/` with a README entry stating exactly what the Blender asset must replace (spec §13 rule).
3. **Feni prototype labeling:** any prototype Feni environment is watermarked "Prototype" and never presented as an accurate reconstruction.
4. **Nothing fake:** no invented coordinates, rivers, properties or facilities. Missing data is omitted and listed in the Phase 1 report.
5. What I need from you: (a) repo owner/name + go signal, (b) later — S3 credentials, domain, deployment target, Blender-source hero assets for Phase 2.

---

## 14. What comes after Phase 1 (explicitly out of scope now)

Feni city environment from real city data · building/floor/unit models (Blender pipeline, KTX2, LODs) · first-person interior walking mode · MapLibre GL JS city maps · property listings, search, auth-gated user flows · S3 asset pipeline in production · deployment (nginx, CI/CD to host).

---

## Appendix A — Reference data snapshot

- Bangladesh approx. extent: 20.58°–26.63° N, 88.01°–92.67° E (≈ 475 × 670 km) — recomputed exactly from the admin-0 polygon by the build script.
- Projection: Web Mercator fitted to the country bbox at build time; scene scale ≈ 1 unit = 5 km.
- City coordinates: see §5.2. Rivers: Natural Earth centerlines. Attribution: Natural Earth (public domain), geoBoundaries (open license).

## Appendix B — `.env.example` sketch

```
# apps/web
NEXT_PUBLIC_API_URL=http://localhost:8000

# apps/api
APP_ENV=local
DB_CONNECTION=mysql
DB_DATABASE=dreamscape
REDIS_CLIENT=phpredis        # optional, flag-gated
FILESYSTEM_DISK=s3
AWS_ACCESS_KEY_ID=           # local MinIO creds — never commit real keys
ADMIN_EMAIL=admin@example.test
ADMIN_PASSWORD=              # local-only seeder input
```

## Appendix C — Risk register

| Risk | Mitigation |
|---|---|
| three.js / R3F v9 / drei version drift | Pin exact trio in one commit; ADR-002 records the decision |
| GSAP double-RAF with R3F | All GSAP timelines on `gsap.ticker` |
| GeoJSON too large for mobile | mapshaper simplify + quantize + size-budget unit test (≤ 120 KB) |
| Mobile GPU limits | Quality tiers from day one (§8); shadows off on low |
| Bengali label rendering | Subset Noto Sans Bengali; SDF text via drei; system-font fallback |
| Filament ↔ Laravel 13 compatibility | Scaffold-time gate (§3); fallback documented in ADR-001 |
| Sanctum SPA cookie auth quirks | Configured in Phase 0 with a passing feature test before Phase 1 UI |
| Over-engineering Phase 1 | No Turborepo, no experimental packages, stubs only where the spec allows |
