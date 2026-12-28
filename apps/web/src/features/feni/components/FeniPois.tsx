'use client';

/**
 * FeniPois (Phase 2): POI markers placed exclusively from /api/v1/cities/{slug}/pois
 * coordinates through the shared city projection (projection.test.ts asserts
 * agreement with the geometry). One instanced marker mesh (ring + pin) keeps
 * this a handful of draw calls; hover/click resolve via instanceId.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type { Poi } from '@dreamscape/shared-types';
import { projectLngLat } from '../lib/projection';

const KIND_COLORS: Record<string, string> = {
  school: '#7dd3fc',
  college: '#7dd3fc',
  university: '#7dd3fc',
  hospital: '#fda4af',
  clinic: '#fda4af',
  pharmacy: '#fda4af',
  place_of_worship: '#c4b5fd',
  market: '#fbbf24',
  bank: '#fbbf24',
  police: '#60a5fa',
  fire_station: '#60a5fa',
  library: '#60a5fa',
  civic: '#60a5fa',
  transport: '#34d399',
  park: '#4ade80',
  stadium: '#4ade80',
};
const DEFAULT_COLOR = '#e2e8f0';

export function poiColor(kind: string): string {
  return KIND_COLORS[kind] ?? DEFAULT_COLOR;
}

interface FeniPoisProps {
  pois: Poi[];
  selectedId: number | null;
  onSelect: (poi: Poi | null) => void;
}

export function FeniPois({ pois, selectedId, onSelect }: FeniPoisProps) {
  const ringRef = useRef<THREE.InstancedMesh>(null);
  const pinRef = useRef<THREE.InstancedMesh>(null);
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const placements = useMemo(
    () =>
      pois.map((poi) => {
        const [x, z] = projectLngLat(poi.coordinates.longitude, poi.coordinates.latitude);
        return { poi, x, z };
      }),
    [pois],
  );

  const colorPalette = useMemo(() => {
    const palette = pois.map((poi) => new THREE.Color(poiColor(poi.kind)));
    return palette.length > 0 ? palette : [new THREE.Color(DEFAULT_COLOR)];
  }, [pois]);

  // Instance matrices are static; the ring pulse animates per-frame scale.
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Per-instance kind colors (instanceColor buffer).
  useEffect(() => {
    const mesh = pinRef.current;
    if (!mesh) return;
    placements.forEach((_, index) => {
      mesh.setColorAt(index, colorPalette[index] ?? new THREE.Color(DEFAULT_COLOR));
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [placements, colorPalette]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ringRef.current) {
      placements.forEach(({ x, z }, index) => {
        const pulse = 1 + 0.18 * Math.sin(t * 2.1 + index * 0.7);
        dummy.position.set(x, 0.055, z);
        dummy.scale.setScalar(pulse);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.updateMatrix();
        ringRef.current?.setMatrixAt(index, dummy.matrix);
      });
      ringRef.current.instanceMatrix.needsUpdate = true;
    }
    if (pinRef.current) {
      placements.forEach(({ x, z }, index) => {
        const bob = 0.16 + 0.03 * Math.sin(t * 1.6 + index);
        dummy.position.set(x, bob, z);
        dummy.scale.setScalar(1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        pinRef.current?.setMatrixAt(index, dummy.matrix);
      });
      pinRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  if (placements.length === 0) return null;

  return (
    <group>
      {/* Ground rings */}
      <instancedMesh
        ref={ringRef}
        args={[undefined, undefined, placements.length]}
        onPointerMove={(event: ThreeEventWithInstance) => {
          event.stopPropagation();
          setHoveredId(placements[event.instanceId ?? -1]?.poi.id ?? null);
        }}
        onPointerOut={() => setHoveredId(null)}
        onClick={(event: ThreeEventWithInstance) => {
          event.stopPropagation();
          const hit = placements[event.instanceId ?? -1];
          onSelect(hit?.poi ?? null);
        }}
      >
        <ringGeometry args={[0.09, 0.16, 24]} />
        <meshBasicMaterial
          transparent
          opacity={0.75}
          side={THREE.DoubleSide}
          vertexColors={false}
          color={hoveredId === null ? '#ffffff' : '#ffffff'}
        />
      </instancedMesh>

      {/* Floating pins — per-kind colors via instanceColor */}
      <instancedMesh ref={pinRef} args={[undefined, undefined, placements.length]}>
        <sphereGeometry args={[0.055, 12, 12]} />
        <meshStandardMaterial roughness={0.35} metalness={0.2} />
      </instancedMesh>

      {/* Hover / selection card (single DOM node, cheap) */}
      {(hoveredId !== null || selectedId !== null) && (
        <Html
          position={(() => {
            const id = selectedId ?? hoveredId;
            const hit = placements.find((entry) => entry.poi.id === id);
            return [hit?.x ?? 0, 0.5, hit?.z ?? 0];
          })()}
          center
          distanceFactor={26}
          zIndexRange={[20, 10]}
        >
          <button
            type="button"
            onClick={() => {
              const id = selectedId ?? hoveredId;
              const hit = placements.find((entry) => entry.poi.id === id);
              if (hit) onSelect(hit.poi);
            }}
            className="pointer-events-auto max-w-56 rounded-xl border border-white/20 bg-night-950/90 px-3 py-2 text-left shadow-xl backdrop-blur"
          >
            <span className="block truncate text-xs font-semibold text-sand-50">
              {(() => {
                const id = selectedId ?? hoveredId;
                const hit = placements.find((entry) => entry.poi.id === id);
                return hit?.poi.name ?? '';
              })()}
            </span>
            {(() => {
              const id = selectedId ?? hoveredId;
              const hit = placements.find((entry) => entry.poi.id === id);
              const bn = hit?.poi.display_names.bn;
              return bn ? (
                <span className="block truncate text-[11px] text-sand-200/80">{bn}</span>
              ) : null;
            })()}
          </button>
        </Html>
      )}
    </group>
  );
}

/** Minimal structural typing for R3F pointer events on instanced meshes. */
interface ThreeEventWithInstance {
  instanceId?: number;
  stopPropagation: () => void;
}
