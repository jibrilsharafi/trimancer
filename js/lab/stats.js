// Turns match results into rankings. Pure functions, no DOM.
import { recipe } from '../sim/index.js';

const Z = 2.58; // 99% intervals: with 27 spells on screen, 95% would flag one or two by luck

// What each ranking groups mages by. Returning '' leaves a mage out.
// Mages with an assigned build count for it even if they died before completing it,
// otherwise long builds would look strong only because survivors own them.
export const GROUPS = {
  element: m => m.first,
  spell: m => (m.goal || m.picks).slice(0, 3).padEnd(3).replace(/.* .*/, ''),
  ultimate: m => ((m.goal || m.picks).length > 3 ? recipe(m.goal || m.picks) : ''),
  upgrade: m => m.fav,
};

/** Share of rivals outlived, 0 to 100. */
export const score = (m, n) => (100 * (n - m.place)) / (n - 1);

function tally(matches, keyOf) {
  const keys = new Map(),
    all = { n: 0, sum: 0 };
  matches.forEach((match, i) => {
    match.mages.forEach((m, id) => {
      const key = keyOf(m);
      if (!key) return;
      if (!keys.has(key))
        keys.set(key, { key, n: 0, sum: 0, wins: 0, top: 0, kills: 0, dealt: 0, per: matches.map(() => [0, 0]) });
      const g = keys.get(key),
        s = score(m, match.mages.length);
      g.n++;
      g.sum += s;
      g.per[i][0]++;
      g.per[i][1] += s;
      all.n++;
      all.sum += s;
      g.wins += match.winner === id;
      g.top += m.place <= Math.max(1, Math.floor(match.mages.length * 0.15));
      g.kills += m.kills;
      g.dealt += m.dealt;
    });
  });
  return { keys, average: all.n ? all.sum / all.n : 50 };
}
// How far each match pulls the group's mean. Mages of one match are not independent, matches are.
const pulls = g => g.per.map(([n, sum]) => (sum - (g.sum / g.n) * n) / g.n);
const margin = list => {
  const n = list.length;
  return n > 1 ? Z * Math.sqrt((n / (n - 1)) * list.reduce((a, v) => a + v * v, 0)) : Infinity;
};

/** Ranking by strength: points above or below the average mage, with a margin of error. */
export function rank(matches, group) {
  const { keys, average } = tally(matches, GROUPS[group]);
  return [...keys.values()]
    .map(g => ({
      key: g.key,
      n: g.n,
      strength: g.sum / g.n - average,
      margin: margin(pulls(g)),
      wins: g.wins,
      winRate: (100 * g.wins) / g.n,
      top: (100 * g.top) / g.n,
      kills: g.kills / g.n,
      dealt: g.dealt / g.n,
    }))
    .sort((a, b) => b.strength - a.strength);
}

/** Change in strength between two runs of the same seeds, by key. */
export function compare(before, after, group) {
  const a = tally(before, GROUPS[group]),
    b = tally(after, GROUPS[group]),
    out = {};
  for (const [key, y] of b.keys) {
    const x = a.keys.get(key);
    if (!x) continue;
    const px = pulls(x),
      py = pulls(y);
    out[key] = {
      change: y.sum / y.n - b.average - (x.sum / x.n - a.average),
      margin: margin(py.map((v, i) => v - px[i])),
    };
  }
  return out;
}

/** Of all kills between two elements, the share won by the row's element. */
export function matchups(matches) {
  const kills = { F: { F: 0, W: 0, E: 0 }, W: { F: 0, W: 0, E: 0 }, E: { F: 0, W: 0, E: 0 } };
  for (const { mages } of matches)
    mages.forEach((m, id) => {
      if (m.by >= 0 && m.by !== id) kills[mages[m.by].first][m.first]++;
    });
  return [...'FWE'].map(a =>
    [...'FWE'].map(b => {
      const won = kills[a][b],
        total = won + kills[b][a];
      return a === b || !total ? null : { share: (100 * won) / total, won, total };
    }),
  );
}

export const isClear = r => Math.abs(r.strength ?? r.change) > r.margin;
