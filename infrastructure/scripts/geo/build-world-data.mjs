#!/usr/bin/env node
/**
 * Dreamscape world-data pipeline (ADR-003).
 *
 * Source GeoJSON (Natural Earth 10m, public domain) -> filter Bangladesh ->
 * mapshaper simplify -> d3-geo Mercator projection into scene units
 * (1 unit = 5 km) -> quantize -> pack to:
 *
 *   apps/web/src/data/world/bangladesh.json  (scene geometry, budget <= 120 KB)
 *   apps/web/public/world/bangladesh.svg     (no-WebGL fallback mark)
 *
 * Runtime never fetches or invents geometry; the committed JSON is the only
 * geometry source. City anchors come from the API and are projected with the
 * exact mercator parameters stored in `meta.projection` — pins and geometry
 * always agree. Regeneration is deterministic given the same source snapshots.
 *
 * Usage:
 *   node infrastructure/scripts/geo/build-world-data.mjs \
 *     --countries /path/ne_10m_admin_0_countries.geojson \
 *     --rivers   /path/ne_10m_rivers_lake_centerlines.geojson \
 *     --lakes    /path/ne_10m_lakes.geojson \
 *     [--out-dir apps/web/src/data/world]
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import mapshaper from 'mapshaper';
import { geoMercator } from 'd3-geo';

const SIZE_BUDGET_BYTES = 120 * 1024;
const UNITS_PER_KM = 0.2; // scene scale: 1 unit = 5 km
const FIT_BOX = [100, 140]; // projected country fits inside this box (aspect preserved)
const BBOX_PAD_DEG = 0.6; // river/lake clip padding around the country bbox
const QUANTIZE_DECIMALS = 2;
const RIVER_SIMPLIFY = '8%';
const LAKE_SIMPLIFY = '8%';

// Natural Earth v5.1.2 (master @ 2026-12-28) snapshot checksums — see docs/geo-sources.md.
const SOURCES = [
  {
    id: 'ne-10m-admin-0-countries',
    name: 'Natural Earth 10m Admin 0 – Countries',
    url: 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson',
    license: 'Public domain (Natural Earth)',
    sha256: '239eec57ac17f100a11e2536cffc56752c318b50ae765b0918ff7aab4ce8f255',
  },
  {
    id: 'ne-10m-rivers-lake-centerlines',
    name: 'Natural Earth 10m Rivers + Lake Centerlines',
    url: 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_rivers_lake_centerlines.geojson',
    license: 'Public domain (Natural Earth)',
    sha256: 'bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a',
  },
  {
    id: 'ne-10m-lakes',
    name: 'Natural Earth 10m Lakes + Reservoirs',
    url: 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_lakes.geojson',
    license: 'Public domain (Natural Earth)',
    sha256: '2d036f53dedec578001c5c30c2959ee7d4eebc1306900fa4367c49929ec8f2d9',
  },
];

function parseArgs(argv) {
  const args = { outDir: 'apps/web/src/data/world' };
  for (let i = 2; i < argv.length; i += 2) {
    const key = argv[i]?.replace(/^--/, '');
    args[key] = argv[i + 1];
  }
  for (const required of ['countries', 'rivers', 'lakes']) {
    if (!args[required]) {
      console.error(`Missing --${required} <path-to-geojson>`);
      process.exit(1);
    }
  }
  return args;
}

function loadGeoJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function q(n) {
  const factor = 10 ** QUANTIZE_DECIMALS;
  return Math.round(n * factor) / factor;
}

async function simplifyGeoJson(fc, percentage) {
  const output = await mapshaper.applyCommands(
    `-i input.json -simplify ${percentage} keep-shapes -clean -o output.json format=geojson precision=0.000001`,
    { 'input.json': fc },
  );
  return JSON.parse(output['output.json']);
}

function signedArea(ring) {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    area += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return area / 2;
}

/**
 * d3-geo spherical winding (the opposite of RFC 7946): for polygons smaller
 * than a hemisphere the exterior ring must be CLOCKWISE in planar lon/lat and
 * holes counterclockwise. d3's fitSize treats a wrong-wound ring as its
 * spherical complement (the whole globe), which silently breaks the fit.
 * (THREE.Shape normalizes winding itself at runtime, so this only matters here.)
 */
function normalizeFeatureRings(fc) {
  for (const feature of fc.features) {
    if (feature.geometry.type === 'Polygon' || feature.geometry.type === 'MultiPolygon') {
      const polygons =
        feature.geometry.type === 'Polygon'
          ? [feature.geometry.coordinates]
          : feature.geometry.coordinates;
      const fixed = polygons.map((poly) =>
        poly.map((ring, index) => {
          const wantNegative = index === 0; // exterior CW, holes CCW
          return (signedArea(ring) < 0) === wantNegative ? ring : [...ring].reverse();
        }),
      );
      feature.geometry = {
        ...feature.geometry,
        coordinates: feature.geometry.type === 'Polygon' ? fixed[0] : fixed,
      };
    }
  }
  return fc;
}

function collectRings(geometry) {
  if (geometry.type === 'Polygon') return [geometry.coordinates];
  if (geometry.type === 'MultiPolygon') return geometry.coordinates;
  return [];
}

function collectLines(geometry) {
  if (geometry.type === 'LineString') return [geometry.coordinates];
  if (geometry.type === 'MultiLineString') return geometry.coordinates;
  return [];
}

function geoBoundsOf(features) {
  const bounds = { minLng: 180, maxLng: -180, minLat: 90, maxLat: -90 };
  const walk = (coords) => {
    if (typeof coords[0] === 'number') {
      const [lng, lat] = coords;
      bounds.minLng = Math.min(bounds.minLng, lng);
      bounds.maxLng = Math.max(bounds.maxLng, lng);
      bounds.minLat = Math.min(bounds.minLat, lat);
      bounds.maxLat = Math.max(bounds.maxLat, lat);
      return;
    }
    for (const child of coords) walk(child);
  };
  for (const f of features) walk(f.geometry.coordinates);
  return bounds;
}

function intersectsBBox(feature, bbox) {
  const walk = (coords) => {
    if (typeof coords[0] === 'number') {
      const [lng, lat] = coords;
      return lng >= bbox.minLng && lng <= bbox.maxLng && lat >= bbox.minLat && lat <= bbox.maxLat;
    }
    return coords.some(walk);
  };
  return walk(feature.geometry.coordinates);
}

async function main() {
  const args = parseArgs(process.argv);

  // -- 1. Countries: filter Bangladesh -------------------------------------
  const countries = loadGeoJson(args.countries);
  const bdFeatures = countries.features.filter((f) => {
    const p = f.properties ?? {};
    return p.ISO_A3 === 'BGD' || p.ADM0_A3 === 'BGD' || p.ISO_A3_EH === 'BGD';
  });
  if (bdFeatures.length === 0) throw new Error('No Bangladesh feature found in admin-0 countries source');
  console.log(`Bangladesh features: ${bdFeatures.length}`);

  const bdSimplified = normalizeFeatureRings(
    await simplifyGeoJson({ type: 'FeatureCollection', features: bdFeatures }, '8%'),
  );
  const bdPolygons = bdSimplified.features.flatMap((f) => collectRings(f.geometry));
  const ringCount = bdPolygons.length;
  const vertexCount = bdPolygons.reduce((sum, poly) => sum + poly.reduce((s, ring) => s + ring.length, 0), 0);
  console.log(`Simplified silhouette: ${ringCount} polygons, ${vertexCount} vertices`);

  const geoBounds = geoBoundsOf(bdSimplified.features);
  console.log(
    `Country extent (deg): ${geoBounds.minLng.toFixed(2)}–${geoBounds.maxLng.toFixed(2)} E, ` +
      `${geoBounds.minLat.toFixed(2)}–${geoBounds.maxLat.toFixed(2)} N`,
  );

  // -- 2. Projection: Mercator fitted to the country bbox ------------------
  const projection = geoMercator().fitSize(FIT_BOX, bdSimplified);
  const scale = projection.scale(); // d3-geo exposes scale()/translate() as methods
  const [translateX, translateY] = projection.translate();

  const projectPoint = ([lng, lat]) => {
    const lambda = (lng * Math.PI) / 180;
    const phi = (lat * Math.PI) / 180;
    // d3-geo mercator: x = t0 + k*lambda ; y = t1 - k*ln(tan(Pi/4 + phi/2))
    const x = translateX + scale * lambda;
    const y = translateY - scale * Math.log(Math.tan(Math.PI / 4 + phi / 2));
    return [x, y];
  };

  // Self-check: closed-form formula must equal d3-geo output for every anchor.
  for (const [lng, lat] of [
    [91.3976, 23.0159], // Feni
    [90.4125, 23.8103], // Dhaka
    [91.7832, 22.3569], // Chattogram
  ]) {
    const expected = projection([lng, lat]);
    const actual = projectPoint([lng, lat]);
    if (
      !Number.isFinite(expected[0]) ||
      !Number.isFinite(expected[1]) ||
      Math.abs(expected[0] - actual[0]) > 1e-9 ||
      Math.abs(expected[1] - actual[1]) > 1e-9
    ) {
      throw new Error(`Projection mismatch for ${lng},${lat}: ${expected} vs ${actual}`);
    }
  }

  // Projected (uncentered) country bounds, then center the scene on it.
  const silhouettePolygons = bdPolygons.map((poly) => poly.map((ring) => ring.map(projectPoint)));
  const flat = silhouettePolygons.flat(2);
  const minX = Math.min(...flat.map((p) => p[0]));
  const maxX = Math.max(...flat.map((p) => p[0]));
  const minY = Math.min(...flat.map((p) => p[1]));
  const maxY = Math.max(...flat.map((p) => p[1]));
  const centerOffset = [(minX + maxX) / 2, (minY + maxY) / 2];

  const toScene = ([x, y]) => [q(x - centerOffset[0]), q(y - centerOffset[1])];

  const silhouette = bdPolygons.map((poly) => {
    const [exterior, ...holes] = poly.map((ring) => ring.map(projectPoint).map(toScene));
    return { exterior, holes };
  });

  // -- 3. Rivers + lakes: clip to padded country bbox ----------------------
  const padBBox = {
    minLng: geoBounds.minLng - BBOX_PAD_DEG,
    maxLng: geoBounds.maxLng + BBOX_PAD_DEG,
    minLat: geoBounds.minLat - BBOX_PAD_DEG,
    maxLat: geoBounds.maxLat + BBOX_PAD_DEG,
  };

  const riversSource = loadGeoJson(args.rivers);
  const riverFeatures = riversSource.features.filter((f) => intersectsBBox(f, padBBox));
  const riversSimplified = await simplifyGeoJson(
    { type: 'FeatureCollection', features: riverFeatures },
    RIVER_SIMPLIFY,
  );
  const rivers = riversSimplified.features
    .flatMap((f) => collectLines(f.geometry))
    .map((line) => line.map(projectPoint).map(toScene))
    .filter((line) => line.length >= 2);
  console.log(`Rivers: ${rivers.length} polylines`);

  const lakesSource = loadGeoJson(args.lakes);
  const lakeFeatures = lakesSource.features.filter((f) => intersectsBBox(f, padBBox));
  const lakesSimplified = normalizeFeatureRings(
    await simplifyGeoJson({ type: 'FeatureCollection', features: lakeFeatures }, LAKE_SIMPLIFY),
  );
  const lakes = lakesSimplified.features
    .flatMap((f) => collectRings(f.geometry))
    .map((poly) => {
      const [exterior, ...holes] = poly.map((ring) => ring.map(projectPoint).map(toScene));
      return { exterior, holes };
    })
    .filter((poly) => poly.exterior.length >= 4);
  console.log(`Lakes: ${lakes.length} polygons`);

  // -- 4. Pack + write ------------------------------------------------------
  const worldData = {
    meta: {
      version: 1,
      generatedAt: new Date().toISOString().slice(0, 10),
      unitsPerKm: UNITS_PER_KM,
      quantizeDecimals: QUANTIZE_DECIMALS,
      projection: {
        type: 'mercator',
        scale,
        translate: [q(translateX), q(translateY)],
        centerOffset: [q(centerOffset[0]), q(centerOffset[1])],
        fitBox: FIT_BOX,
      },
      bounds: {
        minX: q(minX - centerOffset[0]),
        maxX: q(maxX - centerOffset[0]),
        minY: q(minY - centerOffset[1]),
        maxY: q(maxY - centerOffset[1]),
      },
      sources: SOURCES.map(({ id, name, url, license, sha256 }) => ({ id, name, url, license, sha256 })),
    },
    silhouette,
    rivers,
    lakes,
  };

  const outDir = path.resolve(args.outDir);
  fs.mkdirSync(outDir, { recursive: true });

  const jsonPath = path.join(outDir, 'bangladesh.json');
  const json = JSON.stringify(worldData);
  fs.writeFileSync(jsonPath, json);
  const bytes = fs.statSync(jsonPath).size;
  console.log(`bangladesh.json: ${(bytes / 1024).toFixed(1)} KB (budget ${(SIZE_BUDGET_BYTES / 1024) | 0} KB)`);
  if (bytes > SIZE_BUDGET_BYTES) {
    throw new Error(`Size budget exceeded: ${bytes} > ${SIZE_BUDGET_BYTES}`);
  }

  // -- 5. SVG fallback mark (same projected coordinate space) --------------
  // Written to public/ so the no-WebGL fallback can load it as a static asset.
  const fallbackDir = path.resolve('apps/web/public/world');
  fs.mkdirSync(fallbackDir, { recursive: true });
  const bounds = worldData.meta.bounds;
  const pad = 4;
  const vb = `${bounds.minX - pad} ${bounds.minY - pad} ${bounds.maxX - bounds.minX + 2 * pad} ${bounds.maxY - bounds.minY + 2 * pad}`;
  const ringPath = (ring) =>
    ring.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`).join(' ') + ' Z';
  const silhouettePaths = silhouette
    .map((poly) => `<path d="${[poly.exterior, ...poly.holes].map(ringPath).join(' ')}" fill-rule="evenodd"/>`)
    .join('\n    ');
  const riverPaths = rivers
    .map((line) => `<path d="${ringPath(line)}" fill="none"/>`)
    .join('\n    ');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="Map of Bangladesh">
  <g class="ds-fallback-silhouette">
    ${silhouettePaths}
  </g>
  <g class="ds-fallback-rivers">
    ${riverPaths}
  </g>
</svg>
`;
  const svgPath = path.join(fallbackDir, 'bangladesh.svg');
  fs.writeFileSync(svgPath, svg);
  console.log(`public/world/bangladesh.svg: ${(fs.statSync(svgPath).size / 1024).toFixed(1)} KB`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
