// DOM shortcuts and screen switching.
export const $ = i => document.getElementById(i);
export const ic = e => `<svg class="i ${e}" aria-hidden="true"><use href="#${e}"/></svg>`;

/** Gives a button its icon and its words. It leaves a button that already has them alone:
    a button redrawn between press and release never gets the click. */
export const face = (b, icon, text) => {
  if (b.icon === icon && b.words === text && b.lastElementChild?.textContent === text) return;
  b.innerHTML = `${ic(icon)}<span>${text}</span>`;
  b.icon = icon;
  b.words = text;
};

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
  $('menu').hidden = $('opts').hidden = $('says').hidden = true;
  $('pick').style.visibility = '';
  for (const i of ['lv', 'gear', 'talk']) $(i).setAttribute('aria-expanded', false);
};
