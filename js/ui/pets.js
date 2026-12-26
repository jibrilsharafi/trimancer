// The pet of your mage. Every match, alone or online, uses it. It is chosen in js/ui/wardrobe.js.
import { save } from '../core/save.js';
import { isOpen } from '../core/unlocks.js';
import { cleanPet } from '../sim/pets.js';

/** The pet you chose, or the owl. '' until the first pet opens. */
export const myPet = () => [cleanPet(save.pet), 'owl'].find(pet => pet && isOpen('pet', pet)) ?? '';

