// What sets mages apart: a look of their own, and gold that grows with their level.
import { BEARD_COLORS, BEARDS } from '../core/content.js';
import { R3 } from './scene.js';

/** Levels where a mage gets more gold: trim, crown, shoulders and cape, halo. */
export const RANKS = [4, 7, 10, 13];
export const rank = level => RANKS.filter(l => level >= l).length;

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
    band: new T.CylinderGeometry(0.42, 0.5, 0.17, 12),
    hem: new T.CylinderGeometry(0.7, 0.77, 0.16, 12),
    belt: new T.CylinderGeometry(0.47, 0.53, 0.13, 10),
    pad: new T.IcosahedronGeometry(0.3, 0),
    cape: new T.CylinderGeometry(0.42, 0.98, 1.2, 8, 1, true, Math.PI * 0.62, Math.PI * 0.76),
    gold: P(0xd99a1c, { emissive: 0x4a2800, shininess: 40, side: T.DoubleSide }),
    light: new T.MeshBasicMaterial({ color: 0xffdc6b, transparent: true, opacity: 0.75, depthWrite: false }),
  });
}

/** Hat, beard and belt, different from mage to mage. body: the parts made by world.js, and the beard you chose for your own. */
export function style(id, { b, brim, hat, tip, beard, add, color, chosen }) {
  const { T, P } = R3,
    k = parts(),
    tall = [1, 1.3, 0.72, 1.12][(id >> 1) % 4],
    wide = [1, 1.22, 0.88][id % 3];
  hat.scale.y = tall;
  hat.position.y += (tall - 1) * 0.55;
  tip.position.y += (tall - 1) * 1.1;
  brim.scale.set(wide, 1, wide);
  const { shape, tint } = chosen ?? { shape: [2, 3, 1][(id >> 2) % 3], tint: (id * 3) % 5 },
    long = BEARDS[shape][1];
  beard.material = P(BEARD_COLORS[tint][1]);
  beard.visible = long > 0;
  if (long) beard.scale.set(1, long, 1);
  const hsl = new T.Color(color).getHSL({});
  add(b, k.belt, P(new T.Color().setHSL((hsl.h + 0.5) % 1, 0.55, 0.6).getHex()), 0, 0.72, 0);
}

/** Adds what the mage is missing for its level. Returns true when something new appeared. */
export function dress(o, level) {
  const to = rank(level);
  if (o.rank >= to) return false;
  const { T, M, P, G } = R3,
    k = parts(),
    add = (g, m, x, y, z, to = o.b) => {
      const q = new T.Mesh(g, m);
      q.position.set(x, y, z);
      to.add(q);
      return q;
    };
  while (o.rank < to) {
    o.rank++;
    if (o.rank === 1) {
      add(k.band, k.gold, 0, 1.87, 0);
      add(k.hem, k.gold, 0, 0.14, 0);
    }
    if (o.rank === 2) {
      add(k.crown, k.gold, 0, 2.02, 0);
      o.gem = add(G.mini, M.o.F, 0, 2.05, 0.7);
    }
    if (o.rank === 3) {
      for (const x of [-0.5, 0.5]) add(k.pad, k.gold, x, 1.2, 0).scale.set(1.15, 0.75, 1.1);
      add(k.cape, P(0x8c1f3f, { side: T.DoubleSide }), 0, 0.72, -0.1);
      o.staff.material = k.gold;
    }
    if (o.rank === 4) {
      o.hat.material = o.tip.material = o.brim.material = k.gold;
      o.halo = add(k.halo, k.light, 0, 0.09, 0, o.g);
    }
  }
  return true;
}
