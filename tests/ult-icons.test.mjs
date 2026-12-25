import test from 'node:test';
import assert from 'node:assert/strict';
import { ULT_ICONS } from '../js/core/ult-icons.js';
import { ULT } from '../js/sim/index.js';

test('every ultimate has a picture of its own', () => {
  assert.deepEqual(Object.keys(ULT_ICONS).sort(), Object.keys(ULT).sort());
  assert.equal(new Set(Object.values(ULT_ICONS)).size, 15);
  assert.doesNotMatch(Object.values(ULT_ICONS).join(''), /NaN|undefined/);
});
