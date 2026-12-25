// Ultimates: one effect per four-element recipe.
import { TUNE } from './tuning.js';
import { rnd } from './math.js';
import { recipe, spell } from './rules.js';

export function ultimate(w, m) {
  const k = recipe(m.picks),
    s = spell(m.picks, m.up),
    D = s.dmg * TUNE.ult[k],
    z = Math.min(1.35, s.size),
    X = m.x,
    Z = m.z,
    ux = m.fx,
    uz = m.fz,
    a0 = Math.atan2(uz, ux),
    C = Math.cos,
    N = Math.sin;
  m.ucd = TUNE.ultCooldown / (1 + (m.up.rate || 0) * TUNE.up.rate);
  w.ev.push({ t: 'ult', id: m.id, x: X, z: Z, k });
  const S = (k, el, x, zz, r, d, dmg, kn, o) =>
      w.zones.push({ t: 's', k, el, own: m.id, x, z: zz, r: r * z, d, d0: d || 0.01, dmg: dmg * D, kn, ...o }),
    P = (el, x, zz, r, l, o) =>
      w.zones.push({
        t: 'p',
        el,
        own: m.id,
        x,
        z: zz,
        r: r * z,
        l: l * s.dur,
        l0: l * s.dur,
        tk: 0,
        dmg: 2.4 * D,
        ...o,
      }),
    V = (x, zz, r, l, o) =>
      w.zones.push({ t: 'v', own: m.id, x, z: zz, r: r * z, l: l * s.dur, l0: l * s.dur, tk: 0, dmg: 2.4 * D, ...o }),
    fwd = (d, q = 0) => [X + ux * d - uz * q, Z + uz * d + ux * q],
    shot = (a, f, big, range) => {
      const b = TUNE.form[f];
      w.shots.push({
        id: w.nid++,
        own: m.id,
        p: f,
        form: f,
        x: X + C(a),
        z: Z + N(a),
        vx: C(a) * b.speed,
        vz: N(a) * b.speed,
        sp: b.speed,
        r: b.r * big * z,
        r0: b.r * big * z,
        left: range,
        range,
        dmg: D * 1.6,
        size: z,
        dur: s.dur,
        hit: [],
        rk: [],
        tr: 0,
        done: false,
      });
    },
    ring = (n, R, fn, o = 0) => {
      for (let i = 0; i < n; i++) {
        const a = o + (i / n) * 6.283;
        fn(X + C(a) * R, Z + N(a) * R, a, i);
      }
    };
  switch (k) {
    case 'FFFF':
      S('meteor', 'F', X, Z, 9, 1.1, 58, 16);
      P('F', X, Z, 7, 4, { wild: 1 });
      break;
    case 'FFFW':
      for (let i = 0; i < 13; i++) {
        const a = rnd(w) * 6.28,
          R = 2.5 + rnd(w) * 8;
        S(i % 3 ? 'blast' : 'steam', i % 3 ? 'F' : '', X + C(a) * R, Z + N(a) * R, 3.1, 0.4 + i * 0.14, 42, 9);
      }
      break;
    case 'FFFE':
      for (let i = 0; i < 9; i++) {
        const [x, y] = fwd(4 + i * 1.5, (rnd(w) - 0.5) * 8);
        S('meteor', 'F', x, y, 3.2, 0.7 + i * 0.2, 26, 9);
      }
      break;
    case 'FFWW':
      for (let i = 0; i < 18; i++) {
        const a = a0 + i * 0.75,
          R = 2.5 + i * 0.5;
        S(
          i % 2 ? 'blast' : 'nova',
          i % 2 ? 'F' : 'W',
          X + C(a) * R,
          Z + N(a) * R,
          2.5,
          0.15 + i * 0.1,
          16,
          4,
          i % 2 ? {} : { frz: 2 },
        );
      }
      break;
    case 'FFWE': {
      const [x, y] = fwd(8);
      V(x, y, 7, 2.4);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        S('meteor', 'F', x + C(a) * 3.4, y + N(a) * 3.4, 2.8, 1 + i * 0.28, 23, 6);
      }
      break;
    }
    case 'FFEE':
      for (let j = 0; j < 3; j++)
        ring(
          6 + j * 4,
          4 + j * 3.2,
          (x, y) => {
            S('blast', 'F', x, y, 2.2, 0.3 + j * 0.35, 15, 8);
            if (j === 2) P('F', x, y, 2, 3.5);
          },
          j * 0.3,
        );
      break;
    case 'FWWW':
      ring(9, 1, (x, y, a) => shot(a, 'W', 1, 11));
      P('F', X, Z, 4.5, 3.5);
      S('steam', '', X, Z, 6, 0.9, 48, 12);
      break;
    case 'FWWE': {
      const [x, y] = fwd(4);
      V(x, y, 6, 3.6, { vx: ux * 4.2, vz: uz * 4.2, hot: 1, dmg: 4.4 * D });
      break;
    }
    case 'FWEE':
      for (let i = 0; i < 4; i++) shot(a0 + i * 1.571, 'E', 1.4, 16);
      S('meteor', 'F', X, Z, 5.5, 0.9, 40, 14);
      S('nova', 'W', X, Z, 7, 1.5, 14, 0, { frz: 2 });
      break;
    case 'FEEE':
      for (let i = 0; i < 9; i++) {
        const [x, y] = fwd(2.5 + i * 2.2);
        S(i % 2 ? 'quake' : 'blast', i % 2 ? 'E' : 'F', x, y, 3.3, 0.12 + i * 0.13, 24, 5);
        P('F', x, y, 2.4, 4.5);
      }
      break;
    case 'WWWW':
      S('nova', 'W', X, Z, 11, 0.9, 40, 0, { frz: 2 });
      P('W', X, Z, 10, 4);
      break;
    case 'WWWE':
      for (let i = 0; i < 6; i++)
        for (let j = -1; j < 2; j++) {
          const [x, y] = fwd(3 + i * 2.7, j * 3.6);
          S('nova', 'W', x, y, 2.4, 0.2 + i * 0.22, 17, 3, { frz: 2 });
        }
      break;
    case 'WWEE':
      for (let i = 0; i < 3; i++) {
        const a = a0 + (i - 1) * 0.4;
        shot(a, 'W', 1.7, 19);
        shot(a + 0.2, 'E', 1.2, 19);
      }
      break;
    case 'WEEE': {
      const [x, y] = fwd(7);
      V(x, y, 8, 2.4);
      S('quake', 'E', x, y, 7, 2.5, 44, 14);
      break;
    }
    case 'EEEE':
      ring(8, 1, (x, y, a) => shot(a, 'E', 1.1, 13));
      for (let i = 0; i < 4; i++) S('quake', 'E', X, Z, 4 + i * 2.8, 0.5 + i * 0.45, 12, 6);
  }
}
