// rng.js — deterministic seeded randomness for Emberfall.
// Every shuffle and AI tie-break flows through one mulberry32 stream,
// so a seed always replays the same duel (used by screenshots and tests).

export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleInPlace(rng, list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const held = list[i];
    list[i] = list[j];
    list[j] = held;
  }
  return list;
}

export function randomInt(rng, low, high) {
  return low + Math.floor(rng() * (high - low + 1));
}

export function pickOne(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
