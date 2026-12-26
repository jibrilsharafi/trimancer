// One against one, the best of three rounds. Before each round both choose a whole mage: shape, power, aftermath
// and ultimate. In each of the four places an element can be used only once in the whole duel.
import { DUEL_MAP } from './constants.js';
import { H, rnd } from './math.js';
import { shCap } from './rules.js';
import { create } from './worldgen.js';

export const DUEL_WINS = 2;
const LEVEL = 13,
  HEALTH = 1500,
  ULT_WAIT = 8, // seconds before the first ultimate
  START = 18, // meters from the center
  UPS = { dmg: 2, rate: 2, range: 1, size: 1, move: 1, hp: 1, style: 1 };

/** used holds the hands each side has already played, such as [['FWEF'], ['EEWW']]. */
export const newSeries = () => ({ round: 1, wins: [0, 0], used: [[], []] });
export const cardsLeft = (used, slot) => [...'FWE'].filter(e => used.every(hand => hand[slot] !== e));
export const legalHand = (hand, used) =>
  typeof hand === 'string' && /^[FWE]{4}$/.test(hand) && [...hand].every((e, slot) => cardsLeft(used, slot).includes(e));
export const randomHand = (used, random = Math.random) =>
  [0, 1, 2, 3]
    .map(slot => {
      const left = cardsLeft(used, slot);
      return left[(random() * left.length) | 0];
    })
    .join('');

/** What comes after a round. When both fall at once nobody scores and the same hands play again. */
export function scoreRound(series, hands, winner) {
  if (winner !== 0 && winner !== 1) return { ...series, again: true };
  const wins = series.wins.map((n, i) => n + (i === winner ? 1 : 0));
  return {
    round: series.round + 1,
    wins,
    used: series.used.map((list, i) => [...list, hands[i]]),
    ...(wins[winner] >= DUEL_WINS ? { winner } : {}),
  };
}

/* The ways to split the nine spell cards that won most among bots. */
const BEST = [
  ['FEW', 'WFF', 'EWE'],
  ['FFW', 'WEE', 'EWF'],
  ['FFE', 'WWW', 'EEF'],
  ['FWE', 'WFF', 'EEW'],
  ['FEW', 'WWE', 'EFF'],
  ['FEE', 'WWW', 'EFF'],
];
const shuffled = (list, random) => {
  const a = [...list];
  for (let i = a.length; i > 1;) {
    const j = (random() * i--) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
/** The three hands a bot will play. The good ones know which cards go together. */
export function dealBot(skill, random = Math.random) {
  const spells = skill > 1 && shuffled(BEST[(random() * BEST.length) | 0], random),
    slots = [0, 1, 2, 3].map(() => shuffled('FWE', random));
  return [0, 1, 2].map(r => (spells ? spells[r] + slots[3][r] : slots.map(s => s[r]).join('')));
}

/** A round: both mages complete, face to face, and the same ground on both sides. */
export function createDuel({ seed, hands, humans = 1, skill = 1, pets = [] }) {
  const w = create({ seed, map: DUEL_MAP, humans: hands.slice(0, humans).map(h => h[0]), skill, pets });
  w.duel = true;
  w.shrines = [];
  w.gems = [];
  w.hearts = [];
  const turn = rnd(w) * 6.283,
    wait = 1 + rnd(w),
    side = rnd(w) < 0.5 ? -1 : 1,
    starts = [0, 1].map(i => ({ x: Math.cos(turn + i * Math.PI) * START, z: Math.sin(turn + i * Math.PI) * START }));
  /** A free place and the one opposite to it. */
  const pair = (r, gap, taken) => {
    for (let k = 0; k < 200; k++) {
      const a = rnd(w) * 6.283,
        d = 4 + Math.sqrt(rnd(w)) * 19,
        p = { x: Math.cos(a) * d, z: Math.sin(a) * d };
      if ([...starts.map(s => ({ ...s, r: 3 })), ...taken].every(o => H(o.x - p.x, o.z - p.z) > o.r + r + gap))
        return [p, { x: -p.x, z: -p.z }];
    }
    return [];
  };
  for (let i = 0; i < 2; i++) {
    const r = 2.1 + rnd(w) * 0.9;
    for (const p of pair(r, 2, w.areas)) w.areas.push({ t: 'bush', ...p, r });
  }
  for (let i = 0; i < 6; i++) {
    const k = rnd(w) < 0.5 ? 0 : 1,
      r = 0.9 + rnd(w) * 0.9;
    for (const p of pair(r, 2.6, [...w.areas, ...w.rocks])) w.rocks.push({ id: w.nid++, ...p, r, k, b: 'M', hp: r * 42 });
  }
  w.mages.forEach((m, i) => {
    Object.assign(m, starts[i], {
      fx: -starts[i].x / START,
      fz: -starts[i].z / START,
      picks: hands[i],
      up: { ...UPS },
      lvl: LEVEL,
      n: LEVEL - 1, // no upgrades to choose
      hp: HEALTH,
      max: HEALTH,
      cd: wait,
      ucd: ULT_WAIT,
    });
    m.sh = shCap(m);
    m.ai.mood = 0.9;
    m.ai.side = side;
  });
  return w;
}
