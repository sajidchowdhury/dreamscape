/**
 * AirplaneSystem (BUILD-PLAN §7.4): one plane on a curved CatmullRom crossing
 * of the country with banking and a fading contrail (drei Trail); the
 * airplane message from /api/v1/world/config appears every 45-70 s.
 */

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Billboard, Text, Trail } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { WorldConfig } from '@dreamscape/shared-types';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const LOOP_SECONDS = 26;
const MESSAGE_VISIBLE_S = 7;
const MESSAGE_FADE_S = 1.2;

/** Crossing path over the country (decorative flight, not real air traffic). */
const WAYPOINTS = [
  new THREE.Vector3(-96, 15, -72),
  new THREE.Vector3(-10, 17, -46),
  new THREE.Vector3(66, 16, -6),
  new THREE.Vector3(36, 14, 52),
  new THREE.Vector3(-48, 15, 40),
  new THREE.Vector3(-88, 16, -16),
];

function buildPlaneGeometry(): THREE.BufferGeometry {
  const fuselage = new THREE.ConeGeometry(0.55, 3.2, 8);
  fuselage.rotateX(Math.PI / 2); // point along +z
  fuselage.translate(0, 0, -0.4);
  const wing = new THREE.BoxGeometry(4.6, 0.1, 0.9);
  wing.translate(0, 0, 0.2);
  const tailFin = new THREE.BoxGeometry(0.1, 0.8, 0.6);
  tailFin.translate(0, 0.35, -1.4);
  const tailWing = new THREE.BoxGeometry(1.7, 0.08, 0.5);
  tailWing.translate(0, 0.05, -1.35);
  const merged = mergeGeometries([fuselage, wing, tailFin, tailWing], false);
  [fuselage, wing, tailFin, tailWing].forEach((geometry) => geometry.dispose());
  return merged;
}

export function AirplaneSystem({ config }: { config: WorldConfig }) {
  const planeRef = useRef<THREE.Mesh>(null);
  const bannerRef = useRef<THREE.Group>(null);
  const messageTextRef = useRef<THREE.Mesh | null>(null);

  const geometry = useMemo(() => buildPlaneGeometry(), []);
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(WAYPOINTS, true, 'catmullrom', 0.4),
    [],
  );

  const flight = useRef({ t: 0 });
  const message = useRef({
    nextIn: config.scene.animation.airplane_min_s * 0.4, // first pass fairly soon
    visibleFor: 0,
    showing: false,
  });

  const scratch = useMemo(
    () => ({
      tangent: new THREE.Vector3(),
      nextTangent: new THREE.Vector3(),
      up: new THREE.Vector3(0, 1, 0),
      matrix: new THREE.Matrix4(),
      targetQuat: new THREE.Quaternion(),
      rollQuat: new THREE.Quaternion(),
      position: new THREE.Vector3(),
      zAxis: new THREE.Vector3(),
      xAxis: new THREE.Vector3(),
      yAxis: new THREE.Vector3(),
    }),
    [],
  );

  useFrame((_, delta) => {
    const clamped = Math.min(delta, 0.1);
    const plane = planeRef.current;
    if (!plane) return;

    flight.current.t = (flight.current.t + clamped / LOOP_SECONDS) % 1;
    const t = flight.current.t;

    curve.getPointAt(t, scratch.position);
    plane.position.copy(scratch.position);

    // orientation: tangent-aligned with banking into the turn
    curve.getTangentAt(t, scratch.tangent).normalize();
    curve.getTangentAt((t + 0.01) % 1, scratch.nextTangent).normalize();

    scratch.zAxis.copy(scratch.tangent);
    scratch.xAxis.crossVectors(scratch.up, scratch.zAxis).normalize();
    scratch.yAxis.crossVectors(scratch.zAxis, scratch.xAxis).normalize();
    scratch.matrix.makeBasis(scratch.xAxis, scratch.yAxis, scratch.zAxis);
    scratch.targetQuat.setFromRotationMatrix(scratch.matrix);

    const turnRate = scratch.tangent.angleTo(scratch.nextTangent) / clamped;
    const roll = THREE.MathUtils.clamp(turnRate * 1.4, 0, 0.6);
    scratch.rollQuat.setFromAxisAngle(scratch.zAxis, roll);
    scratch.targetQuat.multiply(scratch.rollQuat);

    plane.quaternion.slerp(scratch.targetQuat, Math.min(1, clamped * 6));

    // banner message cycle
    const cycle = message.current;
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
          config.scene.animation.airplane_min_s +
          Math.random() * (config.scene.animation.airplane_max_s - config.scene.animation.airplane_min_s);
      }
    }

    if (bannerRef.current) {
      bannerRef.current.position.copy(plane.position).add(new THREE.Vector3(0, 3.4, 0));
    }
    const material = messageTextRef.current?.material as THREE.MeshBasicMaterial | undefined;
    if (material) {
      const fade = cycle.showing
        ? Math.max(0, Math.min(1, Math.min(cycle.visibleFor, MESSAGE_VISIBLE_S - cycle.visibleFor) / MESSAGE_FADE_S))
        : 0;
      material.opacity = fade;
      material.visible = fade > 0.01;
    }
  });

  return (
    <group>
      <Trail width={2.6} length={12} decay={1.1} attenuation={(width) => width * width} color="#b6c6de">
        <mesh ref={planeRef} geometry={geometry}>
          <meshStandardMaterial color="#dbe4f0" roughness={0.5} metalness={0.15} />
        </mesh>
      </Trail>

      <group ref={bannerRef}>
        <Billboard>
          <Text
            ref={messageTextRef}
            fontSize={2.1}
            maxWidth={40}
            textAlign="center"
            color="#f7f4ee"
            outlineWidth={0.08}
            outlineColor="#0b1120"
            font="/fonts/label-regular.woff"
            renderOrder={6}
          >
            {config.scene.messages.airplane}
          </Text>
        </Billboard>
      </group>
    </group>
  );
}
