// One picture for each ultimate, drawn like its effect in js/sim/ultimates.js.
// The dot is your mage: in the middle when the effect goes all around, at the bottom when it goes where you look.
const n1 = v => +v.toFixed(1),
  at = (a, r, x = 12, y = 12) => `${n1(x + Math.sin(a) * r)} ${n1(y - Math.cos(a) * r)}`, // angle 0 is up
  turn = (n, fn, o = 0) => Array.from({ length: n }, (_, i) => fn(o + (i / n) * 2 * Math.PI, i)).join('');

const dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`,
  line = (d, wide = 2) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round"/>`,
  fill = d => `<path d="${d}"/>`,
  ring = (r, dash = '') => `<circle cx="12" cy="12" r="${r}" fill="none" stroke="currentColor" stroke-width="2"${dash && ` stroke-dasharray="${dash}"`}/>`;
const AROUND = dot(12, 12, 2.4),
  AHEAD = dot(12, 21.2, 2.4);

/** A line that opens out from the center, from angle `from` for `turns` turns. */
const spiral = (x, y, r0, r1, turns, from = 0) =>
  'M' + Array.from({ length: 25 }, (_, i) => at(from + (i / 24) * turns * 2 * Math.PI, r0 + ((r1 - r0) * i) / 24, x, y)).join('L');
const jagged = (n, r, dent) => `M${Array.from({ length: n * 2 }, (_, i) => at((i / n) * Math.PI, i % 2 ? r - dent : r)).join('L')}Z`;
const meteor = (x, y) => dot(x, y, 2.1) + line(`M${x + 1.6} ${y - 1.8}l2.400-2.700`, 1.8);
const spike = (x, y) => fill(`M${x - 2.3} ${y}L${x} ${y - 5.6}L${x + 2.3} ${y}Z`);

export const ULT_ICONS = {
  // All around
  FFFF: AROUND + turn(8, (a, i) => fill(`M${at(a - 0.3, 5)}L${at(a, i % 2 ? 9.4 : 12)}L${at(a + 0.3, 5)}Z`)),
  FFFW: AROUND + [[5, 5, 2.7], [13.5, 4, 1.8], [20, 8.5, 2.7], [19, 18, 2.2], [10.5, 20.3, 2.7], [3.6, 14.5, 2]].map(q => dot(...q)).join(''),
  FFWW: AROUND + line(spiral(12, 12, 4.4, 10.8, 1.1), 2.2) + line(spiral(12, 12, 4.4, 10.8, 1.1, Math.PI), 2.2),
  FFEE: dot(12, 12, 1.8) + ring(4.6, '2.400 2.400') + ring(7.8, '3 3.100') + ring(11, '3.500 3.410'),
  FWWW: AROUND + turn(6, a => line(`M${at(a - 0.36, 6.4)}Q${at(a, 8.4)} ${at(a + 0.36, 6.4)}M${at(a - 0.36, 10)}Q${at(a, 12.4)} ${at(a + 0.36, 10)}`, 1.9)),
  FWEE: AROUND + turn(4, a => line(`M${at(a, 4.6)}L${at(a + 0.24, 7)}L${at(a - 0.16, 8.6)}L${at(a, 11.2)}`, 2.2)) + turn(4, a => dot(...at(a, 8.6).split(' '), 1.5), Math.PI / 4),
  WWWW: turn(6, a => line(`M12 12L${at(a, 11)}M${at(a - 0.32, 9.6)}L${at(a, 6.6)}L${at(a + 0.32, 9.6)}`, 1.9)) + AROUND,
  EEEE: AROUND + line(jagged(8, 7, 1.9), 1.9) + line(jagged(12, 11.2, 1.9), 1.9),
  // Where you look
  FFFE: AHEAD + meteor(5, 14) + meteor(16.5, 14.5) + meteor(10.5, 9) + meteor(18.5, 6.5) + meteor(4, 5.5),
  FFWE: AHEAD + line(spiral(12, 9, 0.6, 6, 1.7), 2) + dot(3.4, 4.5, 1.9) + dot(20.6, 4.5, 1.9) + dot(20, 14.6, 1.9) + dot(4, 14.6, 1.9),
  FWWE: AHEAD + line('M9.800 16.500h4.400M7.900 13h8.200M6 9.500h12', 2.2) + line('M7 5.500l5-4 5 4', 2.4),
  FEEE: AHEAD + fill('M12 18L7.500 13.500l3-2L7 7l4-1.500L12.500 0.500l1.500 5.500 3.500 2.500-3 3 2.500 3.500z'),
  WWWE: AHEAD + [4.5, 12, 19.5].map(x => spike(x, 17) + spike(x, 10.4)).join('') + line('M9 3.600l3-2.600 3 2.600', 2),
  WWEE: AHEAD + [-0.62, 0, 0.62].map(a => line(`M${at(a, 5, 12, 21)}L${at(a, 11.5, 12, 21)}`, 2) + line(`M${at(a - 0.24, 14.4, 12, 21)}Q${at(a, 20.5, 12, 21)} ${at(a + 0.24, 14.4, 12, 21)}`, 2.3)).join(''),
  WEEE: AHEAD + dot(12, 9, 3.2) + turn(6, a => line(`M${at(a - 0.26, 8.4, 12, 9)}L${at(a, 5.6, 12, 9)}L${at(a + 0.26, 8.4, 12, 9)}`, 2), Math.PI / 6),
};

export const ultIcon = recipe => `<svg class="i pic" viewBox="0 0 24 24" aria-hidden="true">${ULT_ICONS[recipe]}</svg>`;
