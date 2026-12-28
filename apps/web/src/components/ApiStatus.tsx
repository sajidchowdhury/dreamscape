'use client';

import { useEffect, useState } from 'react';
import { getCities } from '@/lib/api';
import type { City } from '@dreamscape/shared-types';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';

type Status = 'loading' | 'error' | 'empty' | 'ready';

export function ApiStatus() {
  const [status, setStatus] = useState<Status>('loading');
  const [cities, setCities] = useState<City[]>([]);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;

    getCities()
      .then((result) => {
        if (!active) return;
        setCities(result);
        setStatus(result.length > 0 ? 'ready' : 'empty');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorMessage(error instanceof Error ? error.message : 'Unknown error');
        setStatus('error');
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="rounded-2xl border border-night-800 bg-night-900/60 p-6">
      <h2 className="font-display text-lg font-medium text-sand-50">Backend contract check</h2>
      <p className="mt-1 text-sm text-sand-200/80">
        Live response from{' '}
        <code className="rounded bg-night-800 px-1.5 py-0.5 text-xs">GET /api/v1/cities</code>
      </p>

      <div className="mt-5">
        {status === 'loading' && <LoadingState label="Contacting Laravel API…" />}
        {status === 'error' && (
          <ErrorState
            title="API unreachable"
            message={errorMessage}
            hint="Start the Laravel API (apps/api) or set NEXT_PUBLIC_API_URL. This state is part of the Phase 0 deliverable."
          />
        )}
        {status === 'empty' && (
          <EmptyState
            title="No cities yet"
            hint="Run the database seeders: php artisan migrate:fresh --seed"
          />
        )}
        {status === 'ready' && (
          <ul className="divide-y divide-night-800">
            {cities.map((city) => (
              <li key={city.slug} className="flex items-baseline justify-between gap-4 py-3">
                <span className="text-sand-50">
                  {city.name}
                  {city.name_bn ? <span className="ml-2 text-sand-200/70">{city.name_bn}</span> : null}
                </span>
                <span className="font-mono text-xs text-sand-200/70">
                  {city.coordinates.latitude.toFixed(4)}, {city.coordinates.longitude.toFixed(4)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
