/**
 * Maps the API city list onto 3D pins (BUILD-PLAN STEP 6). Cities come from
 * /api/v1 at runtime — nothing is hardcoded (spec §3.5–3.6).
 */

import type { City } from '@dreamscape/shared-types';
import { CityPin } from './CityPin';

export function CityPins({ cities }: { cities: City[] }) {
  return (
    <group>
      {cities
        .filter((city) => city.display.visible)
        .map((city) => (
          <CityPin key={city.slug} city={city} />
        ))}
    </group>
  );
}
