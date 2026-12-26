// What is new in this version, and the word that a newer one is online.
import { $, face, ic, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { save, store } from '../core/save.js';
import { CHANGES, isNewer, VERSION } from '../core/version.js';

const EVERY = 10 * 60 * 1000; // milliseconds between two looks at the version online
let online = ''; // a newer version, when there is one

function draw() {
  $('news').hidden = !online && save.version === VERSION;
  $('news').classList.toggle('newer', !!online);
  if (online) $('news').innerHTML = `${ic('mark')}<span>${t('Reload for version {version}', { version: online })}</span>${ic('mark')}`;
  else face($('news'), 'mark', t("What's new in {version}", { version: VERSION }));
}

/** Remembers the last version played, so its news shows only once. */
export function played() {
  if (save.version === VERSION) return;
  save.version = VERSION;
  store();
  draw();
}

const named = version => t('Version {version}', { version });

function open() {
  $('changes').querySelector('.wiki').innerHTML = CHANGES.map(
    ({ version, title, notes }) =>
      `<h3>${title ? `<small>${named(version)}</small>${title}` : named(version)}</h3><ul${title ? ' class="big-news"' : ''}>${notes
        .map(n => (Array.isArray(n) ? `<li>${ic(n[0])}<div><b>${n[1]}</b>${n[2]}</div></li>` : `<li>${n}</li>`))
        .join('')}</ul>`,
  ).join('');
  played();
  show('changes');
  $('changes').scrollTop = 0;
}

async function look() {
  if (document.hidden || !location.protocol.startsWith('http')) return;
  try {
    const { version } = await (await fetch(`version.json?${Date.now()}`, { cache: 'no-store' })).json();
    if (isNewer(version, VERSION)) online = version;
    draw();
  } catch {
    // Offline, or a copy of the page without the file: there is nothing to say
  }
}

async function reload() {
  try {
    await fetch(location.pathname, { cache: 'reload' }); // or the browser may show the page it kept
  } catch {}
  location.reload();
}

export function initNews() {
  // Someone who has never played has no news to read
  if (!save.version && !save.runs.length && !save.tutorial) played();
  $('news').onclick = () => (online ? reload() : open());
  $('toChanges').onclick = open;
  $('version').textContent = `${named(VERSION)}. `;
  draw();
  look();
  setInterval(look, EVERY);
  document.addEventListener('visibilitychange', look);
}
