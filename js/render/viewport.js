// Canvas size and resolution.
import { $ } from '../core/dom.js';
import { R3 } from './scene.js';

export const fx = $('fx').getContext('2d');
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let ratio = Math.min(devicePixelRatio || 1, 2);
let slow = 0;
let size = '';
/** Room the notch takes on each side, in pixels. */
export const notch = { left: 0, right: 0 };
/** A phone held on its side. The style sheets use the same limit. */
export const sideways = () => innerHeight <= 520 && innerWidth > innerHeight;

export function resize() {
  size = `${innerWidth} ${innerHeight}`;
  const hud = getComputedStyle($('hud'));
  notch.left = parseFloat(hud.paddingLeft) - 16 || 0;
  notch.right = parseFloat(hud.paddingRight) - 16 || 0;
  const d = Math.min(devicePixelRatio || 1, 2);
  R3.ren.setPixelRatio(ratio);
  R3.ren.setSize(innerWidth, innerHeight, false);
  R3.cam.aspect = innerWidth / innerHeight;
  R3.cam.updateProjectionMatrix();
  $('fx').width = innerWidth * d;
  $('fx').height = innerHeight * d;
  fx.setTransform(d, 0, 0, d, 0, 0);
}

/** Some phones tell the new size only after the resize event of a rotation, so it is checked at every frame. */
export const fit = () => size !== `${innerWidth} ${innerHeight}` && resize();

// Drop the 3D resolution on phones that cannot keep up
export function pace(ms) {
  slow = slow * 0.97 + ms * 0.03;
  if (slow > 25 && ratio > 1) {
    ratio = Math.max(1, ratio - 0.4);
    slow = 16;
    resize();
  }
}
