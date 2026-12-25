// DOM shortcuts and screen switching.
export const $ = i => document.getElementById(i);
export const ic = e => `<svg class="i ${e}" aria-hidden="true"><use href="#${e}"/></svg>`;

/** Makes text typed by a player safe inside HTML. */
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export const show = (...ids) => {
  document.querySelectorAll('.screen').forEach(screen => (screen.hidden = !ids.includes(screen.id)));
  $('menu').hidden = $('opts').hidden = true;
  $('pick').style.visibility = '';
  for (const i of ['lv', 'gear']) $(i).setAttribute('aria-expanded', false);
};
