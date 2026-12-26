// Damage, status effects, reactions and breaking rocks.
import { TIMES } from './constants.js';
import { H, rnd } from './math.js';
import { keep } from './near.js';
import { TUNE } from './tuning.js';
import { gem, heart } from './pickups.js';
import { both, cnt, killXp, pure, pw, shCap } from './rules.js';

export const safe = m => m.air > 0;

function near(w, m, max) {
  let b = null,
    d = max;
  for (const e of w.mages)
    if (e.alive && e !== m) {
      const q = H(e.x - m.x, e.z - m.z);
      if (q < d && (!e.hid || q < 4)) {
        d = q;
        b = e;
      }
    }
  return b;
}

export const blocked = (w, a, b) =>
  w.rocks.some(o => {
    const dx = b.x - a.x,
      dz = b.z - a.z,
      l = dx * dx + dz * dz || 1,
      t = Math.max(0, Math.min(1, ((o.x - a.x) * dx + (o.z - a.z) * dz) / l));
    return H(a.x + dx * t - o.x, a.z + dz * t - o.z) < o.r + 0.3;
  });

export function hurt(w, m, d, by, dot) {
  if (!m.alive || safe(m) || (w.practice && !m.dummy)) return;
  const src = w.mages[by],
    foe = src && src !== m;
  if (foe) {
    d *= pure(src.picks) * (1 + TUNE.style.heat * src.heat * pw(src));
    if (cnt(src, 'W') > 1 && (m.slow > 0 || m.frz > 0)) d *= 1.2;
    src.dealt += Math.min(d, m.hp);
    if (!dot && src.alive) {
      const f = cnt(src, 'F'),
        e = cnt(src, 'E');
      if (f) {
        src.heat = Math.min(2 * f, src.heat + 1);
        src.heatT = TIMES.heat;
      }
      if (e) src.sh = Math.min(shCap(src), src.sh + 4 * e * pw(src));
    }
  }
  const all = d;
  if (m.sh > 0) {
    const a = Math.min(m.sh, d);
    m.sh -= a;
    d -= a;
    if (m.sh <= 0 && cnt(m, 'E') > 2 && m.shcd <= 0) {
      m.shcd = TIMES.erupt;
      w.zones.push({
        t: 's',
        k: 'quake',
        el: 'E',
        own: m.id,
        x: m.x,
        z: m.z,
        r: 4,
        d: 0.05,
        d0: 0.05,
        dmg: 45,
        kn: 12,
      });
    }
  }
  m.hp -= d;
  m.last = 0;
  w.ev.push({ t: 'dmg', x: m.x, z: m.z, d: all, id: m.id, by });
  if (m.hp > 0) {
    if (m.hp < m.max * 0.35 && cnt(m, 'W') > 2 && m.mcd <= 0) {
      m.mist = 1.8;
      m.mcd = TIMES.mist;
      m.slow = m.stun = m.frz = 0;
      w.ev.push({ t: 'mist', id: m.id, x: m.x, z: m.z });
    }
    return;
  }
  fall(w, m, by);
}

/** The end of a mage. By a mage, by the storm (-1), or because the player left (-2). */
export function fall(w, m, by) {
  w.ev.push({ t: 'die', x: m.x, z: m.z, id: m.id, by });
  if (m.dummy) {
    m.hp = m.max;
    m.burn = m.frz = m.stun = 0;
    return;
  }
  m.alive = false;
  m.place = w.mages.filter(q => q.alive).length + 1;
  if (w.duel) return; // nothing to win but the round
  const k = w.mages[by];
  if (k && k !== m && k.alive) {
    k.kills++;
    const x = killXp(k, m);
    k.xp += x;
    w.ev.push({ t: 'xp', id: k.id, x: m.x, z: m.z, d: x });
    k.hp = Math.min(k.max, k.hp + 25);
    if (cnt(k, 'F') > 1) {
      k.cd = Math.min(k.cd, 0.15);
      k.hp = Math.min(k.max, k.hp + 70);
    }
    if (cnt(k, 'F') > 2)
      w.zones.push({
        t: 's',
        k: 'blast',
        el: 'F',
        own: k.id,
        x: m.x,
        z: m.z,
        r: 3.4,
        d: 0.12,
        d0: 0.12,
        dmg: 40,
        kn: 7,
      });
  }
  if (rnd(w) < 0.5) heart(w, m.x, m.z);
  for (let i = 0; i < Math.min(9, 3 + m.lvl); i++) {
    const a = rnd(w) * 6.28,
      q = rnd(w) * 2.4;
    gem(w, m.x + Math.cos(a) * q, m.z + Math.sin(a) * q);
  }
}

export function status(w, m, el, own, wild) {
  if (safe(m) || !m.alive) return;
  if (el === 'F') {
    m.burn = 2.6;
    m.by = own;
    if (wild) m.wild = 2.6;
  }
  if (el === 'W') {
    if (m.burn > 0) {
      m.burn = m.wild = 0;
      w.ev.push({ t: 'steam', x: m.x, z: m.z, id: m.id, by: own });
      w.zones.push({
        t: 's',
        k: 'steam',
        el: '',
        own,
        x: m.x,
        z: m.z,
        r: 2.6,
        d: 0.02,
        d0: 0.02,
        dmg: 22 * both(w.mages[own], 'F', 'W'),
        kn: 3,
      });
      m.slow = 0;
      m.imm = Math.max(m.imm, 1.5);
      return;
    } // water on fire: a steam burst that also clears slows
    m.slow = Math.max(m.slow, 1.5);
  }
  if (el === 'E') {
    if (m.frz > 0) {
      m.frz = m.stun = 0;
      w.ev.push({ t: 'crack', x: m.x, z: m.z, id: m.id, by: own });
      hurt(w, m, 45 * both(w.mages[own], 'W', 'E'), own);
    } // rock on ice: shatter
    else if (m.burn > 0) {
      m.burn = m.wild = 0;
      w.ev.push({ t: 'magma', x: m.x, z: m.z, id: m.id, by: own }); // rock on fire: the ground melts
      w.zones.push(
        {
          t: 's',
          k: 'blast',
          el: '',
          own,
          x: m.x,
          z: m.z,
          r: 2.4,
          d: 0.02,
          d0: 0.02,
          dmg: 20 * both(w.mages[own], 'F', 'E'),
          kn: 5,
        },
        { t: 'p', el: 'F', own, x: m.x, z: m.z, r: 2, l: 2.2, l0: 2.2, tk: 0.4, dmg: 5 },
      );
    } else if (m.imm <= 0) {
      m.stun = 0.35;
      m.imm = 4;
    }
  }
}

export function breakRocks(w, x, z, r, d, own) {
  for (const o of w.rocks)
    if (o.hp > 0 && H(o.x - x, o.z - z) < r + o.r) {
      o.hp -= d;
      if (o.hp <= 0) {
        w.ev.push({ t: 'break', x: o.x, z: o.z, id: o.id, k: o.k });
        if (o.k === 2)
          w.zones.push({
            t: 's',
            k: 'blast',
            el: 'F',
            own,
            x: o.x,
            z: o.z,
            r: 3.8,
            d: 0.12,
            d0: 0.12,
            dmg: 65,
            kn: 8,
            all: 1,
          });
      }
    }
  w.rocks = keep(w.rocks, o => o.hp > 0);
}
