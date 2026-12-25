// Touch, mouse and keyboard: drag to walk, Cast fires where you are walking.
import { $ } from '../core/dom.js';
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
import { menu } from './hud.js';
import { choose } from './picks.js';

const gl = $('gl');
const RAD = 42;
export const padHome = () => [86, innerHeight - 112];
let castId = null;
const freeStick = () => {
  stick.on = false;
  stick.id = null;
  stick.x = stick.z = 0;
};
export const drop = () => {
  freeStick();
  setCastOn(false);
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
  const p = me(),
    fire = castOn || !!keys.Space || castAsk;
  if (p.cd <= 0 || p.cd > 0.35) setCastAsk(false); // a tap just before ready still counts
  if (p.ucd > 0) setUltAsk(0);
  else if (ultAsk > 0) setUltAsk(ultAsk - 0.017);
  const o = { x, z, fire, ult: ultAsk > 0, pick: pickAsk };
  setPickAsk(null);
  return o;
}

export function initInput() {
  // The pad is born under your thumb, anywhere on the left. A few pixels are enough to walk.
  // The lower right corner around the button also casts, so a near miss still counts.
  gl.addEventListener('pointerdown', e => {
    if (mode === 'demo') return;
    const W = innerWidth,
      H = innerHeight;
    if (e.clientX > W * 0.6) {
      if (e.clientY > H * 0.6) {
        setCastOn(setCastAsk(true));
        castId = e.pointerId;
      }
      return;
    }
    menu(false);
    Object.assign(stick, { on: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, z: 0 });
  });
  addEventListener('pointermove', e => {
    if (stick.on && e.pointerId === stick.id) tilt(e);
  });
  for (const t of ['pointerup', 'pointercancel'])
    addEventListener(t, e => {
      if (e.pointerId === stick.id) freeStick();
      if (e.pointerId === castId) {
        setCastOn(false);
        castId = null;
      }
    });
  for (const t of ['touchstart', 'touchmove']) gl.addEventListener(t, e => e.preventDefault(), { passive: false });
  addEventListener('blur', () => {
    drop();
    for (const k in keys) keys[k] = 0;
  });
  $('cast').addEventListener('pointerdown', e => {
    e.preventDefault();
    setCastOn(setCastAsk(true));
    castId = e.pointerId;
  });
  $('ult').addEventListener('pointerdown', e => {
    e.preventDefault();
    setUltAsk(1.2);
  });
  addEventListener('keydown', e => {
    if (e.repeat || e.target.tagName === 'INPUT') return;
    keys[e.code] = 1;
    if (mode !== 'demo' && $('book').hidden) {
      if (e.code === 'Space') {
        e.preventDefault();
        setCastAsk(true);
      }
      if (e.code === 'KeyQ') setUltAsk(1.2);
      if (/^Digit[123]$/.test(e.code)) choose(+e.code[5] - 1);
    }
  });
  addEventListener('keyup', e => {
    keys[e.code] = 0;
  });
  addEventListener('contextmenu', e => e.preventDefault());
}
