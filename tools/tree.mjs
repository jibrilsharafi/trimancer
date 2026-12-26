// Draws docs/spell-tree.svg for the readme from the game's own names, icons and colors.
import opentype from 'opentype.js';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { NAMES, ULT } from '../js/sim/index.js';

const ROOT = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, ROOT), 'utf8');
// Letters become shapes: GitHub does not load fonts inside images
export const font = async (id, weight) => {
  const b = await readFile(new URL(`node_modules/@fontsource/${id}/files/${id}-latin-${weight}-normal.woff`, ROOT));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
const C = { F: '#ff5a36', W: '#49c6ff', E: '#d9a441' },
  INK = '#fff3d9',
  DIM = '#b9cfc8',
  WIDTH = 1290,
  COL = 420, // one element's column
  ROW = 43,
  GAP = 16, // between the groups of three
  TOP = 40,
  NAME = { F: 'Fire', W: 'Water', E: 'Earth' },
  NODE = [0, 42, 26, 18];

export async function draw() {
  const page = await read('index.html'),
    bold = await font('alegreya-sans', 700),
    title = await font('grenze-gotisch', 800);
  const icon = Object.fromEntries(
    [...'FWE'].map(e => [e, page.match(new RegExp(`<symbol id="${e}"[^>]*><path d="([^"]+)"`))[1]]),
  );
  const n = v => +v.toFixed(1);
  const text = (f, s, x, y, size, fill, anchor = 0, turn = '') => {
    const w = f.getAdvanceWidth(s, size);
    return `<path fill="${fill}"${turn && ` transform="${turn}"`} d="${f.getPath(s, x - w * anchor, y, size).toPathData(1)}"/>`;
  };
  const sign = (e, x, y, s, fill) =>
    `<path fill="${fill}" fill-rule="evenodd" transform="translate(${n(x - s / 2)} ${n(y - s / 2)}) scale(${n(s) / 24})" d="${icon[e]}"/>`;
  const ix = c => 'FWE'.indexOf(c),
    tall = 9 * ROW + 2 * GAP;
  const at = k => {
    const x = 20 + ix(k[0]) * COL,
      group = TOP + ix(k[1]) * (3 * ROW + GAP);
    if (k.length === 1) return [x + 52, TOP + tall / 2];
    return k.length === 2 ? [x + 140, group + 1.5 * ROW] : [x + 202, group + (ix(k[2]) + 0.5) * ROW];
  };
  const lines = [],
    nodes = [];
  for (const k of new Set(Object.keys(NAMES).flatMap(k => [k[0], k.slice(0, 2), k]))) {
    const e = k.at(-1),
      d = k.length,
      [x, y] = at(k),
      full = d < 3;
    if (d > 1) {
      const [px, py] = at(k.slice(0, -1)),
        mid = (x + px) / 2;
      lines.push(
        `<path fill="none" stroke="${C[e]}" stroke-width="${d === 2 ? 6 : 3.5}" d="M${n(px)} ${n(py)}C${n(mid)} ${n(py)} ${n(mid)} ${n(y)} ${n(x)} ${n(y)}"/>`,
      );
    }
    nodes.push(
      `<circle cx="${n(x)}" cy="${n(y)}" r="${NODE[d]}" fill="${full ? C[e] : '#0f353c'}" stroke="${full ? INK : C[e]}" stroke-width="${full ? 4 : 3}"/>` +
        sign(e, x, y, NODE[d] * 1.2, full ? '#14110c' : C[e]) +
        (d === 1 ? text(title, NAME[k], x - 6, y + 80, 34, C[e], 0.5) : '') +
        (NAMES[k] ? text(bold, NAMES[k], x + 28, y + 8, 24, INK) : ''),
    );
  }
  // Below: the fourth element
  const top = TOP + tall + 62,
    cell = [(WIDTH - 40) / 5, 84];
  const ults = Object.entries(ULT).map(([k, name], i) => {
    const x = 20 + (i % 5) * cell[0],
      y = top + 34 + Math.floor(i / 5) * cell[1];
    return (
      `<rect x="${n(x + 5)}" y="${y}" width="${n(cell[0] - 10)}" height="${cell[1] - 10}" rx="12" fill="#0f353c"/>` +
      [...k].map((e, j) => sign(e, x + 30 + j * 27, y + 22, 23, C[e])).join('') +
      text(bold, name, x + 19, y + 60, 24, INK)
    );
  });
  const height = top + 34 + 3 * cell[1] + 14;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-label="Spell tree"><title>Three elements make 27 spells, a fourth one of 15 ultimates</title>` +
    `<rect width="${WIDTH}" height="${height}" rx="30" fill="#0c272d"/>` +
    lines.join('') +
    nodes.join('') +
    text(title, 'The fourth element: your ultimate', 28, top + 10, 42, '#ffe08a') +
    text(bold, 'Only the mix counts, not the order', WIDTH - 28, top + 8, 24, DIM, 1) +
    ults.join('') +
    '</svg>\n'
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const svg = await draw();
  await writeFile(new URL('docs/spell-tree.svg', ROOT), svg);
  console.log(`docs/spell-tree.svg, ${Math.round(svg.length / 1024)} KB`);
}
