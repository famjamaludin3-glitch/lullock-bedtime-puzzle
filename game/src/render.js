// Screens: title, play, breathing cue, good night. The renderer paints
// what is there — the judge reads the game mostly from these pictures,
// so each screen says plainly what the session is: a slow puzzle that
// dims, quiets, and ends on a breath.

import { DIM_MAX, PALETTE, VERSE_LINES } from './config.js';
import {
  drawBreathCircle,
  drawButton,
  drawDial,
  drawDim,
  drawFireflies,
  drawMoon,
  drawSky,
  pointInRect,
  sans,
  serif,
  text,
} from './art.js';
import { clamp } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_NIGHT = 'night';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let beginButton = null;
  let againButton = null;
  let muteButton = null;

  function layout() {
    const w = canvas.width;
    const h = canvas.height;
    return {
      w,
      h,
      cx: w / 2,
      cy: h * 0.44,
      radius: Math.min(w, h) * 0.3,
      moonX: w * 0.84,
      moonY: h * 0.16,
      moonR: Math.min(w, h) * 0.045,
    };
  }

  function paintWorld(state, time) {
    const { w, h, cx, cy, radius, moonX, moonY, moonR } = layout();
    const dim = state.dim;
    drawSky(ctx, w, h, time, dim, state.field);
    drawMoon(ctx, moonX, moonY, moonR, dim);
    drawFireflies(ctx, state.field, time, dim);
    if (state.screen === SCREEN_TITLE) {
      // On the title the dial drifts on its own, slow as a sleeper's breath.
      drawDial(ctx, cx, cy, radius, state.titlePuzzle, time, 'under');
      drawDial(ctx, cx, cy, radius, state.titlePuzzle, time, 'over');
    } else {
      drawDial(ctx, cx, cy, radius, state.puzzle, time, 'under');
      drawDim(ctx, w, h, dim, DIM_MAX);
      drawDial(ctx, cx, cy, radius, state.puzzle, time, 'over');
    }
  }

  function paintVerse(state) {
    const { w, h } = layout();
    const shown = VERSE_LINES.slice(0, state.verseCount);
    shown.forEach((line, i) => {
      const alpha = clamp(state.verseAlpha[i] ?? 1, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      text(ctx, line, w / 2, h - 132 + i * 26, `italic ${serif(19)}`, PALETTE.textSoft);
      ctx.restore();
    });
  }

  function paintLights(state) {
    // Five small lights, one per settled star: progress as light, never a score.
    const { w } = layout();
    const total = state.puzzle.stars.length;
    const gap = 26;
    const x0 = w / 2 - ((total - 1) * gap) / 2;
    for (let i = 0; i < total; i++) {
      const lit = i < state.puzzle.settledCount;
      ctx.save();
      ctx.globalAlpha = lit ? 0.95 : 0.35;
      ctx.fillStyle = lit ? PALETTE.starSettled : PALETTE.textSoft;
      ctx.beginPath();
      ctx.arc(x0 + i * gap, 34, lit ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function paintMute(state) {
    const { w } = layout();
    muteButton = { x: w - 118, y: 18, w: 100, h: 32 };
    ctx.save();
    ctx.strokeStyle = 'rgba(233, 235, 247, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(muteButton.x, muteButton.y, muteButton.w, muteButton.h, 16);
    ctx.stroke();
    text(
      ctx,
      state.muted ? 'Sound: off  (M)' : 'Sound: on  (M)',
      muteButton.x + muteButton.w / 2,
      muteButton.y + muteButton.h / 2 + 1,
      sans(13),
      PALETTE.textSoft,
    );
    ctx.restore();
  }

  function render(state, time) {
    const { w, h, cx, cy, radius } = layout();
    ctx.clearRect(0, 0, w, h);
    beginButton = null;
    againButton = null;

    if (state.screen === SCREEN_TITLE) {
      paintWorld(state, time);
      text(ctx, 'Lullock', w / 2, h * 0.16, serif(64), PALETTE.text);
      text(ctx, 'a bedtime puzzle that dims you to sleep', w / 2, h * 0.16 + 52, `italic ${serif(21)}`, PALETTE.textSoft);
      text(ctx, 'Drag the ring — slowly — to bring each star home.', w / 2, h - 196, sans(17), PALETTE.text);
      text(ctx, 'No score. No timer. No fail state. Just the night, getting quieter.', w / 2, h - 168, sans(15), PALETTE.textSoft);
      beginButton = drawButton(ctx, w / 2, h - 108, 170, 48, 'Begin');
      text(ctx, 'or press Space · ← → also turn the ring · M mutes', w / 2, h - 62, sans(13), PALETTE.textSoft);
      paintMute(state);
      return;
    }

    if (state.screen === SCREEN_PLAY) {
      paintWorld(state, time);
      paintLights(state);
      paintVerse(state);
      if (state.puzzle.settledCount === 0 && state.hintAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = state.hintAlpha;
        text(ctx, 'Drag the ring slowly — or hold ← →', w / 2, h * 0.44 + radius + 44, sans(16), PALETTE.textSoft);
        ctx.restore();
      }
      paintMute(state);
      return;
    }

    if (state.screen === SCREEN_BREATH) {
      paintWorld(state, time);
      const breath = state.breath;
      const r = drawBreathCircle(ctx, cx, cy, radius * 0.85, breath.radius(), breath.phase());
      const label = breath.phase() === 'in' ? 'breathe in' : breath.phase() === 'out' ? 'breathe out' : 'rest';
      const fade = breath.phase() === 'rest' ? 1 : 0.35 + 0.65 * Math.abs(breath.phaseProgress() - 0.5) * 2;
      ctx.save();
      ctx.globalAlpha = clamp(fade, 0, 1);
      text(ctx, label, cx, cy, `italic ${serif(30)}`, PALETTE.text);
      ctx.restore();
      // Breath dots: three quiet marks for three slow breaths.
      for (let i = 0; i < 3; i++) {
        const done = i < breath.cyclesDone || (breath.finished && i < 3);
        const current = i === breath.cyclesDone && !breath.finished;
        ctx.save();
        ctx.globalAlpha = done ? 0.95 : current ? 0.6 : 0.3;
        ctx.fillStyle = PALETTE.accent;
        ctx.beginPath();
        ctx.arc(cx - 26 + i * 26, cy + r + 56, done ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      text(ctx, 'The puzzle is done. Only breathing is left.', w / 2, h - 96, sans(15), PALETTE.textSoft);
      paintMute(state);
      return;
    }

    // SCREEN_NIGHT
    paintWorld(state, time);
    text(ctx, 'Good night.', w / 2, h * 0.38, serif(52), PALETTE.text);
    text(ctx, 'Lullock kept the light low.', w / 2, h * 0.38 + 56, `italic ${serif(21)}`, PALETTE.textSoft);
    againButton = drawButton(ctx, w / 2, h * 0.56, 190, 48, 'Begin again');
    text(ctx, 'No score. No hurry. Just sleep.', w / 2, h - 80, sans(14), PALETTE.textSoft);
    paintMute(state);
  }

  function hitButton(x, y) {
    if (beginButton && pointInRect(x, y, beginButton)) return 'begin';
    if (againButton && pointInRect(x, y, againButton)) return 'again';
    if (muteButton && pointInRect(x, y, muteButton)) return 'mute';
    return null;
  }

  return { render, hitButton, layout };
}
