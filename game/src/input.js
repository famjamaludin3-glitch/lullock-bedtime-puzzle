// Input: drag the ring with mouse or touch, nudge it with arrow keys,
// begin with a click or Space, M mutes. Nothing here is fast: a drag is
// capped by the puzzle's own gentle speed, and keys only nudge.

export const ACTION_CONFIRM = 'confirm';
export const ACTION_MUTE = 'mute';
export const ACTION_LEFT = 'left';
export const ACTION_RIGHT = 'right';

export function createInput(canvas, handlers) {
  const keys = new Set();
  let pointerDown = false;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    return { x, y };
  }

  canvas.addEventListener('pointerdown', (event) => {
    pointerDown = true;
    canvas.setPointerCapture(event.pointerId);
    const { x, y } = canvasPoint(event);
    handlers.onPointerDown?.(x, y);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!pointerDown) return;
    const { x, y } = canvasPoint(event);
    handlers.onPointerMove?.(x, y);
  });

  function endPointer(event) {
    if (!pointerDown) return;
    pointerDown = false;
    handlers.onPointerUp?.();
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Space' || event.code === 'Enter') {
      handlers.onAction?.(ACTION_CONFIRM);
      event.preventDefault();
    } else if (event.code === 'KeyM') {
      handlers.onAction?.(ACTION_MUTE);
    } else if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') {
      keys.add(event.code);
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });

  window.addEventListener('blur', () => keys.clear());

  /** Held-arrow direction this frame: -1, 0 or +1. */
  function heldDirection() {
    const left = keys.has('ArrowLeft') ? 1 : 0;
    const right = keys.has('ArrowRight') ? 1 : 0;
    return right - left;
  }

  return { heldDirection };
}
