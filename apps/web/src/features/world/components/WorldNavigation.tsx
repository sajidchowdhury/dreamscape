'use client';

/**
 * WorldNavigation (BUILD-PLAN §7.6): minimal premium DOM overlay — wordmark,
 * hint chip, city list mirroring the pins (the keyboard / screen-reader path),
 * hover card, city-focus CTA and attribution link. City data and copy come
 * from /api/v1.
 */

import type { City, WorldConfig } from '@dreamscape/shared-types';
import { useWorldStore } from '../store';

function wordmark(): string {
  return 'DREAMSCAPE';
}

export function WorldNavigation({ cities, config }: { cities: City[]; config: WorldConfig }) {
  const cameraState = useWorldStore((s) => s.cameraState);
  const selectedCitySlug = useWorldStore((s) => s.selectedCitySlug);
  const hoveredCitySlug = useWorldStore((s) => s.hoveredCitySlug);
  const selectCity = useWorldStore((s) => s.selectCity);
  const setHoveredCity = useWorldStore((s) => s.setHoveredCity);

  const selectedCity = cities.find((city) => city.slug === selectedCitySlug) ?? null;
  const hoveredCity = cities.find((city) => city.slug === hoveredCitySlug) ?? null;
  const focusMode = cameraState === 'CITY_FOCUS' || cameraState === 'CITY_APPROACH';

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {/* wordmark */}
      <header className="absolute left-6 top-6 sm:left-8 sm:top-8">
        <p className="font-display text-lg font-semibold tracking-[0.28em] text-sand-50">
          {wordmark()}
        </p>
        <p className="mt-1 text-xs uppercase tracking-[0.3em] text-river-400">
          Bangladesh · 3D world
        </p>
      </header>

      {/* city list — mirrors the pins; keyboard and screen-reader path */}
      <nav
        aria-label="Cities"
        className="pointer-events-auto absolute right-6 top-1/2 hidden -translate-y-1/2 flex-col gap-2 sm:right-8 md:flex"
      >
        {cities.map((city) => {
          const active = city.slug === selectedCitySlug;
          return (
            <button
              key={city.slug}
              type="button"
              aria-pressed={active}
              onClick={() => selectCity(active ? null : city.slug)}
              onMouseEnter={() => setHoveredCity(city.slug)}
              onMouseLeave={() => setHoveredCity(null)}
              className={`group flex items-center gap-3 rounded-full border px-4 py-2 text-left backdrop-blur-sm transition-colors ${
                active
                  ? 'border-river-400/80 bg-river-500/20 text-sand-50'
                  : 'border-white/10 bg-night-950/40 text-sand-200 hover:border-river-400/60 hover:text-sand-50'
              }`}
            >
              <span
                aria-hidden
                className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-river-400' : 'bg-sand-200/60 group-hover:bg-river-400'}`}
              />
              <span className="text-sm font-medium">{city.name}</span>
              {city.division && <span className="text-xs text-sand-200/70">{city.division}</span>}
            </button>
          );
        })}
      </nav>

      {/* hover card — mirrors the pin hover, shows the Bengali name */}
      {hoveredCity && !focusMode && (
        <div className="absolute bottom-24 left-6 rounded-xl border border-white/10 bg-night-950/70 px-4 py-3 backdrop-blur-md sm:left-8">
          <p className="text-sm font-semibold text-sand-50">
            {hoveredCity.name}
            {hoveredCity.name_bn ? <span className="ml-2 text-sand-200">{hoveredCity.name_bn}</span> : null}
          </p>
          {hoveredCity.division && <p className="text-xs text-sand-200/80">{hoveredCity.division} Division</p>}
        </div>
      )}

      {/* hint chip */}
      {cameraState === 'WORLD_VIEW' && (
        <p className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-night-950/50 px-4 py-1.5 text-xs text-sand-200 backdrop-blur-sm">
          Scroll to zoom · Click a city to fly there
        </p>
      )}

      {/* city focus CTA */}
      {cameraState === 'CITY_FOCUS' && selectedCity && (
        <div className="pointer-events-auto absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-white/10 bg-night-950/70 px-5 py-3 backdrop-blur-md">
          <div>
            <p className="text-sm font-semibold text-sand-50">
              Explore {selectedCity.name}
              <span className="ml-2 text-xs font-normal text-river-400">prototype</span>
            </p>
            {selectedCity.division && <p className="text-xs text-sand-200/80">{selectedCity.division} Division</p>}
          </div>
          <button
            type="button"
            onClick={() => selectCity(null)}
            className="rounded-full border border-white/15 px-4 py-1.5 text-xs font-semibold text-sand-50 transition-colors hover:border-river-400/70 hover:text-river-400"
          >
            Back to world
          </button>
        </div>
      )}

      {/* attribution (spec §6.7 — sourced data, honestly credited) */}
      <a
        href="https://www.naturalearthdata.com/"
        target="_blank"
        rel="noreferrer"
        className="absolute bottom-6 right-6 text-[10px] uppercase tracking-[0.2em] text-sand-200/50 transition-colors hover:text-sand-200 sm:right-8"
      >
        © Natural Earth · geoBoundaries
        {config.attribution.length > 0 ? ` · ${config.attribution.length} sources` : ''}
      </a>
    </div>
  );
}
