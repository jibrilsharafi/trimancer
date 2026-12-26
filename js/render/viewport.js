// Canvas size and resolution.
import { $ } from '../core/dom.js';
import { createPace, limits, sharpness } from './pace.js';
import { R3 } from './scene.js';

export const fx = $('fx').getContext('2d');
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch = matchMedia('(pointer:coarse)').matches;
const pacer = createPace();
let size = '';
/** Room the notch takes on each side, in pixels. */
export const notch = { left: 0, right: 0 };
/** A phone held on its side. The style sheets use the same limit. */
export const sideways = () => innerHeight <= 520 && innerWidth > innerHeight;

const now = () => `${innerWidth} ${innerHeight} ${devicePixelRatio}`;

export function resize() {
  size = now();
  const hud = getComputedStyle($('hud'));
  notch.left = parseFloat(hud.paddingLeft) - 16 || 0;
  notch.right = parseFloat(hud.paddingRight) - 16 || 0;
  const dpr = devicePixelRatio || 1,
    d = sharpness(innerWidth, innerHeight, dpr);
  pacer.fit(limits(innerWidth, innerHeight, dpr, touch));
  R3.ren.setPixelRatio(pacer.ratio);
  R3.ren.setSize(innerWidth, innerHeight, false);
  R3.cam.aspect = innerWidth / innerHeight;
  R3.cam.updateProjectionMatrix();
  $('fx').width = Math.round(innerWidth * d);
  $('fx').height = Math.round(innerHeight * d);
  fx.setTransform($('fx').width / innerWidth, 0, 0, $('fx').height / innerHeight, 0, 0);
}

/** Some phones tell the new size only after the resize event of a rotation, so it is checked at every frame. */
export const fit = () => size !== now() && resize();

/** Fewer pixels in 3D on devices that cannot keep up, more when there is room again. */
export function pace(ms) {
  if (!$('book').hidden) pacer.rest(); // nothing is drawn behind the guide
  else if (pacer.frame(ms)) R3.ren.setPixelRatio(pacer.ratio);
}
document.addEventListener('visibilitychange', () => pacer.rest());
