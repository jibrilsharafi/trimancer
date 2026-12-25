// Draws docs/spell-tree.svg for the readme from the game's own names, icons and colors.
import opentype from 'opentype.js';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { NAMES, ULT } from '../js/sim/index.js';

const ROOT = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, ROOT), 'utf8');
// Letters become shapes: GitHub does not load fonts inside images
const font = async (id, weight) => {
  const b = await readFile(new URL(`node_modules/@fontsource/${id}/files/${id}-latin-${weight}-normal.woff`, ROOT));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
const C = { F: '#ff5a36', W: '#49c6ff', E: '#d9a441' },
  INK = '#fff3d9',
  DIM = '#b9cfc8',
  SIZE = 1240,
  MID = SIZE / 2,
  RING = [0, 124, 252, 374], // distance of each level from the center
  NODE = [0, 44, 30, 20];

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
  const angle = k => {
    const [a, b, c] = [0, 1, 2].map(i => 'FWE'.indexOf(k[i] ?? 'W'));
    // Fire points up, with a little room between the three trunks
    return ((a * 9 + b * 3 + c - 4 + a * 0.6) / 28.8 - 0.25) * 2 * Math.PI;
  };
  const at = (k, r = RING[k.length]) => [MID + Math.cos(angle(k)) * r, MID + Math.sin(angle(k)) * r];
  const lines = [],
    nodes = [],
    names = [];
  for (const k of Object.keys(NAMES)
    .flatMap(k => [k[0], k.slice(0, 2), k])
    .filter((k, i, l) => l.indexOf(k) === i)) {
    const e = k.at(-1),
      d = k.length,
      [x, y] = at(k),
      half = (RING[d] + RING[d - 1]) / 2,
      p = k.slice(0, -1),
      from = p ? at(p) : [MID, MID],
      c1 = p ? at(p, half) : from,
      c2 = at(k, half);
    lines.push(
      `<path fill="none" stroke="${C[e]}" stroke-width="${[0, 10, 6, 4][d]}" stroke-linecap="round" d="M${from.map(n)}C${c1.map(n)} ${c2.map(n)} ${n(x)},${n(y)}"/>`,
    );
    const full = d < 3;
    nodes.push(
      `<circle cx="${n(x)}" cy="${n(y)}" r="${NODE[d]}" fill="${full ? C[e] : '#0f353c'}" stroke="${full ? INK : C[e]}" stroke-width="${full ? 4 : 3}"/>` +
        sign(e, x, y, NODE[d] * 1.2, full ? '#14110c' : C[e]),
    );
    if (NAMES[k]) {
      const deg = (angle(k) * 180) / Math.PI,
        left = Math.cos(angle(k)) < 0,
        [tx, ty] = at(k, RING[3] + 32);
      names.push(
        text(
          bold,
          NAMES[k],
          tx,
          ty + 9,
          27,
          INK,
          left ? 1 : 0,
          `rotate(${n(left ? deg + 180 : deg)} ${n(tx)} ${n(ty)})`,
        ),
      );
    }
  }
  // Below: the fourth element
  const top = SIZE + 30,
    cell = [(SIZE - 80) / 3, 74];
  const ults = Object.entries(ULT).map(([k, name], i) => {
    const x = 40 + (i % 3) * cell[0],
      y = top + 100 + Math.floor(i / 3) * cell[1];
    return (
      `<rect x="${n(x + 6)}" y="${y}" width="${n(cell[0] - 12)}" height="${cell[1] - 12}" rx="14" fill="#0f353c"/>` +
      [...k].map((e, j) => sign(e, x + 34 + j * 28, y + 31, 26, C[e])).join('') +
      text(bold, name, x + 146, y + 40, 27, INK)
    );
  });
  const height = top + 100 + 5 * cell[1] + 28;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${height}" role="img" aria-label="Spell tree"><title>Three elements make 27 spells, a fourth one of 15 ultimates</title>` +
    `<rect width="${SIZE}" height="${height}" rx="36" fill="#0c272d"/>` +
    [1, 2, 3]
      .map(d => `<circle cx="${MID}" cy="${MID}" r="${RING[d]}" fill="none" stroke="#2b5a60" stroke-dasharray="3 9"/>`)
      .join('') +
    lines.join('') +
    `<circle cx="${MID}" cy="${MID}" r="30" fill="#ffe08a" stroke="${INK}" stroke-width="4"/>` +
    nodes.join('') +
    names.join('') +
    text(title, 'The fourth element: your ultimate', MID, top + 30, 52, '#ffe08a', 0.5) +
    text(bold, 'Only the mix counts, not the order', MID, top + 72, 26, DIM, 0.5) +
    ults.join('') +
    '</svg>\n'
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const svg = await draw();
  await writeFile(new URL('docs/spell-tree.svg', ROOT), svg);
  console.log(`docs/spell-tree.svg, ${Math.round(svg.length / 1024)} KB`);
}
