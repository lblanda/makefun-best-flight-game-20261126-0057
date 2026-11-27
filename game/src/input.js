// Keyboard, mouse and touch input, read once a frame.
// Arrow keys / WASD fly the plane: up/down pitch, left/right throttle.
// The mouse steers by its height (hold the button for more throttle) and the
// wheel trims the throttle; a touch drag steers, with two throttle pads
// drawn at the bottom right of the canvas.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const KEY_PITCH_UP = new Set(['ArrowUp', 'KeyW']);
const KEY_PITCH_DOWN = new Set(['ArrowDown', 'KeyS']);
const KEY_THROTTLE_UP = new Set(['ArrowRight', 'KeyD']);
const KEY_THROTTLE_DOWN = new Set(['ArrowLeft', 'KeyA']);

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  // -1..1 stick position from keys, mouse or touch; 0 is level.
  let stick = 0;
  let stickSource = 'none';
  let mouseY = null;
  let mouseDown = false;
  let wheelTrim = 0;
  // Touch throttle pads: { up: {x,y,w,h}, down: {...} } in canvas CSS pixels.
  let pads = null;
  const padTouch = { up: false, down: false };

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top, w: rect.width, h: rect.height };
  }

  function onPointerMove(event) {
    if (event.pointerType === 'touch') return; // touch drag is handled by its own handler
    const pos = canvasPos(event);
    mouseY = pos.y;
    stickSource = 'mouse';
  }

  function onPointerDown(event) {
    if (event.pointerType === 'touch') return;
    mouseDown = true;
    const pos = canvasPos(event);
    mouseY = pos.y;
    stickSource = 'mouse';
  }

  function onPointerUp(event) {
    if (event.pointerType === 'touch') return;
    mouseDown = false;
  }

  function onWheel(event) {
    event.preventDefault();
    wheelTrim += event.deltaY < 0 ? 0.06 : -0.06;
    wheelTrim = Math.max(-1, Math.min(1, wheelTrim));
  }

  function onTouchStart(event) {
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    for (const touch of event.changedTouches) {
      const x = touch.clientX - rect.left;
      const y = touch.clientY - rect.top;
      if (pads && x >= pads.up.x && x <= pads.up.x + pads.up.w && y >= pads.up.y && y <= pads.up.y + pads.up.h) {
        padTouch.up = true;
      } else if (pads && x >= pads.down.x && x <= pads.down.x + pads.down.w && y >= pads.down.y && y <= pads.down.y + pads.down.h) {
        padTouch.down = true;
      } else {
        stick = Math.max(-1, Math.min(1, (y / rect.height - 0.5) * 2.4));
        stickSource = 'touch';
      }
    }
  }

  function onTouchMove(event) {
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    for (const touch of event.changedTouches) {
      const y = touch.clientY - rect.top;
      stick = Math.max(-1, Math.min(1, (y / rect.height - 0.5) * 2.4));
      stickSource = 'touch';
    }
  }

  function onTouchEnd(event) {
    event.preventDefault();
    padTouch.up = false;
    padTouch.down = false;
    if (event.touches.length === 0) stickSource = 'none';
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('touchstart', onTouchStart, { passive: false });
  canvas.addEventListener('touchmove', onTouchMove, { passive: false });
  canvas.addEventListener('touchend', onTouchEnd, { passive: false });
  canvas.addEventListener('touchcancel', onTouchEnd, { passive: false });

  return {
    /** Tell input where the on-screen throttle pads are (CSS pixels). */
    setPads(next) {
      pads = next;
    },
    /** -1 (pitch down) .. 1 (pitch up), from whichever control is live. */
    pitch() {
      let value = 0;
      if (keys.has('ArrowUp') || keys.has('KeyW')) value += 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) value -= 1;
      if (value !== 0) {
        stickSource = 'keys';
        return value;
      }
      if (stickSource === 'mouse' && mouseY !== null) {
        const rect = canvas.getBoundingClientRect();
        return Math.max(-1, Math.min(1, (0.5 - mouseY / rect.height) * 2.6));
      }
      if (stickSource === 'touch') return stick;
      return 0;
    },
    /** -1 (throttle down) .. 1 (throttle up). */
    throttle() {
      let value = 0;
      if (keys.has('ArrowRight') || keys.has('KeyD')) value += 1;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) value -= 1;
      if (mouseDown) value += 1;
      if (padTouch.up) value += 1;
      if (padTouch.down) value -= 1;
      const out = value + wheelTrim;
      if (out !== 0) wheelTrim = 0; // the wheel trims once, then the stick holds it
      return Math.max(-1, Math.min(1, out));
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
