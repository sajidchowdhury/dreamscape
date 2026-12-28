# Phase 2 Report — the Feni city environment (Gate C)

- Status: **complete, pending Gate C review**
- Branch: `phase/2-feni-city` (from `main` after Gate B merge)
- Scope: BUILD-PLAN §14 — Feni city environment from real city data, MapLibre
  city map, prototype property chain + first-person interior walkthrough

## What shipped

### Real Feni data (never fabricated, ADR-003)

- New pipeline `infrastructure/scripts/geo/build-feni-data.mjs` + repo copies
  of the fetch/stitch tools (`fetch-feni-osm.py`, `stitch-feni-osm.py`):
  OpenStreetMap API extract for the Feni city core (bbox 91.379–91.415 E,
  22.992–23.024 N, 9 stitched tiles, ~19 MB raw XML) + the Feni Sadar Upazila
  boundary (relation 14326698, 6 chained ways → one 494-vertex closed ring).
- Sources, snapshot date and SHA-256 checksums recorded in
  [docs/geo-sources.md](docs/geo-sources.md) and embedded in
  `feni.json → meta.sources` (traceability, same contract as Phase 1).
- Packed `apps/web/src/data/world/feni.json` (818.7 KB raw, ≤ 1 MB budget):
  11,817 real building footprints, 673 road segments (real names on
  trunk/primary/secondary — e.g. the ঢাকা-চট্টগ্রাম মহাসড়ক), 104 water areas,
  5 waterways, the upazila outline. Flat coordinate packing + 1-decimal
  scene-unit quantization (3.2 m precision at 1 unit = 32 m).
- No-WebGL fallback mark `apps/web/public/world/feni.svg` (upazila outline +
  city fabric), generated from the same data.

### STEP A — City miniature (3D)

- `FeniGround`: decorative diorama plate (documented as non-geographic per
  spec §5.4) + the real fabric merged into few draw calls: roads as class-
  colored ribbons (4 groups), water areas, and buildings as ONE merged
  extrusion (~780k verts) on mid/high tiers, roofs-only merged geometry on
  the low tier.
- `FeniPois`: real POIs from `GET /api/v1/cities/{slug}/pois` placed by the
  shared city projection (`lib/projection.ts`, closed-form Mercator recorded
  in `meta.projection`) — one instanced ring + one instanced pin mesh, kind
  colors, hover/click via instanceId, single DOM card. The overlay list is
  the keyboard/screen-reader path.
- `FeniCameraRig`: GSAP intro descent + POI fly-in on the single-RAF driver
  (`playOnRenderLoop`/`advanceTimelines`), damped pointer parallax, clamped
  scroll dolly, gentle idle orbit; reduced-motion snaps.
- `PrototypeTower`: the clearly watermarked showroom object (spec §13
  temporary-asset policy) standing in for future building models —
  deliberately NOT placed on real geography (the prototype property has no
  coordinates) — with the "Walk the prototype interior" CTA.
- SceneTransition now routes to `/city/feni` (the handoff stub is real).

### STEP B — MapLibre 2D city map (ADR-004)

- `FeniMap`: MapLibre GL JS 6.23.1, OSM raster tiles with required
  attribution, the same API POIs as accessible DOM markers, selection ease-to.
  Code-split on the city route; never loads on the world landing. Production
  basemap migration is documented as a deployment blocker in ADR-004.

### STEP C — Backend Phase 2 entities (real data + labeled prototype)

- `FeniPoiSeeder`: seeds the 143 real OSM POIs for Feni from the committed
  pipeline snapshot (`database/seeders/data/feni-pois.json`); every row keeps
  `osm_type/osm_id/name_en/name_bn` provenance in `meta`.
- `Phase2PrototypeSeeder`: one clearly labeled prototype property chain
  (property → building → 7 floors → units, status `prototype`). Honesty rule:
  the prototype building has **no coordinates** — placing it on the real map
  would fabricate geography.
- API (thin controllers + services + resources, cache 5 min):
  `GET /api/v1/cities/{slug}/pois`, `GET /api/v1/cities/{slug}/properties`
  (published + prototype only, drafts hidden), `GET /api/v1/properties/{id}`
  (nests buildings → floors → units).
- Filament admin (v4 schema style): `PointOfInterestResource`,
  `PropertyResource`, `BuildingResource`, `FloorResource`, `UnitResource`
  with List/Create/Edit pages.
- Feature tests: `CityPoisApiTest`, `PropertiesApiTest`,
  `AdminResourcesTest` (all resource pages reachable for admins, guests
  redirected).
- shared-types + api-client extended (`Poi`, `PropertySummary`, …,
  `getCityPois`, `getCityProperties`, `getProperty`).

### STEP D — Prototype first-person interior

- `/city/feni/interior`: procedural interior (corridor + rooms + furniture,
  AABB clamping, WASD + pointer-lock look via drei `PointerLockControls`),
  watermarked "Prototype". Per spec §13 this is temporary geometry — the
  Blender hero-asset pipeline replaces it in a later phase (documented).

### STEP E — Tests, budgets

- vitest: 26 tests green locally (18 existing + 8 new): projection vs API
  anchors and the seeded POI snapshot, upazila ring containment, packing
  shape, checksums, feni.json ≤ 1 MB budget.
- `tsc --noEmit` ✓ · `eslint .` ✓ · `next build` ✓ (routes: `/` static,
  `/city/[slug]`, `/city/[slug]/interior`).
- Backend verified by CI (PHP 8.3/8.4 matrix + MySQL), same as Phase 0/1.

## Honest limitations (spec §12–§13)

1. **Building heights are prototype data.** OSM maps levels on only 254 of
   11,817 footprints here; everything else uses the documented default
   (1 level × 3 m). No height data was invented — the extrusion scale is
   declared in `meta.prototypeHeights`.
2. **The ground plate is decorative** (diorama base, spec §5.4) — the real
   upazila boundary is much larger (~20 km) than the extracted city core
   (~3.7 km), so a boundary-shaped plate would be mostly empty. The boundary
   ships in `feni.json → silhouette` (SVG mark + tests).
3. **The prototype tower/property is showroom content** — labeled, unplaced
   (no coordinates), per the temporary-asset policy. Real listings replace it
   when onboarded.
4. **The interior is procedural placeholder geometry** — watermarked, clearly
   not an authored model; Blender GLB pipeline + KTX2/LODs are the next
   deliverable.
5. **OSM basemap tiles** are demo-grade per the usage policy; production
   needs self-hosted/licensed vector tiles (ADR-004, deployment blocker).
6. **Bengali SDF labels** still render via DOM cards (Latin subset in 3D) —
   deferred from Phase 1, unchanged.
7. **Visual gate needs human eyes**: silhouette fidelity, POI alignment and
   frame pacing on real devices is exactly what Gate C review is for.

## Gate C checklist (BUILD-PLAN §14, extension of §10.4)

- [x] City environment built from real OSM data (roads/water/buildings/POIs), budgets met
- [x] POIs positioned from API coordinates via the shared projection (unit-tested)
- [x] City selection handoff works (world → `/city/feni` → back)
- [x] MapLibre 2D map view with the same API data + attribution
- [x] Prototype property chain seeded with provenance and clearly labeled
- [x] Prototype interior walkthrough (first-person) implemented and labeled
- [x] Loading / error / no-WebGL states for the city route
- [x] Backend endpoints + Filament admin + feature tests (CI validates)
- [ ] Human visual pass on real devices (Gate C review)
- [ ] 60 fps-ish confirmation on mid desktop hardware (Gate C review)

## Next (Phase 3 candidates)

Blender hero-asset pipeline (building/floor/unit GLBs, KTX2, LODs) · real
listing onboarding + auth-gated user flows · self-hosted vector basemap ·
S3 asset pipeline + deployment (nginx) · Feni geographic refinement
(land-use polygons, more POI classes).
