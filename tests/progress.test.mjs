import test from 'node:test';
import assert from 'node:assert/strict';
import { save } from '../js/core/save.js';
import { customUnlocked, mapUnlocked, progressWin, selectedMap, selectedSkill, skillUnlocked, tapRage } from '../js/core/progress.js';
import { BY_SIZE } from '../js/sim/constants.js';
import { cleanCustom, EMPTY_GRID } from '../js/sim/custom.js';
import { create, step } from '../js/sim/index.js';

test('solo wins advance map and difficulty, including wins saved before the update', () => {
  const [first, second, third] = BY_SIZE;
  assert.equal(selectedMap(), first);
  assert.equal(selectedSkill(), 0);
  assert.equal(mapUnlocked(second), false);
  assert.equal(skillUnlocked(1), false);
  save.runs = [{ pl: 1, mp: first, sk: -1 }, { pl: 2, mp: first, sk: 0 }];
  assert.equal(mapUnlocked(second), false);
  save.runs.push({ pl: 1, mp: first, sk: 0 });
  assert.equal(mapUnlocked(second), true);
  assert.equal(skillUnlocked(1), true);
  progressWin(second, 1);
  save.runs = [];
  assert.equal(mapUnlocked(third), true);
  assert.equal(skillUnlocked(2), true);
  assert.equal(customUnlocked(), false);
  progressWin(third, 3);
  assert.equal(customUnlocked(), true);
  delete save.masterWon;
});

test('Rage unlocks every option on the tenth tap', () => {
  for (let i = 0; i < 9; i++) assert.equal(tapRage(), false);
  assert.equal(customUnlocked(), false);
  assert.equal(tapRage(), true);
  assert.equal(customUnlocked(), true);
  assert.ok(BY_SIZE.every(mapUnlocked));
  assert.equal(skillUnlocked(3), true);
  assert.equal(tapRage(), false);
});

test('a custom blueprint reconstructs the same playable arena for each peer', () => {
  const custom = { name: 'Test arena', grid: 'wbil' + EMPTY_GRID.slice(4), mages: 16 };
  const opts = { seed: 33, custom, skill: 3, humans: ['F', 'W'], focuses: [0, 4] };
  const host = create(opts);
  const guest = create({ ...opts, custom: cleanCustom(custom) });
  assert.deepEqual(host, guest);
  assert.equal(host.mages.length, 16);
  assert.equal(host.mages[1].focus, 4);
  assert.equal(host.walls.length, 3);
  assert.deepEqual(host.areas.map(area => area.t), ['bush', 'ice', 'lava']);
  assert.equal(cleanCustom({ ...custom, grid: 'w'.repeat(49) }), null);
  for (let i = 0; i < 600; i++) step(host, {}, 1 / 30);
  assert.ok(host.t > 0);
  assert.ok(host.mages.every(mage => Number.isFinite(mage.x) && Number.isFinite(mage.z)));
});
