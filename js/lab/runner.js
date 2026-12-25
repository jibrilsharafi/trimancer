// Plays one bots-only match as fast as possible and returns a small result.
import * as SIM from '../sim/index.js';

const STEP = 1 / 60,
  LIMIT = 480; // seconds; the storm closes long before
const UPS = Object.keys(SIM.TUNE.up);
const FULL = [...'FWE'].flatMap(a =>
  [...'FWE'].flatMap(b => [...'FWE'].flatMap(c => [...'FWE'].map(d => a + b + c + d))),
);

// Own random numbers, so giving out builds never changes the match's own dice
const random = seed => () => {
  seed = (seed + 0x9e3779b9) | 0;
  let t = Math.imul(seed ^ (seed >>> 16), 0x21f0aaad);
  t = Math.imul(t ^ (t >>> 15), 0x735a2d97);
  return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
};
const shuffled = (list, rnd) => {
  const a = [...list];
  for (let i = a.length; i > 1;) {
    const j = Math.floor(rnd() * i--);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * job: { seed, map, skill, start, tuning }
 * start: "game" leaves every choice to the bots. 1, 3 or 4 gives each bot a random build
 * to go for and that many of its elements from the first second.
 */
export function runMatch({ seed, map = 0, skill = 3, start = 1, tuning = {} }) {
  SIM.applyTuning(tuning);
  const w = SIM.create({ seed, map, skill });
  if (start !== 'game') {
    const rnd = random(seed),
      builds = shuffled(FULL, rnd);
    w.mages.forEach((m, i) => {
      const picks = builds[i % builds.length];
      m.ai.build = { picks, up: UPS[Math.floor(rnd() * UPS.length)] };
      m.picks = picks.slice(0, start);
    });
  }
  const killer = w.mages.map(() => -1);
  while (!w.over && w.t < LIMIT) {
    SIM.step(w, {}, STEP);
    for (const e of w.ev) if (e.t === 'die') killer[e.id] = e.by;
    w.ev.length = 0;
  }
  const alive = w.mages.filter(m => m.alive).length;
  return {
    seed,
    map,
    time: Math.round(w.t),
    winner: w.over && alive ? w.mages.find(m => m.alive).id : -1,
    mages: w.mages.map(m => ({
      name: m.name,
      goal: m.ai.build ? m.ai.build.picks : '', // the build it was given
      fav: m.ai.build ? m.ai.build.up : '',
      first: m.picks[0],
      picks: m.picks, // the build it really had
      place: m.place || (1 + alive) / 2,
      kills: m.kills,
      dealt: Math.round(m.dealt),
      lvl: m.lvl,
      by: killer[m.id], // id of the killer, -1 for the storm
    })),
  };
}
