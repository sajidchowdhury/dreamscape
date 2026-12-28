/** Store transition tests (BUILD-PLAN §10.1). */

import { beforeEach, describe, expect, it } from 'vitest';
import { useWorldStore } from './store';

describe('world store', () => {
  beforeEach(() => {
    useWorldStore.setState({
      cameraState: 'INTRO',
      hoveredCitySlug: null,
      selectedCitySlug: null,
      error: null,
    });
  });

  it('starts in INTRO with no selection', () => {
    expect(useWorldStore.getState().cameraState).toBe('INTRO');
    expect(useWorldStore.getState().selectedCitySlug).toBeNull();
  });

  it('selectCity drives the state machine toward the city', () => {
    useWorldStore.getState().selectCity('feni');
    const state = useWorldStore.getState();
    expect(state.selectedCitySlug).toBe('feni');
    expect(state.cameraState).toBe('CITY_APPROACH');
    expect(state.hoveredCitySlug).toBeNull();
  });

  it('selectCity(null) begins the return flight', () => {
    useWorldStore.getState().selectCity('feni');
    useWorldStore.getState().selectCity(null);
    const state = useWorldStore.getState();
    expect(state.selectedCitySlug).toBeNull();
    expect(state.cameraState).toBe('CITY_APPROACH');
  });

  it('tracks hover separately from selection', () => {
    useWorldStore.getState().setHoveredCity('dhaka');
    expect(useWorldStore.getState().hoveredCitySlug).toBe('dhaka');
    expect(useWorldStore.getState().selectedCitySlug).toBeNull();
    useWorldStore.getState().setHoveredCity(null);
    expect(useWorldStore.getState().hoveredCitySlug).toBeNull();
  });

  it('accepts quality and reduced-motion bootstrap values', () => {
    useWorldStore.getState().setQualityTier('low');
    useWorldStore.getState().setReducedMotion(true);
    expect(useWorldStore.getState().qualityTier).toBe('low');
    expect(useWorldStore.getState().reducedMotion).toBe(true);
  });
});
