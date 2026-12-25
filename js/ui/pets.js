// The pet choice, in Mage and pet. Every match, alone or online, uses it.
import { PETS } from '../core/content.js';
import { $ } from '../core/dom.js';
import { save, store } from '../core/save.js';
import { cleanPet } from '../sim/pets.js';

/** Everyone has a pet: the owl until you choose another. */
export const myPet = () => cleanPet(save.pet) || 'owl';

export function drawPets() {
  for (const b of $('pets').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.pet === myPet());
  $('pets').querySelector('p').textContent = PETS[myPet()][1];
}

export function initPets() {
  $('pets').innerHTML = `<b>Pet</b><div class="segments" role="group" aria-label="Pet">${Object.entries(PETS)
    .map(([kind, [name]]) => `<button data-pet="${kind}">${name}</button>`)
    .join('')}</div><p role="status"></p>`;
  $('pets').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    save.pet = b.dataset.pet;
    store();
    drawPets();
  });
  drawPets();
}
