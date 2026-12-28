# ADR-004 — MapLibre GL JS 6 for the city 2D view, OSM raster tiles for the prototype

- Status: accepted (Phase 2, Gate C)
- Date: 2026-12-28
- Deciders: build agent (client spec §2 names MapLibre GL JS 6.x + GeoJSON for city maps)

## Context

Phase 2 adds the Feni city environment with a 2D map view alongside the 3D
miniature (BUILD-PLAN §14: "MapLibre GL JS city maps"). MapLibre needs a tile
source. The options considered:

1. **OSM raster tiles** (`tile.openstreetmap.org`) — free, no key, but the
   [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/)
   forbids heavy or production traffic and requires bulk alternatives.
2. Self-hosted vector tiles (protomaps/OpenMapTiles from the OSM extract) —
   production-grade, but needs a tile generation pipeline, storage and hosting
   (S3 + renderer), which Phase 2 does not have yet.
3. Commercial basemap providers (MapTiler/Stadia/CARTO) — need API keys the
   client has not provided yet.

## Decision

- Use **MapLibre GL JS 6.x** (exact version pinned in `apps/web/package.json`)
  for the `/city/[slug]` 2D view.
- For the Gate C prototype, load **OSM raster tiles** with the required
  visible attribution ("© OpenStreetMap contributors"), per the usage policy:
  the prototype is a light-traffic demo, one city, small zoom range.
- The tile source is isolated in `FeniMap.tsx` style JSON; switching to
  self-hosted vector tiles later is a style swap, not a component rewrite.

## Consequences

- Before any public deployment with real traffic, the basemap must move to a
  self-hosted or licensed vector source (tracked as a deployment-blocker note
  in the Phase 2 report and BUILD-PLAN §14 "S3 asset pipeline / deployment").
- `maplibre-gl` ships its own CSS (`maplibre-gl/dist/maplibre-gl.css`) which
  the component imports; the bundle is code-split on the city route only and
  never loads on the world landing.
