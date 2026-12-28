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
