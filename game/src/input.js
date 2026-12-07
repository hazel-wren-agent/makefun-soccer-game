// Keyboard and mouse input, gathered into one plain state object the world
// reads each step. Keys: WASD / arrows move, Shift sprints, J or Z passes,
// K or X shoots, Enter starts, R restarts after full time. A mouse click
// shoots toward the click point while your team has the ball.

export function createInput() {
  const keys = new Set();
  const state = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    passPressed: false,
    shootPressed: false,
    startPressed: false,
    clickShot: null,
  };
  let passQueued = false;
  let shootQueued = false;
  let startQueued = false;

  const down = (event) => {
    const code = event.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) event.preventDefault();
    if (!event.repeat) {
      if (code === 'KeyJ' || code === 'KeyZ') passQueued = true;
      if (code === 'KeyK' || code === 'KeyX' || code === 'Space') shootQueued = true;
      if (code === 'Enter' || code === 'Space') startQueued = true;
    }
    keys.add(code);
  };
  const up = (event) => keys.delete(event.code);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => keys.clear());

  function attachCanvas(canvas, toField) {
    canvas.addEventListener('pointerdown', (event) => {
      const point = toField(event.clientX, event.clientY);
      state.clickShot = point;
      startQueued = true;
    });
  }

  function poll() {
    const left = keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0;
    const right = keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0;
    const upKey = keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0;
    const downKey = keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0;
    state.moveX = right - left;
    state.moveY = downKey - upKey;
    const len = Math.hypot(state.moveX, state.moveY) || 1;
    if (state.moveX !== 0 || state.moveY !== 0) {
      state.moveX /= len;
      state.moveY /= len;
    }
    state.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    state.passPressed = passQueued;
    state.shootPressed = shootQueued;
    state.startPressed = startQueued;
    passQueued = false;
    shootQueued = false;
    startQueued = false;
    return state;
  }

  return { poll, attachCanvas, state };
}
