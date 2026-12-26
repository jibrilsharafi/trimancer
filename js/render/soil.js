// The painted ground as flat shapes instead of a picture, so its edges are sharp from any distance.
import { ARENA, biome, DUEL_MAP } from '../sim/index.js';

const U = 1024 / 106, // the sizes below are in steps of about 10 cm
  THIRD = 2.0944,
  SQUARE = 36, // meters
  COLORS = {
    M: ['#4a8f6c', '#549b76', '#418262'],
    F: ['#54403f', '#624a46', '#483637'],
    W: ['#7f9fae', '#8aabb9', '#7494a3'],
    E: ['#8d6a46', '#987450', '#80603f'],
  },
  CRACKS = { F: '#e0552e', W: '#a3c4d0', E: '#6e5236' },
  PATH = ['#8f8a70', '#7f8a72', '#9a9478'];

const oval = (x, y, a, b, turn, n) => {
  const c = Math.cos(turn),
    s = Math.sin(turn),
    out = [];
  for (let i = 0; i < n; i++) {
    const k = (i * 2 * Math.PI) / n,
      p = Math.cos(k) * a,
      q = Math.sin(k) * b;
    out.push([x + p * c - q * s, y + p * s + q * c]);
  }
  return out;
};
const circle = r => oval(0, 0, r, r, 0, 90);
const box = (x0, x1, y) => [[x0, -y], [x1, -y], [x1, y], [x0, y]]; // prettier-ignore

/** The biomes of a map as [biome, corners in meters], each over the ones before. The same borders as biome() of the rules. */
export function lands(map) {
  if (map === 1) return [['E', box(-110, 110, 110)], ['M', box(-49, 49, 49)]]; // prettier-ignore
  if (map === 2)
    return [
      ...[0, 1, 2, 3, 4, 5].map(i => ['FE'[i % 2], box(-110 + i * 36.7, -110 + (i + 1) * 36.7, 110)]),
      ['M', circle(14)],
    ];
  if (map === 3 || map === DUEL_MAP) return [['M', box(-110, 110, 110)]];
  if (map === 4) return [['W', box(-110, 110, 110)], ['M', circle(11)]]; // prettier-ignore
  const far = a => [Math.cos(a) * 300, Math.sin(a) * 300];
  return [
    ...[...'FWE'].map((b, i) => {
      const a = -Math.PI + i * THIRD;
      return [b, [[0, 0], far(a), far(a + THIRD / 2), far(a + THIRD)]];
    }),
    ['M', circle(20)],
  ];
}

/** The edge of the ground, four meters past the last step a mage can take. */
export function outline(map) {
  const a = ARENA[map];
  return a.r ? circle(a.hx + 4) : [[-a.hx - 4, -a.hz - 4], [a.hx + 4, -a.hz - 4], [a.hx + 4, a.hz + 4], [-a.hx - 4, a.hz + 4]]; // prettier-ignore
}

/** The part of a shape inside the outline. Both go around in the same direction and have no hollows. */
export function clip(shape, edge) {
  for (let i = 0; i < edge.length && shape.length; i++) {
    const [ax, ay] = edge[i],
      [bx, by] = edge[(i + 1) % edge.length],
      side = shape.map(([x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax));
    if (side.every(s => s >= 0)) continue;
    const kept = [];
    shape.forEach((p, j) => {
      const k = (j + 1) % shape.length,
        n = shape[k];
      if (side[j] >= 0) kept.push(p);
      if (side[j] >= 0 !== side[k] >= 0) {
        const t = side[j] / (side[j] - side[k]);
        kept.push([p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]);
      }
    });
    shape = kept;
  }
  return shape;
}

/**
 * The ground of a map in pieces: corners, colors and triangles of each. Later pieces cover earlier ones.
 * The spots are split in squares, so that a frame only draws the few squares on screen.
 */
export function soil(map) {
  const edge = outline(map),
    a = ARENA[map],
    hx = a.hx + 4,
    hz = a.hz + 4,
    safe = hx * Math.cos(Math.PI / 90), // everything closer than this is inside the round edge
    pieces = new Map();
  let q = 7 + map,
    layer = 0;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  /** x, y: the middle of the shape. far: how far its corners are from there. */
  const add = (hex, shape, x, y, far) => {
    const d = Math.hypot(x, y);
    if (a.r ? d - far > hx : Math.abs(x) - far > hx || Math.abs(y) - far > hz) return;
    if (a.r ? d + far > safe : Math.abs(x) + far > hx || Math.abs(y) + far > hz) shape = clip(shape, edge);
    if (!shape.length) return;
    const key = layer && layer * 1e4 + Math.floor((x + 110) / SQUARE) * 100 + Math.floor((y + 110) / SQUARE),
      rgb = parseInt(hex.slice(1), 16);
    let p = pieces.get(key);
    if (!p) pieces.set(key, (p = { key, position: [], color: [], index: [] }));
    const first = p.position.length / 3;
    for (const c of shape) {
      p.position.push(c[0], 0, c[1]);
      p.color.push(rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255);
    }
    for (let i = 2; i < shape.length; i++) p.index.push(first, first + i, first + i - 1);
  };
  const el = (hex, x, y, w, h, turn) => {
    const far = Math.max(w, h);
    add(hex, oval(x / U, y / U, w / U, h / U, turn, far > 22 ? 28 : far > 4 ? 20 : 8), x / U, y / U, far / U);
  };

  for (const [b, shape] of lands(map)) add(COLORS[b][0], shape, 0, 0, 200);
  layer = 1;
  for (let i = 0; i < 3400; i++) {
    const x = (r() - 0.5) * 2048,
      y = (r() - 0.5) * 2048,
      b = biome((x + (r() - 0.5) * 60) / U, (y + (r() - 0.5) * 60) / U, map);
    el(COLORS[b][i % 3], x, y, 12 + r() * 34, 7 + r() * 16, r() * 3);
  }
  layer = 2;
  for (let i = 0; i < 150; i++) {
    const turn = r() * 6.283,
      d = 300 + r() * 650;
    let x = Math.cos(turn) * d,
      y = Math.sin(turn) * d;
    const b = biome(x / U, y / U, map);
    if (b === 'M') continue;
    const half = b === 'F' ? 1.5 : 2;
    el(CRACKS[b], x, y, half, half, 0);
    for (let k = 0; k < 4; k++) {
      const x0 = x,
        y0 = y;
      x += (r() - 0.5) * 46;
      y += (r() - 0.5) * 46;
      const long = Math.hypot(x - x0, y - y0) || 1,
        nx = (-(y - y0) / long) * half,
        ny = ((x - x0) / long) * half;
      const bar = [[x0 + nx, y0 + ny], [x0 - nx, y0 - ny], [x - nx, y - ny], [x + nx, y + ny]]; // prettier-ignore
      add(CRACKS[b], bar.map(p => [p[0] / U, p[1] / U]), (x + x0) / 2 / U, (y + y0) / 2 / U, (long / 2 + half) / U);
      el(CRACKS[b], x, y, half, half, 0);
    }
  }
  if (map === 1)
    for (let i = 0; i < 900; i++) {
      const lane = () => (-70 + 14 * ((r() * 11) | 0) + (r() - 0.5) * 3) * U,
        l = (r() - 0.5) * 150 * U,
        v = r() < 0.5;
      el(PATH[i % 3], v ? lane() : l, v ? l : lane(), 7 + r() * 6, 6 + r() * 4, r());
    }
  if (map === 0)
    for (let k = 0; k < 3; k++) {
      const turn = -Math.PI + (k + 0.5) * THIRD - Math.PI / 2;
      for (let y = 80; y < 530; y += 22) {
        const x = (r() - 0.5) * 16;
        el(
          PATH[0],
          x * Math.cos(turn) - y * Math.sin(turn),
          x * Math.sin(turn) + y * Math.cos(turn),
          15 + r() * 6,
          8,
          turn + r() * 0.6 - 0.3,
        );
      }
    }
  return [...pieces.values()]
    .sort((m, n) => m.key - n.key)
    .map(p => ({
      position: new Float32Array(p.position),
      color: new Uint8Array(p.color),
      index: new Uint16Array(p.index),
    }));
}
