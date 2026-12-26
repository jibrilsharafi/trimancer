import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { save } from '../js/core/save.js';
import {
  beaten,
  customUnlocked,
  importWins,
  mapUnlocked,
  recordWin,
  selectedMap,
  selectedSkill,
  skillLimit,
  skillUnlocked,
  tapRage,
} from '../js/core/progress.js';
import { BY_SIZE } from '../js/sim/constants.js';

const [first, second, third, , last] = BY_SIZE;

beforeEach(() => {
  for (const k of Object.keys(save)) delete save[k];
  Object.assign(save, { seen: [], wins: 0, runs: [], skill: 0, beaten: {} });
});

test('a new player starts on Easy, on the first map only', () => {
  assert.equal(selectedMap(), first);
  assert.equal(selectedSkill(), 0);
  assert.deepEqual(BY_SIZE.filter(mapUnlocked), [first]);
  assert.equal(skillUnlocked(first, 0), true);
  assert.equal(skillUnlocked(first, 1), false);
  assert.equal(customUnlocked(), false);
});

test('each difficulty opens by beating the one before it, on that map', () => {
  assert.deepEqual(recordWin(first, 0), { skill: 1, map: second, custom: false });
  assert.equal(skillLimit(first), 1);
  assert.equal(skillLimit(second), 0, 'the next map starts again from Easy');
  assert.equal(skillUnlocked(second, 1), false);
  assert.equal(skillUnlocked(third, 0), false, 'a locked map has nothing open');
  assert.deepEqual(recordWin(first, 1), { skill: 2, map: null, custom: false });
  assert.deepEqual(recordWin(first, 2), { skill: 3, map: null, custom: false });
  assert.deepEqual(recordWin(first, 3), { skill: null, map: null, custom: true });
  assert.equal(customUnlocked(), true);
  assert.equal(skillLimit(second), 0);
  assert.equal(mapUnlocked(third), false);
});

test('winning again on an easier difficulty takes nothing away and opens nothing', () => {
  recordWin(first, 0);
  recordWin(first, 1);
  assert.deepEqual(recordWin(first, 0), { skill: null, map: null, custom: false });
  assert.equal(beaten(first), 1);
});

test('beating the last map opens no other map', () => {
  assert.equal(recordWin(last, 0).map, null);
});

test('a chosen difficulty that is locked on this map falls to the hardest one open', () => {
  recordWin(first, 0);
  recordWin(first, 1);
  save.skill = 2;
  assert.equal(selectedSkill(), 2);
  save.map = second;
  assert.equal(selectedSkill(), 0);
  save.map = third; // locked
  assert.equal(selectedMap(), first);
});

test('wins from old saves count once, but not online, custom or lost matches', () => {
  delete save.beaten;
  save.runs = [
    { pl: 1, mp: first, sk: 1 },
    { pl: 1, mp: second, sk: -1 },
    { pl: 1, mp: second, sk: 0, custom: 'Mine' },
    { pl: 2, mp: second, sk: 0 },
  ];
  importWins();
  assert.deepEqual(save.beaten, { [first]: 1 });
  save.runs = [];
  importWins();
  assert.equal(skillLimit(first), 2);
  assert.equal(mapUnlocked(second), true);
  assert.equal(mapUnlocked(third), false);
});

test('maps opened by an older version stay open', () => {
  save.mapUnlock = 2;
  assert.equal(mapUnlocked(third), true);
  assert.equal(skillLimit(third), 0);
});

test('ten quick taps on Rage open everything, slow ones never do', () => {
  for (let i = 0; i < 20; i++) assert.equal(tapRage(i * 5000), false);
  for (let i = 0; i < 9; i++) assert.equal(tapRage(200000 + i * 200), false);
  assert.equal(customUnlocked(), false);
  const before = BY_SIZE.map(mapUnlocked);
  assert.equal(tapRage(201800), true);
  assert.ok(BY_SIZE.every(map => skillUnlocked(map, 3)));
  assert.equal(customUnlocked(), true);
  for (let i = 1; i < 10; i++) assert.equal(tapRage(201800 + i * 200), false);
  assert.equal(tapRage(203800), true); // ten more go back to what was won
  assert.equal(customUnlocked(), false);
  assert.deepEqual(BY_SIZE.map(mapUnlocked), before);
});
