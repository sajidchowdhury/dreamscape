/**
 * Types mirroring the Dreamscape API contract (apps/api resources).
 * Changed together with app/Http/Resources — see AGENTS.md.
 */

export interface CityCoordinates {
  latitude: number;
  longitude: number;
}

export interface CityDisplay {
  priority: number;
  visible: boolean;
}

export interface City {
  slug: string;
  name: string;
  name_bn: string | null;
  division: string | null;
  coordinates: CityCoordinates;
  display: CityDisplay;
}

export interface SceneCameraConfig {
  min_distance: number;
  max_distance: number;
  parallax_strength: number;
  focus_duration_s: number;
}

export interface SceneMessages {
  cloud: string;
  airplane: string;
}

export interface SceneAnimationConfig {
  cloud_message_min_s: number;
  cloud_message_max_s: number;
  airplane_min_s: number;
  airplane_max_s: number;
}

export interface WorldConfigScene {
  camera: SceneCameraConfig;
  messages: SceneMessages;
  animation: SceneAnimationConfig;
}

export interface WorldConfig {
  version: number;
  scene: WorldConfigScene;
  attribution: string[];
}

/** Laravel API Resources wrap payloads in a top-level `data` key. */
export interface ApiResult<T> {
  data: T;
}

/** Device quality tier used by the 3D experience (Phase 1). */
export type QualityTier = 'low' | 'mid' | 'high';

/* ------------------------------------------------------------------ */
/* Phase 2 — Feni city environment (mirrors the /api/v1 contract)      */
/* ------------------------------------------------------------------ */

export interface PoiCoordinates {
  latitude: number;
  longitude: number;
}

export interface PoiDisplayNames {
  en: string | null;
  bn: string | null;
}

/** OpenStreetMap provenance carried by every seeded POI (ODbL). */
export interface PoiOsm {
  type: 'node' | 'way' | null;
  id: number | null;
}

export interface Poi {
  id: number;
  name: string;
  kind: string;
  coordinates: PoiCoordinates;
  display_names: PoiDisplayNames;
  osm: PoiOsm;
}

export interface UnitSummary {
  id: number;
  label: string;
  area_sq_m: number | null;
  bedrooms: number | null;
  status: string;
}

export interface FloorSummary {
  id: number;
  number: number;
  name: string | null;
  units: UnitSummary[] | null;
}

export interface BuildingSummary {
  id: number;
  name: string;
  /** Prototype buildings carry no coordinates — real listings only. */
  coordinates: PoiCoordinates | null;
  floors: FloorSummary[] | null;
}

export type PropertyStatus = 'draft' | 'prototype' | 'published';

export interface PropertySummary {
  id: number;
  city_slug: string | null;
  title: string;
  status: PropertyStatus;
  is_prototype: boolean;
  description: string | null;
  /** Detail payload only (loaded on the show endpoint). */
  buildings: BuildingSummary[] | null;
}
