'use client';

/**
 * FeniOverlay (BUILD-PLAN §7.6 pattern, Phase 2): DOM overlay for the city
 * environment — wordmark, prototype watermark, view tabs, the accessible POI
 * list (keyboard/screen-reader path mirroring the 3D pins), hovered POI card
 * and the OSM attribution (legally required for ODbL data).
 */

import { useMemo } from 'react';
import Link from 'next/link';
import type { Poi } from '@dreamscape/shared-types';

export type FeniView = '3d' | 'map';

const KIND_LABELS: Record<string, string> = {
  school: 'Schools',
  college: 'Colleges',
  university: 'Universities',
  hospital: 'Hospitals',
  clinic: 'Clinics',
  pharmacy: 'Pharmacies',
  place_of_worship: 'Places of worship',
  market: 'Markets',
  bank: 'Banks',
  police: 'Police',
  fire_station: 'Fire stations',
  library: 'Libraries',
  civic: 'Civic',
  transport: 'Transport',
  park: 'Parks',
  stadium: 'Stadiums',
};

export function FeniOverlay({
  pois,
  view,
  onViewChange,
  selectedPoi,
  hoveredPoi,
  onSelectPoi,
  cityHref,
}: {
  pois: Poi[];
  view: FeniView;
  onViewChange: (view: FeniView) => void;
  selectedPoi: Poi | null;
  hoveredPoi: Poi | null;
  onSelectPoi: (poi: Poi | null) => void;
  cityHref: string;
}) {
  const grouped = useMemo(() => {
    const map = new Map<string, Poi[]>();
    for (const poi of pois) {
      const list = map.get(poi.kind) ?? [];
      list.push(poi);
      map.set(poi.kind, list);
    }
    return [...map.entries()].sort((a, b) => (b[1]?.length ?? 0) - (a[1]?.length ?? 0));
  }, [pois]);

  const active = hoveredPoi ?? selectedPoi;

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {/* Wordmark + prototype chip */}
      <div className="absolute left-5 top-5 flex flex-col gap-2">
        <Link
          href="/"
          className="pointer-events-auto text-sm font-bold tracking-[0.35em] text-sand-50 hover:text-river-500"
        >
          DREAMSCAPE
        </Link>
        <span className="pointer-events-none w-fit rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-amber-300">
          Feni · prototype environment
        </span>
      </div>

      {/* View tabs */}
      <div className="pointer-events-auto absolute right-5 top-5 flex gap-1 rounded-full border border-white/15 bg-night-950/70 p-1 backdrop-blur">
        {(['3d', 'map'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => onViewChange(mode)}
            aria-pressed={view === mode}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              view === mode ? 'bg-sand-50 text-night-950' : 'text-sand-200 hover:text-sand-50'
            }`}
          >
            {mode === '3d' ? '3D city' : '2D map'}
          </button>
        ))}
      </div>

      {/* POI list — the keyboard / screen-reader path */}
      <nav
        aria-label="Points of interest in Feni"
        className="pointer-events-auto absolute right-5 top-16 hidden max-h-[62vh] w-72 overflow-y-auto rounded-2xl border border-white/15 bg-night-950/70 p-3 backdrop-blur md:block"
      >
        {grouped.map(([kind, list]) => (
          <div key={kind} className="mb-3">
            <p className="px-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-sand-200/70">
              {KIND_LABELS[kind] ?? kind} · {list.length}
            </p>
            <ul>
              {list.map((poi) => (
                <li key={poi.id}>
                  <button
                    type="button"
                    onClick={() => onSelectPoi(poi)}
                    aria-current={selectedPoi?.id === poi.id ? 'true' : undefined}
                    className={`w-full truncate rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                      selectedPoi?.id === poi.id
                        ? 'bg-river-500/20 text-sand-50'
                        : 'text-sand-200/85 hover:bg-white/5 hover:text-sand-50'
                    }`}
                  >
                    {poi.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Hover / selection card */}
      {active && (
        <div className="pointer-events-none absolute bottom-24 left-5 max-w-72 rounded-2xl border border-white/15 bg-night-950/85 p-4 shadow-xl backdrop-blur">
          <p className="text-sm font-semibold text-sand-50">{active.name}</p>
          {(active.display_names.bn || active.display_names.en) && (
            <p className="mt-0.5 text-xs text-sand-200/85">
              {active.display_names.bn ?? active.display_names.en}
            </p>
          )}
          <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.2em] text-river-500">
            {KIND_LABELS[active.kind] ?? active.kind}
          </p>
        </div>
      )}

      {/* Hint + attribution (ODbL requires visible attribution) */}
      <div className="pointer-events-auto absolute bottom-5 left-5 flex flex-col gap-1 text-[11px] text-sand-200/75">
        <span className="hidden sm:inline">Scroll to zoom · click a marker to fly there</span>
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer noopener"
          className="w-fit underline decoration-dotted hover:text-sand-50"
        >
          Map data © OpenStreetMap contributors (ODbL)
        </a>
      </div>

      {/* Watermark + city anchor */}
      <div className="pointer-events-none absolute bottom-5 right-5 flex items-end gap-3">
        <span className="rounded-full border border-white/15 bg-night-950/70 px-3 py-1.5 text-xs font-semibold text-sand-100 backdrop-blur">
          {cityHref === '/city/feni' ? 'Feni, Chattogram Division' : cityHref}
        </span>
        <span className="rotate-[-4deg] text-lg font-bold uppercase tracking-widest text-white/35">
          Prototype
        </span>
      </div>
    </div>
  );
}
