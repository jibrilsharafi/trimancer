import test from 'node:test';
import assert from 'node:assert/strict';
import { compare, isClear, matchups, rank } from '../js/lab/stats.js';

const mage = (first, place, by = -1) => ({ first, goal: '', fav: '', picks: first, place, kills: 0, dealt: 0, by });
const match = order => ({ winner: 0, mages: [...order].map((e, i) => mage(e, i + 1)) });

test('the element that places first ranks first', () => {
  const r = rank(Array(20).fill(match('FFWWEE')), 'element');
  assert.deepEqual(r.map(x => x.key), ['F', 'W', 'E']);
  assert.equal(r[0].strength, 40);
  assert.equal(r[0].wins, 20);
  assert.ok(isClear(r[0]) && !isClear(r[1]));
});

test('unfinished spells are left out when bots choose freely', () => {
  assert.equal(rank([match('FWE')], 'spell').length, 0);
});

test('identical runs show no change', () => {
  const a = [match('FWE'), match('WEF')];
  for (const d of Object.values(compare(a, a, 'element'))) assert.deepEqual(d, { change: 0, margin: 0 });
});

test('matchups count kills both ways', () => {
  const m = { winner: 0, mages: [mage('F', 1), mage('W', 2, 0), mage('W', 3, 0), mage('F', 4, 1)] };
  const c = matchups([m]);
  assert.equal(Math.round(c[0][1].share), 67);
  assert.equal(Math.round(c[1][0].share), 33);
  assert.equal(c[0][0], null);
});
