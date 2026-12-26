// How a result is told: "4th", among "29 bots" or "28 bots, 2 humans".
import { lang, t } from './lang.js';

/** How each language writes a place. */
export const ORDINAL = {
  en: n => {
    const teen = n % 100 > 10 && n % 100 < 14;
    return `${n}${(!teen && ['', 'st', 'nd', 'rd'][n % 10]) || 'th'}`;
  },
  it: n => `${n}º`,
  fr: n => (n === 1 ? '1er' : `${n}e`),
  de: n => `${n}.`,
  es: n => `${n}.º`,
};
export const ordinal = ORDINAL[lang];

/** How each language writes a date. */
export const locale = { en: 'en-GB', it: 'it-IT', fr: 'fr-FR', de: 'de-DE', es: 'es-ES' }[lang];
export const number = n => n.toLocaleString(lang === 'en' ? 'en-US' : locale);

/** Who was in the match. A solo player is not counted, friends are all counted, you too. */
export const crowd = (total, humans) => {
  const bots = total - humans;
  return [bots > 0 && t(bots === 1 ? '{n} bot' : '{n} bots', { n: bots }), humans > 1 && t('{n} humans', { n: humans })].filter(Boolean).join(', ');
};
/** People stay people when they leave and a bot goes on for them. */
export const humansIn = w => w.mages.filter(m => m.human || !m.bot).length;
