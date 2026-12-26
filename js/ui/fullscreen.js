// The button that hides the bars of the browser. It only shows where the browser can do it.
import { $, face, ic } from '../core/dom.js';
import { t } from '../core/lang.js';

const page = document.documentElement;
const active = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
/* Opened from the home screen the game has no bars already */
const installed = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const possible = () => (document.fullscreenEnabled || document.webkitFullscreenEnabled) && !installed();

function draw() {
  const on = active(),
    name = t(on ? 'Exit full screen' : 'Full screen'),
    icon = on ? 'shrink' : 'grow';
  $('full').innerHTML = ic(icon);
  $('full').setAttribute('aria-label', name);
  face($('full2'), icon, name);
}

async function toggle() {
  try {
    // The names with webkit are for the iPad
    if (active()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else await (page.requestFullscreen || page.webkitRequestFullscreen).call(page, { navigationUI: 'hide' });
  } catch {
    // The browser said no: everything stays as it is
  }
}

export function initFullscreen() {
  $('full').hidden = $('full2').hidden = !possible();
  $('full').onclick = $('full2').onclick = toggle;
  for (const event of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(event, draw);
  draw();
}
