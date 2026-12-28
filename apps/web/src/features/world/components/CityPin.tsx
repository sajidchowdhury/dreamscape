/**
 * CityPin (BUILD-PLAN §7.3): pulsing ring base + floating orb + SDF text
 * label. Position comes from the API city coordinates through the shared
 * projection. Hover scales 1 -> 1.15 and raises a DOM hover card; click
 * dispatches selectCity. All animation mutates refs inside useFrame — no
 * React state per frame (§7.2).
 */

import { useRef } from 'react';
import * as THREE from 'three';
import { Billboard, Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { City } from '@dreamscape/shared-types';
import { useWorldStore } from '../store';
import { projectLngLat } from '../lib/projection';
import { PLATE_THICKNESS } from '../lib/geoShapes';

const HOVER_SCALE = 1.15;

export function CityPin({ city }: { city: City }) {
  const selectCity = useWorldStore((s) => s.selectCity);
  const setHoveredCity = useWorldStore((s) => s.setHoveredCity);
  const selected = useWorldStore((s) => s.selectedCitySlug === city.slug);
  const hovered = useWorldStore((s) => s.hoveredCitySlug === city.slug);

  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const orbRef = useRef<THREE.Mesh>(null);

  const [x, z] = projectLngLat(city.coordinates.longitude, city.coordinates.latitude);
  const baseY = PLATE_THICKNESS + 0.04;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const pulse = 1 + Math.sin(t * 2.1) * 0.1;
    const target = (hovered || selected ? HOVER_SCALE : 1) * pulse;

    if (groupRef.current) {
      const next = THREE.MathUtils.damp(groupRef.current.scale.x, target, 9, 1 / 60);
      groupRef.current.scale.setScalar(next);
    }
    if (ringRef.current) {
      ringRef.current.scale.setScalar(1 + Math.sin(t * 1.7 + x) * 0.08);
    }
    if (orbRef.current) {
      orbRef.current.position.y = 2.5 + Math.sin(t * 1.3 + z * 0.1) * 0.28;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[x, 0, z]}
      onClick={(event) => {
        event.stopPropagation();
        selectCity(city.slug);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHoveredCity(city.slug);
      }}
      onPointerOut={() => setHoveredCity(null)}
    >
      {/* generous invisible hit area so hovering feels effortless */}
      <mesh position={[0, 2.2, 0]}>
        <sphereGeometry args={[2.6, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* ground ring */}
      <mesh ref={ringRef} position={[0, baseY, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
        <ringGeometry args={[0.95, 1.3, 48]} />
        <meshBasicMaterial
          color={selected ? '#f7f4ee' : '#38bdf8'}
          transparent
          opacity={0.9}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* floating orb */}
      <mesh ref={orbRef} position={[0, 2.5, 0]} castShadow>
        <sphereGeometry args={[0.5, 20, 20]} />
        <meshStandardMaterial
          color="#bae6fd"
          emissive="#38bdf8"
          emissiveIntensity={1.6}
          roughness={0.25}
          metalness={0.1}
        />
      </mesh>

      {/* SDF label (Latin name; Bengali name appears in the DOM hover card) */}
      <Billboard position={[0, 4.6, 0]}>
        <Text
          fontSize={2.0}
          color={selected ? '#f7f4ee' : '#e6dcc8'}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.09}
          outlineColor="#0b1120"
          font="/fonts/label-regular.woff"
          renderOrder={5}
        >
          {city.name}
        </Text>
      </Billboard>
    </group>
  );
}
