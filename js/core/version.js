// The version of the game and what changed in each one, newest first. package.json has the same number.
// A note is [icon, title, what it means for you], or one sentence for small things.
// From 1.1.0 on they are translated, the older ones stay in English.
import { t } from './lang.js';

export const CHANGES = [
  {
    version: '1.2.0',
    title: t('This duel is for two.'),
    notes: [
      ['swords', t('Duel'), t('One on one, best of three. Every card works once, so do not spend the best ones first.')],
      ['friends', t('Find an opponent'), t('A friend, a stranger or a bot. Losing to the bot stays between you and the bot.')],
      ['pages', t('Five languages'), t('English, Italian, French, German and Spanish. Change it in Settings.')],
      ['snd', t('Two tunes'), t('A calm one for the menus, one with teeth for the match.')],
      ['lock', t('Nobody cuts your match short'), t('The host starts again only when everyone has finished.')],
      ['guard', t('Safer online play'), t('A broken message can no longer freeze a game, and nobody can take your place.')],
    ],
  },
  {
    version: '1.1.0',
    title: t('Bring your friends. Or strangers.'),
    notes: [
      ['friends', t('Play with anyone'), t('Open a public game or join one, up to 16 people. Say hi with an emoji.')],
      ['cup', t('40 trophies'), t('For winning, for losing, and for blowing yourself up.')],
      ['mage', t('A new wardrobe'), t('Trophies open pets, robes, beards and hats. One hat is a traffic cone.')],
      ['snd', t('Our own music'), t('It heats up when the match does.')],
      ['guard', t('Your shield, in numbers'), t('It is the gold part of your health bar.')],
      ['eye', t('A sharper picture'), t('Clean edges on every screen, and a guide with less to read and more to try.')],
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
