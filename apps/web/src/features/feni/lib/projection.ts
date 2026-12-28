/**
 * Shared city projection (ADR-003, Phase 2).
 *
 * The build-time pipeline (infrastructure/scripts/geo/build-feni-data.mjs)
 * projects OSM geometry into scene units (1 unit = 32 m) with a Mercator
 * projection fixed to the city frame. POIs arrive from the API at runtime and
 * MUST be placed with the exact same closed-form math recorded in
 * meta.projection — API data and geometry always agree.
 */

import { feniMeta, silhouettePolygons } from './feni-data';

const { scale, translate, centerOffset } = feniMeta.projection;

const DEG_TO_RAD = Math.PI / 180;

/** Projected scene coordinates: [x east, z south]. City frame centered on origin. */
export function projectLngLat(longitude: number, latitude: number): [number, number] {
  const lambda = longitude * DEG_TO_RAD;
  const phi = latitude * DEG_TO_RAD;
  // d3-geo Mercator: x = t0 + k*lambda ; y = t1 - k*ln(tan(Pi/4 + phi/2))
  const x = translate[0] + scale * lambda;
  const y = translate[1] - scale * Math.log(Math.tan(Math.PI / 4 + phi / 2));
  return [x - centerOffset[0], y - centerOffset[1]];
}

/** Verified OSM anchors asserted by the unit tests. */
export const FENI_ANCHORS = {
  /** OSM node 1599654460 — place=city Feni. */
  cityNode: [91.3965, 23.0068] as const,
} as const;

/**
 * The scene frame: the declared city-core extraction bbox projected to scene
 * units. The decorative ground plate spans exactly this frame.
 */
export const cityFrameBounds = (() => {
  const corners = [
    projectLngLat(feniMeta.frame.minLng, feniMeta.frame.minLat),
    projectLngLat(feniMeta.frame.maxLng, feniMeta.frame.maxLat),
  ];
  const xs = corners.map((p) => p[0]);
  const zs = corners.map((p) => p[1]);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minZ: Math.min(...zs),
    maxZ: Math.max(...zs),
  };
})();

export function isInsideCityFrame(x: number, z: number, padUnits = 0): boolean {
  return (
    x >= cityFrameBounds.minX - padUnits &&
    x <= cityFrameBounds.maxX + padUnits &&
    z >= cityFrameBounds.minZ - padUnits &&
    z <= cityFrameBounds.maxZ + padUnits
  );
}

/**
 * Point-in-polygon (even-odd) over the Feni Sadar Upazila rings.
 *
 * NOTE: OSM maps the municipality (Paurashava) as a HOLE in this relation —
 * the 6 outer rings wrap AROUND the city, so the city node itself is NOT
 * inside. The tests pin that structure as an honesty check on the data.
 */
export function isInsideUpazila(x: number, z: number): boolean {
  let inside = false;

  const walk = (ring: readonly (readonly number[])[]): void => {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, zi] = ring[i] as [number, number];
      const [xj, zj] = ring[j] as [number, number];
      const intersects =
        zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + Number.EPSILON) + xi;
      if (intersects) inside = !inside;
    }
  };

  for (const polygon of silhouettePolygons) {
    walk(polygon.exterior);
    for (const hole of polygon.holes) walk(hole);
  }

  return inside;
}

export const cityFrame = feniMeta.frame;
