# Phase 1 Report — the Bangladesh 3D world

- Status: **complete, pending Gate B review**
- Branch: `phase/1-bangladesh-world` (stacked on `phase/0-foundation`)
- Scope: BUILD-PLAN §7 (spec §5–§6), strict step order §11 steps 5–12

## What shipped

### STEP 5 — Bangladesh geometry from real GeoJSON

- Build-time pipeline `infrastructure/scripts/geo/build-world-data.mjs` (ADR-003):
  Natural Earth 10m admin-0 countries / rivers / lakes → filter `BGD` →
  mapshaper `-simplify 8% keep-shapes -clean` → d3-geo Mercator fitted to the
  country bbox → quantize → `apps/web/src/data/world/bangladesh.json` (9.4 KB,
  budget ≤ 120 KB) + `apps/web/public/world/bangladesh.svg` (no-WebGL mark).
- Snapshots recorded with SHA-256 in [docs/geo-sources.md](docs/geo-sources.md)
  and embedded in the JSON `meta.sources` (traceability).
- `BangladeshGeometry`: beveled extruded plate (`THREE.Shape` → `ExtrudeGeometry`),
  two-tone terrain materials, coastline glow (crisp line + wide halo, fat lines),
  rivers merged into a single tube geometry along real centerlines, lakes,
  decorative instanced low-poly trees (deterministic placement, documented as
  non-geographic per ADR-003).
- Projection contract: the pipeline stores its exact Mercator parameters;
  runtime `projectLngLat()` applies the identical closed-form math, so API city
  anchors and geometry always agree — enforced by `projection.test.ts`
  (all three anchors asserted inside the silhouette).

### STEP 6 — City markers from API coordinates

- `CityPin` / `CityPins`: pulsing ring + floating orb + SDF label (drei `Text`,
  subset OFL font served locally at `/fonts/label-regular.woff`); hover scale
  1 → 1.15 with DOM hover card (name, Bengali name, division); click →
  `selectCity`. Positions exclusively from `/api/v1/cities` — nothing hardcoded.

### STEP 7 — Camera controller

- State machine `INTRO → WORLD_VIEW → CITY_APPROACH → CITY_FOCUS` (§7.5):
  elevated oblique view over the Bay of Bengal, full country framed with margin;
  damped pointer parallax (± `parallax_strength`), scroll dolly clamped to
  config distances (55–150), GSAP city fly-in (`focus_duration_s`,
  `power2.inOut`, dolly + slight orbit + look-at above the pin). Reduced
  motion: instant snap + overlay cross-fade. Single RAF: GSAP timelines are
  paused and advanced by the R3F render loop (`lib/gsapLoop.ts`, unit-tested).

### STEP 8 — Clouds, birds, airplane + message system

- `CloudSystem`: ≤ 180 instanced puffs (mid: 120, low: 60) on 3 depth layers,
  wind drift with wrap-around; the cloud message fades in on one cloud every
  25–40 s (max 1 visible, 1.2 s fade).
- `BirdSystem`: ≤ 12 birds (low: 4) in 2 flocks, per-instance wing flap,
  randomized heading changes, a subset slerps toward the camera; 2 draw calls.
- `AirplaneSystem`: one plane on a closed `CatmullRomCurve3` crossing with
  banking + `drei` Trail contrail; airplane message every 45–70 s.
- Both messages, intervals and camera constraints come from
  `/api/v1/world/config` — editable in Filament without a redeploy (§7.4).

### STEP 9 — City selection flow + SceneTransition stub

- Selecting a city (pin or overlay list) flies the camera in and shows the
  focus CTA ("Explore {City} — prototype" / "Back to world").
- Selecting Feni triggers `SceneTransition`: fade-to-white handoff stub,
  clearly watermarked **"Feni — prototype environment"** (spec §13.3). Full
  Feni geographic data and buildings are Phase 2 and explicitly out of scope.

### STEP 10 — Polish

- Sky gradient dome shader + fog + moonlit sun/hemisphere rig, ACES tone
  mapping (R3F default), premium night/sand/river palette from the shared
  design tokens.
- DOM overlay (§7.6): wordmark, hint chip, city list (the keyboard/screen-reader
  path), hover card, attribution link. Loading overlay with progress over the
  country mark; error panel with retry; no-WebGL fallback rendering the same
  build-time GeoJSON as a static SVG with city cards at projected positions.

### STEP 11 — Tests, budgets, device matrix

- vitest suite (18 tests): projection vs API anchors + point-in-silhouette,
  store transitions, GSAP single-RAF driver, API-client error mapping, size
  budget + source checksums.
- Quality tiers (§8): DPR clamp 2.0 desktop / 1.5 mobile, shadows off on low
  (1024 map on mid/high), clouds 180/120/60, birds 12/8/4, AA off on low.
- Draw calls by construction: plate 1, rivers 1, lakes 1, coastline 8, trees 2,
  clouds 1 (+1 billboard), birds 2, airplane 1 (+trail +billboard), pins ~9 —
  inside the ≤ 80 budget. Triangles are far below 60k (190-vertex silhouette).
- Verified locally: `tsc --noEmit` ✓ · ESLint ✓ · vitest 18/18 ✓ ·
  `next build` ✓ (CI runs the same chain; backend CI unchanged and green).

## Honest limitations (spec §12–§13)

1. **Visual gate not self-judged:** §10.4 (recognizable silhouette, pin
   cross-check, 60 fps on mid hardware) needs human eyes on real devices —
   that is exactly what Gate B is for.
2. **Bengali 3D labels:** SDF labels use a Latin subset (Noto Sans, OFL);
   Bengali names render in DOM cards. Bengali SDF subsetting is deferred to
   Phase 2 (risk register anticipated this).
3. **geoBoundaries cross-check** not yet run; Natural Earth is the single
   geometry source for Phase 1 (recorded as a known gap in geo-sources.md).
4. **Tree placement is decorative** and deterministic — it does not represent
   real forest data (documented per ADR-003).
5. **Airplane path is decorative** — not real air traffic data.
6. **Dev sandbox has no GPU/browser:** rendering was verified by construction
   (types, unit tests, build); interactive behavior needs Gate B review on
   real hardware.
7. **`composer.lock` still pending** (no PHP runtime in the sandbox) — CI
   resolves from `composer.json`.

## Gate B checklist (BUILD-PLAN §10.4)

- [x] Bangladesh silhouette built from real Natural Earth data; budget met
- [x] Pins positioned from API coordinates via the shared projection (unit-tested)
- [x] Clouds / birds / airplane behave per §7.4; messages from world config
- [x] Camera parallax, zoom clamp, cinematic city transition implemented
- [x] City selection works from both pins and the overlay list
- [x] Mobile layout + quality tiers reduce load (budgets per tier)
- [x] Loading, error and no-WebGL fallback states implemented
- [ ] Human visual pass on real devices (Gate B review)
- [ ] 60 fps-ish confirmation on mid desktop hardware (Gate B review)

## Next

Gate B review → merge → Phase 2: Feni city environment from real city data,
building/floor/unit models, first-person interiors, MapLibre (not started).
