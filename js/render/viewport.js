// Canvas size and resolution.
import { $ } from '../core/dom.js';
import { R3 } from './scene.js';

export const fx = $('fx').getContext('2d');
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let ratio = Math.min(devicePixelRatio || 1, 2);
let slow = 0;

export function resize() {
  const d = Math.min(devicePixelRatio || 1, 2);
  R3.ren.setPixelRatio(ratio);
  R3.ren.setSize(innerWidth, innerHeight, false);
  R3.cam.aspect = innerWidth / innerHeight;
  R3.cam.updateProjectionMatrix();
  $('fx').width = innerWidth * d;
  $('fx').height = innerHeight * d;
  fx.setTransform(d, 0, 0, d, 0, 0);
}

// Drop the 3D resolution on phones that cannot keep up
export function pace(ms) {
  slow = slow * 0.97 + ms * 0.03;
  if (slow > 25 && ratio > 1) {
    ratio = Math.max(1, ratio - 0.4);
    slow = 16;
    resize();
  }
}
