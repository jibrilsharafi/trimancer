import test from 'node:test';
import assert from 'node:assert/strict';
import { TROPHY_ICONS, trophyIcon } from '../js/core/trophy-icons.js';
import { TROPHIES } from '../js/core/trophies.js';

test('every trophy has a picture of its own', () => {
  assert.deepEqual(Object.keys(TROPHY_ICONS).sort(), TROPHIES.map(t => t.id).sort());
  assert.equal(new Set(Object.values(TROPHY_ICONS)).size, TROPHIES.length);
  assert.doesNotMatch(TROPHIES.map(t => trophyIcon(t.id)).join(''), /NaN|undefined/);
});
