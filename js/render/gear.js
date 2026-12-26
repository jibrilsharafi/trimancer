// What sets mages apart: hats, beards and robes, and gold that grows with their level.
import { BEARD, BEARD_COLORS, BEARDS, HATS, ROBES } from '../core/content.js';
import { save } from '../core/save.js';
import { isOpen } from '../core/unlocks.js';
import { R3 } from './scene.js';

/** Levels where a mage gets more gold: trim, crown, shoulders and cape, halo. */
export const RANKS = [4, 7, 10, 13];
export const rank = level => RANKS.filter(l => level >= l).length;

/* ---- shapes ----
   Hats and beards are made of parts. Parts without a color take the one of the robe or of the beard, the others
   have their own. They are joined, so a hat costs one or two draws however many parts it has. */

/** A geometry put in its place. at and turn are [x, y, z], size a number or [x, y, z]. */
function part(geometry, at, { turn = [0, 0, 0], size = 1, color = null } = {}) {
  const { T } = R3,
    scale = typeof size === 'number' ? [size, size, size] : size;
  geometry.applyMatrix4(
    new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...turn)), new T.Vector3(...scale)),
  );
  return { geometry, color };
}

/** A bent tube through points [x, y, z, radius]. */
function tube(points, color = null, sides = 6) {
  const { T } = R3,
    up = new T.Vector3(0, 1, 0);
  return points.slice(1).map(([x, y, z, end], i) => {
    const [a, b, c, start] = points[i],
      along = new T.Vector3(x - a, y - b, z - c),
      geometry = new T.CylinderGeometry(end, start, along.length() * 1.06, sides);
    geometry.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(up, along.clone().normalize())));
    geometry.translate((x + a) / 2, (y + b) / 2, (z + c) / 2);
    return { geometry, color };
  });
}

function join(parts) {
  if (!parts.length) return null;
  const { T } = R3,
    position = [],
    normal = [],
    color = [],
    c = new T.Color();
  for (const p of parts) {
    const g = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry;
    c.setHex(p.color ?? 0xffffff);
    for (const v of g.attributes.position.array) position.push(v);
    for (const v of g.attributes.normal.array) normal.push(v);
    for (let i = 0; i < g.attributes.position.count; i++) color.push(c.r, c.g, c.b);
  }
  const all = new T.BufferGeometry();
  for (const [name, values] of Object.entries({ position, normal, color })) all.setAttribute(name, new T.Float32BufferAttribute(values, 3));
  return all;
}

const mold = parts => ({ plain: join(parts.filter(p => p.color === null)), own: join(parts.filter(p => p.color !== null)) });

const cyl = (...a) => new R3.T.CylinderGeometry(...a),
  cone = (...a) => new R3.T.ConeGeometry(...a),
  ball = (r, detail = 1) => new R3.T.IcosahedronGeometry(r, detail),
  box = (...a) => new R3.T.BoxGeometry(...a);
const both = make => [-1, 1].flatMap(make);

const STRAW = 0xdcb450,
  CREAM = 0xf6ead0,
  DARK = 0x231d1f,
  GOLD = 0xe0a322,
  ORANGE = 0xff6a13,
  STEEL = 0x8f9aa6;

/* Hats, in the order of HATS. The origin is the top of the head. band and crown tell where the gold goes: [height, width]. */
const HAT = [
  // Classic
  () => ({
    parts: [
      part(cyl(0.68, 0.72, 0.1, 10), [0, 0.02, 0]),
      ...tube([[0, 0, 0, 0.46], [0, 0.6, -0.02, 0.26], [0, 0.98, -0.1, 0.14], [0, 1.2, -0.42, 0.01]], null, 8),
    ],
  }),
  // Tall
  () => ({
    parts: [
      part(cyl(0.6, 0.64, 0.1, 10), [0, 0.02, 0]),
      ...tube([[0, 0, 0, 0.45], [0, 1, -0.02, 0.27], [0, 1.72, 0.05, 0.13], [0, 2.02, -0.25, 0.01]], null, 8),
    ],
  }),
  // Wide
  () => ({
    parts: [
      part(cyl(0.98, 1.04, 0.1, 12), [0, 0.02, 0]),
      ...tube([[0, 0, 0, 0.54], [0, 0.42, -0.02, 0.32], [0, 0.72, -0.12, 0.17], [0, 0.78, -0.48, 0.01]], null, 8),
    ],
    crown: [0.27, 0.98],
    tilt: -0.36,
  }),
  // Crooked
  () => ({
    parts: [
      part(cyl(0.7, 0.74, 0.1, 9), [0, 0.02, 0], { turn: [0, 0, 0.07] }),
      ...tube([[0, 0, 0, 0.47], [0.1, 0.44, 0, 0.37], [-0.2, 0.86, -0.03, 0.27], [0.18, 1.2, -0.06, 0.17], [0.55, 1.12, -0.06, 0.02]], null, 8),
      part(box(0.24, 0.24, 0.06), [0.02, 0.62, 0.31], { turn: [-0.25, 0, 0.5], color: STRAW }),
    ],
  }),
  // Straw
  () => ({
    parts: [
      part(cyl(0.5, 1.02, 0.2, 14), [0, 0.07, 0], { color: STRAW }),
      part(cyl(0.34, 0.45, 0.34, 10), [0, 0.32, 0], { color: STRAW }),
      part(cyl(0.45, 0.48, 0.12, 10), [0, 0.24, 0]),
    ],
    band: [0.24, 1.02],
    crown: [0.4, 0.82],
    tilt: -0.42,
  }),
  // Hood
  () => ({
    parts: [
      part(new R3.T.SphereGeometry(0.54, 10, 6, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9), [0, -0.2, 0.0], { size: [1, 1.1, 1.05] }),
      part(new R3.T.SphereGeometry(0.56, 10, 3, 0, Math.PI * 2, 0, 1.02), [0, -0.2, 0.02], { size: [1, 1.1, 1.05] }),
      part(cone(0.34, 0.75, 7), [0, 0.18, -0.42], { turn: [-1.05, 0, 0] }),
      part(cyl(0.36, 0.62, 0.3, 10, 1, true, 1, Math.PI * 2 - 2), [0, -0.62, -0.02]),
    ],
    band: [0.02, 1.13],
    crown: [0.2, 0.78],
    tilt: -0.05,
  }),
  // Mushroom
  () => ({
    parts: [
      part(cyl(0.79, 0.42, 0.14, 12), [0, 0.02, 0], { color: CREAM }),
      part(new R3.T.SphereGeometry(0.81, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), [0, 0.08, 0], { size: [1, 0.82, 1], color: 0xe0322f }),
      ...[[0, 0.1], [0, 0.95], [1.25, 0.8], [2.5, 0.95], [3.75, 0.8], [5, 0.95]].map(([a, b]) =>
        part(ball(0.16), [Math.sin(a) * Math.sin(b) * 0.81, 0.08 + Math.cos(b) * 0.66, Math.cos(a) * Math.sin(b) * 0.81], {
          size: [1, 0.6, 1],
          turn: [b * Math.cos(a), 0, -b * Math.sin(a)],
          color: CREAM,
        }),
      ),
    ],
    band: [0.1, 1.7],
    crown: [0.66, 0.58],
    tilt: -0.4,
  }),
  // Jester
  () => ({
    parts: [
      part(cyl(0.42, 0.46, 0.24, 10), [0, 0.06, 0]),
      ...both(s => tube([[s * 0.12, 0.1, 0, 0.34], [s * 0.42, 0.5, 0, 0.27], [s * 0.82, 0.56, 0, 0.17], [s * 1.02, 0.24, 0, 0.05]], s < 0 ? 0xf3c33c : null, 7)),
      ...tube([[0, 0.1, -0.05, 0.36], [0, 0.62, -0.12, 0.27], [0, 0.95, -0.42, 0.16], [0, 0.8, -0.74, 0.05]], 0xd23a5e, 7),
      ...both(s => part(ball(0.13), [s * 1.04, 0.14, 0], { color: GOLD })),
      part(ball(0.13), [0, 0.7, -0.8], { color: GOLD }),
    ],
    band: [0.04, 0.99],
    crown: [0.22, 0.72],
  }),
  // Traffic cone
  () => ({
    parts: [
      part(box(1.08, 0.1, 1.08), [0, 0.02, 0], { color: ORANGE }),
      part(cyl(0.1, 0.43, 1.35, 12), [0, 0.7, 0], { color: ORANGE }),
      part(cyl(0.268, 0.344, 0.26, 12), [0, 0.58, 0], { color: 0xffffff }),
      part(cyl(0.17, 0.234, 0.2, 12), [0, 0.98, 0], { color: 0xffffff }),
    ],
    band: [0.16, 0.92],
    crown: [0.27, 0.8],
  }),
  // Cooking pot
  () => ({
    parts: [
      part(cyl(0.5, 0.52, 0.52, 12), [0, 0.22, 0], { color: STEEL }),
      part(cyl(0.42, 0.5, 0.06, 12), [0, 0.5, 0], { color: 0x4d555f }),
      part(cyl(0.58, 0.58, 0.07, 12), [0, -0.03, 0], { color: 0xc6ced6 }),
      part(box(0.34, 0.09, 0.14), [-0.68, 0.06, 0], { color: STEEL }),
      part(box(0.75, 0.12, 0.17), [-1.18, 0.06, 0], { color: DARK }),
    ],
    band: [0.12, 1.14],
    crown: [0.56, 0.72],
    tilt: -0.24,
  }),
  // Rubber duck
  () => ({
    parts: [
      part(cyl(0.36, 0.45, 0.16, 10), [0, 0.02, 0]),
      part(ball(0.5), [0, 0.38, -0.08], { size: [0.94, 0.66, 1.15], color: 0xffd21f }),
      part(cone(0.22, 0.42, 6), [0, 0.6, -0.62], { turn: [-0.75, 0, 0], color: 0xffd21f }),
      ...both(s => part(ball(0.26), [s * 0.42, 0.42, -0.12], { size: [0.45, 0.7, 1.1], color: 0xf5b912 })),
      part(ball(0.33), [0, 0.92, 0.22], { color: 0xffd21f }),
      part(ball(0.17), [0, 0.86, 0.56], { size: [1.15, 0.4, 1], color: ORANGE }),
      ...both(s => part(ball(0.065), [s * 0.15, 1.0, 0.49], { color: DARK })),
    ],
    band: [0.0, 0.98],
    crown: [1.26, 0.4],
    tilt: -0.12,
  }),
  // Crown
  () => ({
    parts: [
      part(ball(0.5), [0, 0.3, 0], { size: [0.98, 0.95, 0.98] }),
      part(cyl(0.56, 0.5, 0.3, 14, 1, true), [0, 0.08, 0], { color: GOLD }),
      part(cyl(0.6, 0.58, 0.09, 14), [0, -0.05, 0], { color: CREAM }),
      ...[0, 1, 2, 3, 4, 5, 6].map(i => part(cone(0.18, 0.5, 4), [Math.sin(i * 0.8976) * 0.55, 0.42, Math.cos(i * 0.8976) * 0.55], { turn: [0, i * 0.8976, 0], color: GOLD })),
      ...[0, 1, 2, 3, 4, 5, 6].map(i =>
        part(ball(0.09), [Math.sin(i * 0.8976) * 0.55, 0.7, Math.cos(i * 0.8976) * 0.55], { color: i % 2 ? 0x49c6ff : 0xff3f5a }),
      ),
    ],
    band: [-0.05, 1.32],
    crown: [0.12, 1.02],
    tilt: -0.16,
  }),
];

const jaw = () => part(ball(0.36), [0, 1.2, 0.2], { size: [1.02, 0.56, 0.72] });
const lip = (reach, thick) =>
  both(s => tube([[0, 1.4, 0.41, thick], [s * reach * 0.5, 1.36, 0.43, thick * 0.9], [s * reach, 1.4, 0.36, thick * 0.3]]));

/* Beards by shape. They hang from the chin (height 1.35) and leave the eyes (1.55) free. */
const BEARD_SHAPE = {
  short: () => [jaw(), ...lip(0.24, 0.07)],
  full: () => [jaw(), ...lip(0.28, 0.085), ...tube([[0, 1.22, 0.3, 0.34], [0, 0.95, 0.42, 0.26], [0, 0.62, 0.56, 0.02]])],
  long: () => [
    jaw(),
    ...lip(0.3, 0.085),
    ...tube([[0, 1.22, 0.32, 0.31], [-0.08, 0.95, 0.46, 0.28], [-0.28, 0.66, 0.57, 0.22], [-0.46, 0.44, 0.64, 0.12]]),
    ...tube([[-0.47, 0.42, 0.64, 0.12], [-0.6, 0.24, 0.68, 0.19], [-0.74, 0.0, 0.7, 0.02]]),
    ...tube([[-0.41, 0.49, 0.62, 0.17], [-0.5, 0.38, 0.65, 0.17]], GOLD, 8),
  ],
  mustache: () => both(s => tube([[0, 1.4, 0.4, 0.1], [s * 0.22, 1.33, 0.44, 0.11], [s * 0.46, 1.38, 0.36, 0.075], [s * 0.6, 1.54, 0.3, 0.05], [s * 0.5, 1.64, 0.3, 0.02]])),
  goatee: () => [...lip(0.22, 0.05), ...tube([[0, 1.28, 0.36, 0.13], [0, 1.08, 0.47, 0.12], [0, 0.76, 0.62, 0.015]])],
  forked: () => [
    jaw(),
    ...lip(0.28, 0.08),
    ...both(s => tube([[s * 0.13, 1.2, 0.32, 0.23], [s * 0.26, 0.95, 0.46, 0.19], [s * 0.5, 0.62, 0.62, 0.02]])),
  ],
  braided: () => [
    jaw(),
    ...lip(0.28, 0.08),
    ...[0, 1, 2, 3, 4].map(i => part(ball(0.2 - i * 0.012), [i % 2 ? 0.07 : -0.07, 1.06 - i * 0.16, 0.4 + i * 0.055], { size: [1.05, 0.72, 0.9], turn: [0, 0, i % 2 ? 0.6 : -0.6] })),
    part(cyl(0.13, 0.13, 0.1, 8), [0, 0.31, 0.66], { color: GOLD }),
    part(cone(0.15, 0.26, 6), [0, 0.17, 0.68]),
  ],
  sideburns: () => both(s => tube([[s * 0.37, 1.66, 0.04, 0.05], [s * 0.4, 1.46, 0.1, 0.12], [s * 0.36, 1.24, 0.22, 0.17], [s * 0.2, 1.14, 0.38, 0.05]])),
};

const face = () => [
  part(ball(0.4), [0, 1.5, 0], { color: 0xf3c9a0 }),
  part(ball(0.085), [0, 1.46, 0.42], { color: 0xe3a67c }),
  ...both(s => [
    part(ball(0.105), [s * 0.155, 1.57, 0.325], { size: [1, 1.1, 0.6], color: 0xffffff }),
    part(ball(0.058), [s * 0.145, 1.565, 0.39], { size: [1, 1.15, 0.6], color: DARK }),
    part(box(0.2, 0.045, 0.06), [s * 0.165, 1.7, 0.36], { turn: [0, 0, s * 0.28], color: 0x5a3a28 }),
  ]),
];

/* ---- kit, made once and shared by every mage ---- */
let kit = null;

function parts() {
  if (kit) return kit;
  const { T, P } = R3;
  // A band whose upper edge goes up and down
  const crown = new T.CylinderGeometry(0.84, 0.62, 0.34, 14, 1, true),
    p = crown.attributes.position;
  for (let i = 0; i < 15; i++) p.setY(i, p.getY(i) + (i % 2 ? 0.42 : -0.08));
  // A flat star of light on the ground
  const halo = new T.RingGeometry(1.05, 1.3, 32, 1).rotateX(-Math.PI / 2),
    q = halo.attributes.position;
  for (let i = 33; i < 66; i++) {
    const k = i % 4 === 1 ? 1.32 : 1;
    q.setXYZ(i, q.getX(i) * k, 0, q.getZ(i) * k);
  }
  return (kit = {
    crown,
    halo,
    head: join(face()),
    hats: [],
    beards: {},
    paints: new Map(),
    own: P(0xffffff, { vertexColors: true, side: T.DoubleSide }),
    band: new T.CylinderGeometry(0.42, 0.5, 0.17, 12),
    hem: new T.CylinderGeometry(0.7, 0.77, 0.16, 12),
    belt: new T.CylinderGeometry(0.47, 0.53, 0.13, 10),
    pad: new T.IcosahedronGeometry(0.3, 0),
    cape: new T.CylinderGeometry(0.42, 0.98, 1.2, 8, 1, true, Math.PI * 0.62, Math.PI * 0.76),
    gold: P(0xd99a1c, { emissive: 0x4a2800, shininess: 40, side: T.DoubleSide }),
    light: new T.MeshBasicMaterial({ color: 0xffdc6b, transparent: true, opacity: 0.75, depthWrite: false }),
  });
}

/** One material for each color, shared by all mages. glow: more settings, for the robes that shine. */
function paint(color, glow = {}) {
  const { paints } = parts(),
    key = `${color} ${glow.emissive ?? ''}`;
  if (!paints.has(key)) paints.set(key, R3.P(color, { side: R3.T.DoubleSide, ...glow }));
  return paints.get(key);
}

const hatOf = i => {
  const { hats } = parts();
  if (!hats[i]) {
    const { parts: list, ...fit } = HAT[i]();
    hats[i] = { band: [0.15, 1], crown: [0.26, 0.86], tilt: -0.28, ...fit, ...mold(list) };
  }
  return hats[i];
};
const beardOf = shape => (parts().beards[shape] ??= mold(BEARD_SHAPE[shape]()));

/* ---- who wears what ---- */
const worn = (kind, list, usual = 0) => (list[save[kind]] && isOpen(kind, save[kind]) ? save[kind] : usual);
/** What your own mage wears: positions in the lists of content.js. Something that is not open yet counts as not chosen. */
export const myLook = () => ({
  robe: worn('robe', ROBES),
  hat: worn('hat', HATS),
  beard: worn('beard', BEARDS, BEARD),
  beardColor: worn('beardColor', BEARD_COLORS),
});

// Bots wear everything but the crown and the gold beard, which only the best players have. Plain hats come up more often.
const BOT_HATS = [0, 3, 1, 5, 2, 4, 0, 7, 6, 1, 8, 3, 9, 2, 5, 10],
  BOT_BEARDS = [2, 6, 1, 4, 7, 3, 8, 2, 5, 0, 6];
const botLook = id => ({
  hat: BOT_HATS[(id * 5) % BOT_HATS.length],
  beard: BOT_BEARDS[(id * 3) % BOT_BEARDS.length],
  beardColor: (id * 3) % 7,
});
/** Other people online: the classic hat in several sizes, from their number, so that every device shows the same. */
const friendLook = id => ({
  hat: 0,
  size: [[1, 1.22, 0.88][id % 3], [1, 1.3, 0.72, 1.12][(id >> 1) % 4]],
  beard: [2, 3, 1][(id >> 2) % 3],
  beardColor: (id * 3) % 5,
});
export const otherLook = m => (m.bot ? botLook(m.id) : friendLook(m.id));

/** Builds robe, head, hat and beard on b. color is for who has no robe of their own. Returns what dress() and the wardrobe need. */
export function style(b, { robe, hat, beard, beardColor, size = [1, 1] }, color, belt = true) {
  const { T, G } = R3,
    k = parts(),
    [, tone, glow] = robe === undefined ? ['', color] : ROBES[robe],
    cloth = paint(tone, glow),
    felt = paint(new T.Color(tone).multiplyScalar(0.72).getHex(), glow),
    fit = hatOf(hat),
    crest = new T.Group(),
    put = (to, g, m, y = 0) => {
      if (!g) return null;
      const o = new T.Mesh(g, m);
      o.position.y = y;
      to.add(o);
      return o;
    };
  put(b, G.robe, cloth, 0.68);
  put(b, k.head, k.own);
  crest.position.set(0, 1.76, -0.08);
  crest.rotation.x = fit.tilt;
  b.add(crest);
  const hats = [put(crest, fit.plain, felt), put(crest, fit.own, k.own)].filter(Boolean);
  for (const o of hats) o.scale.set(size[0], size[1], size[0]);
  const shape = BEARDS[beard][1];
  let hair = null;
  if (shape) {
    const { plain, own } = beardOf(shape);
    hair = put(b, plain, paint(BEARD_COLORS[beardColor][1]));
    put(b, own, k.own);
  }
  if (belt) {
    const hsl = new T.Color(tone).getHSL({});
    put(b, k.belt, paint(new T.Color().setHSL((hsl.h + 0.5) % 1, 0.55, 0.6).getHex()), 0.72);
  }
  return { hats, crest, fit, hair };
}

/** Adds what the mage is missing for its level. Returns true when something new appeared. */
export function dress(o, level) {
  const to = rank(level);
  if (o.rank >= to) return false;
  const { T, M, P, G } = R3,
    k = parts(),
    { band, crown } = o.fit,
    add = (g, m, x, y, z, to = o.b) => {
      const q = new T.Mesh(g, m);
      q.position.set(x, y, z);
      to.add(q);
      return q;
    };
  while (o.rank < to) {
    o.rank++;
    if (o.rank === 1) {
      add(k.band, k.gold, 0, band[0], 0, o.crest).scale.set(band[1], 1, band[1]);
      add(k.hem, k.gold, 0, 0.14, 0);
    }
    if (o.rank === 2) {
      add(k.crown, k.gold, 0, crown[0], 0, o.crest).scale.setScalar(crown[1]);
      o.gem = add(G.mini, M.o.F, 0, crown[0] + 0.03, 0.74 * crown[1], o.crest);
      o.gem.scale.setScalar(Math.max(0.6, crown[1]));
    }
    if (o.rank === 3) {
      for (const x of [-0.5, 0.5]) add(k.pad, k.gold, x, 1.2, 0).scale.set(1.15, 0.75, 1.1);
      add(k.cape, P(0x8c1f3f, { side: T.DoubleSide }), 0, 0.72, -0.1);
      o.staff.material = k.gold;
    }
    if (o.rank === 4) {
      for (const hat of o.hats) hat.material = k.gold;
      o.halo = add(k.halo, k.light, 0, 0.09, 0, o.g);
    }
  }
  return true;
}
