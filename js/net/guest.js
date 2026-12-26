// Guest side: unpacks snapshots and keeps the picture moving between them.
import * as SIM from '../sim/index.js';
import { meId, net, w } from '../core/state.js';
import { BK, ELS, EVS, KEYS, PK, pd, reader } from './codec.js';

export function readSnap(s) {
  const r = reader(s),
    sq = r.b(),
    now = performance.now();
  if (net.lastSq >= 0) {
    const d = (sq - net.lastSq + 8000) % 8000;
    if (!d || d > 4000) return;
  }
  const joined = net.lastSq < 0;
  net.lastSq = sq;
  net.lastSnap = now;
  const t = r.b() / 20;
  if (Math.abs(t - w.t) > 0.15) w.t = t;
  const flags = r.a(),
    all = !!(flags & 2); // otherwise only the mages nearby are here
  w.over = !!(flags & 1);
  const alive = new Set(),
    n = r.b();
  let own = null;
  for (let i = 0; i < n; i++) {
    const m = w.mages[r.b()],
      x = r.x(),
      z = r.x(),
      vx = r.a() / 1.8 - 25,
      vz = r.a() / 1.8 - 25,
      a = r.a() / 14.3 - Math.PI,
      hp = r.b(),
      mx = r.b(),
      lv = r.a(),
      pk = pd(r.b()),
      f = r.a(),
      air = r.a() / 100,
      sh = r.a() * 2.5;
    if (!m) continue;
    m.sh = sh;
    alive.add(m.id);
    m.hp = hp;
    m.max = mx;
    m.lvl = lv;
    m.picks = pk;
    m.burn = f & 1 ? 0.3 : 0;
    m.slow = f & 2 ? 0.3 : 0;
    m.stun = f & 4 ? 0.12 : 0;
    m.frz = f & 8 ? 0.3 : 0;
    if (m.id === meId) own = [x, z, a];
    else {
      m.hid = !!(f & 16);
      m.cd = f & 32 ? 0 : 1;
      m.vx = vx;
      m.vz = vz;
      m.fx = Math.cos(a);
      m.fz = Math.sin(a);
    }
    if (air > 0 && !(m.air > 0)) {
      m.dx = vx / 24;
      m.dz = vz / 24;
    }
    m.air = air;
    m.tx = x;
    m.tz = z;
  }
  for (const m of w.mages) if (all || alive.has(m.id)) m.alive = alive.has(m.id);
  const me1 = w.mages[meId];
  {
    const m = me1,
      ack = r.b(),
      cd = r.b() / 100,
      u = r.b() / 100,
      rec = r.a() / 100,
      heat = r.a(),
      mist = r.a() / 30,
      heatT = r.a() / 20,
      last = r.a() / 25,
      shcd = r.a() / 10,
      mcd = r.a() / 6,
      xp = r.b(),
      k = r.a(),
      up = {};
    for (const q of KEYS) {
      const v = r.a();
      if (v) up[q] = v;
    }
    const ki = r.a(),
      pl = r.b(),
      de = r.b() * 10,
      of = [];
    for (let j = r.a(); j--;) of.push(PK[r.a()]);
    Object.assign(m, {
      cd,
      ucd: u,
      rec,
      heat,
      mist,
      heatT,
      last,
      shcd,
      mcd,
      xp,
      n: k,
      up,
      kills: ki,
      place: pl,
      dealt: de,
      offer: of.length ? of : null,
    });
    if (net.pend && net.pend[0] !== k) net.pend = null;
    // Compare with where this phone thought it was when it sent that input, and ease the difference in.
    const h = net.hist.find(q => q.n % 8000 === ack);
    if (h) {
      if (!h.ok) {
        h.ok = 1;
        net.ping = net.ping ? net.ping * 0.9 + (now - h.t) * 0.1 : now - h.t;
      }
      if (own) {
        const dx = own[0] - h.x,
          dz = own[1] - h.z,
          far = Math.hypot(dx, dz) > 4 || m.air > 0,
          q = far ? 1 : 0.18;
        m.x += dx * q;
        m.z += dz * q;
        for (const e of net.hist) {
          e.x += dx * q;
          e.z += dz * q;
        }
      }
    } else if (own && !net.hist.length) {
      m.x = own[0];
      m.z = own[1];
    }
  }
  const first = r.b(),
    ne = r.a();
  if (joined) net.lastEv = (first + 7999) % 8000; // coming back mid-match: older events are gone
  for (let i = 0; i < ne; i++) {
    const c = EVS[r.a()],
      id = c === 'boom' ? r.a : r.b, // a blast carries its kind and element instead of two mages
      a = id(),
      b = id(),
      x = r.x(),
      z = r.x(),
      v = r.b(),
      q = (first + i) % 8000,
      d = (q - net.lastEv + 8000) % 8000;
    if (!d || d > 4000) continue;
    net.lastEv = q;
    const e = { t: c, x, z };
    if (c === 'boom') Object.assign(e, { k: BK[a], el: ELS[b], r: v / 100 });
    else {
      e.id = a - 1;
      e.by = b - 1;
      const m = w.mages[e.id];
      if (c === 'die' && m && !alive.has(e.id)) m.alive = false;
      if (c === 'dmg') e.d = v / 10;
      if (c === 'hit') e.f = ELS[v];
      if (c === 'cast') {
        e.a = v / 1000 - Math.PI;
        e.f = m ? m.picks[0] : 'F';
      }
      if (c === 'pick') e.f = PK[v];
      if (c === 'xp' || c === 'heart' || c === 'mend' || c === 'say') e.d = v;
      if ((c === 'arrow' || c === 'mend' || c === 'guard') && SIM.PET[m?.pet]) m.wait = SIM.PET[m.pet].every;
      if (c === 'ult') e.k = SIM.recipe(m ? m.picks.padEnd(4, 'F') : 'FFFF');
    }
    w.ev.push(e);
  }
  const old = new Map(w.shots.map(p => [p.id, p]));
  w.shots = [];
  for (let c = r.a(); c--;) {
    const id = r.b(),
      o = r.b(),
      p = pd(r.b()),
      x = r.x(),
      z = r.x(),
      a = r.b() / 1000 - Math.PI,
      sp = r.a() / 3,
      ra = r.a() / 15,
      l = r.a() / 3,
      q = old.get(id);
    w.shots.push({
      id,
      own: o,
      p,
      form: p[0],
      x,
      z,
      vx: Math.cos(a) * sp,
      vz: Math.sin(a) * sp,
      sp,
      r: ra,
      left: l,
      tr: q ? q.tr : 0,
    });
  }
  const keep = new Set();
  net.rocks.forEach((o, j) => {
    if (j % 6 === 0) net.bit = r.a();
    if ((net.bit >> (j % 6)) & 1) keep.add(o.id);
  });
  w.rocks = w.rocks.filter(o => {
    if (keep.has(o.id)) return true;
    w.ev.push({ t: 'break', x: o.x, z: o.z, id: o.id, k: o.k });
    return false;
  });
  for (const q of w.shrines) {
    const v = r.a();
    q.cool = v === 90 ? 1 : 0;
    q.p = v === 90 ? 0 : v / 80;
  }
  const list = () => {
    const a = [];
    for (let c = r.a(); c--;) a.push({ x: r.x(), z: r.x() });
    return a;
  };
  w.hearts = list();
  w.gems = list();
  w.zones = [];
  for (let c = r.a(); c--;) {
    const v = r.a(),
      x = r.x(),
      z = r.x(),
      ra = r.a() / 5,
      a = r.b() / 100,
      b = r.b() / 100,
      o = r.b(),
      t = 'spv'[(v / 28) | 0],
      k = BK[((v % 28) >> 2) - 1],
      el = ELS[v % 4];
    w.zones.push(
      t === 's' ? { t, k, el, x, z, r: ra, d: a, d0: b || 0.01, own: o } : { t, el, x, z, r: ra, l: a, l0: b, own: o },
    );
  }
}

export function puppet(i, dt) {
  // keep the picture moving between snapshots; my own mage answers at once
  w.t += dt;
  w.ring = SIM.ringAt(w, w.t);
  const p = w.mages[meId];
  for (const k of ['cd', 'ucd', 'rec', 'heatT', 'shcd', 'mcd']) if (p[k] > 0) p[k] -= dt;
  p.last += dt;
  for (const m of w.mages) {
    if (!m.alive) continue;
    if (m.wait > 0) m.wait -= dt;
    if (m === p && !(m.air > 0)) {
      SIM.walk(w, m, i, dt);
      continue;
    }
    if (m.air > 0) {
      m.air -= dt;
      m.vx = m.dx * 24;
      m.vz = m.dz * 24;
    }
    m.tx += m.vx * dt;
    m.tz += m.vz * dt;
    const far = Math.hypot(m.tx - m.x, m.tz - m.z) > 6,
      q = far ? 1 : Math.min(1, dt * 13);
    m.x += (m.tx - m.x) * q;
    m.z += (m.tz - m.z) * q;
  }
  for (const s of w.shots) {
    s.x += s.vx * dt;
    s.z += s.vz * dt;
    s.left -= s.sp * dt;
    s.tr += s.sp * dt;
    if (s.form === 'E' && s.tr > 1.5) {
      s.tr = 0;
      w.ev.push({ t: 'spike', x: s.x, z: s.z, r: s.r });
    }
  }
  w.shots = w.shots.filter(s => s.left > -1);
  for (const z of w.zones)
    if (z.t === 's') z.d = Math.max(0.001, z.d - dt);
    else z.l -= dt;
  w.zones = w.zones.filter(z => z.t === 's' || z.l > 0);
}
