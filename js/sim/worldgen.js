// Builds a new match: walls, rivers, rocks, pads and mages.
import { biome, hitWall, inside } from './arena.js';
import { ARENA, BOTS } from './constants.js';
import { H, rnd } from './math.js';
import { gem, heart } from './pickups.js';
import { pickOf } from './rules.js';

function layout(w, spot, free) {
  const wall = (x, z, a) => {
      if (inside(w, x, z, 1) && free(x, z, 1)) w.walls.push({ x, z, a });
    },
    line = (x, z, a, len, bend = 0) => {
      for (let s = 0; s < len; s += 1.9) {
        wall(x, z, a);
        x += Math.cos(a) * 1.9;
        z += Math.sin(a) * 1.9;
        a += bend;
      }
    },
    gaps = (R, n, width) => {
      const o = rnd(w) * 6.283;
      return a => {
        for (let i = 0; i < n; i++) {
          let d = a - o - (i / n) * 6.283;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          if (Math.abs(d) * R < width / 2) return true;
        }
        return false;
      };
    };
  if (w.map === 0)
    for (let i = 0; i < 32; i++) {
      const p = spot(16, 10);
      line(p.x, p.z, rnd(w) * 6.283, 7 + rnd(w) * 13, (rnd(w) - 0.5) * 0.34);
    }
  if (w.map === 1) {
    // A real maze: carve a path through every cell, then knock down extra walls so there is always a second way round
    const n = 11,
      s = 14,
      o = -77,
      seen = new Set([60]),
      open = new Set(),
      st = [60],
      D = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ],
      key = (a, b) => Math.min(a, b) + ':' + Math.max(a, b);
    while (st.length) {
      const c = st[st.length - 1],
        x = c % n,
        y = (c / n) | 0,
        l = D.map(([a, b]) => [x + a, y + b]).filter(
          ([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !seen.has(b * n + a),
        );
      if (!l.length) {
        st.pop();
        continue;
      }
      const [a, b] = l[(rnd(w) * l.length) | 0],
        e = b * n + a;
      seen.add(e);
      open.add(key(c, e));
      st.push(e);
    }
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        for (const [a, b] of [
          [1, 0],
          [0, 1],
        ]) {
          if (x + a >= n || y + b >= n) continue;
          const c = y * n + x;
          if (open.has(key(c, (y + b) * n + x + a)) || rnd(w) < 0.42) continue;
          const X = o + (x + a) * s,
            Z = o + (y + b) * s;
          for (let q = 0; q <= s; q += 2) wall(a ? X : o + x * s + q, a ? o + y * s + q : Z, a ? 1.571 : 0);
        }
  }
  if (w.map === 2)
    for (let i = 0; i < 12; i++) {
      const p = spot(9);
      line(p.x, p.z, rnd(w) * 6.283, 5 + rnd(w) * 7, (rnd(w) - 0.5) * 0.4);
    }
}

function rivers(w) {
  const hot = (x, z, r) => {
    if (w.shrines.every(o => H(o.x - x, o.z - z) > r + 4.5)) w.areas.push({ t: 'lava', x, z, r });
  };
  // Six rivers cross the long arena; each has two or three fords
  [-78, -50, -22, 22, 50, 78].forEach((X, k) => {
    const o = rnd(w) * 6.283,
      n = k % 2 ? 2 : 3,
      b = [];
    for (let i = 0; i < n; i++) b.push(-56 + (112 * (i + 0.25 + rnd(w) * 0.5)) / n);
    for (let z = -56; z < 57; z += 3) {
      if (b.some(q => Math.abs(q - z) < 5.4)) continue;
      hot(X + Math.sin(z * 0.09 + o) * 4.5, z, 2.2 + rnd(w) * 0.8);
    }
    const z = (rnd(w) - 0.5) * 70;
    if (b.every(q => Math.abs(q - z) > 9))
      for (let s = 3; s < 11; s += 3) hot(X + Math.sin(z * 0.09 + o) * 4.5 + s * (k % 2 ? 1 : -1), z, 2);
  });
}

export function create({
  seed = 1,
  mages = 70,
  map = 0,
  skill = 1,
  player = '',
  practice = false,
  humans = null,
} = {}) {
  const hs = humans || (player ? [player] : []);
  const w = {
    seed,
    map,
    walls: [],
    t: 0,
    practice,
    nid: 1,
    ring: ARENA[map].r0,
    mages: [],
    shots: [],
    zones: [],
    gems: [],
    hearts: [],
    rocks: [],
    areas: [],
    pads: [],
    shrines: [],
    ev: [],
    over: false,
  };
  const A = ARENA[map],
    spot = (min, g = 6) => {
      for (;;) {
        const x = (rnd(w) * 2 - 1) * A.hx,
          z = (rnd(w) * 2 - 1) * A.hz;
        if (H(x, z) > min && inside(w, x, z, g)) return { x, z };
      }
    };
  const free = (x, z, g) =>
    w.areas.every(o => H(o.x - x, o.z - z) > o.r + g) &&
    w.pads.every(o => H(o.x - x, o.z - z) > 2 + g) &&
    w.shrines.every(o => H(o.x - x, o.z - z) > 4 + g);
  w.shrines.push({ x: 0, z: 0, p: 0, by: -1, cool: 0 });
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI + (i + 0.5) * 2.0944;
    w.shrines.push({ x: Math.cos(a) * 46, z: Math.sin(a) * 46, p: 0, by: -1, cool: 0 });
  }
  const put = (t, b, n, r0, r1) => {
    for (let k = 0, c = 0; k < 500 && c < n; k++) {
      const p = spot(b ? 23 : 9),
        r = r0 + rnd(w) * (r1 - r0);
      if ((!b || biome(p.x, p.z, map) === b) && free(p.x, p.z, r + 1)) {
        w.areas.push({ t, ...p, r });
        c++;
      }
    }
  };
  if (map === 0) {
    put('lava', 'F', 10, 2.4, 4.6);
    put('ice', 'W', 8, 5.5, 9);
  }
  if (map === 2 && !practice) rivers(w);
  put('bush', '', map ? 34 : 32, 2.1, 3);
  for (let k = 0, c = 0; k < 200 && c < (map === 2 ? 18 : 12); k++) {
    const p = spot(map ? 12 : 22, 14);
    if (!free(p.x, p.z, 3)) continue;
    const a = Math.atan2(-p.z, -p.x) + (rnd(w) - 0.5) * 2.4;
    w.pads.push({ ...p, dx: Math.cos(a), dz: Math.sin(a) });
    c++;
  }
  if (!practice) layout(w, spot, free);
  for (let k = 0; k < 2500 && w.rocks.length < (map === 1 ? 110 : map === 2 ? 125 : 175); k++) {
    const p = spot(8, 3),
      b = biome(p.x, p.z, map),
      q = rnd(w),
      kind =
        b === 'F'
          ? q < 0.35
            ? 2
            : q < 0.75
              ? 1
              : 0
          : b === 'W'
            ? q < 0.6
              ? 0
              : 1
            : b === 'E'
              ? q < 0.12
                ? 2
                : q < 0.9
                  ? 1
                  : 0
              : q < 0.7
                ? 0
                : 1,
      r = kind === 2 ? 0.8 : 0.8 + rnd(w) * (b === 'E' ? 1.5 : 0.9);
    if (
      free(p.x, p.z, r) &&
      !hitWall(w, p.x, p.z, r + 1.5) &&
      w.rocks.every(o => H(o.x - p.x, o.z - p.z) > o.r + r + 2.6)
    )
      w.rocks.push({ id: w.nid++, ...p, r, k: kind, b, hp: kind === 2 ? 1 : r * 42 });
  }
  const n = practice ? 7 : mages,
    off = rnd(w) * 6;
  for (let i = 0; i < n; i++) {
    const me = i < hs.length,
      a = off + (i / n) * 6.283,
      d = practice ? 7 + i : Math.sqrt((i + 0.5 + rnd(w) * 0.3) / n) * (A.hx - 7) + 3,
      b = practice ? a : off + i * 2.39996;
    let x = practice && me ? 0 : Math.cos(b) * d,
      z = practice && me ? 5 : Math.sin(b) * d;
    if (!A.r && !practice) {
      x = (((i * 0.75488 + off) % 1) * 2 - 1) * (A.hx - 6);
      z = (((i * 0.56984 + off) % 1) * 2 - 1) * (A.hz - 6);
    } // even spread on a rectangle
    const sx = x,
      sz = z;
    for (
      let q = 0;
      q < 30 && (hitWall(w, x, z, 1) || w.areas.some(o => o.t === 'lava' && H(o.x - x, o.z - z) < o.r + 1.2));
      q++
    ) {
      x = sx + (rnd(w) - 0.5) * (4 + q * 0.4);
      z = sz + (rnd(w) - 0.5) * (4 + q * 0.4);
    }
    w.mages.push({
      id: i,
      name: me ? 'You' : practice ? 'Dummy' : BOTS[(i + (seed % 7)) % BOTS.length],
      bot: !me,
      dummy: practice && !me,
      x,
      z,
      vx: 0,
      vz: 0,
      kx: 0,
      kz: 0,
      fx: -Math.cos(a),
      fz: -Math.sin(a),
      hp: 300,
      max: 300,
      lvl: 1,
      xp: 0,
      n: 0,
      up: {},
      offer: null,
      picks: me ? hs[i] : pickOf(w),
      cd: 1 + rnd(w),
      air: 0,
      dx: 0,
      dz: 0,
      slow: 0,
      stun: 0,
      frz: 0,
      imm: 0,
      burn: 0,
      wild: 0,
      by: -1,
      hid: false,
      ucd: 0,
      rec: 0,
      dealt: 0,
      heat: 0,
      heatT: 0,
      sh: 0,
      shcd: 0,
      mist: 0,
      mcd: 0,
      tick: 0,
      lv: 0,
      st: 0,
      last: 9,
      alive: true,
      kills: 0,
      place: 0,
      ai: {
        t: 0,
        x: 0,
        z: 0,
        fire: false,
        side: rnd(w) < 0.5 ? -1 : 1,
        mood: 0.25 + rnd(w) * 0.75,
        k: Math.min(1, [0.28, 0.48, 0.7, 1][skill] + (skill < 3 ? (rnd(w) - 0.5) * 0.14 : 0)),
      },
    });
    w.rocks = w.rocks.filter(o => H(o.x - x, o.z - z) > o.r + 3);
  }
  if (!practice)
    for (let q = 0; q < Math.max(1, hs.length); q++) {
      const j = 8 + ((rnd(w) * (n - 8)) | 0),
        a = w.mages[q],
        b = w.mages[j];
      [a.x, a.z, b.x, b.z] = [b.x, b.z, a.x, a.z];
    } // the player does not always start in the middle
  for (let i = 0; i < 420; i++) gem(w);
  for (let i = 0; i < 44; i++) heart(w);
  return w;
}
