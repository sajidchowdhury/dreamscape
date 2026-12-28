/**
 * CameraController (BUILD-PLAN §7.1/§7.5).
 *
 * State machine: INTRO -> WORLD_VIEW -> CITY_APPROACH -> CITY_FOCUS.
 * - WORLD_VIEW: damped pointer parallax (± config.parallax_strength), wheel
 *   dolly clamped to config camera distances (55-150 scene units).
 * - CITY_APPROACH: GSAP timeline (config.focus_duration_s, power2.inOut):
 *   dolly-in + slight orbit + look-at offset above the pin; ends in
 *   CITY_FOCUS. Reduced motion: instant snap (the DOM overlay cross-fades).
 * - All motion mutates refs; camera transitions advance on the R3F render
 *   loop through the single-RAF GSAP driver (§7.2, §7.5).
 */

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import type { City, WorldConfig } from '@dreamscape/shared-types';
import { useWorldStore } from '../store';
import { advanceTimelines, playOnRenderLoop } from '../lib/gsapLoop';
import { projectLngLat } from '../lib/projection';

const WORLD_TARGET = new THREE.Vector3(0, 0, 4);
/** Elevated oblique view over the Bay of Bengal (south = +z). */
const WORLD_VIEW_RADIUS = 118;
const INTRO_RADIUS = 132;
const FOCUS_RADIUS = 26;
const FOCUS_ELEVATION = 0.62; // radians above horizon
const WHEEL_SENSITIVITY = 0.045;

interface SphericalPose {
  radius: number;
  theta: number; // azimuth around +y (0 = looking from +z/south)
  phi: number; // polar angle from +y
}

const DEFAULT_POSE: SphericalPose = { radius: WORLD_VIEW_RADIUS, theta: 0, phi: Math.PI / 2 - 0.62 };

function poseToPosition(pose: SphericalPose, target: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  out.set(
    target.x + pose.radius * Math.sin(pose.phi) * Math.sin(pose.theta),
    target.y + pose.radius * Math.cos(pose.phi),
    target.z + pose.radius * Math.sin(pose.phi) * Math.cos(pose.theta),
  );
  return out;
}

function poseFromPosition(position: THREE.Vector3, target: THREE.Vector3): SphericalPose {
  const offset = position.clone().sub(target);
  return {
    radius: offset.length(),
    theta: Math.atan2(offset.x, offset.z),
    phi: Math.acos(THREE.MathUtils.clamp(offset.y / offset.length(), -1, 1)),
  };
}

/** Shared normalized pointer (-1..1), updated from the canvas DOM listener. */
const pointer = { x: 0, y: 0 };

export function CameraController({ cities, config }: { cities: City[]; config: WorldConfig }) {
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);

  const cameraState = useWorldStore((s) => s.cameraState);
  const selectedCitySlug = useWorldStore((s) => s.selectedCitySlug);
  const setCameraState = useWorldStore((s) => s.setCameraState);
  const reducedMotion = useWorldStore((s) => s.reducedMotion);

  const worldPose = useRef<SphericalPose>({ ...DEFAULT_POSE });
  const targetRadius = useRef(WORLD_VIEW_RADIUS);
  const currentParallax = useRef({ theta: 0, phi: 0 });
  const flight = useRef<{
    timeline: gsap.core.Timeline;
    state: { t: number };
    fromPose: SphericalPose;
    toPose: SphericalPose;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
    onComplete: () => void;
  } | null>(null);
  const holdPose = useRef<SphericalPose | null>(null);
  const holdTarget = useRef(new THREE.Vector3());
  const introStarted = useRef(false);

  const minDistance = config.scene.camera.min_distance;
  const maxDistance = config.scene.camera.max_distance;
  const parallaxStrength = config.scene.camera.parallax_strength;
  const focusDuration = config.scene.camera.focus_duration_s;

  const cityBySlug = useMemo(() => new Map(cities.map((city) => [city.slug, city])), [cities]);

  // Pointer + wheel listeners on the canvas element.
  useEffect(() => {
    const element = gl.domElement;
    const onPointerMove = (event: PointerEvent) => {
      const bounds = element.getBoundingClientRect();
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      pointer.y = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
    };
    const onPointerLeave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };
    const onWheel = (event: WheelEvent) => {
      if (useWorldStore.getState().cameraState !== 'WORLD_VIEW') return;
      event.preventDefault();
      targetRadius.current = THREE.MathUtils.clamp(
        targetRadius.current + event.deltaY * WHEEL_SENSITIVITY,
        minDistance,
        maxDistance,
      );
    };
    element.addEventListener('pointermove', onPointerMove);
    element.addEventListener('pointerleave', onPointerLeave);
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      element.removeEventListener('pointermove', onPointerMove);
      element.removeEventListener('pointerleave', onPointerLeave);
      element.removeEventListener('wheel', onWheel);
    };
  }, [gl, minDistance, maxDistance]);

  // Start the INTRO settle on mount.
  useEffect(() => {
    if (introStarted.current) return;
    introStarted.current = true;

    if (reducedMotion) {
      poseToPosition(DEFAULT_POSE, WORLD_TARGET, camera.position);
      camera.lookAt(WORLD_TARGET);
      setCameraState('WORLD_VIEW');
      return;
    }

    const start = poseFromPosition(camera.position.clone(), WORLD_TARGET);
    const state = { t: 0 };
    const timeline = gsap.timeline();
    timeline.to(state, { t: 1, duration: 1.9, ease: 'power2.out' });
    playOnRenderLoop(timeline);
    flight.current = {
      timeline,
      state,
      fromPose: start,
      toPose: { ...DEFAULT_POSE },
      fromTarget: WORLD_TARGET.clone(),
      toTarget: WORLD_TARGET.clone(),
      onComplete: () => {
        worldPose.current = { ...DEFAULT_POSE };
        targetRadius.current = DEFAULT_POSE.radius;
        setCameraState('WORLD_VIEW');
      },
    };
  }, [camera, reducedMotion, setCameraState]);

  // React to CITY_APPROACH requests coming from the store.
  useEffect(() => {
    if (cameraState !== 'CITY_APPROACH') return;
    if (flight.current) return; // an INTRO settle is still playing — it hands off below

    const slug = selectedCitySlug;
    const city = slug ? cityBySlug.get(slug) : undefined;

    if (slug && !city) {
      // Unknown slug (API hiccup): fall back to the world view gracefully.
      setCameraState('WORLD_VIEW');
      return;
    }

    const fromPose = holdPose.current ?? { ...worldPose.current };
    const fromTarget = holdTarget.current.clone();

    let toPose: SphericalPose;
    const toTarget = new THREE.Vector3();
    if (city) {
      const [x, z] = projectLngLat(city.coordinates.longitude, city.coordinates.latitude);
      toTarget.set(x, 3.2, z);
      // approach from the current azimuth + slight orbit, ending above the pin
      const theta = (fromPose.theta + 0.42) % (Math.PI * 2);
      toPose = { radius: FOCUS_RADIUS, theta, phi: Math.PI / 2 - FOCUS_ELEVATION };
    } else {
      toTarget.copy(WORLD_TARGET);
      toPose = { ...DEFAULT_POSE };
    }

    const finish = () => {
      holdPose.current = city ? toPose : null;
      holdTarget.current.copy(toTarget);
      if (!city) {
        worldPose.current = { ...DEFAULT_POSE };
        targetRadius.current = DEFAULT_POSE.radius;
      }
      flight.current = null;
      setCameraState(city ? 'CITY_FOCUS' : 'WORLD_VIEW');
    };

    if (reducedMotion) {
      poseToPosition(toPose, toTarget, camera.position);
      camera.lookAt(toTarget);
      finish();
      return;
    }

    const state = { t: 0 };
    const timeline = gsap.timeline();
    timeline.to(state, {
      t: 1,
      duration: city ? focusDuration : Math.max(1.1, focusDuration * 0.6),
      ease: 'power2.inOut',
    });
    playOnRenderLoop(timeline);
    flight.current = {
      timeline,
      state,
      fromPose,
      toPose,
      fromTarget,
      toTarget,
      onComplete: finish,
    };
  }, [cameraState, selectedCitySlug, cityBySlug, reducedMotion, focusDuration, camera, setCameraState]);

  useEffect(
    () => () => {
      flight.current?.timeline.kill();
      flight.current = null;
    },
    [],
  );

  useFrame((_, delta) => {
    advanceTimelines(delta);
    const clampedDelta = Math.min(delta, 0.1);

    const active = flight.current;
    if (active) {
      // GSAP eases t (power2.inOut); we interpolate poses linearly on it.
      const t = active.state.t;
      const pose = {
        radius: THREE.MathUtils.lerp(active.fromPose.radius, active.toPose.radius, t),
        theta: THREE.MathUtils.lerp(active.fromPose.theta, active.toPose.theta, t),
        phi: THREE.MathUtils.lerp(active.fromPose.phi, active.toPose.phi, t),
      };
      const target = active.fromTarget.clone().lerp(active.toTarget, t);
      poseToPosition(pose, target, camera.position);
      camera.lookAt(target);
      return;
    }

    const state = useWorldStore.getState();
    if (state.cameraState === 'WORLD_VIEW') {
      // damped parallax + scroll dolly (disabled under reduced motion)
      const motionScale = state.reducedMotion ? 0 : 1;
      const thetaTarget = pointer.x * parallaxStrength * motionScale;
      const phiTarget = pointer.y * parallaxStrength * 0.55 * motionScale;

      currentParallax.current.theta = THREE.MathUtils.damp(
        currentParallax.current.theta,
        thetaTarget,
        3.2,
        clampedDelta,
      );
      currentParallax.current.phi = THREE.MathUtils.damp(
        currentParallax.current.phi,
        phiTarget,
        3.2,
        clampedDelta,
      );
      worldPose.current.radius = THREE.MathUtils.damp(
        worldPose.current.radius,
        targetRadius.current,
        4.2,
        clampedDelta,
      );

      const pose: SphericalPose = {
        radius: worldPose.current.radius,
        theta: DEFAULT_POSE.theta + currentParallax.current.theta,
        phi: THREE.MathUtils.clamp(
          DEFAULT_POSE.phi + currentParallax.current.phi,
          Math.PI / 2 - 1.05,
          Math.PI / 2 - 0.18,
        ),
      };
      poseToPosition(pose, WORLD_TARGET, camera.position);
      camera.lookAt(WORLD_TARGET);
      holdPose.current = null;
      holdTarget.current.copy(WORLD_TARGET);
    } else if (state.cameraState === 'CITY_FOCUS') {
      // subtle breathing while focused (no jumps)
      const t = performance.now() / 1000;
      if (holdPose.current) {
        poseToPosition(
          {
            ...holdPose.current,
            radius: holdPose.current.radius + Math.sin(t * 0.8) * 0.5,
          },
          holdTarget.current,
          camera.position,
        );
        camera.lookAt(holdTarget.current);
      }
    }
  });

  return null;
}
