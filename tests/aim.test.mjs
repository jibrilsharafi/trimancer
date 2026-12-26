import test from 'node:test';
import assert from 'node:assert/strict';
import { aim, create, step } from '../js/sim/index.js';

/** The player looks toward +x on bare ground. The enemy stands 8 metres away, this many degrees to the side. */
function duel(degrees, foe = {}) {
  const w = create({ seed: 4, map: 3, humans: ['F', 'F'] }),
    a = (degrees * Math.PI) / 180;
  w.mages.length = 2;
  for (const k of ['rocks', 'areas', 'walls', 'pads', 'gems', 'hearts', 'shrines']) w[k] = [];
  Object.assign(w.mages[0], { x: 0, z: 0, fx: 1, fz: 0, cd: 0 });
  Object.assign(w.mages[1], { x: 8 * Math.cos(a), z: 8 * Math.sin(a), cd: 99, ...foe });
  return w;
}
const angle = (w, device) => {
  const [x, z] = aim(w, w.mages[0], device);
  return Math.round((Math.atan2(z, x) * 1800) / Math.PI) / 10;
};

test('a spell bends toward an enemy almost in front, more with keys than with touch', () => {
  assert.equal(angle(duel(12), 'keys'), 12);
  assert.equal(angle(duel(-12), 'keys'), -12);
  assert.equal(angle(duel(12), 'touch'), 0);
  assert.equal(angle(duel(5), 'touch'), 5);
  assert.equal(angle(duel(20), 'keys'), 0);
  assert.equal(angle(duel(5)), 0, 'bots get no help');
});

test('no help toward enemies that are hidden, too far or behind a rock', () => {
  assert.equal(angle(duel(10, { hid: true }), 'keys'), 0);
  assert.equal(angle(duel(10, { x: 30, z: 5 }), 'keys'), 0);
  const w = duel(10);
  w.rocks = [{ x: 4, z: 0.7, r: 1 }];
  assert.equal(angle(w, 'keys'), 0);
});

test('aiming ahead of an enemy that walks is left alone', () => {
  assert.equal(angle(duel(-10, { vx: 0, vz: 4.7 }), 'keys'), 0);
  assert.equal(angle(duel(10, { vx: 0, vz: 4.7 }), 'keys'), 10);
});

test('the shot flies where the help points, and the mage keeps looking ahead', () => {
  const w = duel(12);
  step(w, { 0: { x: 1, z: 0, fire: true, device: 'keys' } }, 1 / 60);
  const [p] = w.shots;
  assert.ok(Math.abs((Math.atan2(p.vz, p.vx) * 180) / Math.PI - 12) < 0.5);
  assert.equal(w.mages[0].fz, 0);
});
