# geo pipeline

`build-world-data.mjs` is implemented in Phase 1 (STEP 5) per docs/architecture/ADR-003-geo-data-pipeline.md:
download Natural Earth / geoBoundaries GeoJSON, filter to BGD, simplify with mapshaper,
pre-project with d3-geo, quantize and pack to apps/web/src/data/world/bangladesh.json.
