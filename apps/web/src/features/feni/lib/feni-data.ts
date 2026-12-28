/**
 * Feni city data access (ADR-003, Phase 2).
 *
 * The committed feni.json is the ONLY geometry source: stitched from the
 * OpenStreetMap API snapshot by infrastructure/scripts/geo/build-feni-data.mjs
 * (provenance + checksums in meta.sources and docs/geo-sources.md). Nothing is
 * fetched or invented at runtime.
 *
 * Packing contract: rings/lines are flat [x0, y0, x1, y1, ...] arrays in scene
 * units; rings close implicitly. Scene scale: 1 unit = 32 m (miniature model).
 */

import feniJson from '@/data/world/feni.json';

export interface FeniProjectionMeta {
  type: string;
  scale: number;
  translate: [number, number];
  centerOffset: [number, number];
}

export interface FeniSource {
  id: string;
  name: string;
  url: string;
  license: string;
  sha256: string;
}

export interface FeniMeta {
  version: number;
  generatedAt: string;
  unitsPerMeter: number;
  quantizeDecimals: number;
  packing: string;
  projection: FeniProjectionMeta;
  frame: { minLng: number; minLat: number; maxLng: number; maxLat: number };
  sourceSha256: string;
  sources: FeniSource[];
  prototypeHeights: { note: string; defaultLevels: number; metersPerLevel: number };
  budgetNote?: string;
}

export interface FeniPolygon {
  exterior: [number, number][];
  holes: [number, number][][];
}

export interface FeniRoad {
  kind: string;
  name?: string;
  coords: [number, number][];
}

export interface FeniBuilding {
  exterior: [number, number][];
  levels?: number;
}

/** Unpack a flat [x0, y0, x1, y1, ...] array into point pairs. */
export function decodeFlat(flat: readonly number[]): [number, number][] {
  const points: [number, number][] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) {
    points.push([flat[i] as number, flat[i + 1] as number]);
  }
  return points;
}

interface RawPolygon {
  exterior: number[];
  holes?: number[][];
}
interface RawRoad {
  kind: string;
  name?: string;
  coords: number[];
}
interface RawBuilding {
  exterior: number[];
  levels?: number;
}
interface RawFeniData {
  silhouette: RawPolygon[];
  roads: RawRoad[];
  waterways: number[][];
  waterAreas: RawPolygon[];
  buildings: RawBuilding[];
}

// JSON module inference is structural and heterogeneous (optional holes/
// levels); assert the documented packing contract instead.
const feni = feniJson as unknown as RawFeniData;

export const feniMeta = feniJson.meta as unknown as FeniMeta;

export const silhouettePolygons: FeniPolygon[] = feni.silhouette.map((poly) => ({
  exterior: decodeFlat(poly.exterior),
  holes: (poly.holes ?? []).map((hole) => decodeFlat(hole)),
}));

export const roads: FeniRoad[] = feni.roads.map((road) => ({
  kind: road.kind,
  ...(road.name !== undefined ? { name: road.name } : {}),
  coords: decodeFlat(road.coords),
}));

export const waterways: [number, number][][] = feni.waterways.map((flat) => decodeFlat(flat));

export const waterAreas: FeniPolygon[] = feni.waterAreas.map((poly) => ({
  exterior: decodeFlat(poly.exterior),
  holes: (poly.holes ?? []).map((hole) => decodeFlat(hole)),
}));

export const buildings: FeniBuilding[] = feni.buildings.map((building) => ({
  exterior: decodeFlat(building.exterior),
  ...(building.levels !== undefined ? { levels: building.levels } : {}),
}));

/** Extruded city plate sits on y=0; heights rise from there. */
export const CITY_PLATE_TOP_Y = 0;

/** Scene units a building rises per mapped level (meta.prototypeHeights). */
export const METERS_PER_LEVEL = feniMeta.prototypeHeights.metersPerLevel;
export const DEFAULT_BUILDING_LEVELS = feniMeta.prototypeHeights.defaultLevels;

export function buildingHeightUnits(building: FeniBuilding): number {
  const levels = building.levels ?? DEFAULT_BUILDING_LEVELS;
  return (levels * METERS_PER_LEVEL * feniMeta.unitsPerMeter) as number;
}

export const feniSources = feniMeta.sources;

export const cityBounds = (() => {
  const pts = silhouettePolygons.flatMap((poly) => poly.exterior);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
})();
