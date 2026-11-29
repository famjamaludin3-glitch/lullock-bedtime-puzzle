// Sound, all synthesized with the Web Audio API: a low night drone and a
// soft bell chime per settled star. No audio files, no network. The master
// volume follows the dim level down, so the session gets quieter as it
// gets darker — never a sudden jump in volume.

import { CHIME_FREQUENCIES } from './config.js';

/**
 * Creates the sound engine. Nothing sounds until `unlock()` runs from a
 * user gesture (browsers block audio before one), so the title screen's
 * Begin button is what wakes it.
 */
export function createAudio() {
  let ctx = null;
  let master = null;
  let droneGain = null;
  let muted = false;
  let level = 0.5; // current master level, eased toward its target
  let levelTarget = 0.5;

  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // The night drone: two detuned sines through a low-pass filter,
    // barely there, like a room humming itself to sleep.
    droneGain = ctx.createGain();
    droneGain.gain.value = 0.16;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.connect(droneGain);
    droneGain.connect(master);
    for (const freq of [110, 164.81]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = freq === 110 ? -4 : 3;
      osc.connect(filter);
      osc.start();
    }
    // A breath of filtered noise, the night air.
    const noise = ctx.createBufferSource();
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    noise.buffer = buf;
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.value = 240;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.05;
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(master);
    noise.start();
  }

  /** Ease the master level toward `target` (0..1); call every frame. */
  function update(dt) {
    if (!ctx || !master) return;
    level += (levelTarget - level) * Math.min(1, dt * 1.2);
    master.gain.value = muted ? 0 : level;
  }

  /** Set how loud the session should be (0..1); the change eases in. */
  function setLevel(target) {
    levelTarget = target;
  }

  /** One soft bell for a settled star; `index` picks its note. */
  function chime(index) {
    if (!ctx || !master || muted) return;
    const now = ctx.currentTime;
    const freq = CHIME_FREQUENCIES[index % CHIME_FREQUENCIES.length];
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.value = freq * 2;
    const gain = ctx.createGain();
    const overGain = ctx.createGain();
    overGain.gain.value = 0.25;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(master);
    osc.start(now);
    overtone.start(now);
    osc.stop(now + 2.5);
    overtone.stop(now + 2.5);
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return { unlock, update, setLevel, chime, toggleMute, isMuted };
}
