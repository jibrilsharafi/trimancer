// Companions of the mages. Each one does a single thing by itself.
import { clear } from './arena.js';
import { blocked, hurt } from './combat.js';
import { H } from './math.js';

export const PET_KINDS = ['owl', 'elf', 'wisp', 'golem'];
/* Tuned on bot matches, so that elf, wisp and golem are worth about the same. */
export const PET = {
  elf: { every: 1.6, reach: 12, dmg: 12 },
  wisp: { every: 2, calm: 1, heal: 12 }, // calm: seconds without damage before it heals
  golem: { every: 12, front: 0.8 }, // front: cosine of the widest angle it covers
};
export const cleanPet = value => (PET_KINDS.includes(value) ? value : '');

/** The closest enemy that this mage may know about: bushes hide the others. */
export function nearestFoe(w, m, reach = Infinity, inSight = false) {
  let best = null,
    gap = reach;
  for (const e of w.mages) {
    if (!e.alive || e === m) continue;
    const d = H(e.x - m.x, e.z - m.z);
    if (d >= gap || (e.hid && d >= 4)) continue;
    if (inSight && (e.air > 0 || !clear(w, m, e) || blocked(w, m, e))) continue;
    gap = d;
    best = e;
  }
  return best;
}

/** The owl needs nothing here: the screen shows what it sees. */
export function petStep(w, m, dt) {
  if (w.duel) return; // everyone may bring one, nobody has an advantage
  if (m.wait > 0) m.wait -= dt;
  if (m.wait > 0) return;
  if (m.pet === 'elf') {
    const e = nearestFoe(w, m, PET.elf.reach, true);
    if (!e) return;
    m.wait = PET.elf.every;
    w.ev.push({ t: 'arrow', id: m.id, by: e.id, x: e.x, z: e.z });
    hurt(w, e, PET.elf.dmg, m.id, 1);
  }
  if (m.pet === 'wisp' && m.last > PET.wisp.calm && m.hp < m.max) {
    m.wait = PET.wisp.every;
    m.hp = Math.min(m.max, m.hp + PET.wisp.heal);
    w.ev.push({ t: 'mend', id: m.id, x: m.x, z: m.z, d: PET.wisp.heal });
  }
}

/** True when the golem stops this spell, which must come from where its mage is looking. */
export function petGuards(w, m, p) {
  if (w.duel || m.pet !== 'golem' || m.wait > 0 || -(p.vx * m.fx + p.vz * m.fz) / p.sp < PET.golem.front) return false;
  m.wait = PET.golem.every;
  w.ev.push({ t: 'guard', id: m.id, by: p.own, x: m.x + m.fx * 1.3, z: m.z + m.fz * 1.3 });
  return true;
}
