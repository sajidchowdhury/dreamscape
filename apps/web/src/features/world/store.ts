/**
 * World store (BUILD-PLAN §7.2).
 *
 * Rendering is decoupled from business data: the 3D scene mutates refs inside
 * useFrame and never calls setState; React components subscribe with narrow
 * selectors. City list, coordinates and scene copy all come from /api/v1.
 */

import { create } from 'zustand';
import type { QualityTier, WorldConfig } from '@dreamscape/shared-types';

export type CameraState = 'INTRO' | 'WORLD_VIEW' | 'CITY_APPROACH' | 'CITY_FOCUS';

interface WorldStoreState {
  cameraState: CameraState;
  hoveredCitySlug: string | null;
  selectedCitySlug: string | null;
  qualityTier: QualityTier;
  reducedMotion: boolean;
  loadProgress: number;
  error: string | null;
  config: WorldConfig | null;

  setCameraState: (state: CameraState) => void;
  setHoveredCity: (slug: string | null) => void;
  /** Selecting a city starts the cinematic approach; null returns to the world. */
  selectCity: (slug: string | null) => void;
  setQualityTier: (tier: QualityTier) => void;
  setReducedMotion: (reduced: boolean) => void;
  setLoadProgress: (progress: number) => void;
  setError: (error: string | null) => void;
  setConfig: (config: WorldConfig) => void;
}

export const useWorldStore = create<WorldStoreState>()((set) => ({
  cameraState: 'INTRO',
  hoveredCitySlug: null,
  selectedCitySlug: null,
  qualityTier: 'mid',
  reducedMotion: false,
  loadProgress: 0,
  error: null,
  config: null,

  setCameraState: (cameraState) => set({ cameraState }),
  setHoveredCity: (hoveredCitySlug) => set({ hoveredCitySlug }),
  selectCity: (slug) =>
    set({
      selectedCitySlug: slug,
      cameraState: 'CITY_APPROACH',
      hoveredCitySlug: null,
    }),
  setQualityTier: (qualityTier) => set({ qualityTier }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setLoadProgress: (loadProgress) => set({ loadProgress }),
  setError: (error) => set({ error }),
  setConfig: (config) => set({ config }),
}));
