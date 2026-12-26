// Host side: reads the guests' input and packs the world into snapshots.
import { mode, net, w } from '../core/state.js';
import { BK, ELS, EVS, KEYS, PK, e1, e2, ex, pc } from './codec.js';
import { SAY } from '../core/content.js';
import { seen } from './room.js';

/** A guest nobody has heard of for three seconds. */
export const away = i => net.gone[i] > 180;
/** The guests still alive in the match: until they finish, the host cannot start another or close the game. */
export const stillPlaying = () =>
  mode === 'match' && !w.over && net?.host && net.gid ? w.mages.filter((m, i) => i && i < net.ids.length && m.alive && !away(i)) : [];

export function hostInputs(own) {
  const o = { 0: own },
    ps = seen();
  net.ids.forEach((id, i) => {
    if (!i) return;
    const m = w.mages[i],
      p = ps.find(p => p.peer === id),
      v = p && p.presence.i;
    if (!p) {
      net.gone[i] = (net.gone[i] || 0) + 1;
      if (away(i)) m.bot = true;
    } else {
      net.gone[i] = 0;
      m.bot = false;
    } // a bot takes over for whoever leaves
    if (Array.isArray(v) && v[0] === net.gid) {
      net.ack[i] = [v[1] | 0, v[8] | 0];
      o[i] = {
        x: (+v[2] || 0) / 100,
        z: (+v[3] || 0) / 100,
        fire: !!v[4],
        ult: !!v[5],
        pick: v[6] === m.n ? v[7] | 0 : null,
        device: v[9] ? 'keys' : 'touch',
      };
      net.look[i] = v[10] | 0;
      if (v[11] && v[11] !== net.said[i]) {
        net.said[i] = v[11];
        say(i, v[11] % SAY.length);
      }
    } else o[i] = { x: 0, z: 0 };
  });
  return o;
}

const alive = i => (w.mages[i]?.alive ? w.mages[i] : null);
/** Whose surroundings guest i gets: their own mage, or the one they watch after it died. */
const focus = i => alive(i) || alive(net.look[i]) || w.mages.find(m => m.alive) || w.mages[i];

/** Shows an emoji over a mage to everyone nearby, one every second and a half at most. */
export function say(i, d) {
  const m = w.mages[i];
  if (!m.alive || w.t - (net.saidAt[i] ?? -9) < 1.5) return;
  net.saidAt[i] = w.t;
  w.ev.push({ t: 'say', id: i, d, x: m.x, z: m.z });
}

/** What a guest can see around the mage they follow, and a little more. */
const sees = (f, o, more = 0) => Math.abs(f.x - o.x) < 23 + more && Math.abs(f.z - o.z) < 33 + more;

function pack(e, c) {
  const b = e.t === 'boom',
    v =
      e.t === 'dmg'
        ? e.d * 10
        : e.t === 'hit'
          ? ELS.indexOf(e.f)
          : b
            ? e.r * 100
            : e.t === 'cast'
              ? (e.a + Math.PI) * 1000
              : e.t === 'pick'
                ? PK.indexOf(e.f)
                : e.d || 0;
  return (
    e1(c) +
    (b ? e1(BK.indexOf(e.k)) + e1(ELS.indexOf(e.el)) : e2((e.id ?? -1) + 1) + e2((e.by ?? -1) + 1)) +
    ex(e.x) +
    ex(e.z) +
    e2(v)
  );
}

/** Each guest has a line of events, sent again until they say they got them. */
const lineOf = i => (net.lines[i] ??= { next: 0, list: [] });

export function queueEvents() {
  const now = performance.now(),
    guests = net.ids.map((_, i) => i).filter(i => i && !away(i));
  for (const e of w.ev) {
    const c = EVS.indexOf(e.t);
    if (c < 0) continue;
    let s = '';
    for (const i of guests) {
      const own = e.id === i || e.by === i;
      if ((e.t === 'gem' || e.t === 'xp') && e.id !== i) continue;
      if (!own && (e.t === 'dmg' || !sees(focus(i), e, 1))) continue;
      const line = lineOf(i);
      line.list.push({ at: now, s: (s ||= pack(e, c)) });
      line.next = (line.next + 1) % 8000;
    }
  }
  for (const i of guests) {
    const { list, next } = lineOf(i);
    while (list.length > 70 || (list.length && now - list[0].at > 1500)) list.shift();
    const missing = net.ack[i] ? (next - 1 - net.ack[i][1] + 16000) % 8000 : 8000;
    if (missing < 4000) while (list.length > missing) list.shift();
  }
}

/** The world as guest i sees it. Mages far away travel only in one snapshot out of four. */
export function snap(i) {
  const f = focus(i),
    close = (o, more = 0) => sees(f, o, more),
    all = w.over || net.sq % 4 === 0;
  let s = e2(net.sq) + e2(w.t * 20) + e1((w.over ? 1 : 0) + (all ? 2 : 0));
  const al = w.mages.filter(m => m.alive && (all || m.id === i || close(m, 8)));
  s += e2(al.length);
  for (const m of al)
    s +=
      e2(m.id) +
      ex(m.x) +
      ex(m.z) +
      e1((m.vx + 25) * 1.8) +
      e1((m.vz + 25) * 1.8) +
      e1((Math.atan2(m.fz, m.fx) + Math.PI) * 14.3) +
      e2(m.hp) +
      e2(m.max) +
      e1(m.lvl) +
      e2(pc(m.picks)) +
      e1(
        (m.burn > 0 ? 1 : 0) +
          (m.slow > 0 ? 2 : 0) +
          (m.stun > 0 ? 4 : 0) +
          (m.frz > 0 ? 8 : 0) +
          (m.hid ? 16 : 0) +
          (m.cd < 0.15 ? 32 : 0),
      ) +
      e1(m.air > 0 ? m.air * 100 : 0) +
      e1(m.sh / 2.5);
  {
    const m = w.mages[i];
    s +=
      e2(net.ack[i] ? net.ack[i][0] % 8000 : 0) +
      e2(m.cd > 0 ? m.cd * 100 : 0) +
      e2(m.ucd > 0 ? m.ucd * 100 : 0) +
      e1(m.rec > 0 ? m.rec * 100 : 0) +
      e1(m.heat) +
      e1(m.mist * 30) +
      e1(m.heatT > 0 ? m.heatT * 20 : 0) +
      e1(Math.min(m.last, 3) * 25) +
      e1(m.shcd > 0 ? m.shcd * 10 : 0) +
      e1(m.mcd > 0 ? m.mcd * 6 : 0) +
      e2(m.xp) +
      e1(m.n) +
      KEYS.map(k => e1(m.up[k] || 0)).join('') +
      e1(m.kills) +
      e2(m.place) +
      e2(m.dealt / 10) +
      e1(m.offer ? m.offer.length : 0) +
      (m.offer || []).map(o => e1(PK.indexOf(o))).join('');
  }
  const { next, list } = lineOf(i);
  s += e2((next - list.length + 8000) % 8000) + e1(list.length) + list.map(e => e.s).join('');
  const sh = w.shots.filter(p => close(p, 4)).slice(0, 32);
  s += e1(sh.length);
  for (const p of sh)
    s +=
      e2(p.id % 8000) +
      e2(p.own) +
      e2(pc(p.p)) +
      ex(p.x) +
      ex(p.z) +
      e2((Math.atan2(p.vz, p.vx) + Math.PI) * 1000) +
      e1(p.sp * 3) +
      e1(p.r * 15) +
      e1(p.left * 3);
  const left = new Set(w.rocks.map(o => o.id));
  let bits = '';
  for (let j = 0; j < net.rocks.length; j += 6) {
    let v = 0;
    for (let k = 0; k < 6; k++) if (net.rocks[j + k] && left.has(net.rocks[j + k].id)) v |= 1 << k;
    bits += e1(v);
  }
  s += bits;
  for (const q of w.shrines) s += e1(q.cool > 0 ? 90 : q.p * 80);
  const he = w.hearts.filter(h => close(h)).slice(0, 24);
  s += e1(he.length) + he.map(h => ex(h.x) + ex(h.z)).join('');
  const ge = w.gems.filter(g => close(g)).slice(0, 75);
  s += e1(ge.length) + ge.map(g => ex(g.x) + ex(g.z)).join('');
  const room = Math.floor((5000 - s.length) / 12),
    zo = w.zones
      .filter(z => close(z, z.r))
      .sort((a, b) => (a.t === 'p') - (b.t === 'p'))
      .slice(0, Math.max(0, Math.min(90, room))); // warnings first, puddles last
  s += e1(zo.length);
  for (const z of zo)
    s +=
      e1('spv'.indexOf(z.t) * 28 + (BK.indexOf(z.k) + 1) * 4 + ELS.indexOf(z.el || '')) +
      ex(z.x) +
      ex(z.z) +
      e1(z.r * 5) +
      e2((z.t === 's' ? z.d : z.l) * 100) +
      e2((z.t === 's' ? z.d0 : z.l0) * 100) +
      e2(z.own);
  return s;
}
