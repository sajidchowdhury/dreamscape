'use client';

/**
 * Loading / error / no-WebGL states (BUILD-PLAN §7.6):
 * - LoadingOverlay: progress from drei's useProgress over the country mark.
 * - ErrorPanel: retry panel when the API contract cannot be satisfied.
 * - NoWebGLFallback: static SVG (same build-time GeoJSON) with city cards —
 *   same navigation, fully accessible (spec §12, ADR-003).
 */

import type { City } from '@dreamscape/shared-types';
import { useProgress } from '@react-three/drei';
import { useWorldStore } from './store';
import { projectLngLat, worldBounds } from './lib/projection';

export function LoadingOverlay() {
  const { progress, active } = useProgress();
  const shown = active ? Math.round(progress) : 100;

  return (
    <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-6 bg-night-950">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/world/bangladesh.svg"
        alt=""
        className="h-56 w-auto opacity-80 [filter:drop-shadow(0_0_18px_rgba(56,189,248,0.35))]"
      />
      <div className="w-56">
        <div className="h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-river-400 transition-all duration-300" style={{ width: `${shown}%` }} />
        </div>
        <p className="mt-2 text-center text-xs uppercase tracking-[0.3em] text-sand-200/70">
          Loading world · {shown}%
        </p>
      </div>
    </div>
  );
}

export function ErrorPanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-night-950/90 px-6">
      <div className="max-w-md rounded-2xl border border-white/10 bg-night-900/80 p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-river-400">
          Dreamscape
        </p>
        <h2 className="mt-3 font-display text-xl font-semibold text-sand-50">
          The world could not load
        </h2>
        <p className="mt-2 text-sm text-sand-200/85">
          The 3D world is data-driven — city coordinates and scene copy come from the API.
          {message ? ` (${message})` : null}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 rounded-full bg-river-500 px-6 py-2.5 text-sm font-semibold text-night-950 transition-colors hover:bg-river-400"
        >
          Retry
        </button>
      </div>
    </div>
  );
}

export function NoWebGLFallback({ cities }: { cities: City[] }) {
  const selectCity = useWorldStore((s) => s.selectCity);
  const selectedCitySlug = useWorldStore((s) => s.selectedCitySlug);

  const spanX = worldBounds.maxX - worldBounds.minX;
  const spanZ = worldBounds.maxY - worldBounds.minY;

  const positionStyle = (longitude: number, latitude: number) => {
    const [x, z] = projectLngLat(longitude, latitude);
    const left = ((x - worldBounds.minX) / spanX) * 100;
    const top = ((z - worldBounds.minY) / spanZ) * 100;
    return { left: `${left}%`, top: `${top}%` };
  };

  return (
    <div className="absolute inset-0 z-10 bg-night-950">
      <div className="mx-auto flex h-full max-w-4xl flex-col items-center justify-center gap-6 px-6 py-10">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-river-400">
          Dreamscape · static world
        </p>
        <h2 className="text-center font-display text-2xl font-semibold text-sand-50 sm:text-3xl">
          3D is unavailable in this browser — here is the accessible map
        </h2>
        <div className="relative w-full max-w-md">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/world/bangladesh.svg" alt="Map of Bangladesh" className="w-full opacity-90" />
          {cities
            .filter((city) => city.display.visible)
            .map((city) => (
              <button
                key={city.slug}
                type="button"
                onClick={() => selectCity(selectedCitySlug === city.slug ? null : city.slug)}
                aria-pressed={selectedCitySlug === city.slug}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-river-400/70 bg-night-950/80 px-3 py-1 text-xs font-medium text-sand-50 transition-colors hover:bg-river-500/20"
                style={positionStyle(city.coordinates.longitude, city.coordinates.latitude)}
              >
                {city.name}
              </button>
            ))}
        </div>
        <p className="max-w-md text-center text-sm text-sand-200/80">
          City positions use the same verified coordinates as the 3D pins. Enable WebGL for the
          full cinematic world.
        </p>
      </div>
    </div>
  );
}
