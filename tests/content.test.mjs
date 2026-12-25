import test from 'node:test';
import assert from 'node:assert/strict';
import { PETS } from '../js/core/content.js';
import { PET } from '../js/sim/index.js';

test('the pet texts tell the numbers of the rules', () => {
  const { elf, wisp, golem } = PET;
  assert.match(PETS.elf[1], new RegExp(`^${elf.dmg} damage every ${elf.every} s .* within ${elf.reach} m`));
  assert.match(PETS.wisp[1], new RegExp(`^Heals ${wisp.heal} health every ${wisp.every} s .* after ${wisp.calm} s`));
  assert.match(PETS.golem[1], new RegExp(`74° .* recharges for ${golem.every} s`));
});
