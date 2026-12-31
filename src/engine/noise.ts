/**
 * Fast, dependency-free 2D smooth value noise and curl helper for flow fields.
 * Deterministic per seed so tests and resets behave predictably.
 */

function hash2D(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function valueNoise2D(x: number, y: number, seed = 1337): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;

  const u = fade(fx);
  const v = fade(fy);

  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);

  return lerp(lerp(a, b, u), lerp(c, d, u), v) * 2 - 1;
}

/**
 * 2-octave smooth fractal potential used to derive divergence-free curl vectors.
 */
export function fbm2D(x: number, y: number, seed = 1337): number {
  return (
    valueNoise2D(x, y, seed) * 0.68 +
    valueNoise2D(x * 2.03 + 11.7, y * 2.03 - 7.3, seed + 97) * 0.32
  );
}

/**
 * Finite-difference curl of the scalar noise potential:
 *   vx =  dP/dy
 *   vy = -dP/dx
 * Guarantees smooth swirling streamlines with minimal stagnation points.
 */
export function curlNoise2D(
  x: number,
  y: number,
  timeOffset: number,
  seed: number,
): [number, number] {
  const eps = 0.015;
  const tx = x + timeOffset * 0.14;
  const ty = y - timeOffset * 0.09;

  const dPdy = (fbm2D(tx, ty + eps, seed) - fbm2D(tx, ty - eps, seed)) / (2 * eps);
  const dPdx = (fbm2D(tx + eps, ty, seed) - fbm2D(tx - eps, ty, seed)) / (2 * eps);

  const len = Math.hypot(dPdy, -dPdx) || 1;
  return [dPdy / len, -dPdx / len];
}
