// Keyboard and pointer input. The ship turns with Left/Right (or A/D),
// the mouse steers by pointing at the ring, and Space / Enter / click
// starts and restarts. Every handler only records intent; the world reads
// it once per step, so input lands on the same frame it arrives.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    /** -1, 0 or 1: the direction the player is holding this frame. */
    steer: 0,
    /** Angle the mouse last pointed at on the ring, or null. */
    pointerAngle: null,
    /** True for exactly one step after a start/restart press. */
    startPressed: false,
    /** True for exactly one step after an M press (mute toggle). */
    mutePressed: false,
  };

  const isSteerLeft = (code) => code === 'ArrowLeft' || code === 'KeyA';
  const isSteerRight = (code) => code === 'ArrowRight' || code === 'KeyD';
  const isStart = (code) => code === 'Space' || code === 'Enter' || code === 'KeyR';

  window.addEventListener('keydown', (event) => {
    if (isSteerLeft(event.code) || isSteerRight(event.code) || isStart(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    if (isStart(event.code)) state.startPressed = true;
    if (event.code === 'KeyM') state.mutePressed = true;
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280 - 640;
    const y = ((event.clientY - rect.top) / rect.height) * 720 - 360;
    state.pointerAngle = Math.atan2(y, x);
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    state.startPressed = true;
  });

  /** Refresh the held direction from the key set; call once per step. */
  function poll() {
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    state.steer = (right ? 1 : 0) - (left ? 1 : 0);
  }

  /** Clear one-shot flags after the world has consumed them. */
  function consume() {
    state.startPressed = false;
    state.mutePressed = false;
  }

  return { state, poll, consume };
}
