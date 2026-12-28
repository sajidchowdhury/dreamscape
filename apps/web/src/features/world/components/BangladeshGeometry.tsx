/**
 * BangladeshGeometry (BUILD-PLAN §7.1): real-silhouette extruded plate with
 * bevel (THREE.Shape -> ExtrudeGeometry), coastline glow (fat lines), rivers
 * as merged tube ribbons along real Natural Earth centerlines, lakes, and
 * instanced low-poly trees.
 *
 * Geometry comes exclusively from the committed build-time data (ADR-003).
 * Tree placement is decorative and non-geographic by design (documented).
 */

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { useWorldStore } from '../store';
import { getQualityBudgets } from '../quality';
import {
  PLATE_THICKNESS,
  buildLakeShapes,
  buildRiverCurves,
  buildSilhouetteShapes,
  coastlineLoops,
} from '../lib/geoShapes';
import { isInsideSilhouette, worldBounds } from '../lib/projection';

/** Deterministic PRNG so tree placement is stable across reloads. */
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

const PLATE_TOP_COLOR = '#1c4532';
const PLATE_SIDE_COLOR = '#0f2033';
const RIVER_COLOR = '#22d3ee';

export function BangladeshGeometry() {
  const qualityTier = useWorldStore((s) => s.qualityTier);
  const budgets = getQualityBudgets(qualityTier);

  const plateGeometry = useMemo(() => {
    const shapes = buildSilhouetteShapes();
    const geometries = shapes.map((shape) =>
      new THREE.ExtrudeGeometry(shape, {
        depth: PLATE_THICKNESS,
        bevelEnabled: true,
        bevelThickness: 0.3,
        bevelSize: 0.35,
        bevelSegments: 2,
        curveSegments: 2,
      }),
    );
    const merged = mergeGeometries(geometries, false);
    geometries.forEach((geometry) => geometry.dispose());
    // The extrusion is built in the shape plane (x, y) with +z thickness;
    // lying it flat around -PI/2 maps shape y to world -z (north = -z).
    merged.rotateX(-Math.PI / 2);
    return merged;
  }, []);

  const riverGeometry = useMemo(() => {
    const curves = buildRiverCurves();
    const geometries = curves.map(
      (curve) =>
        new THREE.TubeGeometry(
          curve,
          Math.max(24, Math.floor(curve.getLength() / 1.2)),
          0.18,
          5,
          false,
        ),
    );
    const merged = mergeGeometries(geometries, false);
    geometries.forEach((geometry) => geometry.dispose());
    return merged;
  }, []);

  const lakeGeometry = useMemo(() => {
    const shapes = buildLakeShapes();
    const geometries = shapes.map((shape) => new THREE.ShapeGeometry(shape, 2));
    const merged = mergeGeometries(geometries, false);
    geometries.forEach((geometry) => geometry.dispose());
    merged.rotateX(-Math.PI / 2);
    return merged;
  }, []);

  const treeTransforms = useMemo(() => {
    const random = mulberry32(20260101);
    const transforms: { position: [number, number, number]; scale: number; rotation: number }[] = [];
    let attempts = 0;
    while (transforms.length < budgets.trees && attempts < budgets.trees * 60) {
      attempts += 1;
      const x = worldBounds.minX + random() * (worldBounds.maxX - worldBounds.minX);
      const z = worldBounds.minY + random() * (worldBounds.maxY - worldBounds.minY);
      if (!isInsideSilhouette(x, z)) continue;
      // keep clear of the coastline glow ring by sampling interior mass only
      transforms.push({
        position: [x, PLATE_THICKNESS, z],
        scale: 0.7 + random() * 0.9,
        rotation: random() * Math.PI * 2,
      });
    }
    return transforms;
  }, [budgets.trees]);

  const crownRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const yAxis = new THREE.Vector3(0, 1, 0);

    treeTransforms.forEach((tree, index) => {
      quaternion.setFromAxisAngle(yAxis, tree.rotation);
      scale.setScalar(tree.scale);

      position.set(tree.position[0], tree.position[1] + 1.15 * tree.scale, tree.position[2]);
      matrix.compose(position, quaternion, scale);
      crownRef.current?.setMatrixAt(index, matrix);

      position.set(tree.position[0], tree.position[1] + 0.3 * tree.scale, tree.position[2]);
      scale.setScalar(tree.scale * 0.7);
      matrix.compose(position, quaternion, scale);
      trunkRef.current?.setMatrixAt(index, matrix);
    });

    if (crownRef.current) crownRef.current.instanceMatrix.needsUpdate = true;
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
  }, [treeTransforms]);

  // R3F disposes JSX-declared objects; dispose the programmatic merges here.
  useEffect(
    () => () => {
      plateGeometry.dispose();
      riverGeometry.dispose();
      lakeGeometry.dispose();
    },
    [plateGeometry, riverGeometry, lakeGeometry],
  );

  const coastline = useMemo(() => coastlineLoops(), []);

  return (
    <group>
      {/* Country plate — real silhouette, beveled edge */}
      <mesh geometry={plateGeometry} receiveShadow castShadow={budgets.shadows}>
        <meshStandardMaterial
          attach="material-0"
          color={PLATE_TOP_COLOR}
          roughness={0.95}
          metalness={0.02}
        />
        <meshStandardMaterial attach="material-1" color={PLATE_SIDE_COLOR} roughness={0.9} />
      </mesh>

      {/* Lakes (Natural Earth) */}
      <mesh geometry={lakeGeometry} position={[0, PLATE_THICKNESS + 0.03, 0]}>
        <meshStandardMaterial color="#134e6f" roughness={0.35} metalness={0.1} transparent opacity={0.95} />
      </mesh>

      {/* Rivers — merged tubes along real centerlines */}
      <mesh geometry={riverGeometry}>
        <meshStandardMaterial
          color={RIVER_COLOR}
          emissive={RIVER_COLOR}
          emissiveIntensity={0.32}
          roughness={0.4}
          transparent
          opacity={0.9}
        />
      </mesh>

      {/* Coastline glow — inner crisp line + wide soft halo */}
      {coastline.map((loop, index) => (
        <group key={index} position={[0, PLATE_THICKNESS + 0.05, 0]}>
          <Line
            points={loop.map(([x, z]) => new THREE.Vector3(x, 0, z))}
            color="#7dd3fc"
            lineWidth={1.6}
            transparent
            opacity={0.85}
            depthWrite={false}
          />
          <Line
            points={loop.map(([x, z]) => new THREE.Vector3(x, 0, z))}
            color="#0ea5e9"
            lineWidth={5}
            transparent
            opacity={0.16}
            depthWrite={false}
          />
        </group>
      ))}

      {/* Decorative low-poly trees (non-geographic, deterministic placement) */}
      {treeTransforms.length > 0 && (
        <>
          <instancedMesh ref={crownRef} args={[undefined, undefined, treeTransforms.length]} castShadow={budgets.shadows}>
            <coneGeometry args={[0.55, 1.7, 6]} />
            <meshStandardMaterial color="#166534" roughness={0.9} flatShading />
          </instancedMesh>
          <instancedMesh ref={trunkRef} args={[undefined, undefined, treeTransforms.length]}>
            <cylinderGeometry args={[0.09, 0.12, 0.7, 5]} />
            <meshStandardMaterial color="#3f2d20" roughness={1} />
          </instancedMesh>
        </>
      )}
    </group>
  );
}
