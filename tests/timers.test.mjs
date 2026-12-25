import test from 'node:test';
import assert from 'node:assert/strict';
import { timers } from '../js/render/timers.js';
import { create, step } from '../js/sim/index.js';

const mage = (picks, pet, more = {}) => {
  const m = create({ seed: 1, map: 3, humans: ['F'], pets: [pet] }).mages[0];
  return Object.assign(m, { picks, last: 9 }, more);
};
const by = (m, icon) => timers(m).find(t => t.icon === icon);

test('a pet shows how long until it acts', () => {
  assert.deepEqual(timers(mage('W', 'owl')), []);
  assert.equal(by(mage('W', 'golem'), 'guard').on, true);
  const golem = by(mage('W', 'golem', { wait: 3 }), 'guard');
  assert.deepEqual([golem.on, golem.left, golem.share], [false, 3, 0.75]);
  assert.equal(by(mage('W', 'wisp', { wait: 0, last: 0 }), 'hp').on, false, 'a hit makes the wisp wait');
});

test('fury counts down to the moment the last stack is gone', () => {
  const w = create({ seed: 1, map: 3, humans: ['F', 'W'] }),
    m = w.mages[0];
  w.mages.length = 2;
  Object.assign(m, { heat: 2, heatT: 4 });
  const { left } = by(m, 'F');
  let t = 0;
  while (m.heat > 0 && t < 20) {
    step(w, {}, 1 / 60);
    t += 1 / 60;
  }
  assert.ok(Math.abs(t - left) < 0.1, `${t} is not close to ${left}`);
  assert.equal(by(m, 'F'), undefined);
});

test('a shield shows the wait after a hit, then how full it is', () => {
  const hit = by(mage('E', 'owl', { last: 1, sh: 0 }), 'E');
  assert.deepEqual([hit.on, hit.left], [false, 2]);
  assert.equal(by(mage('E', 'owl', { last: 1, sh: 16 }), 'E').on, true, 'a full shield has nothing to wait for');
  assert.equal(by(mage('E', 'owl', { last: 4, sh: 8 }), 'E').share, 0.5);
});

test('the rescues of three equal elements show their cooldown', () => {
  assert.equal(by(mage('WWW', 'owl', { mcd: 7 }), 'W').share, 0.5);
  assert.equal(by(mage('EEE', 'owl', { shcd: 4 }), 'dmg').left, 4);
});
