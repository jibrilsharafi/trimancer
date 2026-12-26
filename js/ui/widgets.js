// Small pieces shared by several screens: toast, tip, element trio, mute button.
import { EL, ROLES, STEP } from '../core/content.js';
import { $, face, ic } from '../core/dom.js';
import { t } from '../core/lang.js';
import { save, store } from '../core/save.js';
import { share } from '../core/share.js';

export let toastT = 0;

export function toast(text) {
  $('toast').textContent = text;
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

/** Every share button looks and answers the same. data() gives what to share, failed() helps where the browser cannot. */
export function shareButton(b, text, data, failed) {
  const draw = () => face(b, 'share', text);
  draw();
  b.onclick = async () => {
    try {
      if (!(await share(data()))) return;
      face(b, 'check', t('Copied'));
    } catch {
      if (failed) return failed();
      face(b, 'share', t('This browser cannot share'));
    }
    clearTimeout(b.timer);
    b.timer = setTimeout(draw, 2000);
  };
}

export let tipT = 0;
export const hideTip = () => {
  $('tip').hidden = true;
  tipT = 0;
};

/* Finished matches stay on this phone (last 60). */
export const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const mute = () => {
  const icon = ic(save.mute ? 'nosnd' : 'snd');
  $('mute').innerHTML = icon;
  $('mute').setAttribute('aria-label', t(save.mute ? 'Unmute' : 'Mute'));
  face($('mute2'), save.mute ? 'nosnd' : 'snd', t(save.mute ? 'Unmute' : 'Mute'));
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
