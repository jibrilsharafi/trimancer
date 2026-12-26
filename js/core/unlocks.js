// Pets and looks that open with a trophy. Fire, water, earth and one look are there from the start.
import { save } from './save.js';
import { won } from './trophies.js';

/* For each choice, the trophy that opens each value. A value that is not here is always open.
   Robes, hats and beards go by their position in js/core/content.js. A trophy opens two things at most, of different kinds. */
export const OPENS = {
  pet: { owl: 'play1', wisp: 'win1', elf: 'win5', golem: 'hard' },
  robe: {
    1: 'ult1', 2: 'bush', 3: 'kills5', 4: 'maps', 5: 'hearts', 6: 'storm', 7: 'self',
    8: 'gems', 9: 'kills100', 10: 'pets', 11: 'noult', 12: 'peace', 13: 'ult15', 14: 'masters', 15: 'platinum',
  },
  hat: {
    1: 'elements', 2: 'shrines',
    3: 'last', 4: 'walk', 5: 'ambush', 6: 'pads', 7: 'second', 8: 'arena', 9: 'guard', 10: 'friend', 11: 'win100',
  },
  beard: { 1: 'close', 3: 'win25', 4: 'arena', 5: 'kills10', 6: 'kills500', 7: 'master', 8: 'walk' },
  beardColor: { 1: 'manual', 2: 'reactions', 3: 'lose10', 4: 'double', 5: 'spells27', 6: 'guard', 7: 'win100' },
};

/** The id of the trophy that opens this value, or undefined when it is always open. */
export const opener = (kind, value) => OPENS[kind]?.[value];

/** True when you can wear it: always open, won, opened by Rage, or worn since before the trophies. */
export const isOpen = (kind, value) => {
  const trophy = opener(kind, value);
  return !trophy || !!save.rageUnlocked || !!won(trophy) || (save.kept?.[kind] ?? null) === value;
};

/** Everything a trophy opens, as a list of [kind, value]. */
export const prizes = trophy =>
  Object.entries(OPENS).flatMap(([kind, values]) =>
    Object.entries(values)
      .filter(([, id]) => id === trophy)
      .map(([value]) => [kind, kind === 'pet' ? value : Number(value)]),
  );
