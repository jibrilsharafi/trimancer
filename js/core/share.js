// The message a player sends to friends after a match.
import * as SIM from '../sim/index.js';
import { MAPS, SKILL } from './content.js';
import { crowd, humansIn, ordinal } from './place.js';

const GAME = 'https://jibrilsharafi.github.io/wizard-rage/'; // friends need the public page, wherever this one is open
const SIGN = { F: '🔥', W: '💧', E: '⛰️' };
const time = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/** Tells how the match of mage p went, after T seconds in it. */
export function shareText(w, p, T, online) {
  const where = `${w.custom ? w.custom.name : MAPS[w.map]}, ${online ? 'online' : SKILL[w.skill]}`,
    rivals = w.mages.length - 1,
    spell = SIM.NAMES[p.picks.slice(0, 3)],
    ultimate = p.picks.length > 3 && SIM.ULT[SIM.recipe(p.picks)];
  return [
    p.place === 1
      ? `🏆 I beat ${rivals} mages in Wizard Rage! (${where})`
      : `🧙 I placed ${ordinal(p.place)} in Wizard Rage (${where}, ${crowd(w.mages.length, humansIn(w))})`,
    `⚔️ ${p.kills} ${p.kills === 1 ? 'kill' : 'kills'}, ${Math.round(p.dealt)} damage, ${time(T)} survived`,
    `${[...p.picks].map(e => SIGN[e]).join('')} ${[spell, `level ${p.lvl}`, ultimate && `ultimate ${ultimate}`].filter(Boolean).join(', ')}`,
    '',
    `Can you do better? ${GAME}`,
  ].join('\n');
}

/** Opens the share menu of the device, or copies the text or link where there is none. True when it was copied. */
export async function share(data) {
  if (navigator.share) {
    try {
      await navigator.share(data);
      return false;
    } catch (e) {
      if (e.name === 'AbortError') return false; // closed without choosing
    }
  }
  await navigator.clipboard.writeText(data.url || data.text);
  return true;
}
