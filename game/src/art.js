// Drawing: every picture in Lullock is painted here with the canvas —
// a seeded night sky, a crescent moon, drifting fireflies, the slow dial
// and its stars. No image files, no network, just soft shapes and light.

import { PALETTE } from './config.js';
import { clamp, easeOutCubic } from './random.js';

/** The fixed night: twinkling stars and slow fireflies, from one seed. */
export function createNightField(random, width, height) {
  const stars = [];
  for (let i = 0; i < 110; i++) {
    stars.push({
      x: random() * width,
      y: random() * height * 0.75,
      r: 0.6 + random() * 1.3,
      phase: random() * Math.PI * 2,
      speed: 0.2 + random() * 0.5,
    });
  }
  const fireflies = [];
  for (let i = 0; i < 14; i++) {
    fireflies.push({
      x: random() * width,
      y: height * 0.55 + random() * height * 0.35,
      r: 1.5 + random() * 2,
      phase: random() * Math.PI * 2,
      speed: 0.15 + random() * 0.35,
      drift: 12 + random() * 26,
    });
  }
  return { stars, fireflies };
}

export function drawSky(ctx, width, height, time, dim, field) {
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  // Far stars, twinkling slowly, dimming a little as the night deepens.
  const starAlpha = 1 - dim * 0.35;
  for (const s of field.stars) {
    const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
    ctx.globalAlpha = tw * 0.8 * starAlpha;
    ctx.fillStyle = '#dfe4f8';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawMoon(ctx, x, y, r, dim) {
  ctx.save();
  ctx.globalAlpha = 1 - dim * 0.25;
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3.2);
  glow.addColorStop(0, 'rgba(244, 236, 216, 0.20)');
  glow.addColorStop(1, 'rgba(244, 236, 216, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  // Crescent: a bright disc with a sky-coloured disc cut from one side.
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.skyTop;
  ctx.beginPath();
  ctx.arc(x + r * 0.45, y - r * 0.18, r * 0.88, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFireflies(ctx, field, time, dim) {
  const alpha = 1 - dim * 0.5;
  for (const f of field.fireflies) {
    const x = f.x + Math.sin(time * f.speed + f.phase) * f.drift;
    const y = f.y + Math.cos(time * f.speed * 0.8 + f.phase) * f.drift * 0.4;
    const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * f.speed * 2 + f.phase * 3));
    const g = ctx.createRadialGradient(x, y, 0, x, y, f.r * 4);
    g.addColorStop(0, `rgba(255, 230, 168, ${0.5 * glow * alpha})`);
    g.addColorStop(1, 'rgba(255, 230, 168, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, f.r * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = glow * alpha;
    ctx.fillStyle = PALETTE.firefly;
    ctx.beginPath();
    ctx.arc(x, y, f.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/** One five-pointed star, painted softly. */
export function drawStarShape(ctx, x, y, r, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.42;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function starGlow(ctx, x, y, r, strength) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.4);
  g.addColorStop(0, `rgba(255, 217, 160, ${0.55 * strength})`);
  g.addColorStop(1, 'rgba(255, 217, 160, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * The dial: a thin ring, faint home circles in the sky, and the stars
 * riding the ring. Pass `pass` as 'under' (ring, homes, unsettled stars)
 * or 'over' (settled stars, so they shine through the dimming overlay).
 */
export function drawDial(ctx, cx, cy, radius, puzzle, time, pass) {
  // The ring itself.
  if (pass === 'under') {
    ctx.save();
    ctx.strokeStyle = PALETTE.ring;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.ringFaint;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.86, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // Home points: faint hollow circles waiting for their star.
    for (const star of puzzle.stars) {
      if (star.settled) continue;
      const x = cx + Math.cos(star.home) * radius;
      const y = cy + Math.sin(star.home) * radius;
      ctx.save();
      ctx.strokeStyle = PALETTE.target;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.arc(x, y, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  for (const star of puzzle.stars) {
    if (pass === 'under' && star.settled) continue;
    if (pass === 'over' && !star.settled) continue;
    const angle = puzzle.drawAngle(star);
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (!star.settled) {
      // A star near its home brightens and shows a faint guide line.
      if (star.glow > 0.05) {
        ctx.save();
        ctx.globalAlpha = star.glow * 0.5;
        ctx.strokeStyle = PALETTE.star;
        ctx.lineWidth = 1;
        const hx = cx + Math.cos(star.home) * radius;
        const hy = cy + Math.sin(star.home) * radius;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(hx, hy);
        ctx.stroke();
        ctx.restore();
      }
      const pulse = 1 + 0.12 * Math.sin(time * 1.4 + star.index * 2.1);
      const r = 13 * pulse;
      starGlow(ctx, x, y, r, 0.35 + star.glow * 0.65);
      drawStarShape(ctx, x, y, r, PALETTE.star, 0.55 + star.glow * 0.45);
    } else {
      // Settled stars rest at home, warm and steady, above the dim.
      const r = 15;
      starGlow(ctx, x, y, r, 0.9);
      drawStarShape(ctx, x, y, r, PALETTE.starSettled, 1);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 236, 201, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 21, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/** The dimming veil: the night itself, deepening one fifth per star. */
export function drawDim(ctx, width, height, dim, maxDim) {
  if (dim <= 0.001) return;
  ctx.fillStyle = PALETTE.dimColor;
  ctx.globalAlpha = clamp(dim, 0, 1) * maxDim;
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 1;
}

/** The breathing circle: a soft halo that grows and shrinks with breath. */
export function drawBreathCircle(ctx, cx, cy, baseRadius, radius01, phase) {
  const r = baseRadius * (0.55 + 0.45 * radius01);
  const glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.6);
  const tint = phase === 'in' ? '201, 184, 255' : '255, 217, 160';
  glow.addColorStop(0, `rgba(${tint}, 0.30)`);
  glow.addColorStop(1, `rgba(${tint}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = 'rgba(233, 235, 247, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(233, 235, 247, 0.10)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return r;
}

export function text(ctx, str, x, y, font, color, align = 'center') {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function serif(size) {
  return `${size}px Georgia, 'Times New Roman', serif`;
}

export function sans(size) {
  return `${size}px -apple-system, 'Segoe UI', Roboto, sans-serif`;
}

/** Soft pill button; returns its rect for hit-testing. */
export function drawButton(ctx, x, y, w, h, label) {
  ctx.save();
  ctx.fillStyle = 'rgba(233, 235, 247, 0.10)';
  ctx.strokeStyle = 'rgba(233, 235, 247, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, x, y + 1, sans(17), PALETTE.text);
  ctx.restore();
  return { x: x - w / 2, y: y - h / 2, w, h };
}

export function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}
