// Seeded random: the same seed paints the same night sky every time,
// so a screenshot can be staged exactly and a replay looks identical.

/** Mulberry32: a small deterministic generator. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smallest signed angle from `from` to `to`, in (-PI, PI]. */
export function angleDelta(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/** Wrap an angle into [0, TAU). */
export function wrapAngle(a) {
  const tau = Math.PI * 2;
  return ((a % tau) + tau) % tau;
}

/** Ease-out cubic: fast start, soft landing. */
export function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/** Smooth in-out: gentle at both ends, never a sudden jump. */
export function easeInOutSine(t) {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

/** Clamp a value into [min, max]. */
export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}
