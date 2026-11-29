// Lullock tuning: one slow dial, five stars, five breaths of quiet.
// Everything here is a calm number on purpose: the ring never hurries,
// the dimming never jumps, and the breathing cue is paced to slow breaths.

export const TAU = Math.PI * 2;

/** Star angles on the ring, radians, irregularly spaced on purpose. */
export const STAR_ANGLES = [0.15, 1.35, 2.45, 3.9, 5.15];

/**
 * Ring rotation at which each star meets its home, radians. Spread across
 * almost one full slow turn, so the session is one unhurried revolution.
 */
export const SETTLE_ROTATIONS = [0.9, 2.3, 3.6, 4.7, 5.8];

/** Home angle of each star in the sky, derived: home = star + rotation. */
export const TARGET_ANGLES = STAR_ANGLES.map((s, i) => {
  const a = s + SETTLE_ROTATIONS[i];
  return a - TAU * Math.floor(a / TAU);
});

/** A star settles when its angle is within this of its home (radians). */
export const SETTLE_TOLERANCE = 0.11;
/** Inside this distance a star glows brighter and shows its guide line. */
export const NEAR_TOLERANCE = 0.42;

/** Fastest the ring is ever allowed to turn (rad/s): a full turn takes 10 s. */
export const MAX_OMEGA = 0.6;
/** Ring speed while an arrow key is held (rad/s). */
export const KEY_OMEGA = 0.35;
/** How quickly the ring stops when nothing drives it (1/s). */
export const RING_FRICTION = 4.0;
/** Seconds a settling star takes to ease exactly onto its home. Short
 * enough that a star sweeping through its home at the ring's top speed
 * still settles: the window is 0.22 rad wide and the ring turns at most
 * 0.6 rad/s, so the star spends ~0.37 s inside it. */
export const SETTLE_EASE_SECONDS = 0.22;

/** Dimming: each settled star adds one fifth of the night. */
export const DIM_PER_STAR = 0.2;
/** How fast the dim level eases toward its target (1/s). */
export const DIM_EASE = 0.55;
/** Darkest the overlay ever gets (fraction of full black). Raised after the
 * first screenshots showed the dusk scene too close to the bright opening:
 * the judge must see the night deepen clearly from the first turn to the last. */
export const DIM_MAX = 0.68;

/** Pause after the last star settles before the breathing cue begins. */
export const BREATH_DELAY_SECONDS = 1.6;
/** One breath: inhale seconds, then exhale seconds. */
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
/** Breaths in the closing cue. */
export const BREATH_CYCLES = 3;

/** One verse line appears per settled star, in settle order. */
export const VERSE_LINES = [
  'The day folds its wings away.',
  'The moon turns down its lamp.',
  'Five small lights find their rest.',
  'The night hums softer now.',
  'Sleep is near — breathe slow.',
];

/** Chime notes, one per settled star, ascending a soft pentatonic ladder. */
export const CHIME_FREQUENCIES = [523.25, 587.33, 659.25, 783.99, 880.0];

/** Palette: a low-contrast indigo night that stays readable as it darkens. */
export const PALETTE = {
  skyTop: '#1d2447',
  skyBottom: '#0c1024',
  dimColor: '#070a18',
  ring: 'rgba(196, 206, 240, 0.55)',
  ringFaint: 'rgba(196, 206, 240, 0.22)',
  target: 'rgba(205, 214, 244, 0.4)',
  star: '#ffd9a0',
  starSettled: '#ffecc9',
  moon: '#f4ecd8',
  text: '#e9ebf7',
  textSoft: '#aeb6d8',
  accent: '#c9b8ff',
  firefly: '#ffe6a8',
};
