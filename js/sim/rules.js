// What a mage can do: styles, levels, upgrade offers, spell stats.
import { FAV, MAXUP } from './constants.js';
import { TUNE } from './tuning.js';
import { rnd } from './math.js';

export const recipe = p => [...p].sort((a, b) => 'FWE'.indexOf(a) - 'FWE'.indexOf(b)).join('');
export const cnt = (m, e) => {
  let n = 0;
  for (const c of m.picks) if (c === e) n++;
  return n;
};
export const pw = m => 1 + TUNE.up.style * (m.up.style || 0);
export const shCap = m => TUNE.style.shield * cnt(m, 'E') * pw(m);
export const both = (m, a, b) => (m && cnt(m, a) && cnt(m, b) ? 1.6 : 1);

// Each level costs more, so crystals (1 XP) fade while kills keep paying.
export const need = l => Math.round(4 + 1.2 * l + 0.27 * l * l);

export const killXp = (k, v) => Math.round((12 + 7 * v.lvl) * (1 + 0.2 * Math.max(0, Math.min(5, v.lvl - k.lvl))));
/** Damage of a spell made of one element only, which gives up every mix. */
export const pure = picks => (picks.length > 2 && /^(.)\1\1/.test(picks) ? TUNE.pure[picks[0]] : 1);
export const ptype = m => (m.n % 4 === 3 && m.picks.length < 4 ? 'el' : 'up');
export const pickOf = w => 'FWE'[(rnd(w) * 3) | 0];
export const main = m => {
  let b = m.picks[0];
  for (const e of 'FWE') if (cnt(m, e) > cnt(m, b)) b = e;
  return b;
};

/** Seconds between two ultimates. Short in practice, where nobody wants to wait. */
export const ultCooldown = (w, m) => (w.practice ? 4 : TUNE.ultCooldown / (1 + (m.up.rate || 0) * TUNE.up.rate));

/** What the focus slider asks for: offense at one end, survival at the other. */
export const LEAN = [
  ['dmg', 'rate', 'size'],
  ['hp', 'move', 'style'],
];

export function offer(w, m) {
  // upgrades lean toward the style you are building
  if (ptype(m) === 'el') return ['F', 'W', 'E'];
  const f = FAV[main(m)],
    lean = (m.focus ?? 2) - 2,
    wanted = lean ? LEAN[lean < 0 ? 0 : 1] : [],
    a = Object.keys(TUNE.up)
      .filter(k => (m.up[k] || 0) < MAXUP)
      .flatMap(k => Array(1 + (k === 'style' || f.includes(k) ? 1 : 0) + (wanted.includes(k) ? 2 * Math.abs(lean) : 0)).fill(k)),
    o = [];
  while (o.length < 3 && a.length) {
    const k = a.splice((rnd(w) * a.length) | 0, 1)[0];
    if (!o.includes(k)) o.push(k);
  }
  return o;
}

export function spell(p, u = {}) {
  const q = k => 1 + (u[k] || 0) * TUNE.up[k],
    f = TUNE.form[p[0]];
  return {
    form: p[0],
    speed: f.speed * (1 + (u.range || 0) * 0.08),
    range: f.range * q('range'),
    r: f.r * q('size'),
    cd: f.cd / q('rate'),
    dmg: TUNE.power * q('dmg'),
    size: q('size'),
    dur: 1 + (u.size || 0) * 0.1,
  };
}

/** Direct hit plus the first blast of each shape, before upgrades. */
export const hitDamage = e => TUNE.dmg.hit[e] + (TUNE.dmg.burst[e] || 0);
