'use client';

/**
 * FeniCityScene (BUILD-PLAN §14 Phase 2): root Canvas for the Feni city
 * miniature. Real OSM geometry + API POIs; quality budgets from the shared
 * QualityManager; full disposal on unmount (BUILD-PLAN §8).
 */

import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import type { Poi } from '@dreamscape/shared-types';
import { FeniGround } from './components/FeniGround';
import { FeniPois } from './components/FeniPois';
import { FeniCameraRig } from './components/FeniCameraRig';
import { PrototypeTower } from './components/PrototypeTower';
import { useWorldStore } from '@/features/world/store';
import { getQualityBudgets } from '@/features/world/quality';

export default function FeniCityScene({
  pois,
  selectedPoi,
  onSelectPoi,
  interiorHref,
}: {
  pois: Poi[];
  selectedPoi: Poi | null;
  onSelectPoi: (poi: Poi | null) => void;
  interiorHref: string;
}) {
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
        near: 0.5,
        far: 700,
        position: [0, 95, 118],
      }}
      onPointerMissed={() => onSelectPoi(null)}
    >
      <color attach="background" args={['#081524']} />
      <fog attach="fog" args={['#081524', 120, 420]} />

      {/* Moonlit rig consistent with the world scene palette */}
      <hemisphereLight args={['#bcd9ff', '#20344a', 0.75]} />
      <directionalLight
        position={[38, 60, 24]}
        intensity={1.25}
        color={'#f4ecd8'}
        castShadow={budgets.shadows}
        shadow-mapSize-width={budgets.shadowMapSize}
        shadow-mapSize-height={budgets.shadowMapSize}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
      />

      <Suspense fallback={null}>
        <FeniGround withWalls={budgets.shadows} />
        <FeniPois pois={pois} selectedId={selectedPoi?.id ?? null} onSelect={onSelectPoi} />
        <PrototypeTower interiorHref={interiorHref} />
      </Suspense>

      <FeniCameraRig selectedPoi={selectedPoi} />
    </Canvas>
  );
}
