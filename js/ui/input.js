// Touch, mouse and keyboard: drag to walk, Cast fires where you are walking.
import { $ } from '../core/dom.js';
import { t } from '../core/lang.js';
import { save } from '../core/save.js';
import {
  castAsk,
  castOn,
  keys,
  me,
  mode,
  pickAsk,
  setCastAsk,
  setCastOn,
  setPickAsk,
  setUltAsk,
  stick,
  ultAsk,
} from '../core/state.js';
import { notch, sideways } from '../render/viewport.js';
import { menu } from './hud.js';
import { choose } from './picks.js';

const gl = $('gl');
const RAD = 42;
/* Keys the game keeps for walking, choosing upgrades and closing things */
const TAKEN = /^(Key[WASD]|Arrow\w+|Digit[123]|Escape|Tab|F\d+|Meta\w+|ContextMenu|Unidentified)$/;
export const bindable = code => typeof code === 'string' && code !== '' && !TAKEN.test(code);
export const castKey = () => (bindable(save.castKey) ? save.castKey : 'Space');
export const ultKey = () => {
  if (bindable(save.ultKey) && save.ultKey !== castKey()) return save.ultKey;
  return castKey() === 'KeyQ' ? 'Space' : 'KeyQ';
};
/* The keys with a name of their own in other languages */
const KEYS = {
  Space: t('Space'),
  Enter: t('Enter'),
  Backspace: t('Backspace'),
  ShiftLeft: t('Left Shift'),
  ShiftRight: t('Right Shift'),
  ControlLeft: t('Left Control'),
  ControlRight: t('Right Control'),
  AltLeft: t('Left Alt'),
  AltRight: t('Right Alt'),
};
/** "ShiftLeft" becomes "Left Shift", "KeyQ" becomes "Q". */
export const keyName = code =>
  KEYS[code] || code.replace(/^(Key|Digit)/, '').replace(/([a-z])([A-Z0-9])/g, '$1 $2');
export const padHome = () => {
  // With one hand the pad waits next to the buttons, under the same thumb
  const side = save.oneHand ? 194 : 86,
    left = !!save.swapTouch === !!save.oneHand;
  return [left ? side + notch.left : innerWidth - side - notch.right, innerHeight - (sideways() ? 92 : 112)];
};
/** The first thing a player reads in a match. */
export const walkTip = () => t(save.oneHand ? 'Drag to walk. Tap to cast.' : 'Drag to walk. You cast where you walk.');
export const refreshControls = () => {
  document.body.classList.toggle('swap-touch', !!save.swapTouch);
  document.body.classList.toggle('one-hand', !!save.oneHand);
  $('cast').title = t('Cast spell ({key})', { key: keyName(castKey()) });
  $('ult').title = t('Cast ultimate ({key})', { key: keyName(ultKey()) });
};
let castId = null;
/** What the player walks with, "keys" or "touch". Keys get more help with aiming. */
export let device = 'touch';
/* One hand: the thumb that walks also casts. While it is up for a tap the mage walks on. */
const COAST = 250; // milliseconds of walking after the thumb lifts
const TAP = 220; // a touch shorter than this is a tap
const STILL = 12; // pixels a tap may slide
let coast = 0, // when the mage stops walking, or 0
  touch = null; // the touch that may still be a tap: { x, y, at }
const freeStick = () => {
  coast = 0;
  touch = null;
  stick.on = false;
  stick.id = null;
  stick.x = stick.z = 0;
};
export const drop = () => {
  freeStick();
  setCastOn(false);
  setCastAsk(false);
  setUltAsk(0);
  castId = null;
};

const tilt = e => {
  const s = stick;
  let x = (e.clientX - s.ox) / RAD,
    z = (e.clientY - s.oy) / RAD;
  const l = Math.hypot(x, z);
  if (l > 1) {
    x /= l;
    z /= l;
    s.ox = e.clientX - x * RAD;
    s.oy = e.clientY - z * RAD;
  }
  s.x = x;
  s.z = z;
};

export function input() {
  if (coast && performance.now() > coast) freeStick();
  const k = (...n) => (n.some(q => keys[q]) ? 1 : 0);
  let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + stick.x,
    z = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + stick.z;
  if (Math.hypot(x, z) < 0.1) x = z = 0;
  else {
    const l = Math.hypot(x, z),
      q = Math.min(1, l * 2.4) / l;
    x *= q;
    z *= q;
  }
  if (stick.on) device = 'touch';
  else if (x || z) device = coast ? 'touch' : 'keys';
  const p = me(),
    fire = castOn || !!keys[castKey()] || castAsk;
  if (p.cd <= 0 || p.cd > 0.35) setCastAsk(false); // a tap just before ready still counts
  if (p.ucd > 0) setUltAsk(0);
  else if (ultAsk > 0) setUltAsk(ultAsk - 0.017);
  const o = { x, z, fire, ult: ultAsk > 0, pick: pickAsk, device };
  setPickAsk(null);
  return o;
}

const grab = e => Object.assign(stick, { on: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, z: 0 });
/** One hand: pressing again while the mage walks on casts at once, and the walk goes on from there. */
function press(e, cast) {
  const { x, z } = stick;
  if (coast) {
    Object.assign(stick, { on: true, id: e.pointerId, ox: e.clientX - x * RAD, oy: e.clientY - z * RAD });
    cast = true;
  } else grab(e);
  coast = 0;
  if (cast) setCastAsk(true);
  touch = cast ? null : { x: e.clientX, y: e.clientY, at: e.timeStamp };
}
function lift(e) {
  // The time of the touch itself, or a slow phone would miss taps
  if (touch && e.timeStamp - touch.at < TAP && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) < STILL) setCastAsk(true);
  if (Math.hypot(stick.x, stick.z) < 0.3) return freeStick();
  Object.assign(stick, { on: false, id: null });
  touch = null;
  coast = performance.now() + COAST;
}

export function initInput() {
  refreshControls();
  gl.addEventListener('pointerdown', e => {
    if (mode === 'demo' || $('hud').hidden) return;
    const W = innerWidth,
      H = innerHeight;
    if (!save.oneHand && (save.swapTouch ? e.clientX < W * 0.4 : e.clientX > W * 0.6)) {
      // On its side the phone is short, and the button takes a bigger part of the height
      if (e.clientY > H * (sideways() ? 0.4 : 0.6)) {
        setCastOn(setCastAsk(true));
        castId = e.pointerId;
      }
      return;
    }
    menu('');
    if (save.oneHand) press(e, false);
    else grab(e);
  });
  addEventListener('pointermove', e => {
    if (stick.on && e.pointerId === stick.id) tilt(e);
  });
  for (const type of ['pointerup', 'pointercancel'])
    addEventListener(type, e => {
      if (stick.on && e.pointerId === stick.id) save.oneHand && type === 'pointerup' ? lift(e) : freeStick();
      if (e.pointerId === castId) {
        setCastOn(false);
        castId = null;
      }
    });
  for (const type of ['touchstart', 'touchmove']) gl.addEventListener(type, e => e.preventDefault(), { passive: false });
  addEventListener('blur', () => {
    drop();
    for (const k in keys) keys[k] = 0;
  });
  $('cast').addEventListener('pointerdown', e => {
    e.preventDefault();
    // With one hand the thumb may start from the button and walk on
    if (save.oneHand) return press(e, true);
    setCastAsk(true);
    setCastOn(true);
    castId = e.pointerId;
  });
  $('ult').addEventListener('pointerdown', e => {
    e.preventDefault();
    setUltAsk(1.2);
  });
  addEventListener('keydown', e => {
    const at = e.target.closest?.('input, button');
    // Typing, or pressing a menu button with Enter or Space, is not playing
    if (e.repeat || at?.matches('input') || (at && $('hud').hidden)) return;
    keys[e.code] = 1;
    if (mode !== 'demo' && !$('hud').hidden) {
      if (e.code === castKey()) {
        e.preventDefault();
        setCastAsk(true);
      }
      if (e.code === ultKey()) {
        e.preventDefault();
        setUltAsk(1.2);
      }
      if (/^Digit[123]$/.test(e.code)) choose(+e.code[5] - 1);
    }
  });
  addEventListener('keyup', e => {
    keys[e.code] = 0;
  });
  addEventListener('contextmenu', e => e.preventDefault());
}
