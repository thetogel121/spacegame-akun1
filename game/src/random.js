// A small seeded generator (mulberry32) so the star map is the same on every
// run for a given seed. The game never calls Math.random.
export function createSeededRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Same generator under the name the boot code uses.
export const createMulberry32 = createSeededRandom;

export function rangeRandom(random, min, max) {
  return min + random() * (max - min);
}

export function pickRandom(random, list) {
  return list[Math.floor(random() * list.length)];
}
