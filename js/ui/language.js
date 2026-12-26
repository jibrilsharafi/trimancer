// The choice of the language in Settings.
import { $ } from '../core/dom.js';
import { lang, LANGUAGES } from '../core/lang.js';
import { save, store } from '../core/save.js';

export function initLanguage() {
  $('languages').innerHTML = Object.entries(LANGUAGES)
    .map(([id, name]) => `<button data-lang="${id}" lang="${id}" aria-pressed="${id === lang}">${name}</button>`)
    .join('');
  $('languages').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    save.lang = b.dataset.lang;
    store();
    location.reload(); // texts are read once, when the page loads
  };
}
