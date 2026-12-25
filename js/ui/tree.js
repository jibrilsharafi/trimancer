// The spell tree of the guide: 3 first elements, 9 pairs, 27 spells. Tap any node to choose it.
import { NAMES } from '../sim/index.js';

const X = [20, 88, 150],
  R = [17, 15, 13],
  ROW = 38,
  GAP = 16; // between the three trunks

const keys = [...'FWE'].flatMap(a => [a, ...[...'FWE'].flatMap(b => [a + b, ...[...'FWE'].map(c => a + b + c)])]);
const row = k => ['FWE'.indexOf(k[0]), 'FWE'.indexOf(k[1] ?? 'W'), 'FWE'.indexOf(k[2] ?? 'W')];
const at = k => {
  const [a, b, c] = row(k);
  return [X[k.length - 1], (a * 9 + b * 3 + c + 0.5) * ROW + a * GAP];
};

/** selected: a three-element spell. seen: the spells already completed in matches. */
export function tree(selected, seen) {
  const on = k => selected.startsWith(k),
    height = 27 * ROW + 2 * GAP;
  // The chosen path goes last, so it is drawn over the others
  const lines = keys
    .filter(k => k.length > 1)
    .sort((a, b) => on(a) - on(b))
    .map(k => {
      const [x, y] = at(k),
        [px, py] = at(k.slice(0, -1)),
        mid = (x + px) / 2;
      return `<path class="${k.at(-1)}${on(k) ? ' on' : ''}" d="M${px} ${py}C${mid} ${py} ${mid} ${y} ${x} ${y}"/>`;
    });
  const nodes = keys.map(k => {
    const [x, y] = at(k),
      r = R[k.length - 1],
      name = NAMES[k];
    return (
      `<g class="${k.at(-1)}${on(k) ? ' on' : ''}" data-k="${k}" role="button" tabindex="0" aria-pressed="${on(k)}" aria-label="${name || k}">` +
      (name ? `<rect x="${x - r}" y="${y - ROW / 2}" width="${360 - x + r}" height="${ROW}"/>` : '') +
      `<circle cx="${x}" cy="${y}" r="${r}"/><use href="#${k.at(-1)}" x="${x - r * 0.62}" y="${y - r * 0.62}" width="${r * 1.24}" height="${r * 1.24}"/>` +
      (name
        ? `<text x="${x + r + 9}" y="${y + 6}">${name}${seen.includes(k) ? '<tspan dx="6">★</tspan>' : ''}</text>`
        : '') +
      `</g>`
    );
  });
  return `<svg viewBox="0 0 360 ${height}" role="group" aria-label="Spell tree">${lines.join('')}${nodes.join('')}</svg>`;
}
