// Draws docs/banner.svg and docs/play.svg, the title and the play button of the readme.
import { readFile, writeFile } from 'node:fs/promises';
import { font } from './tree.mjs';

const ROOT = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, ROOT), 'utf8');
const page = await read('index.html'),
  hat = (await read('img/icon.svg')).match(/<path[\s\S]*(?=<\/svg>)/)[0],
  title = await font('grenze-gotisch', 800),
  bold = await font('alegreya-sans', 700);
const icon = id => page.match(new RegExp(`<symbol id="${id}"[^>]*><path d="([^"]+)"`))[1];
const text = (f, s, x, y, size, fill) => `<path fill="${fill}" d="${f.getPath(s, x, y, size).toPathData(1)}"/>`;
const middle = (f, s, x, y, size, fill) => text(f, s, x - f.getAdvanceWidth(s, size) / 2, y, size, fill);
const sign = (id, x, y, size, fill, turn = 0) =>
  `<path fill="${fill}" fill-rule="evenodd" transform="translate(${x} ${y}) rotate(${turn}) scale(${size / 24}) translate(-12 -12)" d="${icon(id)}"/>`;

const W = 1280,
  H = 400,
  name = 'Wizard Rage',
  size = 176,
  left = (W - title.getAdvanceWidth(name, size) - 180) / 2;
const banner =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Wizard Rage"><title>Wizard Rage</title>` +
  `<clipPath id="c"><rect width="${W}" height="${H}" rx="30"/></clipPath><g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="#0f353c"/>` +
  // The storm closes in from the corners
  `<path fill="#6b3a5c" d="M0 0H250Q60 150 90 ${H}H0zM${W} 0H1030Q1220 150 1190 ${H}H${W}z"/>` +
  `<path fill="#2b1f33" d="M0 0H205Q25 150 50 ${H}H0zM${W} 0H1075Q1255 150 1230 ${H}H${W}z"/>` +
  sign('F', 176, 318, 78, '#ff5a36', -14) +
  sign('W', 1206, 84, 74, '#49c6ff', 14) +
  sign('E', 1100, 322, 82, '#d9a441', 8) +
  `<g transform="translate(${left.toFixed(1)} 82) scale(2.5)">${hat}</g>` +
  text(title, name, left + 180, 222, size, '#fff3d9') +
  middle(bold, 'Mix the elements. Outrun the storm. Be the last mage.', W / 2, 322, 38, '#ffe08a') +
  '</g></svg>\n';

const label = 'Play now',
  wide = bold.getAdvanceWidth(label, 46) + 150;
const play =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(wide)} 100" role="img" aria-label="${label}"><title>${label}</title>` +
  `<rect y="8" width="${Math.ceil(wide)}" height="92" rx="24" fill="#a8792a"/><rect width="${Math.ceil(wide)}" height="92" rx="24" fill="#ffe08a"/>` +
  sign('start', 62, 46, 38, '#14110c') +
  text(bold, label, 98, 61, 46, '#14110c') +
  '</svg>\n';

await writeFile(new URL('docs/banner.svg', ROOT), banner);
await writeFile(new URL('docs/play.svg', ROOT), play);
console.log('docs/banner.svg and docs/play.svg');
