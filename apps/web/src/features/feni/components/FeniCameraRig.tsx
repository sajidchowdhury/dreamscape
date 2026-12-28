'use client';

/**
 * FeniCameraRig (Phase 2): cinematic approach into the city miniature.
 * GSAP timelines on the single RAF driver (world gsapLoop — playOnRenderLoop
 * + advanceTimelines in useFrame), damped pointer parallax and a clamped
 * scroll dolly. Reduced motion snaps instead of flying (BUILD-PLAN §7.5).
 */

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { useWorldStore } from '@/features/world/store';
import { advanceTimelines, playOnRenderLoop } from '@/features/world/lib/gsapLoop';
import type { Poi } from '@dreamscape/shared-types';
import { projectLngLat } from '../lib/projection';

const INTRO_FROM = new THREE.Vector3(0, 95, 118);
const WORLD_VIEW = new THREE.Vector3(0, 46, 74);
const LOOK_AT = new THREE.Vector3(0, 0, 2);
const MIN_DISTANCE = 26;
const MAX_DISTANCE = 110;
const PARALLAX_STRENGTH = 2.2;

interface FocusGoal {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
}

export function FeniCameraRig({ selectedPoi }: { selectedPoi: Poi | null }) {
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);
  const reducedMotion = useWorldStore((s) => s.reducedMotion);
  const pointer = useRef({ x: 0, y: 0 });
  const damped = useRef({ x: 0, y: 0 });
  const distance = useRef(62);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const animating = useRef(false);
  const orbitAngle = useRef(0.35);
  const anchor = useRef(new THREE.Vector3(0, 1, 2));

  const selectedPlacement = useMemo(() => {
    if (!selectedPoi) return null;
    const [x, z] = projectLngLat(selectedPoi.coordinates.longitude, selectedPoi.coordinates.latitude);
    return { x, z };
  }, [selectedPoi]);

  // Idle anchor: city center, or the selected POI.
  useEffect(() => {
    if (selectedPlacement) {
      anchor.current.set(selectedPlacement.x, 1, selectedPlacement.z);
    } else {
      anchor.current.set(0, 1, 2);
    }
  }, [selectedPlacement]);

  const flyTo = (goal: FocusGoal, duration: number, onDone: () => void) => {
    timeline.current?.kill();
    if (reducedMotion) {
      camera.position.copy(goal.position);
      camera.lookAt(goal.lookAt);
      onDone();
      return;
    }
    const start = camera.position.clone();
    const startLook = LOOK_AT.clone();
    const proxy = { progress: 0 };
    const tween = gsap.to(proxy, {
      progress: 1,
      duration,
      ease: 'power2.inOut',
      paused: true,
      onUpdate: () => {
        camera.position.lerpVectors(start, goal.position, proxy.progress);
        const look = new THREE.Vector3().lerpVectors(startLook, goal.lookAt, proxy.progress);
        camera.lookAt(look);
      },
      onComplete: () => {
        animating.current = false;
        onDone();
      },
    });
    timeline.current = gsap.timeline({ paused: true }).add(tween);
    playOnRenderLoop(timeline.current);
    timeline.current.play();
  };

  // Intro: descend from the sky to the world view once.
  useEffect(() => {
    camera.position.copy(reducedMotion ? WORLD_VIEW : INTRO_FROM);
    camera.lookAt(LOOK_AT);
    animating.current = !reducedMotion;

    flyTo({ position: WORLD_VIEW.clone(), lookAt: LOOK_AT.clone() }, 2.6, () => {
      animating.current = false;
    });

    return () => {
      timeline.current?.kill();
      timeline.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, reducedMotion]);

  // Cinematic fly to a selected POI.
  useEffect(() => {
    if (!selectedPlacement) return;

    const goal = new THREE.Vector3(selectedPlacement.x, 13, selectedPlacement.z + 9);
    const lookAt = new THREE.Vector3(selectedPlacement.x, 1, selectedPlacement.z);
    animating.current = true;
    flyTo({ position: goal, lookAt }, 1.6, () => {
      animating.current = false;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPlacement, reducedMotion]);

  // Pointer parallax + wheel dolly (passive listeners, no React state).
  useEffect(() => {
    const canvas = gl.domElement;

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.current.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      distance.current = THREE.MathUtils.clamp(
        distance.current + event.deltaY * 0.02,
        MIN_DISTANCE,
        MAX_DISTANCE,
      );
    };

    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  useFrame((_, delta) => {
    // Single RAF: advance GSAP timelines managed by the world driver.
    advanceTimelines(delta);

    const damp = 1 - Math.exp(-3.5 * delta);
    const targetX = reducedMotion ? 0 : pointer.current.x;
    const targetY = reducedMotion ? 0 : pointer.current.y;
    damped.current.x += (targetX - damped.current.x) * damp;
    damped.current.y += (targetY - damped.current.y) * damp;

    if (animating.current) return;

    // Gentle idle orbit around the anchor with damped parallax.
    orbitAngle.current += delta * 0.02;
    const radius = distance.current * 0.3;
    const baseX = anchor.current.x + Math.sin(orbitAngle.current) * radius;
    const baseZ =
      anchor.current.z + Math.cos(orbitAngle.current) * radius + distance.current * 0.55;
    camera.position.set(
      baseX + damped.current.x * PARALLAX_STRENGTH,
      distance.current * 0.62,
      baseZ + damped.current.y * PARALLAX_STRENGTH * 0.5,
    );
    camera.lookAt(anchor.current.x, anchor.current.y, anchor.current.z);
  });

  return null;
}
