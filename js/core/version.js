// The version of the game and what changed in each one, newest first. package.json has the same number.
// A note is [icon, title, what it means for you], or one sentence for small things.
export const CHANGES = [
  {
    version: '1.1.0',
    title: 'Bring your friends. Or strangers.',
    notes: [
      ['friends', 'Play with anyone', 'Open a public game or join one, up to 16 people. Say hi with an emoji.'],
      ['cup', '40 trophies', 'For winning, for losing, and for blowing yourself up.'],
      ['mage', 'A new wardrobe', 'Trophies open pets, robes, beards and hats. One hat is a traffic cone.'],
      ['snd', 'Our own music', 'It heats up when the match does.'],
      ['guard', 'Your shield, in numbers', 'It is the gold part of your health bar.'],
      ['eye', 'A sharper picture', 'Clean edges on every screen, and a guide with less to read and more to try.'],
    ],
  },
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
