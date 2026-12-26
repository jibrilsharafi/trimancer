import { clear, hitWall, inside, inward } from './arena.js';
import { blocked } from './combat.js';
import { FAV, TURN } from './constants.js';
import { H, rnd } from './math.js';
import { cnt, main, ptype, spell } from './rules.js';
import { TUNE } from './tuning.js';

/* ---- bots ----
   They have exactly the player's body: same speed, same turning, same health, same spells.
   Only the brain changes with k (0 clumsy, 1 expert): reaction time, aim, dodging, choices. */
export function botPick(w, m) {
  const k = m.ai.k,
    o = m.offer,
    build = m.ai.build; // set by the balance lab only: the elements and favorite upgrade to go for
  if (build) {
    const i = o.indexOf(ptype(m) === 'el' ? build.picks[m.picks.length] : build.up);
    if (i >= 0) return i;
  }
  if (rnd(w) > k) return (rnd(w) * o.length) | 0;
  const a = main(m),
    p = m.picks;
  // Builds that did best over thousands of simulated matches, mixed with pure ones so rivals stay varied
  if (ptype(m) === 'el')
    return 'FWE'.indexOf(
      rnd(w) < 0.55
        ? { F: 'E', W: 'E', E: 'F', FF: 'E', FE: 'F', FW: 'E', EE: 'F', EF: 'F', EW: 'F', WW: 'F', WE: 'E', WF: 'W' }[
            p
          ] || (cnt(m, 'E') < 2 ? 'E' : 'F')
        : a,
    );
  const r = [...FAV[a], 'hp', 'style', 'range', 'dmg', 'size', 'rate', 'move'];
  let b = 0,
    q = 99;
  o.forEach((x, i) => {
    const v = r.indexOf(x);
    if (v < q) {
      q = v;
      b = i;
    }
  });
  return b;
}

const KEEP = { F: 0.6, W: 0.85, E: 0.5 }; // share of its own range each style likes to fight at

export function think(w, m, dt) {
  const a = m.ai,
    k = a.k;
  a.t -= dt;
  const out = { x: a.x, z: a.z, fire: a.fire, ult: false },
    R = H(m.x, m.z);
  if (a.t > 0) return out;
  a.t = 0.3 - 0.23 * k + rnd(w) * (0.2 - 0.16 * k);
  if (rnd(w) < 0.06) a.side *= -1;
  a.fire = false;
  const s = spell(m.picks, m.up),
    low = m.hp + m.sh < m.max * (0.22 + 0.16 * k),
    st = main(m),
    v = 4.7 * (1 + (m.up.move || 0) * TUNE.up.move) * (m.slow > 0 ? 0.65 : 1);
  // --- what it notices: a clumsy bot misses some spells entirely, an expert almost none
  const sees = n => ((n * 37 + m.id * 53) % 100) / 100 < 0.2 + 0.8 * k,
    far = (o, r) => Math.abs(o.x - m.x) > r || Math.abs(o.z - m.z) > r;
  const S = w.shots.filter(p => p.own !== m.id && !far(p, 15) && sees(p.id)),
    Z = w.zones.filter(
      o =>
        (o.own !== m.id || o.all) &&
        !far(o, o.r + 6) &&
        !(o.t === 'p' && o.el === 'W') &&
        sees(Math.round(o.x * 9 + o.z * 7) + 900),
    ),
    K = w.rocks.filter(o => !far(o, o.r + 3.6)),
    L = w.areas.filter(o => o.t === 'lava' && !far(o, o.r + 3.6));
  // --- how bad it would be to walk that way for the next second
  const risk = (dx, dz) => {
    let g = 0;
    const vx = dx * v,
      vz = dz * v;
    for (const p of S) {
      const T = Math.min(p.left / p.sp, 1.2),
        rx = p.x - m.x,
        rz = p.z - m.z,
        ux = p.vx - vx,
        uz = p.vz - vz,
        t = Math.max(0, Math.min(T, -(rx * ux + rz * uz) / (ux * ux + uz * uz || 1))),
        q = H(rx + ux * t, rz + uz * t) - p.r - 0.75;
      if (q < 0) g += 3 - t;
      else if (q < 0.8) g += 0.7;
      if (p.form === 'F' && T < 1.2 && H(p.x + p.vx * T - m.x - vx * T, p.z + p.vz * T - m.z - vz * T) < 3.2) g += 1.4;
    }
    for (const o of Z) {
      const t = o.t === 's' ? Math.min(1.2, o.d) : 0.45,
        q = H(o.x - m.x - vx * t, o.z - m.z - vz * t) - o.r - 0.6;
      if (q < 0) g += o.t === 's' ? 1.2 + o.dmg / 45 : o.t === 'v' ? 1 : 1.3;
      else if (q < 0.6) g += 0.3;
    }
    for (const f of [1.2, 2.5]) {
      const x = m.x + dx * f,
        z = m.z + dz * f,
        c = f < 2 ? 1 : 0.4;
      if (!inside(w, x, z, 0.6) || hitWall(w, x, z, 0.6)) g += 2.6 * c;
      if (H(x, z) > w.ring - 1.2 && H(x, z) > R) g += 3 * c;
      for (const o of K) if (H(o.x - x, o.z - z) < o.r + 0.65) g += 1.8 * c;
      for (const o of L) if (H(o.x - x, o.z - z) < o.r + 0.5) g += 4 * c;
    }
    return g;
  };
  const steer = (gx, gz) => {
    let b = -1e9,
      bx = 0,
      bz = 0;
    const c = 0.35 + 0.65 * k;
    for (let i = 0; i < 17; i++) {
      const an = i * 0.3927,
        dx = i < 16 ? Math.cos(an) : 0,
        dz = i < 16 ? Math.sin(an) : 0,
        q = dx * gx + dz * gz - risk(dx, dz) * c - (i < 16 ? 0.12 * (1 - dx * m.fx - dz * m.fz) : 0.25);
      if (q > b) {
        b = q;
        bx = dx;
        bz = dz;
      }
    }
    a.x = out.x = bx;
    a.z = out.z = bz;
    return out;
  };
  // --- who to fight
  let e = null,
    best = 1e9,
    crowd = 0;
  for (const o of w.mages) {
    if (!o.alive || o === m) continue;
    const d = H(o.x - m.x, o.z - m.z);
    if (d > (w.duel ? 99 : 21) || (o.hid && d > 4)) continue;
    if (d < 10) crowd++;
    const q =
      d -
      k * (8 * (1 - (o.hp + o.sh) / o.max) + (o.stun > 0 || o.frz > 0 ? 4 : 0) + (o.cd > 0.6 ? 1.5 : 0)) +
      (d < 14 && !clear(w, m, o) ? 7 : 0);
    if (q < best) {
      best = q;
      e = o;
    }
  }
  const d = e ? H(e.x - m.x, e.z - m.z) : 99,
    ex = e ? (e.x - m.x) / (d || 1) : 0,
    ez = e ? (e.z - m.z) / (d || 1) : 0,
    see = e && clear(w, m, e),
    power = o => (o.hp + o.sh) * (1 + 0.09 * o.lvl + 0.1 * o.picks.length);
  // --- ultimate: experts wait for a crowd or a kill, and face it
  if (
    e &&
    m.picks.length > 3 &&
    m.ucd <= 0 &&
    d < 9 &&
    see &&
    (k < 0.5 ? rnd(w) < 0.3 : (crowd > 1 || e.hp + e.sh < e.max * 0.5 || low) && m.fx * ex + m.fz * ez > 0.8)
  )
    out.ult = true;
  if (R > w.ring - 6 - 7 * k) {
    const q = inward(w, m.x, m.z);
    if (!(see && m.cd < 0.1 && R < w.ring - 2 && d < s.range * 0.9 && rnd(w) < k * 0.5))
      return steer(q.x * 2.4, q.z * 2.4);
  }
  // --- shoot. Turning takes time, so a good bot starts to turn before the spell is ready
  let t = d / s.speed;
  if (e) for (let i = 0; i < 2; i++) t = H(e.x + e.vx * t - m.x, e.z + e.vz * t - m.z) / s.speed;
  const ld = 0.2 + 0.6 * k,
    tx = e ? e.x + e.vx * t * ld - m.x : 0,
    tz = e ? e.z + e.vz * t * ld - m.z : 0,
    tl = H(tx, tz) || 1,
    turn = e ? Math.acos(Math.max(-1, Math.min(1, (tx * m.fx + tz * m.fz) / tl))) / TURN : 9;
  const green = m.lvl < 3,
    reach = Math.min(s.range * (e && e.stun > 0 ? 1 : 0.93), green ? 8 : 99);
  if (
    e &&
    see &&
    tl < reach &&
    m.cd < 0.06 + turn * k &&
    (m.picks[0] === 'E' || !blocked(w, m, e)) &&
    (!green || d < 6 || e.hp < e.max * 0.6) &&
    rnd(w) < 0.45 + 0.55 * k
  ) {
    const q = Math.atan2(tz, tx) + (rnd(w) - 0.5) * 0.5 * (1 - k),
      fx = Math.cos(q),
      fz = Math.sin(q); // never walk into a spell just to cast one, unless it wins the trade
    if (risk(fx, fz) * k < (low ? 1 : e.hp + e.sh < (90 * s.dmg) / 2.3 ? 6 : 2.4)) {
      a.x = out.x = fx;
      a.z = out.z = fz;
      a.fire = out.fire = true;
      return out;
    }
  }
  // --- where to go
  const pick = (l, r, val, ok) => {
    const c = [];
    for (const o of l) {
      const g = H(o.x - m.x, o.z - m.z);
      if (g < r && H(o.x, o.z) < w.ring - 6 && (!ok || ok(o))) c.push({ o, d: g || 1, v: val ? val(o, g) : -g });
    }
    c.sort((p, q) => q.v - p.v);
    for (let i = 0; i < Math.min(5, c.length); i++) if (clear(w, m, c[i].o, 1)) return c[i];
    return null;
  };
  const go = (t, f = 1) => steer(((t.o.x - m.x) / t.d) * f, ((t.o.z - m.z) / t.d) * f);
  const hurtful = m.hp < m.max * (0.6 + 0.25 * k),
    heart =
      hurtful &&
      pick(w.hearts, 18 + 14 * k, k > 0.5 ? (o, g) => -g - (e && H(o.x - e.x, o.z - e.z) < g ? 8 : 0) : null);
  const mine = e ? power(m) / power(e) : 9,
    brave = (mine > 1.2 - 0.3 * a.mood - (1 - k) * 0.35 && crowd < 3) || (e && e.hp + e.sh < e.max * 0.35 && !low);
  if (e && low && d < 14 && !(heart && heart.d < d * 1.2)) {
    const q = inward(w, m.x, m.z);
    return steer(-ex * 1.5 - ez * a.side * 0.5 + q.x * 0.3, -ez * 1.5 + ex * a.side * 0.5 + q.z * 0.3);
  }
  if (heart) return go(heart, 1.4);
  if (e && d < 17 && (d < 9 || (m.lvl > 3 && brave && clear(w, m, e, 1)))) {
    // Dance: step in when my spell is coming up, stay out of reach while it is not
    const er = spell(e.picks, e.up).range + 1,
      danger = e.cd < 0.5 && d < er && m.cd > 0.45,
      want = danger && k > 0.4 ? Math.min(er + 1.5, 16) : brave ? s.range * KEEP[st] : er + 3,
      f = Math.max(-1, Math.min(1, (d - want) / 3));
    return steer(ex * f * 1.1 - ez * a.side * 0.75, ez * f * 1.1 + ex * a.side * 0.75);
  }
  const sr = k > 0.25 && pick(w.shrines, 16 + 20 * k, null, o => o.cool <= 0);
  if (sr && (sr.d < 12 || a.mood > 0.45)) {
    if (sr.d > 1.4) return go(sr);
    return steer(0, 0);
  }
  const near = w.gems.filter(g => !far(g, 15)),
    g = pick(
      near,
      15,
      k > 0.4
        ? (o, q) => {
            let n = 0;
            for (const j of near) if (Math.abs(j.x - o.x) < 3.5 && Math.abs(j.z - o.z) < 3.5) n++;
            return n / (q + 2.5);
          }
        : null,
    );
  if (g) return go(g);
  if (e && m.lvl > 3 && brave) {
    return steer(ex, ez);
  }
  const q = inward(w, m.x, m.z),
    f = R < 24 ? -1 : 1;
  return steer(q.x * f + q.z * a.side * 0.4, q.z * f - q.x * a.side * 0.4);
}
