// Small pieces shared by several screens: toast, tip, element trio, mute button.
import { EL, ROLES, STEP } from '../core/content.js';
import { $, ic } from '../core/dom.js';
import { save, store } from '../core/save.js';

export let toastT = 0;

export function toast(t) {
  $('toast').textContent = t;
  $('toast').style.opacity = 1;
  toastT = 1.8;
}

export const trio = (id, k, fn, extra) => {
  $(id).innerHTML = [...'FWE']
    .map(
      e =>
        `<button class="${e}" data-e="${e}">${ic(e)}<b>${EL[e]}</b><span>${extra ? extra(e) : STEP[k][e]}</span></button>`,
    )
    .join('');
  $(id).onclick = ev => {
    const b = ev.target.closest('button');
    if (b) fn(b.dataset.e);
  };
};

export let tipT = 0;
export const hideTip = () => {
  $('tip').hidden = true;
  tipT = 0;
};

/* Finished matches stay on this phone (last 60). */
export const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

const mute = () => {
  const icon = ic(save.mute ? 'nosnd' : 'snd');
  $('mute').innerHTML = icon;
  $('mute').setAttribute('aria-label', save.mute ? 'Turn sound on' : 'Turn sound off');
  $('mute2').innerHTML = `${icon}<span>Sound ${save.mute ? 'off' : 'on'}</span>`;
};

export const start = e => `${STEP[0][e]}<br><b style="font-size:15px">${ROLES[e]}</b>`;

export function initMute() {
  $('mute').onclick = $('mute2').onclick = () => {
    save.mute = !save.mute;
    store();
    mute();
  };
  mute();
}

// Imported values are read-only, so other modules write through these
export const setTipT = v => (tipT = v);
export const setToastT = v => (toastT = v);
