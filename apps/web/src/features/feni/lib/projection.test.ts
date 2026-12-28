/** City projection tests (ADR-003 contract): API anchors and geometry agree. */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildings, feniMeta, roads, silhouettePolygons, waterAreas } from './feni-data';
import {
  FENI_ANCHORS,
  isInsideCityFrame,
  isInsideUpazila,
  projectLngLat,
} from './projection';

/** The committed snapshot the API seeder reads (single source of POI truth). */
const seederSnapshot = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../../../../../api/database/seeders/data/feni-pois.json', import.meta.url)),
    'utf8',
  ),
) as { pois: { name: string | null; latitude: number; longitude: number }[] };

describe('feni projection', () => {
  it('uses the same mercator params the pipeline recorded', () => {
    expect(feniMeta.projection.type).toBe('mercator');
    expect(feniMeta.projection.scale).toBeGreaterThan(0);
    expect(feniMeta.frame.minLng).toBeLessThan(feniMeta.frame.maxLng);
    expect(feniMeta.frame.minLat).toBeLessThan(feniMeta.frame.maxLat);
  });

  it('places the OSM city node inside the rendered city frame', () => {
    const [lng, lat] = FENI_ANCHORS.cityNode;
    const [x, z] = projectLngLat(lng, lat);
    expect(Number.isFinite(x)).toBe(true);
    expect(Number.isFinite(z)).toBe(true);
    // The city node sits near the center of the frame.
    expect(Math.abs(x)).toBeLessThan(8);
    expect(Math.abs(z)).toBeLessThan(8);
    expect(isInsideCityFrame(x, z)).toBe(true);
  });

  it('keeps the city inside the upazila boundary (chained OSM relation ring)', () => {
    // OSM stores the upazila outer ring as 6 chained ways; the stitcher
    // assembles them into one closed loop that encloses the whole upazila —
    // including the city area. (Paurashava has no separate polygon in OSM.)
    const [lng, lat] = FENI_ANCHORS.cityNode;
    const [x, z] = projectLngLat(lng, lat);
    expect(isInsideUpazila(x, z)).toBe(true);
    // Land beyond the city edge, verified against the raw OSM ring.
    const [ux, uz] = projectLngLat(91.47, 22.95);
    expect(isInsideUpazila(ux, uz)).toBe(true);
  });
});

describe('feni packed geometry', () => {
  it('decoded layers are non-empty and shaped correctly', () => {
    expect(silhouettePolygons.length).toBeGreaterThan(0);
    expect(roads.length).toBeGreaterThan(500);
    expect(waterAreas.length).toBeGreaterThan(50);
    expect(buildings.length).toBeGreaterThan(5000);

    for (const polygon of silhouettePolygons) {
      expect(polygon.exterior.length).toBeGreaterThanOrEqual(3);
    }
    for (const road of roads) {
      expect(road.coords.length).toBeGreaterThanOrEqual(2);
    }
    for (const building of buildings) {
      expect(building.exterior.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('keeps the Dhaka-Chattogram trunk highway with its real OSM name', () => {
    const trunk = roads.filter((road) => road.name?.includes('মহাসড়ক'));
    expect(trunk.length).toBeGreaterThan(0);
  });

  it('every seeded POI projects inside the rendered city frame', () => {
    expect(seederSnapshot.pois.length).toBeGreaterThan(100);
    for (const poi of seederSnapshot.pois) {
      const [x, z] = projectLngLat(poi.longitude, poi.latitude);
      expect(isInsideCityFrame(x, z, 0.5)).toBe(true);
    }
  });

  it('carries the OSM snapshot checksum (traceability)', () => {
    for (const source of feniMeta.sources) {
      expect(source.license).toContain('ODbL');
      expect(source.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
    expect(feniMeta.sourceSha256).toMatch(/^[0-9a-f]{64}$/);
  });
});
