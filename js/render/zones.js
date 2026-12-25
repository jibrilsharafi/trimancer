import { HEX } from '../core/content.js';
import { w } from '../core/state.js';
import { float1 } from './effects.js';
import { R3 } from './scene.js';

// Pools, vortexes and warnings for strikes about to land
export function drawZones(dt, now) {
  const { T, sc, M } = R3,
    use = { disc: 0, rim: 0, met: 0, swirl: 0 },
    inview = z => Math.abs(z.x - R3.cx) < R3.wide + z.r && Math.abs(z.z - R3.cz) < R3.deep + z.r;
  const get = (k, mk) => {
    let o = R3.zp[k][use[k]];
    if (!o) {
      o = mk();
      sc.add(o);
      R3.zp[k].push(o);
    }
    use[k]++;
    o.visible = true;
    return o;
  };
  const disc = (x, z, r, hex, op, y = 0.06) => {
    const o = get(
      'disc',
      () => new T.Mesh(R3.G.unit, new T.MeshBasicMaterial({ transparent: true, depthWrite: false })),
    );
    o.position.set(x, y + use.disc * 0.0006, z);
    o.scale.set(r, 1, r);
    o.material.color.setHex(hex);
    o.material.opacity = op;
  };
  const rim = (x, z, r, hex, op) => {
    const o = get('rim', () => new T.Mesh(R3.G.rim, new T.MeshBasicMaterial({ transparent: true, depthWrite: false })));
    o.position.set(x, 0.13, z);
    o.scale.set(r, 1, r);
    o.material.color.setHex(hex);
    o.material.opacity = op;
  };
  for (const z of w.zones) {
    if (!inview(z)) continue;
    if (z.t === 's') {
      const k = 1 - z.d / z.d0,
        hex = HEX[z.el] || 0xffffff;
      if (z.d0 > 0.3) {
        rim(z.x, z.z, z.r, hex, 0.9);
        if (z.k === 'nova' && z.r > 2.9 && z.r < 5.5) rim(z.x, z.z, z.r * 0.6, 0xffffff, 0.9);
        disc(z.x, z.z, z.r * k, hex, 0.32);
      }
      if (z.k === 'meteor') {
        const o = get('met', () => {
            const g = new T.Group(),
              b = new T.Mesh(R3.G.E, M.E);
            g.b = b;
            g.add(b);
            const s = new T.Sprite(R3.glow(0xff6a20));
            s.scale.setScalar(5);
            g.add(s);
            return g;
          }),
          y = 26 * (1 - k);
        o.position.set(z.x - y * 0.35, y + 1, z.z - y * 0.3);
        o.scale.setScalar(z.r * 0.42);
        o.b.rotation.set(now * 5, 0, now * 4);
        for (let i = 0; i < 2; i++)
          float1(
            o.position.x + Math.random() - 0.5,
            y + 2,
            o.position.z + Math.random() - 0.5,
            2,
            [0xff5a36, 0xffa24a, 0x4a3a3b][(Math.random() * 3) | 0],
            0.5,
            0.5,
          );
      }
    } else if (z.t === 'p') {
      const f = Math.min(1, z.l * 2);
      if (z.el === 'F') {
        disc(z.x, z.z, z.r, 0x7a2412, 0.55 * f);
        disc(z.x, z.z, z.r * (0.72 + 0.06 * Math.sin(now * 9 + z.x)), 0xff6a26, 0.5 * f);
        for (let k = dt * z.r * 11 + Math.random(); k > 1; k--) {
          const a = Math.random() * 6.28,
            q = Math.sqrt(Math.random()) * z.r;
          float1(
            z.x + Math.cos(a) * q,
            0.2,
            z.z + Math.sin(a) * q,
            2.4 + Math.random() * 2,
            [0xff5a36, 0xffa24a, 0xffe08a][(Math.random() * 3) | 0],
            0.26 + Math.random() * 0.2,
            0.55,
          );
        }
      } else {
        disc(z.x, z.z, z.r, 0xbfeeff, 0.42 * f);
        rim(z.x, z.z, z.r, 0xffffff, 0.5 * f);
        if (Math.random() < dt * 5)
          float1(z.x + (Math.random() - 0.5) * z.r, 0.2, z.z + (Math.random() - 0.5) * z.r, 1, 0xffffff, 0.13, 0.7);
      }
    } else {
      const f = Math.min(1, z.l * 2) * Math.min(1, (z.l0 - z.l) * 5);
      disc(z.x, z.z, z.r, 0x12507f, 0.5 * f);
      for (let i = 0; i < 3; i++) {
        const o = get(
          'swirl',
          () =>
            new T.Mesh(
              R3.G.swirl,
              new T.MeshBasicMaterial({ color: 0x9fe4ff, transparent: true, depthWrite: false, side: T.DoubleSide }),
            ),
        );
        o.position.set(z.x, 0.2 + i * 0.22, z.z);
        o.rotation.y = now * (5 + i * 2.5) + i * 2;
        const q = z.r * (1 - i * 0.27);
        o.scale.set(q, 1, q);
        o.material.opacity = 0.75 * f;
      }
      for (let k = dt * 34 + Math.random(); k > 1; k--) {
        const a = now * 6 + Math.random() * 6.28,
          q = z.r * (0.5 + Math.random() * 0.5),
          c = R3.parts[(R3.pi = (R3.pi + 1) % R3.parts.length)];
        Object.assign(c, {
          x: z.x + Math.cos(a) * q,
          y: 0.4 + Math.random(),
          z: z.z + Math.sin(a) * q,
          vx: -Math.cos(a) * q * 1.6 + Math.sin(a) * -5,
          vz: -Math.sin(a) * q * 1.6 + Math.cos(a) * 5,
          vy: 1,
          g: 0,
          l: 0.5,
          m: 0.5,
          s: 0.22,
          new: [0x49c6ff, 0xc9f1ff][(Math.random() * 2) | 0],
        });
      }
    }
  }
  for (const k in use) for (let i = use[k]; i < R3.zp[k].length; i++) R3.zp[k][i].visible = false;
}
