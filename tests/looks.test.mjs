import test from 'node:test';
import assert from 'node:assert/strict';
import { BEARD, BEARD_COLORS, BEARDS, HATS, PETS, ROBES } from '../js/core/content.js';
import { save } from '../js/core/save.js';
import { TROPHIES } from '../js/core/trophies.js';
import { OPENS, opener, prizes } from '../js/core/unlocks.js';
import { otherLook, myLook } from '../js/render/gear.js';
import { myPet } from '../js/ui/pets.js';

const SIZE = { robe: ROBES.length, hat: HATS.length, beard: BEARDS.length, beardColor: BEARD_COLORS.length };
const FREE = { robe: [0], hat: [0], beard: [0, BEARD], beardColor: [0] };
const ids = TROPHIES.map(t => t.id);

test('everything but the first look opens with a trophy', () => {
  for (const [kind, size] of Object.entries(SIZE)) {
    for (let v = 0; v < size; v++)
      if (FREE[kind].includes(v)) assert.equal(opener(kind, v), undefined, `${kind} ${v}`);
      else assert.ok(ids.includes(opener(kind, v)), `${kind} ${v}`);
    assert.equal(Object.keys(OPENS[kind]).length, size - FREE[kind].length, kind);
  }
  assert.deepEqual(Object.keys(OPENS.pet).sort(), Object.keys(PETS).sort());
});

test('a trophy opens two things at most, of different kinds', () => {
  for (const id of ids) {
    const kinds = prizes(id).map(([kind]) => kind);
    assert.ok(kinds.length <= 2 && new Set(kinds).size === kinds.length, id);
  }
  assert.deepEqual(prizes('win100'), [['hat', 11], ['beardColor', 7]]);
  assert.deepEqual(prizes('play1'), [['pet', 'owl']]);
  assert.deepEqual(prizes('none'), []);
});

test('saved positions keep their meaning', () => {
  const names = list => list.map(x => (Array.isArray(x) ? x[0] : x));
  assert.deepEqual(names(ROBES).slice(0, 8), ['Ivory', 'Plum', 'Forest', 'Ember', 'Glacier', 'Rose', 'Midnight', 'Coal']);
  assert.deepEqual(HATS.slice(0, 3), ['Classic', 'Tall', 'Wide']);
  assert.deepEqual(names(BEARDS).slice(0, 4), ['None', 'Short', 'Full', 'Long']);
  assert.deepEqual(names(BEARD_COLORS).slice(0, 5), ['White', 'Brown', 'Ginger', 'Gray', 'Black']);
  for (const list of [ROBES, HATS, BEARDS, BEARD_COLORS]) assert.equal(new Set(names(list)).size, list.length);
});

test('what is not open is not worn', () => {
  Object.assign(save, { hat: 8, beard: 3, robe: 99, pet: 'golem', trophies: {} });
  assert.deepEqual(myLook(), { robe: 0, hat: 0, beard: BEARD, beardColor: 0 });
  assert.equal(myPet(), '');
  save.trophies.play1 = 1;
  assert.equal(myPet(), 'owl');
  Object.assign(save.trophies, { hard: 1, arena: 1 });
  assert.equal(myPet(), 'golem');
  assert.equal(myLook().hat, 8);
  save.kept = { beard: 3 };
  assert.equal(myLook().beard, 3);
});

test('every mage has a look that exists, and bots leave the crown to the players', () => {
  const hats = new Set();
  for (let id = 0; id < 100; id++)
    for (const bot of [true, false]) {
      const { hat, beard, beardColor } = otherLook({ id, bot });
      assert.ok(HATS[hat] && BEARDS[beard] && BEARD_COLORS[beardColor], `${id}`);
      if (bot) hats.add(hat);
    }
  assert.equal(hats.size, HATS.length - 1);
});
