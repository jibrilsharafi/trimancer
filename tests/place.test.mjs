import test from 'node:test';
import assert from 'node:assert/strict';
import { crowd, humansIn, ORDINAL, ordinal } from '../js/core/place.js';
import { create } from '../js/sim/index.js';

test('places are written the English way', () => {
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 100].map(ordinal), '1st 2nd 3rd 4th 11th 12th 13th 21st 22nd 23rd 100th'.split(' '));
});

test('every language writes places its own way', () => {
  const first = Object.fromEntries(Object.entries(ORDINAL).map(([l, write]) => [l, [1, 2].map(write).join(' ')]));
  assert.deepEqual(first, { en: '1st 2nd', it: '1º 2º', fr: '1er 2e', de: '1. 2.', es: '1.º 2.º' });
});

test('a solo match counts the bots, an online one the people too', () => {
  assert.equal(crowd(12, humansIn(create({ seed: 1, map: 3, player: 'F' }))), '11 bots');
  assert.equal(crowd(12, humansIn(create({ seed: 1, map: 3, humans: ['F', 'W'] }))), '10 bots, 2 humans');
});
