import test from 'node:test';
import assert from 'node:assert/strict';
import { breakRocks } from '../js/sim/combat.js';
import { create } from '../js/sim/index.js';

test('breaking rocks and trees gives no crystals', () => {
  const w = create({ seed: 1, map: 3, player: 'F' });
  w.gems = [];
  w.rocks = [0, 1].map(k => ({ id: 900 + k, x: k * 3, z: 0, r: 1.5, k, b: 'M', hp: 10 }));
  breakRocks(w, 0, 0, 5, 50, 0);
  assert.equal(w.rocks.length, 0);
  assert.equal(w.ev.filter(e => e.t === 'break').length, 2);
  assert.equal(w.gems.length, 0);
});
