// A tiny seeded generator (mulberry32) so screenshot scenes and the
// autopilot replay exactly the same run from the same seed. Live play
// seeds from the clock; ?shot= scenes seed from the URL.
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max) from the given generator. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Shortest signed angular distance from `from` to `to`, in (-PI, PI]. */
export function angleDelta(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}
