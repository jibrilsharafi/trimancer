// DOM shortcuts and screen switching.
export const $ = i => document.getElementById(i);
export const ic = e => `<svg class="i ${e}" aria-hidden="true"><use href="#${e}"/></svg>`;

export const show = (...ids) => {
  ['home', 'hud', 'pick', 'end', 'book', 'lobby', 'dead', 'watch'].forEach(i => ($(i).hidden = !ids.includes(i)));
  $('menu').hidden = $('opts').hidden = true;
  $('pick').style.visibility = '';
  for (const i of ['lv', 'gear']) $(i).setAttribute('aria-expanded', false);
};
