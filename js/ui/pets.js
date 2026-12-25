// The pet choice, shared by the account, the screen before a match and the lobby.
import { PETS } from '../core/content.js';
import { save, store } from '../core/save.js';
import { net } from '../core/state.js';
import { cleanPet } from '../sim/pets.js';

/** Everyone has a pet: the owl until you choose another. */
export const myPet = () => cleanPet(save.pet) || 'owl';

export function drawPets() {
  for (const box of document.querySelectorAll('.pets')) {
    for (const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.pet === myPet());
    box.querySelector('p').textContent = PETS[myPet()][1];
  }
}

export function initPets() {
  for (const box of document.querySelectorAll('.pets')) {
    box.innerHTML = `<b>Your pet, with you in every match</b><div class="segments" role="group" aria-label="Pet">${Object.entries(PETS)
      .map(([kind, [name]]) => `<button data-pet="${kind}">${name}</button>`)
      .join('')}</div><p role="status"></p>`;
    box.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      save.pet = b.dataset.pet;
      store();
      drawPets();
      if (net) net.rm.presence({ pet: myPet() });
    });
  }
  drawPets();
}
