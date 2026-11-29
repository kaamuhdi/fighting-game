// A tiny seeded random number generator (mulberry32), so the screenshot scenes
// and the particle bursts they show are the same on every load with the same seed.
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random number in [min, max) from a seeded generator. */
export function range(random, min, max) {
  return min + random() * (max - min);
}
