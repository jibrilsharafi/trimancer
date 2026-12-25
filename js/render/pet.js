// The companions next to their mages. What they do is in js/sim/pets.js, this is how it looks.
import { PET } from '../sim/pets.js';
import { R3 } from './scene.js';

let darts = []; // arrows in the air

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
  elf(add, { G, P, M }) {
    const cloth = P(0x3f9a5a),
      hair = P(0xf2d06b),
      dark = P(0x2a2320);
    add(G.robe, cloth, 0, 0.5, 0).scale.set(0.6, 0.6, 0.6);
    add(G.head, M.skin, 0, 1.05, 0).scale.setScalar(0.72);
    add(G.head, hair, 0, 1.14, -0.07).scale.set(0.76, 0.7, 0.72);
    for (const s of [-1, 1]) {
      const ear = add(G.cone, M.skin, s * 0.24, 1.05, 0);
      ear.scale.set(0.16, 0.42, 0.1);
      ear.rotation.z = s * -1.15;
      add(G.F, dark, s * 0.11, 1.05, 0.27).scale.setScalar(0.045);
    }
    const bow = new R3.T.Group();
    for (const s of [-1, 1]) {
      const limb = new R3.T.Mesh(G.staff, M.wood);
      limb.position.set(0, s * 0.26, -0.05);
      limb.rotation.x = s * 0.45;
      limb.scale.set(0.7, 0.32, 0.7);
      bow.add(limb);
    }
    bow.position.set(0.36, 0.72, 0.36);
    return { height: 0, extra: bow, move: (now, speed) => (bow.position.y = 0.72 + Math.sin(now * 12) * Math.min(0.06, speed * 0.02)) };
  },
  golem(add, { G, P }) {
    const stone = P(0x8b9391),
      moss = P(0x5f9a5c),
      eye = P(0x9be8ff, { emissive: 0x49c6ff });
    add(G.E, stone, 0, 0.62, 0).scale.set(0.5, 0.5, 0.42);
    add(G.E, moss, 0, 0.98, -0.08).scale.set(0.42, 0.2, 0.34);
    add(G.E, stone, 0, 1.12, 0.1).scale.setScalar(0.27);
    for (const s of [-1, 1]) add(G.F, eye, s * 0.1, 1.14, 0.34).scale.setScalar(0.055);
    const arms = [-1, 1].map(s => {
      const arm = add(G.E, stone, s * 0.6, 0.5, 0.06);
      arm.scale.set(0.2, 0.34, 0.2);
      return arm;
    });
    const feet = [-1, 1].map(s => {
      const foot = add(G.E, stone, s * 0.24, 0.15, 0);
      foot.scale.set(0.2, 0.17, 0.24);
      return foot;
    });
    return {
      height: 0,
      move(now, speed) {
        feet.forEach((foot, i) => (foot.position.z = Math.sin(now * 10 + i * Math.PI) * Math.min(0.2, speed * 0.05)));
        arms.forEach((arm, i) => (arm.position.z = 0.06 - Math.sin(now * 10 + i * Math.PI) * Math.min(0.2, speed * 0.05)));
      },
    };
  },
  wisp: (add, r) => spirit(add, r, 0x90eeff),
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

/** The golem's shield, a curved pane in front of the mage while it is ready. */
function guard(world) {
  const { T } = R3,
    half = Math.acos(PET.golem.front),
    shield = new T.Group(),
    glow = opacity => new T.MeshBasicMaterial({ color: 0x9be8ff, transparent: true, opacity, side: T.DoubleSide, depthWrite: false }),
    pane = new T.Mesh(new T.CylinderGeometry(2.1, 2.1, 1.5, 16, 1, true, -half, half * 2), glow(0.4)),
    edge = new T.Mesh(new T.RingGeometry(2, 2.3, 20, 1, -Math.PI / 2 - half, half * 2), glow(0.9)); // on the ground, easy to see from above
  pane.position.y = 0.8;
  edge.position.y = 0.12;
  edge.rotation.x = -Math.PI / 2;
  shield.add(pane, edge);
  world.add(shield);
  return shield;
}

/** Sends an arrow from a pet to the mage it hits. */
export function shootArrow(pet, x, z) {
  const { T, G, M, world } = R3,
    from = new T.Vector3(pet.position.x, 0.9, pet.position.z),
    to = new T.Vector3(x, 1.1, z),
    arrow = new T.Mesh(G.staff, M.gold);
  arrow.scale.set(1.1, 0.55, 1.1);
  arrow.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  arrow.position.copy(from);
  world.add(arrow);
  darts.push({ arrow, from, to, t: 0, time: from.distanceTo(to) / 45 });
}

export function flyArrows(dt) {
  darts = darts.filter(d => {
    d.t += dt / d.time;
    d.arrow.position.lerpVectors(d.from, d.to, Math.min(1, d.t));
    if (d.t < 1) return true;
    d.arrow.parent?.remove(d.arrow);
    return false;
  });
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
  const { height, move, extra } = BUILD[kind](add, R3);
  if (extra) pet.add(extra);
  const shield = kind === 'golem' ? guard(world) : null;
  // Beside and a little behind, on the side away from the staff
  const spot = () => [m.x - m.fz * 1.7 - m.fx * 0.9, m.z + m.fx * 1.7 - m.fz * 0.9];
  let [x, z] = spot();
  pet.scale.setScalar(1.3);
  world.add(pet);
  pet.hide = () => {
    pet.visible = false;
    if (shield) shield.visible = false;
  };
  pet.follow = (m, y, dt, now) => {
    pet.visible = true;
    if (shield) {
      shield.visible = !(m.wait > 0) && y === 0;
      shield.position.set(m.x, 0, m.z);
      shield.rotation.y = Math.atan2(m.fx, m.fz);
    }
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
