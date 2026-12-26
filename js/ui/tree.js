// The spell tree: fire, water and earth side by side. Each opens into 3 pairs and 9 spells.
import { EL } from '../core/content.js';
import { t } from '../core/lang.js';
import { NAMES } from '../sim/index.js';

const WIDE = 123, // one element's column
  ROW = 33,
  GAP = 9, // between the groups of three
  TOP = 52,
  R = [17, 12, 9.5];

const ix = c => 'FWE'.indexOf(c);
const at = k => {
  const x = ix(k[0]) * WIDE,
    group = TOP + ix(k[1]) * (3 * ROW + GAP);
  if (k.length === 1) return [x + 20, 20];
  return k.length === 2 ? [x + 20, group + 1.5 * ROW] : [x + 45, group + (ix(k[2]) + 0.5) * ROW];
};
const keys = Object.keys(NAMES).flatMap(k =>
  k[2] === 'F' ? (k[1] === 'F' ? [k[0], k.slice(0, 2), k] : [k.slice(0, 2), k]) : [k],
);

/** A name on two lines at most, as even as they come. */
function twoLines(name) {
  const words = name.split(' '),
    cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]),
    longest = lines => Math.max(...lines.map(line => line.length));
  return cuts.sort((a, b) => longest(a) - longest(b))[0] || words;
}

/** selected: a spell or an ultimate's four picks. seen: the spells already completed in matches. */
export function tree(selected, seen) {
  const on = k => selected.startsWith(k);
  // The chosen path goes last, so it is drawn over the others
  const lines = keys
    .filter(k => k.length > 1)
    .sort((a, b) => on(a) - on(b))
    .map(k => {
      const [x, y] = at(k),
        [px, py] = at(k.slice(0, -1)),
        d = k.length === 2 ? `M${px} ${py}V${y}` : `M${px} ${py}C${x - 8} ${py} ${px + 6} ${y} ${x} ${y}`;
      return `<path class="${k.length === 2 ? k[0] : k[2]}${on(k) ? ' on' : ''}" d="${d}"/>`;
    });
  const nodes = keys.map(k => {
    const [x, y] = at(k),
      r = R[k.length - 1],
      e = k.at(-1),
      name = NAMES[k] && t(NAMES[k]),
      words = name ? twoLines(name) : [],
      tx = x + r + 3;
    return (
      `<g class="${e}${on(k) ? ' on' : ''}" data-k="${k}" role="button" tabindex="0" aria-pressed="${on(k)}" aria-label="${name || [...k].map(c => EL[c]).join(', ')}">` +
      (name
        ? `<rect x="${x - r}" y="${y - ROW / 2}" width="${WIDE - 45 + r}" height="${ROW}"/>`
        : `<rect x="${x - 20}" y="${y - 20}" width="${k.length === 1 ? WIDE : 40}" height="40"/>`) +
      `<circle cx="${x}" cy="${y}" r="${r}"/><use href="#${e}" x="${x - r * 0.62}" y="${y - r * 0.62}" width="${r * 1.24}" height="${r * 1.24}"/>` +
      (k.length === 1
        ? `<text class="big" x="${x + r + 7}" y="${y + 7}">${EL[k]}</text>`
        : '') +
      (name
        ? `<text class="${seen.includes(k) ? 'seen' : ''}" y="${y + (words.length > 1 ? -2 : 5)}">${words.map((q, i) => `<tspan x="${tx}" dy="${i * 13.5}">${q}</tspan>`).join('')}</text>`
        : '') +
      `</g>`
    );
  });
  return `<svg viewBox="0 0 ${3 * WIDE} ${TOP + 9 * ROW + 2 * GAP}" role="group" aria-label="${t('Spell tree')}">${lines.join('')}${nodes.join('')}</svg>`;
}
