// Keyboard state for Starfarer Chart. Returns one plain, mutable object
// {left, right, thrust, brake, scan} that the frame loop hands straight to
// stepChart: holds stay true while the key is down, scan is an edge that the
// loop clears after the step that consumes it. Keys are tracked by code so
// arrows and WASD both fly the ship.
import { KEYS } from './config.js';

const held = new Set();

function refresh(state) {
  state.left = KEYS.left.some((code) => held.has(code));
  state.right = KEYS.right.some((code) => held.has(code));
  state.thrust = KEYS.thrust.some((code) => held.has(code));
  state.brake = KEYS.brake.some((code) => held.has(code));
}

export function createInput() {
  const state = { left: false, right: false, thrust: false, brake: false, scan: false };
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (KEYS.scan.includes(event.code) && !event.repeat) state.scan = true;
    held.add(event.code);
    refresh(state);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    refresh(state);
  });
  window.addEventListener('blur', () => {
    held.clear();
    refresh(state);
  });
  return state;
}

export function attachMouse() {
  return null;
}

export function canvasScale() {
  return 1;
}
