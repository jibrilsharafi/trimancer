import test from 'node:test';
import assert from 'node:assert/strict';
import { country, flag } from '../js/core/country.js';
import { label } from '../js/core/label.js';

test('bots get a robot, people their flag, targets nothing', () => {
  assert.equal(label({ name: 'Tess', bot: true }), '\u{1F916} Tess');
  assert.equal(label({ name: 'Ada', human: true, country: 'IT' }), '\u{1F1EE}\u{1F1F9} Ada');
  assert.equal(
    label({ name: 'Ada', human: true, country: 'IT', bot: true }),
    '\u{1F1EE}\u{1F1F9} Ada',
    'left the game',
  );
  assert.equal(label({ name: 'Ada', human: true }), 'Ada');
  assert.equal(label({ name: 'Target', bot: true, dummy: true }), 'Target');
});

test('a wrong country gives no flag', () => {
  for (const c of [undefined, null, 'it', 'ITA', '<b', 7]) assert.equal(flag(c), '');
});

test('the country is two letters or nothing', () => assert.match(country(), /^([A-Z]{2})?$/));
