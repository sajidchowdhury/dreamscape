# Geographic data sources

Rule: every dataset used by Dreamscape is listed here with provenance. Nothing geographic is fabricated. If data is missing, we omit it and note the gap below.

| Dataset | Used for | Source | License | Snapshot (2026-12-28) | SHA-256 | Used in |
|---|---|---|---|---|---|---|
| Natural Earth 10m admin-0 countries | Bangladesh silhouette (ISO `BGD`) | [nvkelso/natural-earth-vector @ master](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_admin_0_countries.geojson) | Public domain | 2026-12-28 | `239eec57ac17f100a11e2536cffc56752c318b50ae765b0918ff7aab4ce8f255` | Phase 1 world |
| Natural Earth 10m rivers + lake centerlines | Padma, Jamuna, Meghna, Karnaphuli centerlines | [nvkelso/natural-earth-vector @ master](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_rivers_lake_centerlines.geojson) | Public domain | 2026-12-28 | `bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a` | Phase 1 world |
| Natural Earth 10m lakes + reservoirs | major water bodies | [nvkelso/natural-earth-vector @ master](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_lakes.geojson) | Public domain | 2026-12-28 | `2d036f53dedec578001c5c30c2959ee7d4eebc1306900fa4367c49929ec8f2d9` | Phase 1 world |
| geoBoundaries BGD ADM0 | boundary cross-check (planned, not yet run — see gaps) | https://www.geoboundaries.org | Open (CC BY 4.0) | — | — | Phase 1 (cross-check) |
| OpenStreetMap Feni city core (stitched API extract) | city fabric: roads, waterways, water areas, building footprints, POIs | [OSM API map call](https://api.openstreetmap.org/api/0.6/map?bbox=91.3790,22.9920,91.4150,23.0240) (9 tiles, stitched) | ODbL 1.0 © OpenStreetMap contributors | 2026-12-28 | layers `a8abef4bcd80d1e680d10806296a6d1374565197fd8b5cd34a9a5a3622cdd479` | Phase 2 city environment |
| OpenStreetMap Feni Sadar Upazila boundary (relation 14326698) | upazila outline (SVG mark + tests; the scene plate is decorative) | [OSM relation 14326698](https://www.openstreetmap.org/relation/14326698) `/full` | ODbL 1.0 © OpenStreetMap contributors | 2026-12-28 | boundary xml `38497a4e0893ed57a37d4c480116bc5c73096f209028f0409eb98e0fdabedaad` | Phase 2 city environment |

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

## Phase 2 pipeline results (2026-12-28 run)

- City core frame: 91.379–91.415 E, 22.992–23.024 N (~3.9 × 3.5 km around the
  OSM city node 1599654460), 9 stitched API tiles (~19 MB raw XML)
- Roads: 673 segments kept inside the frame (real class + names on trunk/primary/secondary,
  e.g. the ঢাকা-চট্টগ্রাম মহাসড়ক trunk), long lines clipped to the frame
- Water: 104 pond/dighi polygons + 5 clipped waterway lines
- Buildings: 11,817 real footprints (levels mapped on 254; heights otherwise a
  documented prototype default — no OSM height data exists here)
- POIs: 145 extracted, 143 inside the frame (2 edge points omitted) →
  `apps/api/database/seeders/data/feni-pois.json` (every POI carries osm type/id)
- `feni.json`: 818.7 KB raw (budget ≤ 1 MB; brotli transfer ≈ 200 KB) ·
  `feni.svg`: 42.9 KB
- Scene scale: 1 unit = 32 m; the upazila boundary (relation 14326698, 494-vertex
  chained ring) ships in `silhouette` for the SVG mark and tests — the rendered
  ground plate is a documented decorative diorama base.

## OSM notes

- The upazila relation stores its outer ring as 6 chained ways; the stitcher
  (`infrastructure/scripts/geo/stitch-feni-osm.py`) assembles them into one
  closed loop by endpoint chaining (naive per-way "rings" are degenerate slivers).
- No separate Feni Paurashava (municipality) polygon exists in OSM; the
  upazila ring encloses the city area.
- The extraction bbox is rectangular while the boundary is not — the 2 POIs
  outside the declared frame are omitted from the seeder snapshot.

## Known gaps

- geoBoundaries cross-check is planned but not yet run — Natural Earth is the
  single geometry source for Phase 1.
- Bengal label font: the 3D SDF labels use a Latin subset of Noto Sans (OFL);
  Bengali names render in the DOM overlay/hover cards. Bengali SDF subsetting
  is deferred to Phase 2 (risk register, spec §13).
