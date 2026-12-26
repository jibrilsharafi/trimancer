// The language of the game. The English text is the key, so what has no translation shows in English.
import de from '../lang/de.js';
import es from '../lang/es.js';
import fr from '../lang/fr.js';
import it from '../lang/it.js';
import { save } from './save.js';

export const TEXTS = { en: {}, it, fr, de, es };
/** Each language in its own words. */
export const LANGUAGES = { en: 'English', it: 'Italiano', fr: 'Français', de: 'Deutsch', es: 'Español' };

/** The first language of the device that the game speaks. */
export const detect = (wanted = []) => wanted.map(l => String(l).slice(0, 2).toLowerCase()).find(l => Object.hasOwn(TEXTS, l)) || 'en';
/** What the player chose in Settings, or else the language of the device. It changes only when the page loads. */
const fixed = !globalThis.document || document.documentElement.hasAttribute('data-english'); // tests and the balance lab
export const lang = fixed ? 'en' : Object.hasOwn(TEXTS, save.lang ?? '') ? save.lang : detect(navigator.languages);

/** 1.5 is 1,5 in every language but English. A version such as 1.2.0 stays. */
export const decimals = s => (lang === 'en' ? s : String(s).replace(/[\d.]+/g, n => (/^\d+\.\d+$/.test(n) ? n.replace('.', ',') : n)));

// Only what is a number: a player can be called Bob 2.0
const number = v => (/^[+-]?\d+\.\d+%?$/.test(v) ? decimals(v) : v);

/** t('Round {n}', { n: 2 }) */
export const t = (text, values) => {
  const said = TEXTS[lang][text] ?? text;
  return values ? said.replace(/\{(\w+)\}/g, (all, k) => number(values[k] ?? all)) : said;
};

/** Translates what is written in index.html. */
export function translatePage() {
  document.documentElement.lang = lang;
  if (lang === 'en') return;
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const text = walk.currentNode.data.trim();
    if (text) walk.currentNode.data = walk.currentNode.data.replace(text, () => t(text));
  }
  for (const name of ['aria-label', 'placeholder', 'title'])
    for (const e of document.body.querySelectorAll(`[${name}]`)) e.setAttribute(name, t(e.getAttribute(name)));
}
