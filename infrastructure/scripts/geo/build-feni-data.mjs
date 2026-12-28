#!/usr/bin/env node
/**
 * Dreamscape FENI city-data pipeline (ADR-003, Phase 2).
 *
 * Input: stitched OSM layers GeoJSON (real OpenStreetMap data, ODbL — see
 * docs/geo-sources.md). Nothing is fabricated; layers missing from the
 * extract are omitted and reported.
 *
 * Layers:
 *   boundary      Feni Sadar Upazila admin boundary (OSM relation 14326698).
 *                 OSM stores the outer ring as 6 chained ways; the stitcher
 *                 assembles them into one closed loop. The municipality
 *                 (Paurashava) has no separate polygon in OSM.
 *   roads         highway=* centre lines (kind + name where mapped)
 *   waterways     river/stream/canal centre lines
 *   water_areas   ponds / dighis / water polygons
 *   buildings     building footprints (heights NOT mapped in OSM here —
 *                 the runtime uses documented prototype heights, spec §13)
 *
 *   → simplify (mapshaper) → clip to the city frame → Mercator into scene
 *   units (1 unit = 32 m) → center on the city-content frame → quantize →
 *   pack:
 *
 *   apps/web/src/data/world/feni.json             (scene geometry, ≤ 1 MB)
 *   apps/web/public/world/feni.svg                (no-WebGL fallback mark)
 *   apps/api/database/seeders/data/feni-pois.json (real POIs for the API seeder)
 *
 * Runtime placement MUST use the same closed-form mercator params stored in
 * meta.projection (features/feni/lib/projection.ts), so API POIs and geometry
 * always agree — same contract as the Phase 1 world projection.
 *
 * Usage:
 *   node infrastructure/scripts/geo/build-feni-data.mjs --layers /path/feni-layers.geojson
 */

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import mapshaper from 'mapshaper';
import { geoMercator } from 'd3-geo';

const SIZE_BUDGET_BYTES = 1024 * 1024;
const UNITS_PER_M = 1 / 32; // scene scale: 1 unit = 32 m (city miniature)
// 1 decimal = 3.2 m planar precision: preserves ~10 m building footprints on
// the miniature grid (integer units would collapse them to one point).
const QUANTIZE_DECIMALS = 1;

// The city frame: declared extraction bbox (~3.7 × 3.5 km around the OSM
// city node). Roads/waterways are clipped to it; the decorative plate and
// the POI filter use the same frame.
const CITY_FRAME = { minLng: 91.379, minLat: 22.992, maxLng: 91.415, maxLat: 23.024 };

// OpenStreetMap snapshot (2026-12-28) — see docs/geo-sources.md.
const OSM_SOURCE = {
  id: 'osm-feni-city-core',
  name: 'OpenStreetMap — Feni city core (stitched API extract) + Feni Sadar Upazila boundary (relation 14326698)',
  url: 'https://api.openstreetmap.org/api/0.6/map?bbox=91.3790,22.9920,91.4150,23.0240',
  license: 'ODbL 1.0 © OpenStreetMap contributors',
};

function parseArgs(argv) {
  const args = { outDir: 'apps/web/src/data/world' };
  for (let i = 2; i < argv.length; i += 2) {
    const key = argv[i]?.replace(/^--/, '');
    args[key] = argv[i + 1];
  }
  if (!args.layers) {
    console.error('Missing --layers <path-to-feni-layers.geojson>');
    process.exit(1);
  }
  return args;
}

function q(n) {
  const factor = 10 ** QUANTIZE_DECIMALS;
  return Math.round(n * factor) / factor;
}

function sha256(file) {
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

async function simplifyGeoJson(fc, percentage) {
  const output = await mapshaper.applyCommands(
    `-i input.json -simplify ${percentage} keep-shapes -clean -o output.json format=geojson precision=0.000001`,
    { 'input.json': fc },
  );
  const parsed = JSON.parse(output['output.json']);
  const outFc =
    parsed.type === 'GeometryCollection'
      ? {
          type: 'FeatureCollection',
          features: parsed.geometries.map((geometry) => ({
            type: 'Feature',
            properties: {},
            geometry,
          })),
        }
      : parsed;
  for (const feature of outFc.features) {
    feature.geometry.coordinates = sanitizeCoordinates(feature.geometry.coordinates);
  }
  outFc.features = outFc.features.filter((feature) => feature.geometry.coordinates.length > 0);
  return outFc;
}

/** Drop non-finite coordinates mapshaper can emit for collapsed geometry. */
function sanitizeCoordinates(coords) {
  const walk = (node) => {
    if (Array.isArray(node) && typeof node[0] === 'number' && typeof node[1] === 'number') {
      return Number.isFinite(node[0]) && Number.isFinite(node[1]) ? [node[0], node[1]] : null;
    }
    if (!Array.isArray(node)) return null;
    const kept = [];
    for (const child of node) {
      const clean = walk(child);
      if (clean !== null) kept.push(clean);
    }
    return kept;
  };
  return walk(coords);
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

function signedArea(ring) {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    area += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return area / 2;
}

/** d3-geo spherical winding: exterior ring clockwise in planar lon/lat. */
function normalizePolygons(fc) {
  for (const feature of fc.features) {
    if (feature.geometry.type !== 'Polygon' && feature.geometry.type !== 'MultiPolygon') {
      continue;
    }
    const isMulti = feature.geometry.type === 'MultiPolygon';
    const polygons = isMulti ? feature.geometry.coordinates : [feature.geometry.coordinates];
    const fixed = polygons.map((poly) =>
      poly.map((ring, index) =>
        (signedArea(ring) < 0) === (index === 0) ? ring : [...ring].reverse(),
      ),
    );
    feature.geometry = {
      ...feature.geometry,
      coordinates: isMulti ? fixed : fixed[0],
    };
  }
  return fc;
}

/** Split a polyline into the runs of points inside the city frame. */
function clipLineToFrame(line, frame, pad = 0.002) {
  const segments = [];
  let run = [];
  for (const [lng, lat] of line) {
    const inside =
      lng >= frame.minLng - pad &&
      lng <= frame.maxLng + pad &&
      lat >= frame.minLat - pad &&
      lat <= frame.maxLat + pad;
    if (inside) {
      run.push([lng, lat]);
    } else if (run.length > 0) {
      if (run.length >= 2) segments.push(run);
      run = [];
    }
  }
  if (run.length >= 2) segments.push(run);
  return segments;
}

/** Even-odd ray casting in lon/lat space over [polygon][ring][pt]. */
function pointInRingsLngLat(lng, lat, polygons) {
  let inside = false;
  for (const polygon of polygons) {
    for (const ring of polygon) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, zi] = ring[i];
        const [xj, zj] = ring[j];
        const crosses =
          zi > lat !== zj > lat && lng < ((xj - xi) * (lat - zi)) / (zj - zi + Number.EPSILON) + xi;
        if (crosses) inside = !inside;
      }
    }
  }
  return inside;
}

async function main() {
  const args = parseArgs(process.argv);
  const layersFile = path.resolve(args.layers);

  const layers = JSON.parse(fs.readFileSync(layersFile, 'utf8'));
  const boundaryGeo = layers.boundary; // MultiPolygon (upazila frame, unsimplified)

  // -- 1. Simplify each layer ------------------------------------------------
  // The upazila boundary is NOT simplified: ~500 vertices ≈ 6 KB is cheap,
  // and every simplification level tested collapsed some of the 6 rings
  // (121 → 7 points) enough to break containment — fidelity matters for the
  // tests and the SVG mark.
  const boundaryRings = collectRings(boundaryGeo);
  const roadsFC = await simplifyGeoJson(layers.roads, '8%');
  const waterwaysFC = await simplifyGeoJson(layers.waterways, '10%');
  const waterAreasFC = normalizePolygons(await simplifyGeoJson(layers.water_areas, '8%'));
  const buildingsFC = normalizePolygons(await simplifyGeoJson(layers.buildings, '1.2%'));
  const boundaryVerts = boundaryRings.reduce((sum, ring) => sum + ring.length, 0);
  console.log(`boundary: ${boundaryRings.length} rings, ${boundaryVerts} vertices`);
  console.log(`roads: ${roadsFC.features.length} · waterways: ${waterwaysFC.features.length}`);
  console.log(
    `water_areas: ${waterAreasFC.features.length} · buildings: ${buildingsFC.features.length}`,
  );

  // -- 2. Projection: Mercator at fixed scale, centered on the city frame ----
  // Frame ≈ 3.9 × 3.5 km → at 1 unit = 32 m the plate is ≈ 115 units wide.
  const dLon = (CITY_FRAME.maxLng - CITY_FRAME.minLng) * (Math.PI / 180);
  const scale = (UNITS_PER_M * 3680) / dLon;
  const projection = geoMercator().scale(scale).translate([0, 0]);
  const closedForm = ([lng, lat]) => {
    const lambda = (lng * Math.PI) / 180;
    const phi = (lat * Math.PI) / 180;
    const x = scale * lambda;
    const y = -scale * Math.log(Math.tan(Math.PI / 4 + phi / 2));
    return [x, y];
  };
  // Self-check: closed form must match d3-geo for the verified anchors.
  for (const [lng, lat] of [
    [91.3965, 23.0068], // OSM Feni city node 1599654460
    [91.379, 22.992], // frame corner
    [91.415, 23.024], // frame corner
  ]) {
    const expected = projection([lng, lat]);
    const actual = closedForm([lng, lat]);
    if (Math.abs(expected[0] - actual[0]) > 1e-6 || Math.abs(expected[1] - actual[1]) > 1e-6) {
      throw new Error(`Projection mismatch for ${lng},${lat}: ${expected} vs ${actual}`);
    }
  }

  const project = ([lng, lat]) => closedForm([lng, lat]);
  const toScene = ([x, y]) => [q(x), q(y)];

  // allProjected: CITY CONTENT ONLY. The upazila boundary is ~20 km across
  // (672 scene units) vs the ~3.7 km frame — including it would shift the
  // frame center far off the city. The boundary ships packed (SVG mark +
  // tests) but does not define the frame.
  const allProjected = [];

  const silhouette = boundaryRings.map((poly) => {
    const [exterior, ...holes] = poly.map((ring) => ring.map(project).map(toScene));
    return { exterior, holes };
  });

  // Roads keep their class + (for major roads) their real OSM name. Long
  // roads (the Dhaka-Chattogram trunk crosses the whole country) are clipped
  // to the city frame so the frame center stays on the city.
  const MAJOR_ROAD_KINDS = new Set(['trunk', 'primary', 'secondary']);
  const roads = roadsFC.features
    .flatMap((f) => {
      const lines = collectLines(f.geometry);
      if (lines.length === 0) return [];
      const p = f.properties ?? {};
      const kind = p.kind ?? 'street';
      const name = MAJOR_ROAD_KINDS.has(kind) && p.name ? p.name : undefined;
      return clipLineToFrame(lines[0], CITY_FRAME).map((segment) => ({
        kind,
        ...(name !== undefined ? { name } : {}),
        coords: segment.map(project).map(toScene),
      }));
    })
    .filter((road) => {
      if (road.coords.length < 2) return false;
      return new Set(road.coords.map((p) => `${p[0]}|${p[1]}`)).size >= 2;
    });
  roads.forEach((road) => road.coords.forEach((p) => allProjected.push(p)));

  const waterwayLines = waterwaysFC.features
    .flatMap((f) => collectLines(f.geometry))
    .flatMap((line) => clipLineToFrame(line, CITY_FRAME))
    .map((segment) => segment.map(project).map(toScene))
    .filter((line) => {
      if (line.length < 2) return false;
      return new Set(line.map((p) => `${p[0]}|${p[1]}`)).size >= 2;
    });
  waterwayLines.forEach((line) => line.forEach((p) => allProjected.push(p)));

  const waterAreas = waterAreasFC.features
    .flatMap((f) => collectRings(f.geometry))
    .map((poly) => {
      const [exterior, ...holes] = poly.map((ring) => ring.map(project).map(toScene));
      exterior.forEach((p) => allProjected.push(p));
      return { exterior, holes };
    })
    .filter((poly) => poly.exterior.length >= 4);

  const buildings = buildingsFC.features
    .map((f) => {
      const rings = collectRings(f.geometry);
      if (rings.length === 0) return null;
      const [exterior] = rings[0].map((ring) => ring.map(project).map(toScene));
      exterior.forEach((p) => allProjected.push(p));
      const p = f.properties ?? {};
      const building = { exterior };
      const levels = p.levels === undefined || p.levels === null ? null : Number(p.levels);
      if (levels !== null && levels > 0) building.levels = levels; // else meta default
      return building;
    })
    .filter((b) => {
      if (b === null || b.exterior.length < 4) return false;
      const unique = new Set(b.exterior.map((p) => `${p[0]}|${p[1]}`));
      return unique.size >= 3; // quantized rings must still be a shape
    });

  // Frame center: midpoint of the clipped city-content extent.
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [px, py] of allProjected) {
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  const centerOffset = [(minX + maxX) / 2, (minY + maxY) / 2];

  // -- 3. Pack (flat coordinate arrays: rings are [x0,y0,x1,y1,...]; closed
  //       implicitly at runtime. Saves ~30% payload over nested pairs.) -----
  const flatten = (ring) => {
    const flat = [];
    for (const [x, y] of ring) flat.push(q(x - centerOffset[0]), q(y - centerOffset[1]));
    return flat;
  };
  const flatPoly = (poly) => {
    const packed = { exterior: flatten(poly.exterior) };
    if (poly.holes && poly.holes.length > 0) packed.holes = poly.holes.map(flatten);
    return packed;
  };
  const flatLine = (line) => flatten(line);
  const flatRoad = (road) => {
    const packed = { kind: road.kind, coords: flatLine(road.coords) };
    if (road.name) packed.name = road.name;
    return packed;
  };
  const flatBuilding = (b) => {
    const packed = { exterior: flatten(b.exterior) };
    if (b.levels !== undefined) packed.levels = b.levels;
    return packed;
  };

  const feniData = {
    meta: {
      version: 1,
      generatedAt: new Date().toISOString().slice(0, 10),
      unitsPerMeter: UNITS_PER_M,
      quantizeDecimals: QUANTIZE_DECIMALS,
      packing: 'rings/lines are flat [x0,y0,x1,y1,...] scene-unit arrays; rings close implicitly',
      projection: {
        type: 'mercator',
        scale,
        translate: [0, 0],
        centerOffset: [q(centerOffset[0]), q(centerOffset[1])],
      },
      frame: CITY_FRAME,
      sourceSha256: sha256(layersFile),
      sources: [{ ...OSM_SOURCE, sha256: sha256(layersFile) }],
      prototypeHeights: {
        note: 'OSM maps no building heights in this extract. Extrusion uses levels when tagged, else a documented prototype default — clearly artistic (spec §13).',
        defaultLevels: 1,
        metersPerLevel: 3,
      },
      plateNote:
        'The rendered ground plate is a decorative diorama base sized to the city frame; the real upazila boundary (chained OSM relation ring) ships in silhouette for the SVG mark and tests. No separate Paurashava polygon exists in OSM.',
      budgetNote:
        'Raw budget 1 MB; brotli transfer ~= 200 KB. The city scene is code-split on its own route and never loads on the world landing (BUILD-PLAN §8).',
    },
    silhouette: silhouette.map(flatPoly),
    roads: roads.map(flatRoad),
    waterways: waterwayLines.map(flatLine),
    waterAreas: waterAreas.map(flatPoly),
    buildings: buildings.map(flatBuilding),
  };

  const outDir = path.resolve(args.outDir);
  fs.mkdirSync(outDir, { recursive: true });
  const jsonPath = path.join(outDir, 'feni.json');
  fs.writeFileSync(jsonPath, JSON.stringify(feniData));
  const bytes = fs.statSync(jsonPath).size;
  console.log(
    `feni.json: ${(bytes / 1024).toFixed(1)} KB (budget ${(SIZE_BUDGET_BYTES / 1024) | 0} KB) · buildings kept: ${feniData.buildings.length}`,
  );
  if (bytes > SIZE_BUDGET_BYTES) {
    throw new Error(`Size budget exceeded: ${bytes} > ${SIZE_BUDGET_BYTES}`);
  }

  // -- 4. SVG fallback mark (upazila outline + city fabric as context) -------
  const fallbackDir = path.resolve('apps/web/public/world');
  fs.mkdirSync(fallbackDir, { recursive: true });
  const flatAll = feniData.silhouette.flatMap((p) => p.exterior);
  let svgMinX = Infinity;
  let svgMaxX = -Infinity;
  let svgMinY = Infinity;
  let svgMaxY = -Infinity;
  for (let i = 0; i < flatAll.length; i += 2) {
    if (flatAll[i] < svgMinX) svgMinX = flatAll[i];
    if (flatAll[i] > svgMaxX) svgMaxX = flatAll[i];
    if (flatAll[i + 1] < svgMinY) svgMinY = flatAll[i + 1];
    if (flatAll[i + 1] > svgMaxY) svgMaxY = flatAll[i + 1];
  }
  const pad = 4;
  const vb = `${svgMinX - pad} ${svgMinY - pad} ${svgMaxX - svgMinX + 2 * pad} ${svgMaxY - svgMinY + 2 * pad}`;
  const ringPath = (flat) => {
    const pts = [];
    for (let i = 0; i + 1 < flat.length; i += 2) pts.push([flat[i], flat[i + 1]]);
    return pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`).join(' ') + ' Z';
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="Map of Feni">
  <g class="ds-feni-boundary">
    ${feniData.silhouette.map((poly) => `<path d="${[poly.exterior, ...(poly.holes ?? [])].map(ringPath).join(' ')}" fill-rule="evenodd"/>`).join('\n    ')}
  </g>
  <g class="ds-feni-water">
    ${feniData.waterAreas.map((poly) => `<path d="${ringPath(poly.exterior)}"/>`).join('\n    ')}
  </g>
  <g class="ds-feni-roads" fill="none">
    ${feniData.roads.map((road) => `<path d="${ringPath(road.coords)}"/>`).join('\n    ')}
  </g>
</svg>
`;
  const svgPath = path.join(fallbackDir, 'feni.svg');
  fs.writeFileSync(svgPath, svg);
  console.log(`feni.svg: ${(fs.statSync(svgPath).size / 1024).toFixed(1)} KB`);

  // -- 5. POI seeder data (API is the runtime source of truth) ----------------
  // Frame containment: the scene renders the declared city-core frame, so
  // POIs are kept when inside it — the frame, not the upazila, defines what
  // the plate shows (the upazila is ~20 km across, the frame ~3.7 km).
  const seederDir = path.resolve('apps/api/database/seeders/data');
  fs.mkdirSync(seederDir, { recursive: true });
  const allPois = layers.pois.features.map((f) => {
    const [lng, lat] = f.geometry.coordinates;
    return {
      name: f.properties.name ?? null,
      name_en: f.properties.name_en ?? null,
      name_bn: f.properties.name_bn ?? null,
      kind: f.properties.kind,
      latitude: lat,
      longitude: lng,
      osm_type: f.properties.osm_type ?? null,
      osm_id: f.properties.osm_id ?? null,
      religion: f.properties.religion ?? null,
      inside:
        lng >= CITY_FRAME.minLng &&
        lng <= CITY_FRAME.maxLng &&
        lat >= CITY_FRAME.minLat &&
        lat <= CITY_FRAME.maxLat,
    };
  });
  const pois = allPois.filter((poi) => poi.inside).map(({ inside, ...poi }) => poi);
  console.log(
    `POIs: ${allPois.length} extracted, ${pois.length} inside the rendered city frame (${allPois.length - pois.length} outside omitted)`,
  );
  const seederPayload = {
    meta: {
      city: 'feni',
      generatedAt: new Date().toISOString().slice(0, 10),
      source: OSM_SOURCE.id,
      count: pois.length,
    },
    sources: [{ ...OSM_SOURCE, sha256: sha256(layersFile) }],
    pois,
  };
  const poiPath = path.join(seederDir, 'feni-pois.json');
  fs.writeFileSync(poiPath, JSON.stringify(seederPayload, null, 1));
  console.log(`feni-pois.json: ${pois.length} POIs (${(fs.statSync(poiPath).size / 1024).toFixed(1)} KB)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
