// What the host accepts from a guest. Anyone can write a program that sends other things, so every value is checked
// before the host uses it or passes it on.
import { cleanCountry } from '../core/country.js';
import { cleanPet } from '../sim/pets.js';
import { cleanName } from './codec.js';

const text = v => (typeof v === 'string' ? v.slice(0, 80) : ''),
  whole = (v, low, high) => (Number.isInteger(v) ? Math.min(high, Math.max(low, v)) : low);

export const cleanElement = v => (['F', 'W', 'E'].includes(v) ? v : 'F');

/** [game, number, x, z, cast, ultimate, choice number, choice, last event, keys, watched mage, emoji], see sync.js. */
export const cleanInput = v =>
  Array.isArray(v)
    ? [
        whole(v[0], 0, 1e9),
        whole(v[1], 0, 7999),
        whole(v[2], -100, 100),
        whole(v[3], -100, 100),
        v[4] ? 1 : 0,
        v[5] ? 1 : 0,
        whole(v[6], -1, 999),
        whole(v[7], 0, 9),
        whole(v[8], 0, 7999),
        v[9] ? 1 : 0,
        whole(v[10], -1, 999),
        whole(v[11], 0, 9999),
      ]
    : null;

const FROM_GUEST = {
  nm: v => cleanName(text(v)),
  el: cleanElement,
  cc: v => cleanCountry(text(v)),
  pet: cleanPet,
  i: cleanInput,
};

/** Keeps only the values that a guest may set, each one in its own limits. */
export const fromGuest = d =>
  Object.fromEntries(Object.entries(FROM_GUEST).flatMap(([k, clean]) => (Object.hasOwn(d || {}, k) ? [[k, clean(d[k])]] : [])));
