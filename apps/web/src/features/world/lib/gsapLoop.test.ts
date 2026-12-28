/** Single-RAF GSAP driver tests (BUILD-PLAN §7.5). */

import { describe, expect, it } from 'vitest';
import gsap from 'gsap';
import { advanceTimelines, managedCount, playOnRenderLoop } from './gsapLoop';

describe('gsap loop driver', () => {
  it('advances paused timelines only via advanceTimelines', () => {
    const state = { value: 0 };
    const timeline = gsap.timeline();
    timeline.to(state, { value: 10, duration: 1, ease: 'none' });

    playOnRenderLoop(timeline);
    expect(timeline.paused()).toBe(true);
    expect(state.value).toBe(0);

    advanceTimelines(0.5);
    expect(state.value).toBeCloseTo(5, 5);

    advanceTimelines(0.5);
    expect(state.value).toBeCloseTo(10, 5);
    expect(timeline.progress()).toBe(1);
    expect(managedCount()).toBe(0);
  });

  it('fires onComplete exactly when the timeline finishes', () => {
    let finished = 0;
    const timeline = gsap.timeline();
    timeline.to({ v: 0 }, { v: 1, duration: 0.4, ease: 'none' });
    timeline.eventCallback('onComplete', () => {
      finished += 1;
    });

    playOnRenderLoop(timeline);
    advanceTimelines(0.2);
    expect(finished).toBe(0);
    advanceTimelines(0.4);
    expect(finished).toBe(1);
  });
});
