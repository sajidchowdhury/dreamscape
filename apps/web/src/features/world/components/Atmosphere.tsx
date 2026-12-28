/**
 * Atmosphere (BUILD-PLAN §7.1): sky gradient dome, fog, sun + hemisphere
 * light rig, soft shadows on mid/high tiers. R3F v9 applies ACESFilmic tone
 * mapping by default, so no extra gl setup is needed here.
 */

import { useMemo } from 'react';
import * as THREE from 'three';
import { useWorldStore } from '../store';
import { getQualityBudgets } from '../quality';

const SKY_VERTEX = /* glsl */ `
  varying vec3 vWorldPosition;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uTopColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uGlowColor;
  varying vec3 vWorldPosition;
  void main() {
    vec3 direction = normalize(vWorldPosition);
    float h = clamp(direction.y, -1.0, 1.0);
    float up = pow(max(h, 0.0), 0.55);
    // subtle warm-teal glow toward the Bay of Bengal (south, +z)
    float glow = pow(max(dot(direction, normalize(vec3(0.0, -0.12, 1.0))), 0.0), 6.0);
    vec3 color = mix(uHorizonColor, uTopColor, up);
    color = mix(color, uGlowColor, glow * 0.5 * (1.0 - up));
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function Atmosphere() {
  const qualityTier = useWorldStore((s) => s.qualityTier);
  const budgets = getQualityBudgets(qualityTier);

  const skyUniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color('#070d1a') },
      uHorizonColor: { value: new THREE.Color('#17253f') },
      uGlowColor: { value: new THREE.Color('#155e75') },
    }),
    [],
  );

  return (
    <>
      <fogExp2 attach="fog" args={['#0a1322', 0.0026]} />

      <mesh frustumCulled={false} renderOrder={-10}>
        <sphereGeometry args={[700, 32, 20]} />
        <shaderMaterial
          vertexShader={SKY_VERTEX}
          fragmentShader={SKY_FRAGMENT}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      <hemisphereLight args={['#334d7d', '#0d1730', 0.75]} />
      <ambientLight intensity={0.25} color="#1e293b" />
      <directionalLight
        // moonlit sun from the north-west — premium cool palette (spec §6)
        position={[-90, 130, 70]}
        intensity={1.7}
        color="#e8f1ff"
        castShadow={budgets.shadows}
        shadow-mapSize-width={budgets.shadowMapSize}
        shadow-mapSize-height={budgets.shadowMapSize}
        shadow-camera-left={-110}
        shadow-camera-right={110}
        shadow-camera-top={110}
        shadow-camera-bottom={-110}
        shadow-camera-near={20}
        shadow-camera-far={400}
        shadow-bias={-0.0004}
      />
    </>
  );
}
