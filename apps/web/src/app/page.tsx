import { WorldExperience } from '@/features/world/WorldExperience';

export default function HomePage() {
  // Phase 1: the landing page is the Bangladesh 3D world (spec §5). City
  // coordinates, scene copy and camera constraints load from the API at
  // runtime — nothing is hardcoded in the frontend.
  return (
    <main className="h-dvh w-full overflow-hidden bg-night-950">
      <WorldExperience />
    </main>
  );
}
