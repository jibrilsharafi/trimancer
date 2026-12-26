import test from 'node:test';
import assert from 'node:assert/strict';
import * as SIM from '../js/sim/index.js';

const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
/** Two bots fight one round. */
function fight(seed, hands, skill = 3) {
  const w = SIM.createDuel({ seed, hands, humans: 0, skill });
  while (!w.over && w.t < 300) {
    SIM.step(w, {}, 1 / 60);
    w.ev.length = 0;
  }
  return w;
}

test('each card can be used once, so the third hand is forced', () => {
  const used = ['FWEF', 'WEFF'.replace(/F$/, 'W')];
  assert.deepEqual([0, 1, 2, 3].map(slot => SIM.cardsLeft(used, slot).join('')), ['E', 'F', 'W', 'E']);
  assert.equal(SIM.randomHand(used), 'EFWE');
  assert.equal(SIM.legalHand('EFWE', used), true);
  for (const bad of ['FFWE', 'EFW', 'EFWEE', 'efwe', null, ['E', 'F', 'W', 'E'], { length: 4 }]) assert.equal(SIM.legalHand(bad, used), false);
});

test('two rounds win the duel, and falling together plays the same hands again', () => {
  const hands = ['FFFF', 'WWWW'];
  let s = SIM.newSeries();
  const tie = SIM.scoreRound(s, hands, -1);
  assert.deepEqual([tie.round, tie.wins, tie.used, tie.again], [1, [0, 0], [[], []], true]);
  s = SIM.scoreRound(tie, hands, 1);
  assert.deepEqual(s, { round: 2, wins: [0, 1], used: [['FFFF'], ['WWWW']] });
  s = SIM.scoreRound(s, ['WWWW', 'FFFF'], 1);
  assert.equal(s.winner, 1);
});

test('bots always have three legal hands', () => {
  for (let i = 1; i < 200; i++) {
    const hands = SIM.dealBot(i % 4, seeded(i));
    hands.forEach((h, r) => assert.ok(SIM.legalHand(h, hands.slice(0, r)), hands.join()));
  }
});

test('both sides start equal, on the same ground, with nothing to pick up', () => {
  for (let seed = 1; seed < 30; seed++) {
    const w = SIM.createDuel({ seed, hands: ['FWEF', 'EEWW'], humans: 2, pets: ['golem', 'elf'] }),
      [a, b] = w.mages;
    assert.equal(w.mages.length, 2);
    assert.ok(Math.abs(a.x + b.x) < 1e-9 && Math.abs(a.z + b.z) < 1e-9);
    for (const k of ['hp', 'max', 'lvl', 'cd', 'ucd']) assert.equal(a[k], b[k]);
    for (const list of [w.rocks, w.areas])
      for (const o of list) assert.ok(list.some(q => Math.abs(q.x + o.x) < 1e-9 && Math.abs(q.z + o.z) < 1e-9 && q.r === o.r));
    assert.equal(w.rocks.length, 12);
    for (let i = 0; i < 600; i++) SIM.step(w, {}, 1 / 60);
    assert.equal(w.gems.length + w.hearts.length + w.shrines.length, 0);
    assert.ok(!w.ev.some(e => ['arrow', 'mend', 'guard', 'lvl', 'xp'].includes(e.t)));
  }
});

test('every round ends, also when nobody fights', () => {
  const w = SIM.createDuel({ seed: 5, hands: ['FFFF', 'WWWW'], humans: 2 });
  while (!w.over && w.t < 200) SIM.step(w, {}, 1 / 60);
  assert.ok(w.over && w.t < 150, `${w.t}`);
  assert.ok([-1, 0, 1].includes(w.winner));
});

test('a round is short, and neither side of the ring wins more', () => {
  let first = 0;
  const times = [],
    N = 160;
  for (let s = 1; s <= N; s++) {
    const hands = [SIM.dealBot(0, seeded(s))[0], SIM.dealBot(0, seeded(s + 999))[0]],
      w = fight(s, hands);
    first += w.winner === 0;
    times.push(w.t);
  }
  times.sort((a, b) => a - b);
  assert.ok(first > N * 0.35 && first < N * 0.65, `${first} of ${N}`);
  assert.ok(times[N / 2] > 10 && times[N / 2] < 35, `median ${times[N / 2]}`);
});

test('the ring of the duels is not one of the maps to choose', () => {
  assert.ok(!SIM.BY_SIZE.includes(SIM.DUEL_MAP));
  assert.equal(SIM.BY_SIZE.length, SIM.ARENA.length - 1);
});
