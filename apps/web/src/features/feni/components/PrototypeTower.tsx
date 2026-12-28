'use client';

/**
 * PrototypeTower (spec §13 temporary-asset policy): the clearly labeled
 * showroom object standing in for the future Feni buildings. It is NOT placed
 * on real geography — the prototype property intentionally has no coordinates
 * — so it floats beside the city fabric as a display pedestal, watermarked.
 */

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Billboard, Html, Text } from '@react-three/drei';
import { useRouter } from 'next/navigation';

const TOWER_POSITION: [number, number, number] = [-44, 6.5, -34];

export function PrototypeTower({ interiorHref }: { interiorHref: string }) {
  const router = useRouter();
  const groupRef = useRef<THREE.Group>(null);
  const glyph = useMemo(() => ({ font: '/fonts/label-regular.woff' }), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.position.y = TOWER_POSITION[1] + Math.sin(t * 0.8) * 0.35;
      groupRef.current.rotation.y = t * 0.12;
    }
  });

  return (
    <group>
      <group ref={groupRef} position={TOWER_POSITION}>
        {/* Glass body */}
        <mesh castShadow>
          <boxGeometry args={[3.4, 9, 3.4]} />
          <meshPhysicalMaterial
            color="#9fd8ff"
            transparent
            opacity={0.32}
            roughness={0.15}
            metalness={0.1}
          />
        </mesh>
        {/* Floor slabs */}
        {[1.6, 3.4, 5.2, 7.0, 8.8].map((y) => (
          <mesh key={y} position={[0, y, 0]} scale={[1.03, 1, 1.03]}>
            <boxGeometry args={[3.4, 0.16, 3.4]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.6} />
          </mesh>
        ))}
        {/* Emissive edge */}
        <mesh scale={[1.06, 1, 1.06]}>
          <boxGeometry args={[3.4, 9, 3.4]} />
          <meshBasicMaterial color="#38bdf8" wireframe />
        </mesh>

        <Billboard position={[0, 6.4, 0]}>
          <Text
            font={glyph.font}
            fontSize={0.62}
            color="#fbbf24"
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.02}
            outlineColor="#1c1917"
          >
            PROTOTYPE
          </Text>
        </Billboard>
      </group>

      {/* Pedestal glow disc below the floating tower */}
      <mesh position={[TOWER_POSITION[0], 0.06, TOWER_POSITION[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.6, 2.6, 40]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>

      {/* CTA card (DOM) */}
      <group position={[TOWER_POSITION[0], 11.6, TOWER_POSITION[2]]}>
        <HtmlWithRouter interiorHref={interiorHref} navigate={router.push} />
      </group>
    </group>
  );
}

function HtmlWithRouter({
  interiorHref,
  navigate,
}: {
  interiorHref: string;
  navigate: (href: string) => void;
}) {
  return (
    <Html center distanceFactor={30} zIndexRange={[20, 10]}>
      <div className="pointer-events-auto w-64 rounded-2xl border border-white/20 bg-night-950/90 p-4 shadow-2xl backdrop-blur">
        <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-river-500">
          Dreamscape showroom
        </p>
        <p className="mt-1 text-sm font-semibold text-sand-50">
          Riverside Residency (prototype)
        </p>
        <p className="mt-1 text-[11px] leading-snug text-sand-200/80">
          Placeholder content per the temporary-asset policy — not a real listing.
        </p>
        <button
          type="button"
          onClick={() => navigate(interiorHref)}
          className="mt-3 w-full rounded-full bg-river-500 px-3 py-1.5 text-xs font-semibold text-night-950 transition-colors hover:bg-river-400"
        >
          Walk the prototype interior
        </button>
      </div>
    </Html>
  );
}
