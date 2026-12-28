/**
 * CloudSystem (BUILD-PLAN §7.4): three depth layers of instanced puffs
 * drifting on a wind vector with wrap-around bounds. One "messenger" cloud
 * fades in the cloud message from /api/v1/world/config every 25-40 s
 * (max 1 visible, 1.2 s fade) — editable in Filament without a redeploy.
 */

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Billboard, Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { WorldConfig } from '@dreamscape/shared-types';
import { useWorldStore } from '../store';
import { getQualityBudgets } from '../quality';

const BOUNDS = { minX: -118, maxX: 118, minZ: -130, maxZ: 100 };
const WIND = new THREE.Vector3(0.55, 0, 0.22);
const LAYER_HEIGHTS = [24, 32, 41];
const MESSAGE_VISIBLE_S = 6.5;
const MESSAGE_FADE_S = 1.2;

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

interface Puff {
  position: THREE.Vector3;
  scale: THREE.Vector3;
  driftPhase: number;
}

export function CloudSystem({ config }: { config: WorldConfig }) {
  const qualityTier = useWorldStore((s) => s.qualityTier);
  const budgets = getQualityBudgets(qualityTier);

  const puffs = useMemo<Puff[]>(() => {
    const random = mulberry32(777);
    return Array.from({ length: budgets.clouds }, (_, index) => {
      const layer = index % 3;
      return {
        position: new THREE.Vector3(
          BOUNDS.minX + random() * (BOUNDS.maxX - BOUNDS.minX),
          LAYER_HEIGHTS[layer] + (random() - 0.5) * 4,
          BOUNDS.minZ + random() * (BOUNDS.maxZ - BOUNDS.minZ),
        ),
        scale: new THREE.Vector3(4 + random() * 4.5, 1.3 + random() * 1.1, 3 + random() * 3.5),
        driftPhase: random() * Math.PI * 2,
      };
    });
  }, [budgets.clouds]);

  const meshRef = useRef<THREE.InstancedMesh>(null);
  const messengerRef = useRef<THREE.Group>(null);
  const messageTextRef = useRef<THREE.Mesh | null>(null);

  // message cycle state (refs — no React state per frame; randomized lazily
  // inside useFrame to keep render pure)
  const message = useRef({
    initialized: false,
    nextIn: 0,
    visibleFor: 0,
    showing: false,
  });

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, delta) => {
    const clamped = Math.min(delta, 0.1);
    const mesh = meshRef.current;

    if (mesh) {
      puffs.forEach((puff, index) => {
        puff.position.addScaledVector(WIND, clamped);
        // gentle vertical breathing per layer
        puff.position.y += Math.sin(puff.driftPhase + performance.now() / 4000) * 0.004;
        if (puff.position.x > BOUNDS.maxX) puff.position.x = BOUNDS.minX;
        if (puff.position.z > BOUNDS.maxZ) puff.position.z = BOUNDS.minZ;
        if (puff.position.z < BOUNDS.minZ) puff.position.z = BOUNDS.maxZ;

        dummy.position.copy(puff.position);
        dummy.scale.copy(puff.scale);
        dummy.rotation.set(0, puff.driftPhase, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;

      // messenger cloud = first instance; the billboard follows it
      if (messengerRef.current) {
        messengerRef.current.position.copy(puffs[0].position).add(new THREE.Vector3(0, 6.5, 0));
      }
    }

    const cycle = message.current;
    if (!cycle.initialized) {
      cycle.initialized = true;
      cycle.nextIn = config.scene.animation.cloud_message_min_s + Math.random() * 3;
    }
    if (!cycle.showing) {
      cycle.nextIn -= clamped;
      if (cycle.nextIn <= 0) {
        cycle.showing = true;
        cycle.visibleFor = 0;
      }
    } else {
      cycle.visibleFor += clamped;
      if (cycle.visibleFor >= MESSAGE_VISIBLE_S) {
        cycle.showing = false;
        cycle.nextIn =
          config.scene.animation.cloud_message_min_s +
          Math.random() * (config.scene.animation.cloud_message_max_s - config.scene.animation.cloud_message_min_s);
      }
    }

    const material = messageTextRef.current?.material as THREE.MeshBasicMaterial | undefined;
    if (material) {
      const fade =
        cycle.showing
          ? Math.min(1, Math.min(cycle.visibleFor, MESSAGE_VISIBLE_S - cycle.visibleFor) / MESSAGE_FADE_S)
          : 0;
      material.opacity = Math.max(0, fade);
      material.visible = material.opacity > 0.01;
    }
  });

  return (
    <group>
      <instancedMesh ref={meshRef} args={[undefined, undefined, budgets.clouds]}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#d7e3f4" roughness={1} transparent opacity={0.42} depthWrite={false} />
      </instancedMesh>

      <group ref={messengerRef}>
        <Billboard>
          <Text
            ref={messageTextRef}
            fontSize={2.4}
            maxWidth={46}
            textAlign="center"
            color="#f7f4ee"
            outlineWidth={0.08}
            outlineColor="#0b1120"
            font="/fonts/label-regular.woff"
            renderOrder={6}
          >
            {config.scene.messages.cloud}
          </Text>
        </Billboard>
      </group>
    </group>
  );
}
