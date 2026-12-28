# Geographic data sources

Rule: every dataset used by Dreamscape is listed here with provenance. Nothing geographic is fabricated. If data is missing, we omit it and note the gap below.

| Dataset | Used for | Source | License | Snapshot | Used in |
|---|---|---|---|---|---|
| Natural Earth 10m admin-0 countries | Bangladesh silhouette (ISO `BGD`) | https://www.naturalearthdata.com/downloads/ | Public domain | recorded at STEP 5 download | Phase 1 world |
| Natural Earth 10m rivers + lake centerlines | Padma, Jamuna, Meghna, Karnaphuli centerlines | https://www.naturalearthdata.com/downloads/ | Public domain | recorded at STEP 5 download | Phase 1 world |
| Natural Earth 10m lakes | major water bodies | https://www.naturalearthdata.com/downloads/ | Public domain | recorded at STEP 5 download | Phase 1 world |
| geoBoundaries BGD ADM0/ADM1 | boundary cross-check, division outlines | https://www.geoboundaries.org | Open (CC BY 4.0 / open license) | recorded at STEP 5 download | Phase 1 world |

## City anchors (verified, seeded via API)

| City | Lat | Lng | Note |
|---|---|---|---|
| Feni | 23.0159 | 91.3976 | District HQ, Chattogram Division |
| Dhaka | 23.8103 | 90.4125 | Capital |
| Chattogram | 22.3569 | 91.7832 | Port city |

Source: standard published GeoNames/OSM records; re-verified during the STEP 5 pipeline run.

## Known gaps

- (none yet — update as the pipeline lands)
