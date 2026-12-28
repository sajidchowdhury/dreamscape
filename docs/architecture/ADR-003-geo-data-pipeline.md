# ADR-003 — Geographic data pipeline

- Status: Accepted (2026-12-27)

## Decision

All geographic geometry (country silhouette, rivers, lakes) enters the app exclusively through the build-time pipeline `infrastructure/scripts/geo/build-world-data.mjs`:

1. Source GeoJSON (Natural Earth 10m admin-0 countries / rivers / lakes; geoBoundaries ADM0 as cross-check).
2. Filter to Bangladesh (ISO A3 `BGD`).
3. Simplify with mapshaper (`-simplify 8% keep-shapes -clean`).
4. Project with d3-geo (`geoMercator().fitSize`) into scene units at build time.
5. Quantize + pack to `apps/web/src/data/world/bangladesh.json` (budget <= 120 KB).

## Rules

- Runtime never fetches or invents geometry; the committed JSON is the only geometry source.
- City anchors come from the API (verified coordinates) and are placed using the same projection math — pins and geometry always agree.
- Every dataset is recorded in docs/geo-sources.md with URL, license and snapshot date.
- Artistic terrain, tint and tree placement are decorative and documented as non-geographic.

## Consequences

- A unit test guards anchor projection and the size budget (Phase 1, STEP 5).
- Regeneration is deterministic; source datasets are snapshotted, not live-fetched at build time.
