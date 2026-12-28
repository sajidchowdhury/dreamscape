/**
 * Projection unit tests (BUILD-PLAN §10.1): API city anchors must land inside
 * the projected silhouette with the exact mercator parameters recorded by the
 * build pipeline (ADR-003) — pins and geometry always agree.
 */

import { describe, expect, it } from 'vitest';
import {
  isInsideSilhouette,
  projectLngLat,
  riverPolylines,
  silhouettePolygons,
  worldBounds,
} from './projection';

/** Verified city anchors — identical values to apps/api CitySeeder (§5.2). */
const CITIES = {
  feni: { longitude: 91.3976, latitude: 23.0159 },
  dhaka: { longitude: 90.4125, latitude: 23.8103 },
  chattogram: { longitude: 91.7832, latitude: 22.3569 },
};

describe('world projection', () => {
  it('frames the country with 1 unit = 5 km (approx 475 x 670 km extent)', () => {
    const spanX = worldBounds.maxX - worldBounds.minX;
    const spanZ = worldBounds.maxY - worldBounds.minY;
    expect(spanX).toBeGreaterThan(80); // ~95 units
    expect(spanX).toBeLessThan(110);
    expect(spanZ).toBeGreaterThan(120); // ~132 units
    expect(spanZ).toBeLessThan(145);
    // country must be centered on the origin
    expect(worldBounds.minX).toBeCloseTo(-worldBounds.maxX, 0);
    expect(worldBounds.minY).toBeCloseTo(-worldBounds.maxY, 0);
  });

  it('places every API city anchor inside the country bounds', () => {
    for (const coordinates of Object.values(CITIES)) {
      const [x, z] = projectLngLat(coordinates.longitude, coordinates.latitude);
      expect(x).toBeGreaterThan(worldBounds.minX);
      expect(x).toBeLessThan(worldBounds.maxX);
      expect(z).toBeGreaterThan(worldBounds.minY);
      expect(z).toBeLessThan(worldBounds.maxY);
    }
  });

  it('places every API city anchor inside the real silhouette polygon', () => {
    for (const [slug, coordinates] of Object.entries(CITIES)) {
      const [x, z] = projectLngLat(coordinates.longitude, coordinates.latitude);
      expect(isInsideSilhouette(x, z), `${slug} should fall inside Bangladesh`).toBe(true);
    }
  });

  it('keeps faraway places outside the silhouette', () => {
    // Kathmandu, Kolkata, Yangon — none of them are in Bangladesh
    const outside: [number, number][] = [
      [85.324, 27.694], // Kathmandu
      [88.363, 22.573], // Kolkata
      [96.156, 16.841], // Yangon
    ];
    for (const [lng, lat] of outside) {
      const [x, z] = projectLngLat(lng, lat);
      expect(isInsideSilhouette(x, z)).toBe(false);
    }
  });

  it('is deterministic', () => {
    const a = projectLngLat(CITIES.feni.longitude, CITIES.feni.latitude);
    const b = projectLngLat(CITIES.feni.longitude, CITIES.feni.latitude);
    expect(a).toEqual(b);
  });

  it('ships rivers and a non-trivial silhouette', () => {
    expect(silhouettePolygons.length).toBeGreaterThanOrEqual(1);
    expect(riverPolylines.length).toBeGreaterThanOrEqual(10);
  });
});
