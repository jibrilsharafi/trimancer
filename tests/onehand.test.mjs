import test from 'node:test';
import assert from 'node:assert/strict';
import { foeAhead } from '../js/ui/autocast.js';

const mage = (x, z, more) => ({ x, z, fx: 1, fz: 0, alive: true, hid: false, air: 0, picks: 'F', up: {}, ...more });
const sees = (foe, me = mage(0, 0)) => foeAhead({ mages: [me, foe] }, me);

test('with one hand the spell casts at enemies in front and in reach', () => {
  assert.equal(sees(mage(6, 0)), true);
  assert.equal(sees(mage(6, 3)), true);
});
test('it waits when casting would be a waste', () => {
  assert.equal(sees(mage(-6, 0)), false, 'behind');
  assert.equal(sees(mage(0, 6)), false, 'to the side');
  assert.equal(sees(mage(60, 0)), false, 'too far');
  assert.equal(sees(mage(6, 0, { alive: false })), false, 'dead');
});
test('it does not tell about enemies in a bush, and does not give you away in one', () => {
  assert.equal(sees(mage(6, 0, { hid: true })), false);
  assert.equal(sees(mage(3, 0, { hid: true })), true);
  assert.equal(sees(mage(6, 0), mage(0, 0, { hid: true })), false);
});
