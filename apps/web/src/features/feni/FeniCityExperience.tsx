'use client';

/**
 * FeniCityExperience (Phase 2): client shell for the city environment.
 * Fetches real POIs from /api/v1 (nothing hardcoded), detects the quality
 * tier, and mounts the 3D miniature or the MapLibre 2D view behind the DOM
 * overlay. Loading / error / no-WebGL states are first-class, mirroring the
 * world experience contract.
 */

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { Poi } from '@dreamscape/shared-types';
import { getCityPois } from '@/lib/api';
import {
  detectQualityTier,
  prefersReducedMotion,
  subscribeNoop,
  supportsWebGL,
  watchReducedMotion,
} from '@/features/world/quality';
import { useWorldStore } from '@/features/world/store';
import { LoadingOverlay, ErrorPanel } from '@/features/world/WorldStates';
import { FeniOverlay, type FeniView } from './FeniOverlay';

// Code-split: the city bundle (feni.json ~1 MB raw + scene code) must never
// load on the world landing (BUILD-PLAN §8 loading strategy).
const FeniCityScene = dynamic(() => import('./FeniCityScene'), { ssr: false });
const FeniMap = dynamic(() => import('./FeniMap'), { ssr: false });

type Phase = 'loading' | 'ready' | 'error';

export function FeniCityExperience({ slug }: { slug: string }) {
  const [phase, setPhase] = useState<Phase>('loading');
  const [pois, setPois] = useState<Poi[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [view, setView] = useState<FeniView>('3d');
  const [selectedPoi, setSelectedPoi] = useState<Poi | null>(null);

  const webglOk = useSyncExternalStore(subscribeNoop, supportsWebGL, () => true);

  // Device capability bootstrap (once)
  useEffect(() => {
    const store = useWorldStore.getState();
    store.setQualityTier(detectQualityTier());
    store.setReducedMotion(prefersReducedMotion());
    return watchReducedMotion((reduced) => store.setReducedMotion(reduced));
  }, []);

  // Data bootstrap (POIs come from the API — the frontend hardcodes nothing)
  useEffect(() => {
    let cancelled = false;

    getCityPois(slug)
      .then((list) => {
        if (cancelled) return;
        setPois(list);
        setPhase('ready');
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        const message = cause instanceof Error ? cause.message : 'Unknown error';
        setErrorMessage(message);
        setPhase('error');
      });

    return () => {
      cancelled = true;
    };
  }, [slug, reloadKey]);

  const retry = useCallback(() => {
    setPhase('loading');
    setReloadKey((key) => key + 1);
  }, []);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-night-950" aria-label="Dreamscape Feni city environment">
      {phase === 'ready' && webglOk && view === '3d' && (
        <FeniCityScene
          pois={pois}
          selectedPoi={selectedPoi}
          onSelectPoi={setSelectedPoi}
          interiorHref={`/city/${slug}/interior`}
        />
      )}
      {phase === 'ready' && webglOk && view === 'map' && (
        <FeniMap pois={pois} selectedPoi={selectedPoi} onSelectPoi={setSelectedPoi} />
      )}

      {/* No-WebGL fallback: the build-time city mark + POI cards (same data) */}
      {phase === 'ready' && !webglOk && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-night-950 px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/world/feni.svg"
            alt="Outline map of the Feni city area with roads and water"
            className="h-[52vh] w-auto opacity-80"
          />
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300">
            Feni · prototype environment
          </p>
          <p className="max-w-md text-center text-sm text-sand-200/80">
            WebGL is unavailable, so the 3D city is hidden. {pois.length} real points of
            interest (OpenStreetMap) remain available below.
          </p>
          <ul className="grid max-h-40 max-w-xl grid-cols-2 gap-x-6 gap-y-1 overflow-y-auto text-xs text-sand-200/85 sm:grid-cols-3">
            {pois.slice(0, 30).map((poi) => (
              <li key={poi.id} className="truncate">
                {poi.name}
              </li>
            ))}
          </ul>
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer noopener"
            className="text-[11px] text-sand-200/60 underline decoration-dotted"
          >
            Map data © OpenStreetMap contributors (ODbL)
          </a>
        </div>
      )}

      {phase === 'loading' && webglOk && <LoadingOverlay />}
      {phase === 'error' && <ErrorPanel message={errorMessage ?? ''} onRetry={retry} />}

      {phase === 'ready' && webglOk && (
        <FeniOverlay
          pois={pois}
          view={view}
          onViewChange={setView}
          selectedPoi={selectedPoi}
          hoveredPoi={null}
          onSelectPoi={setSelectedPoi}
          cityHref={`/city/${slug}`}
        />
      )}

      {phase === 'ready' && (
        <Link
          href="/"
          className="absolute bottom-5 left-1/2 z-30 -translate-x-1/2 rounded-full border border-white/20 bg-night-950/70 px-5 py-2 text-xs font-semibold text-sand-100 backdrop-blur transition-colors hover:bg-night-900"
        >
          Back to world
        </Link>
      )}
    </div>
  );
}
