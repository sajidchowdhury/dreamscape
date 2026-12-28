/**
 * Scene geometry helpers: builds THREE.Shape objects from the projected
 * silhouette/lakes and curves along river polylines. Winding is normalized
 * here so extrusion and triangulation behave identically for any input.
 */

import * as THREE from 'three';
import { lakePolygons, riverPolylines, silhouettePolygons } from './projection';

/** Extrusion thickness of the country plate (scene units, 1 unit = 5 km). */
export const PLATE_THICKNESS = 1.6;

/**
 * THREE.Shape expects (x, y) with y-up; the plate is rotated flat around X so
 * shape +y maps to world -z (north = -z). Screen-space y maps to +z (south).
 */
function shapeFromRings(
  exterior: readonly (readonly number[])[],
  holes: readonly (readonly (readonly number[])[])[],
): THREE.Shape {
  const shape = new THREE.Shape(
    exterior.map(([x, z]) => new THREE.Vector2(x, -z)),
  );
  for (const hole of holes) {
    shape.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z))));
  }
  return shape;
}

export function buildSilhouetteShapes(): THREE.Shape[] {
  return silhouettePolygons.map((polygon) => shapeFromRings(polygon.exterior, polygon.holes));
}

export function buildLakeShapes(): THREE.Shape[] {
  return lakePolygons.map((polygon) => shapeFromRings(polygon.exterior, polygon.holes));
}

/** Coastline polylines (exterior rings only) in world XZ coordinates. */
export function coastlineLoops(): number[][][] {
  return silhouettePolygons.map((polygon) => polygon.exterior);
}

/** Smoothed 3D curves for river centerlines, lifted slightly above the plate. */
export function buildRiverCurves(): THREE.CatmullRomCurve3[] {
  return riverPolylines
    .filter((line) => line.length >= 3)
    .map((line) => {
      const points = line.map(([x, z]) => new THREE.Vector3(x, PLATE_THICKNESS + 0.06, z));
      return new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.15);
    });
}
