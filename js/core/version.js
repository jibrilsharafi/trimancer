// The version of the game and what changed in each one, newest first. package.json has the same number.
export const CHANGES = [
  {
    version: '1.0.1',
    notes: [
      'Aiming is easier: a spell that would just miss an enemy bends toward them.',
      'The yellow arrow shows where your spell will fly.',
    ],
  },
  {
    version: '1.0.0',
    notes: [
      'Play with the phone on its side, and in full screen.',
      'Play with one hand: drag to walk, tap to cast. Turn it on in Settings.',
      'Everyone sees the same amount of ground, on any screen.',
      'Every ultimate has its own icon, and you can choose your beard.',
      'You can skip the tutorial.',
      'Broken rocks and trees give no XP.',
    ],
  },
];
export const VERSION = CHANGES[0].version;

/** True when version a came after version b. */
export function isNewer(a, b) {
  if (![a, b].every(v => /^\d+\.\d+\.\d+$/.test(v))) return false;
  const [x, y] = [a, b].map(v => v.split('.').map(Number)),
    i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] > y[i];
}
