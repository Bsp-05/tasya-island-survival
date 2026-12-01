// Pulau Tasya — a tiny seeded random generator (mulberry32) so the island,
// the resource layout and the screenshot scenes are the same for one seed.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic 2D value noise in [-1, 1], built from a seeded grid hash. */
export function makeNoise(random) {
  const perm = new Uint8Array(512);
  const base = new Uint8Array(256);
  for (let i = 0; i < 256; i += 1) base[i] = i;
  for (let i = 255; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = base[i];
    base[i] = base[j];
    base[j] = tmp;
  }
  for (let i = 0; i < 512; i += 1) perm[i] = base[i & 255];
  const fade = (t) => t * t * (3 - 2 * t);
  const grad = (h, x, z) => ((h & 1) === 0 ? x : -x) + ((h & 2) === 0 ? z : -z);
  return function noise(x, z) {
    const xi = Math.floor(x);
    const zi = Math.floor(z);
    const xf = x - xi;
    const zf = z - zi;
    const a = perm[(perm[xi & 255] + zi) & 255] & 3;
    const b = perm[(perm[(xi + 1) & 255] + zi) & 255] & 3;
    const c = perm[(perm[xi & 255] + zi + 1) & 255] & 3;
    const d = perm[(perm[(xi + 1) & 255] + zi + 1) & 255] & 3;
    const u = fade(xf);
    const v = fade(zf);
    const top = grad(a, xf, zf) + (grad(b, xf - 1, zf) - grad(a, xf, zf)) * u;
    const bottom = grad(c, xf, zf - 1) + (grad(d, xf - 1, zf - 1) - grad(c, xf, zf - 1)) * u;
    return (top + (bottom - top) * v) * 0.7;
  };
}
