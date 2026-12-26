// Arena shape, biomes, walls, path to the center and the storm ring.
import { ARENA, WR } from './constants.js';
import { H } from './math.js';

export const inside = (w, x, z, g = 0) => {
  const a = ARENA[w.map];
  return a.r ? H(x, z) < a.hx - g : Math.abs(x) < a.hx - g && Math.abs(z) < a.hz - g;
};

// Map 0 Wildlands: meadow center, then volcano, snow and canyon. 1 Labyrinth. 2 Lava Isles.
// 3 Courtyard: all meadow. 4 Frozen Lake: snow around a meadow.
export const biome = (x, z, map = 0) => {
  const R = H(x, z),
    a = Math.atan2(z, x) + Math.PI;
  if (map === 3 || map === 5) return 'M';
  if (map === 4) return R < 11 ? 'M' : 'W';
  return map === 1
    ? Math.max(Math.abs(x), Math.abs(z)) < 49
      ? 'M'
      : 'E'
    : map === 2
      ? R < 14
        ? 'M'
        : Math.floor((x + 110) / 36.7) % 2
          ? 'E'
          : 'F'
      : R < 20
        ? 'M'
        : 'FWE'[Math.floor(a / 2.0944) % 3];
};

/* Walls never change during a match, so lookups and the way to the center are computed once. */
const CACHE = new WeakMap();

const CN = 104;
const cell = v => Math.max(0, Math.min(CN - 1, Math.floor((v + 104) / 2)));

function nav(w) {
  let c = CACHE.get(w.walls);
  if (c) return c;
  const g = new Map();
  for (const o of w.walls) {
    const k = Math.floor((o.x + 110) / 4) * 64 + Math.floor((o.z + 110) / 4);
    g.has(k) ? g.get(k).push(o) : g.set(k, [o]);
  }
  c = { g, by: new Map(), lava: w.areas.filter(a => a.t === 'lava'), d: new Float32Array(CN * CN).fill(1e9) };
  CACHE.set(w.walls, c);
  const shut = new Uint8Array(CN * CN),
    lava = c.lava;
  for (let i = 0; i < CN; i++)
    for (let j = 0; j < CN; j++) {
      const x = i * 2 - 103,
        z = j * 2 - 103;
      if (!inside(w, x, z) || hitWall(w, x, z, 0.75) || lava.some(a => H(a.x - x, a.z - z) < a.r + 0.4))
        shut[i * CN + j] = 1;
    }
  const q = [52 * CN + 52];
  c.d[q[0]] = 0;
  for (let n = 0; n < q.length; n++) {
    const k = q[n],
      i = (k / CN) | 0,
      j = k % CN;
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) {
        const x = i + a,
          z = j + b,
          e = x * CN + z;
        if (x < 0 || z < 0 || x >= CN || z >= CN || shut[e] || (a && b && (shut[i * CN + z] || shut[x * CN + j])))
          continue;
        const v = c.d[k] + (a && b ? 1.41 : 1);
        if (v < c.d[e] - 0.01) {
          c.d[e] = v;
          q.push(e);
        }
      }
  }
  return c;
}

export function around(w, x, z, fn) {
  const { g, by } = nav(w),
    k = Math.floor((x + 110) / 4) * 64 + Math.floor((z + 110) / 4);
  let l = by.get(k);
  if (!l) {
    l = [];
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) l.push(...(g.get(k + a * 64 + b) || []));
    by.set(k, l);
  }
  for (const o of l) if (fn(o)) return o;
  return null;
}

export const hitWall = (w, x, z, r) => (w.walls.length ? around(w, x, z, o => H(o.x - x, o.z - z) < WR + r) : null);

export function inward(w, x, z) {
  // unit step along the shortest open way to the center
  const d = nav(w).d;
  let i = cell(x),
    j = cell(z);
  for (let s = 0; s < 3; s++) {
    let b = d[i * CN + j],
      bi = i,
      bj = j;
    for (let a = -1; a < 2; a++)
      for (let c = -1; c < 2; c++) {
        const p = i + a,
          q = j + c;
        if (p < 0 || q < 0 || p >= CN || q >= CN) continue;
        if (d[p * CN + q] < b) {
          b = d[p * CN + q];
          bi = p;
          bj = q;
        }
      }
    i = bi;
    j = bj;
  }
  let dx = i * 2 - 103 - x,
    dz = j * 2 - 103 - z,
    l = H(dx, dz);
  if (l < 0.5 || d[i * CN + j] > 1e8) {
    dx = -x;
    dz = -z;
    l = H(x, z) || 1;
  }
  return { x: dx / l, z: dz / l };
}

export function clear(w, a, b, feet) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    n = Math.ceil(H(dx, dz) / 1.2);
  const lava = feet ? nav(w).lava : [];
  for (let i = 1; i < n; i++) {
    const x = a.x + (dx * i) / n,
      z = a.z + (dz * i) / n;
    if (hitWall(w, x, z, feet ? 0.5 : 0.15) || lava.some(o => H(o.x - x, o.z - z) < o.r)) return false;
  }
  return true;
}

export const ringAt = (w, t) => {
  const { r0, wait, close, duel } = ARENA[w.map];
  return Math.max(duel ? 0 : 1, r0 - (Math.max(0, t - wait) * r0) / close);
};
