// The closing breathing cue: three slow breaths, then good night.
// Inhale 4 seconds, exhale 6 seconds, a soft circle growing and shrinking.
// Nothing to win here either — just a circle to breathe with.

import { BREATH_CYCLES, BREATH_IN_SECONDS, BREATH_OUT_SECONDS } from './config.js';
import { clamp, easeInOutSine, easeOutCubic } from './random.js';

export function createBreath() {
  const cycleSeconds = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  let time = 0;
  let cyclesDone = 0;
  let finished = false;

  function update(dt) {
    if (finished) return;
    time += dt;
    cyclesDone = Math.floor(time / cycleSeconds);
    if (cyclesDone >= BREATH_CYCLES) finished = true;
  }

  /** 0..1 radius of the breathing circle right now. */
  function radius() {
    if (finished) return 0.55;
    const inCycle = time % cycleSeconds;
    if (inCycle < BREATH_IN_SECONDS) {
      const t = inCycle / BREATH_IN_SECONDS;
      return 0.55 + 0.45 * easeOutCubic(t);
    }
    const t = (inCycle - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
    return 1 - 0.45 * easeInOutSine(t);
  }

  function phase() {
    if (finished) return 'rest';
    return time % cycleSeconds < BREATH_IN_SECONDS ? 'in' : 'out';
  }

  /** How far through the current inhale/exhale the cue is (0..1). */
  function phaseProgress() {
    if (finished) return 1;
    const inCycle = time % cycleSeconds;
    if (inCycle < BREATH_IN_SECONDS) return inCycle / BREATH_IN_SECONDS;
    return (inCycle - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
  }

  function breathNumber() {
    return clamp(cyclesDone + 1, 1, BREATH_CYCLES);
  }

  function reset() {
    time = 0;
    cyclesDone = 0;
    finished = false;
  }

  /** Jump to a moment in the cue, for a staged screenshot. */
  function seek(seconds) {
    time = seconds;
    cyclesDone = Math.floor(time / cycleSeconds);
    finished = cyclesDone >= BREATH_CYCLES;
  }

  return {
    update,
    radius,
    phase,
    phaseProgress,
    breathNumber,
    reset,
    seek,
    get finished() {
      return finished;
    },
    get cyclesDone() {
      return cyclesDone;
    },
  };
}
