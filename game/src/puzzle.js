// The puzzle: one slow ring, five stars, five homes in the sky.
// Drag the ring (or hold an arrow key) and it turns at a gentle pace.
// When a star drifts onto its home it settles there with a soft chime,
// the night dims one step, and a line of the verse appears. No score,
// no timer, no fail state — the ring only ever turns, slowly.

import {
  DIM_PER_STAR,
  KEY_OMEGA,
  MAX_OMEGA,
  NEAR_TOLERANCE,
  RING_FRICTION,
  SETTLE_EASE_SECONDS,
  SETTLE_TOLERANCE,
  STAR_ANGLES,
  TARGET_ANGLES,
} from './config.js';
import { angleDelta, clamp, wrapAngle } from './random.js';

export const EVENT_SETTLE = 'settle';
export const EVENT_COMPLETE = 'complete';

export function createPuzzle() {
  const stars = STAR_ANGLES.map((angle, index) => ({
    index,
    angle, // angle on the ring
    home: TARGET_ANGLES[index],
    settled: false,
    settling: 0, // 0..1 progress of the snap-onto-home ease
    glow: 0, // 0..1 "near home" brightness, eased
  }));
  let theta = 0; // ring rotation
  let omega = 0; // ring angular velocity
  let dragging = false;
  let dragAngle = 0; // pointer angle around the dial, while dragging
  let settledCount = 0;
  const listeners = new Map();

  function on(event, fn) {
    if (!listeners.has(event)) listeners.set(event, []);
    listeners.get(event).push(fn);
  }

  function emit(event, data) {
    for (const fn of listeners.get(event) ?? []) fn(data);
  }

  /** Pointer angle around the dial centre, for drag input. */
  function pointerAngle(x, y, cx, cy) {
    return Math.atan2(y - cy, x - cx);
  }

  function beginDrag(x, y, cx, cy) {
    dragging = true;
    dragAngle = pointerAngle(x, y, cx, cy);
    omega = 0;
  }

  function dragTo(x, y, cx, cy) {
    if (!dragging) return;
    const a = pointerAngle(x, y, cx, cy);
    const d = angleDelta(dragAngle, a);
    dragAngle = a;
    // The ring follows the hand, but never faster than its gentle cap.
    omega = clamp(d * 8, -MAX_OMEGA, MAX_OMEGA);
  }

  function endDrag() {
    dragging = false;
  }

  /** Arrow keys nudge the ring at its slow key speed. */
  function keyRotate(direction, dt) {
    omega = clamp(omega + direction * KEY_OMEGA * 4 * dt, -KEY_OMEGA, KEY_OMEGA);
  }

  function starAngle(star) {
    return wrapAngle(star.angle + theta);
  }

  function update(dt) {
    if (!dragging) {
      // No free spinning: the ring sighs to a stop when let go.
      omega *= Math.exp(-RING_FRICTION * dt);
      if (Math.abs(omega) < 0.001) omega = 0;
    }
    omega = clamp(omega, -MAX_OMEGA, MAX_OMEGA);
    theta = wrapAngle(theta + omega * dt);

    for (const star of stars) {
      if (star.settled) continue;
      const diff = Math.abs(angleDelta(starAngle(star), star.home));
      const near = diff < NEAR_TOLERANCE;
      star.glow += ((near ? 1 : 0) - star.glow) * Math.min(1, dt * 3);
      if (diff < SETTLE_TOLERANCE) {
        star.settling = Math.min(1, star.settling + dt / SETTLE_EASE_SECONDS);
        if (star.settling >= 1) {
          star.settled = true;
          settledCount += 1;
          emit(EVENT_SETTLE, { index: star.index, settledCount });
          if (settledCount === stars.length) emit(EVENT_COMPLETE, {});
        }
      } else {
        // Drifting away from home only loosens the settle, slowly: a star
        // almost home stays almost home, so a second slow pass finishes it.
        star.settling = Math.max(0, star.settling - dt / 1.0);
      }
    }
  }

  /** Where a star is drawn: easing onto its home while it settles. */
  function drawAngle(star) {
    if (star.settled) return star.home;
    if (star.settling > 0) {
      const t = star.settling * star.settling * (3 - 2 * star.settling);
      const d = angleDelta(starAngle(star), star.home);
      return wrapAngle(starAngle(star) + d * t);
    }
    return starAngle(star);
  }

  function dimTarget() {
    return settledCount * DIM_PER_STAR;
  }

  /** Set the ring rotation directly (title drift, staged screenshots). */
  function setTheta(value) {
    theta = wrapAngle(value);
  }

  /** Turn the ring by `d` radians (title screen's slow ambient drift). */
  function nudge(d) {
    theta = wrapAngle(theta + d);
  }

  /** Mark the first `count` stars settled, for a staged screenshot. */
  function stageSettled(count) {
    for (let i = 0; i < count && i < stars.length; i++) {
      stars[i].settled = true;
      stars[i].settling = 1;
      stars[i].glow = 1;
    }
    settledCount = Math.min(count, stars.length);
  }

  return {
    stars,
    on,
    beginDrag,
    dragTo,
    endDrag,
    keyRotate,
    update,
    drawAngle,
    dimTarget,
    setTheta,
    nudge,
    stageSettled,
    get theta() {
      return theta;
    },
    get settledCount() {
      return settledCount;
    },
    get dragging() {
      return dragging;
    },
  };
}
