'use client';

/**
 * SceneTransition (BUILD-PLAN §7.7): fade-to-white handoff between the world
 * and the Feni city environment (Phase 2). The CTA now routes to /city/feni —
 * the real city environment — while the "prototype" watermark stays (spec
 * §13.3) until real city data and authored building models ship.
 */

import Link from 'next/link';
import { useWorldStore } from './store';

export function SceneTransition() {
  const cameraState = useWorldStore((s) => s.cameraState);
  const selectedCitySlug = useWorldStore((s) => s.selectedCitySlug);
  const selectCity = useWorldStore((s) => s.selectCity);

  const isFeniFocus = cameraState === 'CITY_FOCUS' && selectedCitySlug === 'feni';

  return (
    <div
      aria-hidden={!isFeniFocus}
      className={`pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-sand-50 transition-opacity duration-1000 ease-out ${
        isFeniFocus ? 'pointer-events-auto opacity-95' : 'opacity-0'
      }`}
    >
      <div className="flex flex-col items-center gap-6 px-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-river-500">
          Dreamscape · Feni
        </p>
        <h2 className="max-w-md font-display text-3xl font-semibold text-night-950 sm:text-4xl">
          Feni — prototype environment
        </h2>
        <p className="max-w-md text-sm text-night-800">
          The city miniature is built from real OpenStreetMap geometry with points of interest
          served from the Dreamscape API. The prototype watermark stays until real city data
          and building models ship.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/city/feni"
            className="rounded-full bg-night-950 px-6 py-2.5 text-sm font-semibold text-sand-50 transition-colors hover:bg-night-800"
          >
            Explore Feni — prototype
          </Link>
          <button
            type="button"
            onClick={() => selectCity(null)}
            className="rounded-full border border-night-950/30 px-6 py-2.5 text-sm font-semibold text-night-950 transition-colors hover:bg-night-950/5"
          >
            Back to world
          </button>
        </div>
      </div>
      <span className="absolute bottom-6 right-8 rotate-[-4deg] text-lg font-bold uppercase tracking-widest text-night-950/40">
        Prototype
      </span>
    </div>
  );
}
