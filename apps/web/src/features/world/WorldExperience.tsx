'use client';

/**
 * WorldExperience (BUILD-PLAN §7.1/§7.6): client shell that detects the
 * quality tier and reduced-motion preference, probes WebGL, fetches cities
 * and the world config from /api/v1 (typed client, error mapping), then
 * mounts the code-split 3D scene behind the DOM overlay. Loading, error and
 * no-WebGL fallbacks are all first-class states (spec §11–§12).
 */

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import type { City, WorldConfig } from '@dreamscape/shared-types';
import { getWorldConfig, getCities } from '@/lib/api';
import {
  detectQualityTier,
  prefersReducedMotion,
  subscribeNoop,
  supportsWebGL,
  watchReducedMotion,
} from './quality';
import { useWorldStore } from './store';
import { LoadingOverlay, ErrorPanel, NoWebGLFallback } from './WorldStates';
import { SceneTransition } from './SceneTransition';
import { WorldNavigation } from './components/WorldNavigation';

// The Canvas is code-split behind the marketing shell (spec §10 loading).
const WorldScene = dynamic(() => import('./WorldScene'), { ssr: false });

type Phase = 'loading' | 'ready' | 'error' | 'no-webgl';

export function WorldExperience() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [cities, setCities] = useState<City[] | null>(null);
  const [config, setConfigState] = useState<WorldConfig | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // WebGL capability: static probe exposed through useSyncExternalStore so the
  // render stays pure (snapshot is cached inside supportsWebGL).
  const webglOk = useSyncExternalStore(subscribeNoop, supportsWebGL, () => true);

  // device capability bootstrap (runs once)
  useEffect(() => {
    const store = useWorldStore.getState();
    store.setQualityTier(detectQualityTier());
    store.setReducedMotion(prefersReducedMotion());
    return watchReducedMotion((reduced) => store.setReducedMotion(reduced));
  }, []);

  // data bootstrap — retried via reloadKey (async setState only, never in the
  // synchronous effect body)
  useEffect(() => {
    let cancelled = false;

    Promise.all([getCities(), getWorldConfig()])
      .then(([cityList, worldConfig]) => {
        if (cancelled) return;
        setCities(cityList);
        setConfigState(worldConfig);
        useWorldStore.getState().setConfig(worldConfig);
        useWorldStore.getState().setError(null);
        setPhase('ready');
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        const message = cause instanceof Error ? cause.message : 'Unknown error';
        setErrorMessage(message);
        useWorldStore.getState().setError(message);
        setPhase('error');
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retry = useCallback(() => {
    setPhase('loading');
    setReloadKey((key) => key + 1);
  }, []);

  const sceneReady = phase === 'ready' && cities && config;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-night-950" aria-label="Dreamscape 3D world">
      {sceneReady && webglOk && <WorldScene cities={cities} config={config} />}
      {phase === 'loading' && webglOk && <LoadingOverlay />}
      {phase === 'error' && <ErrorPanel message={errorMessage ?? ''} onRetry={retry} />}
      {!webglOk && cities && <NoWebGLFallback cities={cities} />}
      {!webglOk && phase === 'loading' && <LoadingOverlay />}
      {sceneReady && <WorldNavigation cities={cities} config={config} />}
      {sceneReady && <SceneTransition />}
    </div>
  );
}
