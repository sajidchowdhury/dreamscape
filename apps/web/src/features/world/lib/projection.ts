/**
 * Shared world projection (ADR-003).
 *
 * The build-time pipeline (infrastructure/scripts/geo/build-world-data.mjs)
 * projects Natural Earth geometry into scene units (1 unit = 5 km) with a
 * Mercator projection fitted to the Bangladesh bbox. City anchors arrive from
 * the API at runtime and MUST be placed with the exact same math, so the
 * closed-form parameters recorded in `meta.projection` are applied here —
 * pins and geometry always agree.
 */

import worldData from '@/data/world/bangladesh.json';

const { scale, translate, centerOffset } = worldData.meta.projection;

const DEG_TO_RAD = Math.PI / 180;

/** Projected scene coordinates: [x east, z south]. Country centered on origin. */
export function projectLngLat(longitude: number, latitude: number): [number, number] {
  const lambda = longitude * DEG_TO_RAD;
  const phi = latitude * DEG_TO_RAD;
  // d3-geo Mercator: x = t0 + k*lambda ; y = t1 - k*ln(tan(Pi/4 + phi/2))
  const x = translate[0] + scale * lambda;
  const y = translate[1] - scale * Math.log(Math.tan(Math.PI / 4 + phi / 2));
  return [x - centerOffset[0], y - centerOffset[1]];
}

export const worldBounds = worldData.meta.bounds;

export const silhouettePolygons = worldData.silhouette;

export const riverPolylines = worldData.rivers;

export const lakePolygons = worldData.lakes;

export const worldSources = worldData.meta.sources;

/** True when [x, z] lies inside the projected silhouette (ray casting). */
export function isInsideSilhouette(x: number, z: number): boolean {
  for (const polygon of silhouettePolygons) {
    if (pointInRing(x, z, polygon.exterior) && !polygon.holes.some((hole) => pointInRing(x, z, hole))) {
      return true;
    }
  }
  return false;
}

function pointInRing(x: number, z: number, ring: readonly (readonly number[])[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}
