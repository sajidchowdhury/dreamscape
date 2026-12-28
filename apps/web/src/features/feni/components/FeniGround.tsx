'use client';

/**
 * FeniGround (BUILD-PLAN §14 Phase 2): the real city fabric.
 *
 * Everything here comes from the committed OSM snapshot (feni.json):
 * upazila boundary plate, road ribbons (width/color by road class), water
 * areas and ~11.8k real building footprints merged into few draw calls.
 *
 * Honesty rules (spec §13): building heights use mapped levels where OSM has
 * them, otherwise the documented prototype default (1 level). Roads/water are
 * real centre lines and footprints, simplified at build time.
 */

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cityFrameBounds } from '../lib/projection';
import {
  CITY_PLATE_TOP_Y,
  buildings,
  buildingHeightUnits,
  roads,
  waterAreas,
} from '../lib/feni-data';

const PLATE_THICKNESS = 0.8;
const PLATE_COLOR = '#16324a';
const ROAD_GROUPS: { kinds: string[]; color: string; halfWidth: number; y: number }[] = [
  { kinds: ['trunk', 'primary'], color: '#e8c37a', halfWidth: 0.11, y: 0.03 },
  { kinds: ['secondary', 'tertiary'], color: '#c9a06b', halfWidth: 0.08, y: 0.026 },
  { kinds: ['residential', 'street', 'pedestrian'], color: '#87a2b8', halfWidth: 0.05, y: 0.022 },
  { kinds: ['service', 'track'], color: '#5c7488', halfWidth: 0.032, y: 0.018 },
];
const WATER_COLOR = '#1f6f8f';
const BUILDING_ROOF_COLOR = '#d9cdb4';
const BUILDING_SIDE_COLOR = '#8f8570';

/** Shape helper: ring -> THREE.Shape with y-up mapping (world +z = shape -y). */
function shapeFromRing(ring: readonly (readonly number[])[]): THREE.Shape {
  return new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
}

/**
 * Decorative diorama base: a rounded plate spanning the city frame. This is
 * presentation, not geography (spec §5.4 allows documented non-geographic
 * stylization) — the real OSM fabric (roads/water/buildings) sits on top.
 */
function dioramaPlateShape(): THREE.Shape {
  const pad = 5;
  const radius = 7;
  const { minX, maxX, minZ, maxZ } = cityFrameBounds;
  const x0 = minX - pad;
  const x1 = maxX + pad;
  const z0 = minZ - pad;
  const z1 = maxZ + pad;
  const shape = new THREE.Shape();
  shape.moveTo(x0 + radius, -z0);
  shape.lineTo(x1 - radius, -z0);
  shape.absarc(x1 - radius, -z0 - radius, radius, Math.PI / 2, 0, true);
  shape.lineTo(x1, -z1 + radius);
  shape.absarc(x1 - radius, -z1 + radius, radius, 0, -Math.PI / 2, true);
  shape.lineTo(x0 + radius, -z1);
  shape.absarc(x0 + radius, -z1 + radius, radius, -Math.PI / 2, -Math.PI, true);
  shape.lineTo(x0, -z0 - radius);
  shape.absarc(x0 + radius, -z0 - radius, radius, Math.PI, Math.PI / 2, true);
  shape.closePath();
  return shape;
}

/** Flat ribbon mesh along a polyline with a half-width offset each side. */
function ribbonGeometry(
  coords: readonly (readonly number[])[],
  halfWidth: number,
): THREE.BufferGeometry | null {
  if (coords.length < 2) return null;

  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < coords.length; i++) {
    const [x, z] = coords[i] as [number, number];
    const prev = coords[Math.max(0, i - 1)] as [number, number];
    const next = coords[Math.min(coords.length - 1, i + 1)] as [number, number];
    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    // perpendicular in the XZ plane
    const px = (-dz / len) * halfWidth;
    const pz = (dx / len) * halfWidth;
    positions.push(x + px, 0, z + pz, x - px, 0, z - pz);
  }

  for (let i = 0; i < coords.length - 1; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return geometry;
}

/** Merge road ribbons per class group -> { geometry, color, y } meshes. */
function useRoadGroups() {
  return useMemo(
    () =>
      ROAD_GROUPS.map((group) => {
        const geometries: THREE.BufferGeometry[] = [];
        for (const road of roads) {
          if (!group.kinds.includes(road.kind)) continue;
          const geometry = ribbonGeometry(road.coords, group.halfWidth);
          if (geometry) geometries.push(geometry);
        }
        const merged = mergeGeometries(geometries, false);
        geometries.forEach((geometry) => geometry.dispose());
        return { ...group, geometry: merged };
      }),
    [],
  );
}

export function FeniGround({ withWalls }: { withWalls: boolean }) {
  const roadGroups = useRoadGroups();

  const plate = useMemo(() => {
    const shape = dioramaPlateShape();
    return new THREE.ExtrudeGeometry(shape, {
      depth: PLATE_THICKNESS,
      bevelEnabled: true,
      bevelThickness: 0.18,
      bevelSize: 0.5,
      bevelSegments: 2,
      curveSegments: 6,
    });
  }, []);

  const water = useMemo(() => {
    const geometries = waterAreas.map(
      (polygon) => new THREE.ShapeGeometry(shapeFromRing(polygon.exterior), 1),
    );
    const merged = mergeGeometries(geometries, false);
    geometries.forEach((geometry) => geometry.dispose());
    return merged;
  }, []);

  const fabric = useMemo(() => {
    const geometries: THREE.BufferGeometry[] = [];
    for (const building of buildings) {
      const shape = shapeFromRing(building.exterior);
      const height = Math.max(buildingHeightUnits(building), 0.045);
      if (withWalls) {
        geometries.push(
          new THREE.ExtrudeGeometry(shape, {
            depth: height,
            bevelEnabled: false,
            curveSegments: 1,
          }),
        );
      } else {
        // Low tier: roofs only — the fabric reads the same from typical
        // viewing distances and stays inside the mobile budget.
        geometries.push(new THREE.ShapeGeometry(shape, 1));
      }
    }
    const merged = mergeGeometries(geometries, false);
    geometries.forEach((geometry) => geometry.dispose());
    return merged;
  }, [withWalls]);

  // Full disposal on unmount (BUILD-PLAN §8 cleanup rule).
  useEffect(() => {
    return () => {
      plate?.dispose();
      water?.dispose();
      fabric?.dispose();
      roadGroups.forEach((group) => group.geometry?.dispose());
    };
  }, [plate, water, fabric, roadGroups]);

  return (
    <group>
      {/* Plate: extruded boundary rotated flat, top at y = 0. Extrude caps get
          material 0 (top+bottom), walls get material 1 (the visible skirt). */}
      {plate && (
        <mesh geometry={plate} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <meshStandardMaterial attach="material-0" color={PLATE_COLOR} roughness={0.92} />
          <meshStandardMaterial attach="material-1" color={PLATE_COLOR} roughness={0.98} />
        </mesh>
      )}

      {/* Water areas (ponds/dighis) slightly above the plate top */}
      {water && (
        <mesh
          geometry={water}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, CITY_PLATE_TOP_Y + 0.012, 0]}
        >
          <meshStandardMaterial color={WATER_COLOR} roughness={0.25} metalness={0.1} />
        </mesh>
      )}

      {/* Road ribbons: real centre lines, class-colored, raised to avoid z-fighting */}
      {roadGroups.map((group, index) =>
        group.geometry ? (
          <mesh
            key={index}
            geometry={group.geometry}
            position={[0, CITY_PLATE_TOP_Y + group.y, 0]}
          >
            <meshStandardMaterial color={group.color} roughness={0.9} />
          </mesh>
        ) : null,
      )}

      {/* Building fabric: one merged mesh. Extrude caps -> roof color (0),
          side walls -> facade color (1). Roofs-only on low tier. */}
      {fabric && (
        <mesh
          geometry={fabric}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, CITY_PLATE_TOP_Y + 0.045, 0]}
          castShadow={withWalls}
        >
          {withWalls ? (
            <>
              <meshStandardMaterial attach="material-0" color={BUILDING_ROOF_COLOR} roughness={0.9} />
              <meshStandardMaterial attach="material-1" color={BUILDING_SIDE_COLOR} roughness={0.95} />
            </>
          ) : (
            <meshStandardMaterial color={BUILDING_ROOF_COLOR} roughness={0.9} />
          )}
        </mesh>
      )}
    </group>
  );
}
