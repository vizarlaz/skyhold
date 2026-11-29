// A small seeded generator (mulberry32). The same seed always gives the same island, the same
// sparks and the same screenshot, which is what makes a staged scene repeatable.

export function createRandom(seed) {
  let state = (seed | 0) ^ 0x9e3779b9;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [0, n) from `random`. */
export function pick(random, n) {
  return Math.min(n - 1, Math.floor(random() * n));
}
