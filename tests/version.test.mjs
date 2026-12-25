import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHANGES, isNewer, VERSION } from '../js/core/version.js';

test('the version is the same everywhere, and every version is newer than the one under it', () => {
  assert.equal(JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).version, VERSION);
  for (let i = 1; i < CHANGES.length; i++) assert.ok(isNewer(CHANGES[i - 1].version, CHANGES[i].version));
  for (const { notes } of CHANGES) assert.ok(notes.length && notes.length <= 6);
});
test('versions compare as numbers', () => {
  assert.equal(isNewer('1.10.0', '1.9.3'), true);
  assert.equal(isNewer('1.0.1', '1.0.0'), true);
  assert.equal(isNewer('1.0.0', '1.0.0'), false);
  assert.equal(isNewer('1.9.9', '2.0.0'), false);
  assert.equal(isNewer('<b>', '1.0.0'), false);
});
