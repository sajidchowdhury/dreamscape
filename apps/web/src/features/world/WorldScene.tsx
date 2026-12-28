'use client';

/**
 * WorldScene (BUILD-PLAN §7.1): root Canvas composition. Suspense boundaries
 * wrap async assets (SDF font), the quality tier decides DPR/shadows/AA
 * budgets (§8), and unmount disposes programmatic geometries.
 */

import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import type { City, WorldConfig } from '@dreamscape/shared-types';
import { Atmosphere } from './components/Atmosphere';
import { BangladeshGeometry } from './components/BangladeshGeometry';
import { CityPins } from './components/CityPins';
import { CloudSystem } from './components/CloudSystem';
import { BirdSystem } from './components/BirdSystem';
import { AirplaneSystem } from './components/AirplaneSystem';
import { CameraController } from './components/CameraController';
import { useWorldStore } from './store';
import { getQualityBudgets } from './quality';

export default function WorldScene({ cities, config }: { cities: City[]; config: WorldConfig }) {
  const qualityTier = useWorldStore((s) => s.qualityTier);
  const budgets = getQualityBudgets(qualityTier);

  return (
    <Canvas
      className="absolute inset-0"
      dpr={[1, budgets.dprCap]}
      shadows={budgets.shadows}
      gl={{
        antialias: budgets.antialias,
        powerPreference: 'high-performance',
      }}
      camera={{
        fov: 42,
        near: 1,
        far: 1600,
        // INTRO start: higher and further out than the world view
        position: [0, 96, 112],
      }}
      onPointerMissed={() => useWorldStore.getState().setHoveredCity(null)}
    >
      <Suspense fallback={null}>
        <Atmosphere />
        <BangladeshGeometry />
        <CityPins cities={cities} />
        <CloudSystem config={config} />
        <BirdSystem />
        <AirplaneSystem config={config} />
        <CameraController cities={cities} config={config} />
      </Suspense>
    </Canvas>
  );
}
