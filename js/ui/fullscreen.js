// The button that hides the bars of the browser. It only shows where the browser can do it.
import { $, ic } from '../core/dom.js';

const page = document.documentElement;
const active = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
/* Opened from the home screen the game has no bars already */
const installed = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const possible = () => (document.fullscreenEnabled || document.webkitFullscreenEnabled) && !installed();

function draw() {
  const on = active(),
    name = on ? 'Exit full screen' : 'Full screen',
    icon = ic(on ? 'shrink' : 'grow');
  $('full').innerHTML = icon;
  $('full').setAttribute('aria-label', name);
  $('full2').innerHTML = `${icon}<span>${name}</span>`;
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
