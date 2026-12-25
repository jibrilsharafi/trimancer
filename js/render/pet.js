// The companion that follows your mage. Only for show: it touches nothing in the match.
import { R3 } from './scene.js';

const BUILD = {
  owl(add, { G, P }) {
    const body = P(0x9a7350),
      light = P(0xf0dfc0),
      dark = P(0x2a2320);
    add(G.F, body, 0, 0, 0).scale.set(0.42, 0.5, 0.38);
    add(G.F, light, 0, -0.06, 0.14).scale.set(0.3, 0.38, 0.28);
    for (const s of [-1, 1]) {
      add(G.F, light, s * 0.15, 0.24, 0.27).scale.setScalar(0.15);
      add(G.F, dark, s * 0.15, 0.24, 0.39).scale.setScalar(0.07);
      add(G.cone, body, s * 0.22, 0.36, 0.05).scale.set(0.2, 0.26, 0.2);
    }
    add(G.cone, P(0xe9a13b), 0, 0.17, 0.4, Math.PI / 2).scale.set(0.12, 0.16, 0.12);
    const wings = [-1, 1].map(s => {
      const wing = add(G.F, body, s * 0.4, 0.04, -0.04);
      wing.scale.set(0.34, 0.08, 0.26);
      return wing;
    });
    return {
      height: 1.9,
      move: now => wings.forEach((wing, i) => (wing.rotation.z = (i ? 1 : -1) * (0.15 + Math.sin(now * 13) * 0.6))),
    };
  },
  fox(add, { G, P }) {
    const coat = P(0xe07a35),
      light = P(0xf8ead2),
      dark = P(0x35241f);
    add(G.F, coat, 0, 0.42, -0.1).scale.set(0.27, 0.26, 0.48);
    add(G.F, coat, 0, 0.7, 0.4).scale.set(0.27, 0.25, 0.27);
    add(G.cone, light, 0, 0.64, 0.56, Math.PI / 2).scale.set(0.24, 0.34, 0.2);
    add(G.F, dark, 0, 0.65, 0.89).scale.setScalar(0.055);
    for (const s of [-1, 1]) {
      add(G.cone, coat, s * 0.16, 0.85, 0.36).scale.set(0.2, 0.32, 0.14);
      add(G.F, dark, s * 0.12, 0.76, 0.61).scale.setScalar(0.05);
    }
    const legs = [
      [-0.15, 0.2],
      [0.15, 0.2],
      [-0.15, -0.4],
      [0.15, -0.4],
    ].map(([x, z]) => {
      const leg = add(G.box, dark, x, 0.16, z);
      leg.scale.set(0.1, 0.32, 0.1);
      return leg;
    });
    const tail = add(G.F, coat, 0, 0.62, -0.72, -0.7);
    tail.scale.set(0.17, 0.17, 0.42);
    const tip = add(G.F, light, 0, 0.86, -0.97);
    tip.scale.setScalar(0.14);
    return {
      height: 0,
      move(now, speed) {
        legs.forEach((leg, i) => (leg.rotation.x = Math.sin(now * 15 + (i % 3 ? 0 : Math.PI)) * Math.min(0.7, speed * 0.15)));
        tail.rotation.y = Math.sin(now * 4) * 0.25;
        tip.position.x = Math.sin(now * 4) * -0.09;
      },
    };
  },
  wisp: (add, r) => spirit(add, r, 0x90eeff),
  ember: (add, r) => spirit(add, r, 0xff9659),
};

function spirit(add, { G, P, T, glow }, tone) {
  const body = add(G.F, P(tone, { emissive: tone, emissiveIntensity: 0.4 }), 0, 0, 0);
  body.scale.set(0.34, 0.4, 0.34);
  add(G.cone, body.material, 0, 0.22, 0).scale.set(0.5, 0.5, 0.5);
  for (const x of [-0.13, 0.13]) add(G.F, P(0x10232e), x, 0.04, 0.3).scale.setScalar(0.07);
  const light = new T.Sprite(glow(tone));
  light.scale.setScalar(1.9);
  body.parent.add(light);
  return { height: 1.5, move: now => light.scale.setScalar(1.9 + Math.sin(now * 5) * 0.2) };
}

/** Builds the pet next to its mage, or returns null for none. */
export function makePet(kind, world, m) {
  if (!Object.hasOwn(BUILD, kind || '')) return null;
  const { T } = R3,
    pet = new T.Group();
  const add = (geometry, material, x, y, z, turn = 0) => {
    const o = new T.Mesh(geometry, material);
    o.position.set(x, y, z);
    o.rotation.x = turn;
    pet.add(o);
    return o;
  };
  const { height, move } = BUILD[kind](add, R3);
  // Beside and a little behind, on the side away from the staff
  const spot = () => [m.x - m.fz * 1.7 - m.fx * 0.9, m.z + m.fx * 1.7 - m.fz * 0.9];
  let [x, z] = spot();
  world.add(pet);
  pet.follow = (m, y, dt, now) => {
    pet.visible = true;
    const [tx, tz] = spot(),
      dx = tx - x,
      dz = tz - z,
      far = Math.hypot(dx, dz),
      k = far > 12 ? 1 : 1 - Math.exp(-5 * dt); // it lags behind, but never gets lost
    x += dx * k;
    z += dz * k;
    const turn = far > 0.5 ? Math.atan2(dx, dz) : Math.atan2(m.fx, m.fz),
      d = turn - pet.rotation.y;
    pet.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 8);
    pet.position.set(x, y + height + (height ? Math.sin(now * 3) * 0.14 : 0), z);
    move(now, far * 5);
  };
  return pet;
}
