// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game
// moves between four screens: title, play, breathing cue, good night.
// There is no score, no timer and no fail state anywhere in the loop.
//
// ?seed=N fixes the night sky. ?shot=title|play|dimmed|dusk|breath (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { BREATH_DELAY_SECONDS, DIM_EASE } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createNightField } from './art.js';
import { EVENT_COMPLETE, EVENT_SETTLE, createPuzzle } from './puzzle.js';
import { createBreath } from './breath.js';
import { ACTION_CONFIRM, ACTION_MUTE, createInput } from './input.js';
import {
  SCREEN_BREATH,
  SCREEN_NIGHT,
  SCREEN_PLAY,
  SCREEN_TITLE,
  createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
const STEP = 1 / 60;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const puzzle = createPuzzle();
const titlePuzzle = createPuzzle();
const breath = createBreath();
const renderer = createRenderer(canvas);
const field = createNightField(createRandom(seed), 1600, 1000);

const state = {
  screen: SCREEN_TITLE,
  dim: 0,
  verseCount: 0,
  verseAlpha: [0, 0, 0, 0, 0],
  hintAlpha: 1,
  muted: false,
  field,
  puzzle,
  titlePuzzle,
  breath,
  time: 0,
  breathTimer: -1,
  paint,
};

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  state.field = createNightField(createRandom(seed), canvas.width, canvas.height);
}
window.addEventListener('resize', resize);
resize();

function announce(message) {
  status.textContent = message;
}

puzzle.on(EVENT_SETTLE, ({ index, settledCount }) => {
  audio.chime(settledCount - 1);
  state.verseCount = settledCount;
  announce(`A star settles home, ${settledCount} of 5. The night dims a little.`);
});

puzzle.on(EVENT_COMPLETE, () => {
  state.breathTimer = BREATH_DELAY_SECONDS;
  announce('All five stars are home. The breathing cue begins.');
});

function beginSession() {
  audio.unlock();
  if (state.screen !== SCREEN_TITLE) return;
  state.screen = SCREEN_PLAY;
  announce('Lullock. Drag the ring slowly to bring each star home.');
}

function beginAgain() {
  audio.unlock();
  const fresh = createPuzzle();
  state.puzzle = fresh;
  fresh.on(EVENT_SETTLE, ({ settledCount }) => {
    audio.chime(settledCount - 1);
    state.verseCount = settledCount;
    announce(`A star settles home, ${settledCount} of 5. The night dims a little.`);
  });
  fresh.on(EVENT_COMPLETE, () => {
    state.breathTimer = BREATH_DELAY_SECONDS;
    announce('All five stars are home. The breathing cue begins.');
  });
  state.dim = 0;
  state.verseCount = 0;
  state.verseAlpha = [0, 0, 0, 0, 0];
  state.hintAlpha = 1;
  state.breathTimer = -1;
  breath.reset();
  state.screen = SCREEN_PLAY;
  announce('Lullock. Drag the ring slowly to bring each star home.');
}

function toggleMute() {
  audio.unlock();
  state.muted = audio.toggleMute();
  announce(state.muted ? 'Sound off.' : 'Sound on.');
}

const input = createInput(canvas, {
  onPointerDown(x, y) {
    audio.unlock();
    const hit = renderer.hitButton(x, y);
    if (hit === 'begin') return beginSession();
    if (hit === 'again') return beginAgain();
    if (hit === 'mute') return toggleMute();
    if (state.screen === SCREEN_PLAY) {
      const { cx, cy } = renderer.layout();
      puzzle.beginDrag(x, y, cx, cy);
    }
  },
  onPointerMove(x, y) {
    if (state.screen !== SCREEN_PLAY) return;
    const { cx, cy } = renderer.layout();
    puzzle.dragTo(x, y, cx, cy);
  },
  onPointerUp() {
    puzzle.endDrag();
  },
  onAction(action) {
    if (action === ACTION_CONFIRM) {
      if (state.screen === SCREEN_TITLE) beginSession();
      else if (state.screen === SCREEN_NIGHT) beginAgain();
    } else if (action === ACTION_MUTE) {
      toggleMute();
    }
  },
});

function update(dt) {
  state.time += dt;
  if (state.screen === SCREEN_TITLE) {
    titlePuzzle.nudge(0.05 * dt);
  }
  if (state.screen === SCREEN_PLAY) {
    const dir = input.heldDirection();
    if (dir !== 0) puzzle.keyRotate(dir, dt);
    puzzle.update(dt);
    // The dim level eases toward one fifth per settled star: smooth, never a jump.
    const target = puzzle.dimTarget();
    state.dim += (target - state.dim) * Math.min(1, dt * DIM_EASE * 2);
    state.hintAlpha = Math.max(0, state.hintAlpha - dt * (puzzle.settledCount > 0 ? 0.8 : 0));
    if (state.breathTimer > 0) {
      state.breathTimer -= dt;
      if (state.breathTimer <= 0) {
        state.breathTimer = -1;
        breath.reset();
        state.screen = SCREEN_BREATH;
      }
    }
  }
  if (state.screen === SCREEN_BREATH) {
    breath.update(dt);
    state.dim += (1 - state.dim) * Math.min(1, dt * DIM_EASE);
    if (breath.finished) {
      state.screen = SCREEN_NIGHT;
      announce('Good night. Lullock kept the light low.');
    }
  }
  // Verse lines fade in one by one as their star settles.
  for (let i = 0; i < state.verseAlpha.length; i++) {
    const target = i < state.verseCount ? 1 : 0;
    state.verseAlpha[i] += (target - state.verseAlpha[i]) * Math.min(1, dt * 1.5);
  }
  // The drone quiets as the night deepens.
  audio.setLevel(0.5 * (1 - state.dim * 0.7));
  audio.update(dt);
}

function paint(dt) {
  state.time += dt;
  renderer.render(state, state.time);
}

if (shot) {
  stageShot(state, shot);
} else {
  let last = performance.now();
  let acc = 0;
  announce('Lullock. A bedtime puzzle that dims you to sleep.');
  function frame(now) {
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    acc += elapsed;
    while (acc >= STEP) {
      update(STEP);
      acc -= STEP;
    }
    renderer.render(state, state.time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
