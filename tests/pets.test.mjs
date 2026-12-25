import test from 'node:test';
import assert from 'node:assert/strict';
import { PET } from '../js/sim/pets.js';
import { create, nearestFoe, step } from '../js/sim/index.js';

/** Two mages on bare ground, 6 metres apart: the player looks toward +x, where the other one stands. */
function duel(pet, foe = 'F') {
  const w = create({ seed: 4, map: 3, humans: ['F', foe], pets: [pet] });
  w.mages.length = 2;
  for (const k of ['rocks', 'areas', 'walls', 'pads', 'gems', 'hearts', 'shrines']) w[k] = [];
  const [me, other] = w.mages;
  Object.assign(me, { x: 0, z: 0, fx: 1, fz: 0, cd: 99 });
  Object.assign(other, { x: 6, z: 0, fx: -1, fz: 0, cd: 99 });
  return { w, me, other };
}
const run = (w, seconds, inputs = {}) => {
  const seen = [];
  for (let i = 0; i < seconds * 60; i++) {
    w.gems = [];
    w.hearts = [];
    step(w, inputs, 1 / 60);
    seen.push(...w.ev.splice(0));
  }
  return seen;
};

test('every bot has a pet, and a player only a real one', () => {
  const w = create({ seed: 1, map: 3, humans: ['F', 'W'], pets: ['elf', 'dragon'] });
  assert.deepEqual(w.mages.slice(0, 2).map(m => m.pet), ['elf', undefined]);
  assert.deepEqual(new Set(w.mages.slice(2).map(m => m.pet)), new Set(['owl', 'elf', 'wisp', 'golem']));
  const dummies = create({ seed: 1, player: 'F', practice: true }).mages.slice(1);
  assert.ok(dummies.every(m => !m.pet));
});

test('the elf shoots at enemies in reach and in sight', () => {
  const { w, me, other } = duel('elf');
  const shots = run(w, 5).filter(e => e.t === 'arrow').length;
  assert.equal(shots, Math.floor(5 / PET.elf.every) + 1);
  assert.equal(other.hp, 300 - shots * PET.elf.dmg);
  assert.equal(me.dealt, shots * PET.elf.dmg);
  other.x = PET.elf.reach + 2;
  assert.equal(run(w, 3).filter(e => e.t === 'arrow').length, 0);
  other.x = 6;
  w.rocks = [{ id: 900, x: 3, z: 0, r: 1, k: 1, b: 'M', hp: 50 }];
  assert.equal(run(w, 3).filter(e => e.t === 'arrow').length, 0, 'not through a rock');
});

test('the wisp heals only after a quiet moment', () => {
  const { w, me } = duel('wisp');
  me.hp = 200;
  me.last = 0;
  run(w, PET.wisp.calm - 0.1);
  assert.equal(me.hp, 200);
  run(w, PET.wisp.every * 3);
  assert.equal(me.hp, 200 + PET.wisp.heal * 3);
});

for (const element of 'FWE')
  test(`the golem blocks one ${element} spell from the front, then rests`, () => {
    const { w, me, other } = duel('golem', element);
    const shoot = () => {
      Object.assign(other, { cd: 0, rec: 0 });
      return run(w, 1.5, { 1: { x: 0, z: 0, fire: true } }).filter(e => e.t === 'guard').length;
    };
    assert.equal(shoot(), 1);
    assert.equal(me.hp, 300);
    assert.equal(shoot(), 0);
    assert.ok(me.hp < 300);
  });

test('the golem does not cover the back', () => {
  const { w, me, other } = duel('golem');
  me.fx = -1;
  other.cd = 0;
  assert.equal(run(w, 1.5, { 1: { x: 0, z: 0, fire: true } }).filter(e => e.t === 'guard').length, 0);
  assert.ok(me.hp < 300);
});

test('the owl does not see mages hidden in a bush', () => {
  const { w, me, other } = duel('owl');
  assert.equal(nearestFoe(w, me), other);
  other.hid = true;
  assert.equal(nearestFoe(w, me), null);
});
