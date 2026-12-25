// DOM shortcuts and screen switching.
export const $ = i => document.getElementById(i);
export const ic = e => `<svg class="i ${e}" aria-hidden="true"><use href="#${e}"/></svg>`;

export const show = (...ids) => {
  document.querySelectorAll('.screen').forEach(screen => (screen.hidden = !ids.includes(screen.id)));
  $('menu').hidden = $('opts').hidden = true;
  $('pick').style.visibility = '';
  for (const i of ['lv', 'gear']) $(i).setAttribute('aria-expanded', false);
};
