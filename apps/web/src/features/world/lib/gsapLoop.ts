/**
 * Single-RAF GSAP driver (BUILD-PLAN §7.5: "All GSAP work runs on gsap.ticker
 * (single RAF with R3F)").
 *
 * GSAP timelines created here are PAUSED and never schedule their own request
 * animation frames. R3F's render loop (useFrame) is the only RAF in the app:
 * each frame it advances every managed timeline by the frame delta, so GSAP
 * interpolation runs on R3F's clock with zero double-RAF drift.
 */

import { gsap } from 'gsap';

const managed: gsap.core.Timeline[] = [];

/**
 * Registers a paused timeline for manual advancement.
 * Returns the timeline (already paused).
 */
export function playOnRenderLoop(timeline: gsap.core.Timeline): gsap.core.Timeline {
  timeline.pause(0);
  managed.push(timeline);
  return timeline;
}

/** Advances all managed timelines by `delta` seconds. Call once per frame. */
export function advanceTimelines(delta: number): void {
  for (let i = managed.length - 1; i >= 0; i--) {
    const timeline = managed[i];
    const next = Math.min(timeline.time() + delta, timeline.duration());
    // suppressEvents=false so onComplete callbacks fire at the end.
    timeline.time(next, false);
    if (timeline.progress() >= 1) {
      managed.splice(i, 1);
    }
  }
}

export function isTimelineManaged(timeline: gsap.core.Timeline): boolean {
  return managed.includes(timeline);
}

export function managedCount(): number {
  return managed.length;
}
