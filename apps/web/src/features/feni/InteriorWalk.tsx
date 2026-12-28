'use client';

/**
 * InteriorWalk (Phase 2 prototype, spec §13): first-person walkthrough of a
 * PROCEDURAL prototype interior. No authored GLB exists yet — per the
 * temporary-asset policy this geometry is clearly watermarked and must be
 * replaced by the Blender hero-asset pipeline in a later phase.
 *
 * Controls: pointer-lock mouse look (drei PointerLockControls) + WASD move.
 * Movement is clamped to a simple AABB set (corridor + rooms) so the walk
 * feels solid without a physics engine.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PointerLockControls } from '@react-three/drei';
import Link from 'next/link';

const ROOM_HEIGHT = 2.6;
const MOVE_SPEED = 2.4;

/** Corridor + three rooms footprint: axis-aligned boxes the player may stand in. */
const WALKABLE: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [
  { minX: -0.9, maxX: 0.9, minZ: -7.5, maxZ: 7.5 }, // corridor
  { minX: -5.4, maxX: -0.9, minZ: 2.2, maxZ: 7.5 }, // living room (west)
  { minX: 0.9, maxX: 5.4, minZ: 2.2, maxZ: 7.5 }, // master room (east)
  { minX: -5.4, maxX: 5.4, minZ: -7.5, maxZ: -2.6 }, // hall (north)
];

function clampToWalkable(position: THREE.Vector3): void {
  const inside = WALKABLE.some(
    (box) =>
      position.x >= box.minX &&
      position.x <= box.maxX &&
      position.z >= box.minZ &&
      position.z <= box.maxZ,
  );
  if (inside) return;

  // Step back into the nearest box (simple resolution).
  let best: { box: (typeof WALKABLE)[number]; dist: number; x: number; z: number } | null = null;
  for (const box of WALKABLE) {
    const x = THREE.MathUtils.clamp(position.x, box.minX + 0.25, box.maxX - 0.25);
    const z = THREE.MathUtils.clamp(position.z, box.minZ + 0.25, box.maxZ - 0.25);
    const dist = Math.hypot(x - position.x, z - position.z);
    if (best === null || dist < best.dist) best = { box, dist, x, z };
  }
  if (best) {
    position.x = best.x;
    position.z = best.z;
  }
}

const KEYS = new Set<string>();

function useKeyboardTracking(): void {
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      KEYS.add(event.code);
    };
    const up = (event: KeyboardEvent) => {
      KEYS.delete(event.code);
    };
    const blur = () => KEYS.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      KEYS.clear();
    };
  }, []);
}

function PlayerRig() {
  const { camera } = useThree();
  useKeyboardTracking();

  useEffect(() => {
    camera.position.set(0, 1.55, 6.8);
    camera.lookAt(0, 1.35, 0);
  }, [camera]);

  useFrame((_, delta) => {
    const step = MOVE_SPEED * delta;
    const move = new THREE.Vector3();
    if (KEYS.has('KeyW') || KEYS.has('ArrowUp')) move.z -= 1;
    if (KEYS.has('KeyS') || KEYS.has('ArrowDown')) move.z += 1;
    if (KEYS.has('KeyA') || KEYS.has('ArrowLeft')) move.x -= 1;
    if (KEYS.has('KeyD') || KEYS.has('ArrowRight')) move.x += 1;

    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(step);
      move.applyAxisAngle(new THREE.Vector3(0, 1, 0), camera.rotation.y);
      const next = camera.position.clone().add(move);
      next.y = 1.55;
      clampToWalkable(next);
      camera.position.copy(next);
    }
  });

  return null;
}

/** Walls with door gaps are assembled from box segments (AABB friendly). */
function Walls() {
  const segments = useMemo(() => {
    const list: { position: [number, number, number]; size: [number, number, number] }[] = [];
    const wall = (x1: number, z1: number, x2: number, z2: number, gap: [number, number, number, number] | null) => {
      // Split a straight wall into pieces around a door rectangle.
      const horizontal = Math.abs(x2 - x1) > Math.abs(z2 - z1);
      if (horizontal) {
        const [gx1, , gx2] = gap ?? [x1, 0, x1, 0];
        if (!gap) {
          list.push({
            position: [(x1 + x2) / 2, ROOM_HEIGHT / 2, z1],
            size: [Math.abs(x2 - x1), ROOM_HEIGHT, 0.24],
          });
        } else {
          if (gx1 > x1) {
            list.push({
              position: [(x1 + gx1) / 2, ROOM_HEIGHT / 2, z1],
              size: [gx1 - x1, ROOM_HEIGHT, 0.24],
            });
          }
          if (x2 > gx2) {
            list.push({
              position: [(gx2 + x2) / 2, ROOM_HEIGHT / 2, z1],
              size: [x2 - gx2, ROOM_HEIGHT, 0.24],
            });
          }
          // lintel above the door
          list.push({ position: [(gx1 + gx2) / 2, ROOM_HEIGHT - 0.35, z1], size: [gx2 - gx1, 0.7, 0.24] });
        }
      } else {
        if (!gap) {
          list.push({
            position: [x1, ROOM_HEIGHT / 2, (z1 + z2) / 2],
            size: [0.24, ROOM_HEIGHT, Math.abs(z2 - z1)],
          });
        } else {
          const [, gz1, , gz2] = gap;
          if (gz1 > z1) {
            list.push({
              position: [x1, ROOM_HEIGHT / 2, (z1 + gz1) / 2],
              size: [0.24, ROOM_HEIGHT, gz1 - z1],
            });
          }
          if (z2 > gz2) {
            list.push({
              position: [x1, ROOM_HEIGHT / 2, (gz2 + z2) / 2],
              size: [0.24, ROOM_HEIGHT, z2 - gz2],
            });
          }
          list.push({ position: [x1, ROOM_HEIGHT - 0.35, (gz1 + gz2) / 2], size: [0.24, 0.7, gz2 - gz1] });
        }
      }
    };

    // Outer shell
    wall(-5.6, -7.7, 5.6, -7.7, null);
    wall(-5.6, 7.7, 5.6, 7.7, null);
    wall(-5.6, -7.7, -5.6, 7.7, null);
    wall(5.6, -7.7, 5.6, 7.7, null);
    // Corridor walls with door gaps
    wall(-0.9, -7.7, -0.9, 7.7, [-0.9, 3.4, -0.9, 5.0]);
    wall(0.9, -7.7, 0.9, 7.7, [0.9, 3.4, 0.9, 5.0]);
    // North rooms divider
    wall(-5.6, -2.6, 5.6, -2.6, [-0.9, -2.6, 0.9, -2.6]);
    return list;
  }, []);

  return (
    <group>
      {segments.map((segment, index) => (
        <mesh key={index} position={segment.position}>
          <boxGeometry args={segment.size} />
          <meshStandardMaterial color="#e7e2d3" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

function Furniture() {
  return (
    <group>
      {/* Living room */}
      <mesh position={[-3.4, 0.22, 5.4]}>
        <boxGeometry args={[2.6, 0.44, 1.1]} />
        <meshStandardMaterial color="#7f9bb3" roughness={0.8} />
      </mesh>
      <mesh position={[-3.4, 0.28, 3.6]}>
        <boxGeometry args={[1.9, 0.55, 0.95]} />
        <meshStandardMaterial color="#c98a5e" roughness={0.75} />
      </mesh>
      <mesh position={[-4.6, 0.35, 5.2]}>
        <boxGeometry args={[0.42, 0.7, 0.42]} />
        <meshStandardMaterial color="#e7e2d3" roughness={0.85} />
      </mesh>
      {/* Master room */}
      <mesh position={[3.6, 0.25, 5.6]}>
        <boxGeometry args={[2.1, 0.5, 2.3]} />
        <meshStandardMaterial color="#b9b3a1" roughness={0.9} />
      </mesh>
      <mesh position={[5.0, 0.3, 3.1]}>
        <boxGeometry args={[0.8, 0.6, 1.4]} />
        <meshStandardMaterial color="#8a94a6" roughness={0.85} />
      </mesh>
      {/* Hall */}
      <mesh position={[0, 0.04, -5.2]}>
        <boxGeometry args={[3.4, 0.08, 1.9]} />
        <meshStandardMaterial color="#d9cdb4" roughness={0.85} />
      </mesh>
    </group>
  );
}

export function InteriorWalk() {
  const [locked, setLocked] = useState(false);

  return (
    <div className="absolute inset-0">
      <Canvas
        className="absolute inset-0"
        dpr={[1, 1.75]}
        camera={{ fov: 70, near: 0.05, far: 60, position: [0, 1.55, 6.8] }}
        onCreated={({ scene }) => {
          scene.background = new THREE.Color('#141210');
        }}
      >
        <hemisphereLight args={['#fff6e5', '#3a342b', 0.85]} />
        <directionalLight position={[3, 5, 2]} intensity={0.9} color={'#ffe9c4'} />
        <directionalLight position={[-4, 3, -2]} intensity={0.4} color={'#cfe4ff'} />

        {/* Floor + ceiling */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[11.4, 15.6]} />
          <meshStandardMaterial color="#9c8f77" roughness={0.9} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, ROOM_HEIGHT, 0]}>
          <planeGeometry args={[11.4, 15.6]} />
          <meshStandardMaterial color="#efe9dc" roughness={0.95} />
        </mesh>

        <Walls />
        <Furniture />
        <PlayerRig />
        <PointerLockControls
          selector="#interior-walk-canvas"
          onLock={() => setLocked(true)}
          onUnlock={() => setLocked(false)}
        />
      </Canvas>

      {/* Pointer-lock hint + watermark (DOM) */}
      <div className="pointer-events-none absolute inset-0 z-10">
        {!locked && (
          <div className="absolute inset-0 flex items-center justify-center bg-night-950/70">
            <div className="pointer-events-auto rounded-2xl border border-white/15 bg-night-950/90 px-8 py-6 text-center shadow-2xl">
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-amber-300">
                Prototype interior
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-sand-50">
                Click to enter the walkthrough
              </h2>
              <p className="mt-2 max-w-sm text-xs leading-relaxed text-sand-200/80">
                WASD / arrow keys to move, mouse to look, Esc to release. This is procedural
                placeholder geometry per the temporary-asset policy — authored Blender interiors
                replace it in a later phase.
              </p>
              <div className="mt-4 flex justify-center gap-2">
                <Link
                  href="/city/feni"
                  className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-sand-100 hover:bg-white/10"
                >
                  Back to city
                </Link>
              </div>
            </div>
          </div>
        )}
        <span className="absolute bottom-6 right-8 rotate-[-4deg] text-lg font-bold uppercase tracking-widest text-white/30">
          Prototype
        </span>
      </div>
    </div>
  );
}
