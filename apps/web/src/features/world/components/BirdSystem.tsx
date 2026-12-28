/**
 * BirdSystem (BUILD-PLAN §7.4): two small flocks looping around slow drifting
 * centers. Wing flap runs per-instance; heading changes at randomized
 * intervals; a subset slerps its heading toward the camera. Subtle and
 * charming, never chaotic. 2 draw calls total (bodies + wings instanced).
 */

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useWorldStore } from '../store';
import { getQualityBudgets } from '../quality';

const FLOCK_CENTERS = [
  new THREE.Vector3(38, 23, -34),
  new THREE.Vector3(-36, 19, 24),
];

interface BirdState {
  flock: number;
  angle: number;
  radius: number;
  speed: number;
  height: number;
  phase: number;
  turnsTowardCamera: boolean;
  speedChangeIn: number;
  targetSpeed: number;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function BirdSystem() {
  const qualityTier = useWorldStore((s) => s.qualityTier);
  const budgets = getQualityBudgets(qualityTier);

  const birds = useMemo<BirdState[]>(() => {
    const random = mulberry32(20260102);
    return Array.from({ length: budgets.birds }, (_, index) => {
      const flock = index % 2;
      return {
        flock,
        angle: random() * Math.PI * 2,
        radius: 7 + random() * 9,
        speed: (0.32 + random() * 0.22) * (random() > 0.5 ? 1 : -1),
        height: FLOCK_CENTERS[flock].y + (random() - 0.5) * 3,
        phase: random() * Math.PI * 2,
        turnsTowardCamera: index % 3 === 0,
        speedChangeIn: 4 + random() * 5,
        targetSpeed: 1,
      };
    });
  }, [budgets.birds]);

  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const wingRef = useRef<THREE.InstancedMesh>(null);

  const scratch = useMemo(
    () => ({
      dummy: new THREE.Object3D(),
      position: new THREE.Vector3(),
      quaternion: new THREE.Quaternion(),
      wingQuat: new THREE.Quaternion(),
      scale: new THREE.Vector3(1, 1, 1),
      toCamera: new THREE.Quaternion(),
      tangent: new THREE.Vector3(),
      up: new THREE.Vector3(0, 1, 0),
    }),
    [],
  );

  useFrame(({ camera }, delta) => {
    const clamped = Math.min(delta, 0.1);
    const t = performance.now() / 1000;
    const bodies = bodyRef.current;
    const wings = wingRef.current;
    if (!bodies || !wings) return;

    birds.forEach((bird, index) => {
      // randomized heading (speed) changes
      bird.speedChangeIn -= clamped;
      if (bird.speedChangeIn <= 0) {
        bird.speedChangeIn = 4 + Math.random() * 6;
        bird.targetSpeed = 0.6 + Math.random() * 0.9;
      }
      bird.speed *= 1 + (bird.targetSpeed - 1) * Math.min(1, clamped * 2);
      bird.angle += bird.speed * clamped * 0.35;

      scratch.position.set(
        FLOCK_CENTERS[bird.flock].x + Math.cos(bird.angle) * bird.radius,
        bird.height + Math.sin(t * 1.1 + bird.phase) * 0.5,
        FLOCK_CENTERS[bird.flock].z + Math.sin(bird.angle) * bird.radius,
      );
      scratch.tangent.set(-Math.sin(bird.angle), 0, Math.cos(bird.angle)).multiplyScalar(Math.sign(bird.speed) || 1);

      scratch.quaternion.setFromRotationMatrix(
        new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), scratch.tangent, scratch.up),
      );
      if (bird.turnsTowardCamera) {
        // slerp a subset of the flock toward the camera
        scratch.toCamera.setFromRotationMatrix(
          new THREE.Matrix4().lookAt(scratch.position, camera.position, scratch.up),
        );
        scratch.quaternion.slerp(scratch.toCamera, 0.5);
      }

      scratch.dummy.position.copy(scratch.position);
      scratch.dummy.quaternion.copy(scratch.quaternion);
      scratch.dummy.scale.setScalar(1);
      scratch.dummy.updateMatrix();
      bodies.setMatrixAt(index, scratch.dummy.matrix);

      // wings: two instances per bird, mirrored flap around local x
      const flap = Math.sin(t * 9 + bird.phase) * 0.7;
      for (let side = 0; side < 2; side++) {
        scratch.wingQuat.setFromAxisAngle(new THREE.Vector3(1, 0, 0), flap * (side === 0 ? 1 : -1));
        scratch.dummy.quaternion.copy(scratch.quaternion).multiply(scratch.wingQuat);
        const wingOffset = new THREE.Vector3(side === 0 ? 0.45 : -0.45, 0, 0).applyQuaternion(
          scratch.dummy.quaternion,
        );
        scratch.dummy.position.copy(scratch.position).add(wingOffset);
        scratch.dummy.scale.set(1, 1, side === 0 ? 1 : -1);
        scratch.dummy.updateMatrix();
        wings.setMatrixAt(index * 2 + side, scratch.dummy.matrix);
      }
    });

    bodies.instanceMatrix.needsUpdate = true;
    wings.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={bodyRef} args={[undefined, undefined, budgets.birds]}>
        <coneGeometry args={[0.16, 0.7, 5]} />
        <meshBasicMaterial color="#0f1e33" />
      </instancedMesh>
      <instancedMesh ref={wingRef} args={[undefined, undefined, budgets.birds * 2]}>
        <planeGeometry args={[0.9, 0.34]} />
        <meshBasicMaterial color="#132540" side={THREE.DoubleSide} transparent opacity={0.92} />
      </instancedMesh>
    </group>
  );
}
