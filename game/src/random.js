// NOVA DRIFT — a small seeded random generator, so a game played from a seed
// always unfolds the same way. Screenshots and replays depend on this.
export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return {
    // Next float in [0, 1).
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    // Integer in [min, max] inclusive.
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    // Float in [min, max).
    range(min, max) {
      return min + this.next() * (max - min);
    },
    // One element of an array.
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}

// Read a seed from the page URL (?seed=123). Falls back to the clock so a
// normal visit plays a fresh game every time.
export function seedFromUrl() {
  try {
    const raw = new URLSearchParams(window.location.search).get('seed');
    const n = raw === null ? NaN : Number.parseInt(raw, 10);
    if (Number.isFinite(n)) return n >>> 0;
  } catch (_e) {
    // No URL available (tests): fall through to the clock.
  }
  return (Date.now() % 2147483647) >>> 0;
}
