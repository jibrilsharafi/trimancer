// The message a player sends to friends after a match.
import * as SIM from '../sim/index.js';
import { MAPS, SKILL } from './content.js';
import { t } from './lang.js';
import { crowd, humansIn, ordinal } from './place.js';

const GAME = 'https://jibrilsharafi.github.io/wizard-rage/'; // friends need the public page, wherever this one is open
const SIGN = { F: '🔥', W: '💧', E: '⛰️' };
const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Tells how the match of mage p went, after T seconds in it. */
export function shareText(w, p, T, online) {
  const where = `${w.custom ? w.custom.name : MAPS[w.map]}, ${online ? t('online') : SKILL[w.skill]}`,
    rivals = w.mages.length - 1,
    spell = SIM.NAMES[p.picks.slice(0, 3)] && t(SIM.NAMES[p.picks.slice(0, 3)]),
    ultimate = p.picks.length > 3 && SIM.ULT[SIM.recipe(p.picks)];
  return [
    p.place === 1
      ? `🏆 ${t('I beat {n} mages in Wizard Rage! ({where})', { n: rivals, where })}`
      : `🧙 ${t('I placed {place} in Wizard Rage ({where}, {rivals})', { place: ordinal(p.place), where, rivals: crowd(w.mages.length, humansIn(w)) })}`,
    `⚔️ ${t(p.kills === 1 ? '{n} kill, {damage} damage, {time} survived' : '{n} kills, {damage} damage, {time} survived', { n: p.kills, damage: Math.round(p.dealt), time: time(T) })}`,
    `${[...p.picks].map(e => SIGN[e]).join('')} ${[spell, t('level {n}', { n: p.lvl }), ultimate && t('ultimate {name}', { name: t(ultimate) })].filter(Boolean).join(', ')}`,
    '',
    `${t('Can you do better?')} ${GAME}`,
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
