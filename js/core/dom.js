// DOM shortcuts and screen switching.
export const $ = i => document.getElementById(i);
export const ic = e => `<svg class="i ${e}" aria-hidden="true"><use href="#${e}"/></svg>`;

/** Gives a button its icon and its words. */
export const face = (b, icon, text) => (b.innerHTML = `${ic(icon)}<span>${text}</span>`);

/** Puts the icon in every button of the page that names one with data-icon. */
export const initIcons = () =>
  document.querySelectorAll('[data-icon]').forEach(b => {
    if (!b.children.length) face(b, b.dataset.icon, b.textContent);
    else b.insertAdjacentHTML('afterbegin', ic(b.dataset.icon));
  });

/** Makes text typed by a player safe inside HTML. */
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export const show = (...ids) => {
  document.querySelectorAll('.screen').forEach(screen => (screen.hidden = !ids.includes(screen.id)));
  $('menu').hidden = $('opts').hidden = true;
  $('pick').style.visibility = '';
  for (const i of ['lv', 'gear']) $(i).setAttribute('aria-expanded', false);
};
