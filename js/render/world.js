// Builds the 3D objects of a match from its world state.
import { ROBES } from '../core/content.js';
import { save } from '../core/save.js';
import { me, meId, mode, w } from '../core/state.js';
import { dress, style } from './gear.js';
import { R3 } from './scene.js';

export function buildWorld() {
  const { T, G, M, P, COL, world } = R3;
  for (const k of [...world.children]) {
    world.remove(k);
    if (k.isInstancedMesh) k.dispose();
  }
  R3.mages = [];
  if (R3.map !== w.map) {
    R3.map = w.map;
    R3.paint(w.map);
  }
  R3.rk = new Map();
  for (const k in R3.shots) for (const o of R3.shots[k]) o.visible = false;
  const add = (p, g, m, x, y, z) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    p.add(o);
    return o;
  };
  const rock = { M: P(0x8b9391), F: P(0x4a4048), W: P(0x9fd3e6), E: P(0xb5703f) },
    leaf = { M: P(0x2f7a5c), F: P(0x3a3036), W: P(0xb9d3da), E: P(0x7f8f3a) },
    leaf2 = { M: P(0x45976f), F: P(0x7a3a30), W: P(0xcfe4e8), E: P(0x9aa84a) },
    boom = P(0xff7a2e, { emissive: 0xb03008 });
  // Areas
  const lava = M.lava,
    ice = P(0xa9e4f5, { transparent: true, opacity: 0.85 }),
    bush = [P(0x3d9a5f), P(0x56b56f)],
    flat = (m, x, y, z, r) => {
      const o = add(world, G.disc, m, x, y, z);
      o.scale.set(r / 0.8, 1, r / 0.8);
      return o;
    };
  // Hundreds of lava discs and wall blocks, drawn in a handful of batches
  const many = (g, m, list, set) => {
    if (!list.length) return;
    const o = new T.InstancedMesh(g, m, list.length),
      q = R3.obj;
    o.frustumCulled = false;
    list.forEach((a, i) => {
      q.position.set(0, 0, 0);
      q.rotation.set(0, 0, 0);
      q.scale.set(1, 1, 1);
      set(q, a, i);
      q.updateMatrix();
      o.setMatrixAt(i, q.matrix);
    });
    world.add(o);
  };
  const lv = w.areas.filter(a => a.t === 'lava'),
    fl = (q, x, y, z, r) => {
      q.position.set(x, y, z);
      q.scale.set(r / 0.8, 1, r / 0.8);
    };
  many(G.disc, M.crust, lv, (q, a) => fl(q, a.x, 0.021, a.z, a.r * 1.25));
  many(G.disc, lava, lv, (q, a) => fl(q, a.x, 0.034, a.z, a.r));
  many(
    G.disc,
    M.hotlava,
    lv.flatMap(a => [0, 1, 2].map(i => [a, i])),
    (q, [a, i]) =>
      fl(
        q,
        a.x + Math.cos(i * 1.9 + a.r * 9) * a.r * 0.5,
        0.046,
        a.z + Math.sin(i * 1.9 + a.r * 9) * a.r * 0.5,
        a.r * (0.12 + 0.06 * i),
      ),
  );
  const wc = [
      [0x7f8a84, 0x98a39a],
      [0xa39c86, 0x6f9a68],
      [0x3c343c, 0x574a50],
      [0x8d8a72, 0x5f9a5c],
      [0x8fa7b3, 0xe6f3f7],
    ][w.map],
    hh = i => 2 + ((i * 7) % 5) * 0.16;
  many(G.box, M.sh, w.walls, (q, o) => {
    q.position.set(o.x + 0.35, 0.03, o.z + 0.3);
    q.rotation.y = -o.a;
    q.scale.set(2.3, 0.02, 2.5);
  });
  many(G.box, P(wc[0]), w.walls, (q, o, i) => {
    q.position.set(o.x, hh(i) / 2, o.z);
    q.rotation.y = -o.a;
    q.scale.set(2.05, hh(i), 1.9);
  });
  many(G.box, P(wc[1]), w.walls, (q, o, i) => {
    q.position.set(o.x, hh(i) + 0.1, o.z);
    q.rotation.y = -o.a;
    q.scale.set(2.12, 0.22, 2.05);
  });
  for (const a of w.areas) {
    if (a.t === 'ice') {
      flat(M.iceRim, a.x, 0.021, a.z, a.r * 1.07);
      flat(M.ice, a.x, 0.028, a.z, a.r);
      for (let i = 0; i < 5; i++) {
        const o = add(
          world,
          G.box,
          M.streak,
          a.x + Math.cos(i * 2.3) * a.r * 0.5,
          0.035,
          a.z + Math.sin(i * 2.3) * a.r * 0.5,
        );
        o.scale.set(a.r * 0.45, 0.01, 0.1);
        o.rotation.y = 0.7;
      }
    }
    if (a.t === 'bush')
      for (let i = 0; i < 9; i++) {
        const b = add(
          world,
          G.F,
          bush[i % 2],
          a.x + Math.cos(i * 2.4) * a.r * Math.sqrt(i / 9) * 0.9,
          0.45,
          a.z + Math.sin(i * 2.4) * a.r * Math.sqrt(i / 9) * 0.9,
        );
        b.scale.set(0.95, 0.75 + 0.25 * (i % 3), 0.95);
        b.rotation.y = i;
      }
  }
  for (const p of w.pads) {
    flat(M.sh, p.x + 0.15, 0.03, p.z + 0.15, 1.8);
    const d = add(world, G.pad, P(0x35505a), p.x, 0.15, p.z);
    const a = Math.atan2(p.dz, p.dx);
    for (let i = 0; i < 2; i++) {
      const c = add(world, G.arrow, M.gold, p.x + p.dx * (i * 0.75 - 0.4), 0.36, p.z + p.dz * (i * 0.75 - 0.4));
      c.rotation.y = -a;
    }
  }
  R3.sh = w.shrines.map(s => {
    const g = new T.Group();
    g.position.set(s.x, 0, s.z);
    world.add(g);
    add(g, G.pad, P(0x7d8078), 0, 0.06, 0).scale.set(2, 0.5, 2);
    for (let i = 0; i < 4; i++) {
      const q = add(g, G.box, P(0xa5a392), Math.cos(i * 1.571 + 0.78) * 2.7, 0.9, Math.sin(i * 1.571 + 0.78) * 2.7);
      q.scale.set(0.42, 1.9, 0.42);
    }
    const c = add(g, G.gem, P(0xffe08a, { emissive: 0x8a6414 }), 0, 2.4, 0);
    const gl = new T.Sprite(R3.glow(0xffd070));
    gl.scale.setScalar(4);
    gl.position.y = 2.4;
    g.add(gl);
    return { c, gl };
  });
  w.rocks.forEach((o, i) => {
    const g = new T.Group();
    g.position.set(o.x, 0, o.z);
    world.add(g);
    R3.rk.set(o.id, g);
    const s = add(g, G.disc, M.sh, 0.3, 0.045, 0.2);
    s.scale.setScalar(o.r * 1.7);
    if (o.k === 1) {
      const a = add(g, G.E, rock[o.b], 0, o.r * 0.55, 0);
      a.scale.set(o.r * 1.08, o.r * (o.b === 'E' ? 1.7 : 1.15), o.r * 1.08);
      a.rotation.y = i;
      const b = add(g, G.E, rock[o.b], o.r * 0.6, 0.25, o.r * 0.6);
      b.scale.setScalar(o.r * 0.42);
    } else if (o.k === 2) {
      for (const [x, z, h, t] of [
        [0, 0, 2.5, 0],
        [0.5, 0.2, 1.6, -0.4],
        [-0.45, 0.25, 1.4, 0.45],
      ]) {
        const c = add(g, G.gem, boom, x, h * 0.4, z);
        c.scale.set(1.3, h, 1.3);
        c.rotation.z = t;
      }
      const gl = new T.Sprite(R3.glow(0xff6a20));
      gl.scale.setScalar(4);
      gl.position.y = 0.9;
      g.add(gl);
    } else {
      add(g, G.staff, M.wood, 0, 0.6, 0).scale.set(5, 1, 5);
      const n = o.b === 'F' ? 0.6 : 1,
        c1 = add(g, G.hat, leaf[o.b], 0, 1.9, 0);
      c1.scale.set(o.r * 2.5 * n, 2, o.r * 2.5 * n);
      const c2 = add(g, G.hat, leaf2[o.b], 0, 3, 0);
      c2.scale.set(o.r * 1.8 * n, 1.7, o.r * 1.8 * n);
      c1.rotation.y = i;
    }
  });
  world.updateMatrixWorld(true);
  world.traverse(o => {
    if (o.isMesh || o.isGroup) o.matrixAutoUpdate = false;
  });
  for (const s of R3.sh) s.c.matrixAutoUpdate = true;
  for (const m of w.mages) {
    const mine = m.id === meId && mode !== 'demo',
      k = mine ? 0 : 1 + (m.id % 9),
      color = m.dummy ? 0xb98d5a : (mine ? ROBES[save.robe]?.[1] : null) ?? COL[k],
      g = new T.Group(),
      b = new T.Group(),
      c = P(color),
      h = P(m.dummy ? 0x8a6238 : new T.Color(color).multiplyScalar(0.72).getHex());
    const sh = add(g, G.disc, M.sh, 0.12, 0.05, 0.1);
    g.add(b);
    add(b, G.robe, c, 0, 0.68, 0);
    add(b, G.head, M.skin, 0, 1.5, 0);
    const be = add(b, G.nose, M.beard, 0, 1.18, 0.32);
    be.rotation.x = Math.PI - 0.25;
    const br = add(b, G.brim, h, 0, 1.74, 0);
    const ht = add(b, G.hat, h, 0, 2.28, -0.05);
    ht.rotation.x = -0.16;
    const tp = add(b, G.tip, h, 0, 2.82, -0.34);
    tp.rotation.x = -0.95;
    const st = add(b, G.staff, M.wood, 0.72, 1, 0.22);
    const look = mine ? ([0, 2, 1][save.hat] ?? 0) : m.id;
    if (!m.dummy) style(look, { b, brim: br, hat: ht, tip: tp, beard: be, add, color });
    const orb = add(b, G.orb, M.o[m.picks[0]], 0.72, 2.08, 0.22),
      fz = add(g, G.box, M.block, 0, 1.4, 0);
    fz.scale.set(1.9, 2.9, 1.9);
    fz.rotation.y = 0.6;
    const mini = [0, 1, 2, 3].map(() => add(g, G.mini, M.o.F, 0, 1, 0));
    world.add(g);
    const o = { g, b, orb, mini, fz, sh, ph: m.id * 2, rank: 0, staff: st, hat: ht, tip: tp, brim: br };
    if (mine && ['wisp', 'ember'].includes(save.pet)) {
      const tone = save.pet === 'wisp' ? 0x90eeff : 0xff9659;
      o.pet = new T.Group();
      const body = add(o.pet, G.gem, P(tone, { emissive: tone, emissiveIntensity: 0.38 }), 0, 0, 0);
      body.scale.set(0.85, 1.15, 0.85);
      for (const x of [-0.16, 0.16]) {
        add(o.pet, G.mini, P(0x10232e), x, 0.045, 0.25).scale.setScalar(0.34);
      }
      const glow = new T.Sprite(R3.glow(tone));
      glow.scale.setScalar(1.7);
      o.pet.add(glow);
      g.add(o.pet);
    }
    if (!m.dummy) dress(o, m.lvl);
    R3.mages.push(o);
  }
  const p = me();
  R3.cx = p ? p.x : 0;
  R3.cz = p ? p.z : 0;
}
