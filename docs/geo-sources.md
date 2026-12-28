# Geographic data sources

Rule: every dataset used by Dreamscape is listed here with provenance. Nothing geographic is fabricated. If data is missing, we omit it and note the gap below.

| Dataset | Used for | Source | License | Snapshot (2026-12-28) | SHA-256 | Used in |
|---|---|---|---|---|---|---|
| Natural Earth 10m admin-0 countries | Bangladesh silhouette (ISO `BGD`) | [nvkelso/natural-earth-vector @ master](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_admin_0_countries.geojson) | Public domain | 2026-12-28 | `239eec57ac17f100a11e2536cffc56752c318b50ae765b0918ff7aab4ce8f255` | Phase 1 world |
| Natural Earth 10m rivers + lake centerlines | Padma, Jamuna, Meghna, Karnaphuli centerlines | [nvkelso/natural-earth-vector @ master](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_rivers_lake_centerlines.geojson) | Public domain | 2026-12-28 | `bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a` | Phase 1 world |
| Natural Earth 10m lakes + reservoirs | major water bodies | [nvkelso/natural-earth-vector @ master](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_lakes.geojson) | Public domain | 2026-12-28 | `2d036f53dedec578001c5c30c2959ee7d4eebc1306900fa4367c49929ec8f2d9` | Phase 1 world |
| geoBoundaries BGD ADM0 | boundary cross-check (planned, not yet run — see gaps) | https://www.geoboundaries.org | Open (CC BY 4.0) | — | — | Phase 1 (cross-check) |

The pipeline (`infrastructure/scripts/geo/build-world-data.mjs`) embeds the same
checksums in `apps/web/src/data/world/bangladesh.json` → `meta.sources`, so the
committed geometry is always traceable to its snapshot.

Regeneration (sources are snapshotted, not live-fetched at build time):

```bash
node infrastructure/scripts/geo/build-world-data.mjs \
  --countries /path/ne_10m_admin_0_countries.geojson \
  --rivers /path/ne_10m_rivers_lake_centerlines.geojson \
  --lakes /path/ne_10m_lakes.geojson
```

## City anchors (verified, seeded via API)

| City | Lat | Lng | Note |
|---|---|---|---|
| Feni | 23.0159 | 91.3976 | District HQ, Chattogram Division |
| Dhaka | 23.8103 | 90.4125 | Capital |
| Chattogram | 22.3569 | 91.7832 | Port city |

Source: standard published GeoNames/OSM records; re-verified during the STEP 5
pipeline run — the projection unit test asserts every anchor lands inside the
projected silhouette (`projection.test.ts`).

## Pipeline results (2026-12-28 run)

- Silhouette: 4 polygons, 190 vertices after `-simplify 8% keep-shapes`
- Rivers: 29 polylines clipped to a 0.6° padded country bbox
- Lakes: 2 polygons
- Projected extent: 100.0 × 132.1 scene units (1 unit = 5 km → ≈ 500 × 660 km)
- `bangladesh.json`: 9.4 KB (budget ≤ 120 KB) · `bangladesh.svg`: 8.1 KB

## Known gaps

- geoBoundaries cross-check is planned but not yet run — Natural Earth is the
  single geometry source for Phase 1.
- Bengal label font: the 3D SDF labels use a Latin subset of Noto Sans (OFL);
  Bengali names render in the DOM overlay/hover cards. Bengali SDF subsetting
  is deferred to Phase 2 (risk register, spec §13).
