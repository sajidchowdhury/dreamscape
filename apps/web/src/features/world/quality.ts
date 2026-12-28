/**
 * QualityManager (BUILD-PLAN §7.1 / §8).
 *
 * Device tier detection drives DPR clamp, shadow and instance budgets.
 * Decorative counts are non-geographic and documented as such (ADR-003).
 */

import type { QualityTier } from '@dreamscape/shared-types';

export interface QualityBudgets {
  /** Real shadows on mid/high; low tier uses blob-free flat lighting instead. */
  shadows: boolean;
  shadowMapSize: number;
  /** DPR clamp: 2.0 desktop / 1.5 mobile (spec §10). */
  dprCap: number;
  clouds: number;
  birds: number;
  trees: number;
  /** Antialiasing is expensive on low-tier mobile GPUs. */
  antialias: boolean;
}

const BUDGETS: Record<QualityTier, QualityBudgets> = {
  low: {
    shadows: false,
    shadowMapSize: 512,
    dprCap: 1.5,
    clouds: 60,
    birds: 4,
    trees: 40,
    antialias: false,
  },
  mid: {
    shadows: true,
    shadowMapSize: 1024,
    dprCap: 1.5,
    clouds: 120,
    birds: 8,
    trees: 80,
    antialias: true,
  },
  high: {
    shadows: true,
    shadowMapSize: 1024,
    dprCap: 2.0,
    clouds: 180,
    birds: 12,
    trees: 120,
    antialias: true,
  },
};

export function getQualityBudgets(tier: QualityTier): QualityBudgets {
  return BUDGETS[tier];
}

export function detectQualityTier(): QualityTier {
  if (typeof navigator === 'undefined') return 'mid';

  const nav = navigator as Navigator & { deviceMemory?: number };
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 4;

  if (mobile && (cores <= 6 || memory <= 4)) return 'low';
  if (mobile) return 'mid';
  if (cores <= 4 || memory <= 4) return 'low';
  if (cores <= 8 || memory <= 8) return 'mid';
  return 'high';
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Subscribes to changes of the reduced-motion media query; returns cleanup. */
export function watchReducedMotion(onChange: (reduced: boolean) => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => undefined;
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  const handler = (event: MediaQueryListEvent) => onChange(event.matches);
  query.addEventListener('change', handler);
  return () => query.removeEventListener('change', handler);
}

let cachedWebGLSupport: boolean | null = null;

/** WebGL2/WebGL capability probe for the no-WebGL fallback (§7.6). Pure and
 * cached so it can serve as a stable useSyncExternalStore snapshot. */
export function supportsWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  try {
    const canvas = document.createElement('canvas');
    cachedWebGLSupport = Boolean(
      canvas.getContext('webgl2') ?? canvas.getContext('webgl'),
    );
  } catch {
    cachedWebGLSupport = false;
  }
  return cachedWebGLSupport;
}

export function subscribeNoop(): () => void {
  return () => undefined;
}

