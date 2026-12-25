import test from 'node:test';
import assert from 'node:assert/strict';
import { crowd, humansIn, ordinal } from '../js/core/place.js';
import { create } from '../js/sim/index.js';

test('places are written the English way', () => {
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 100].map(ordinal), '1st 2nd 3rd 4th 11th 12th 13th 21st 22nd 23rd 100th'.split(' '));
});

test('a solo match counts the bots, an online one the people too', () => {
  assert.equal(crowd(12, humansIn(create({ seed: 1, map: 3, player: 'F' }))), '11 bots');
  assert.equal(crowd(12, humansIn(create({ seed: 1, map: 3, humans: ['F', 'W'] }))), '10 bots, 2 humans');
});
