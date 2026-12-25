// Compact, deterministic arena blueprint shared by the editor and the room protocol: one letter per tile.
import { H, rnd } from './math.js';

export const CUSTOM_BASE = 3; // built on the ground of the Courtyard
export const GRID_SIZE = 9;
export const CENTER = Math.floor(GRID_SIZE ** 2 / 2); // always a shrine
export const EMPTY_GRID = '.'.repeat(GRID_SIZE ** 2);
export const CUSTOM_MAGES = [8, 12, 20, 32];
const CELL = 7, // metres
  HALF = (GRID_SIZE - 1) / 2;

const isGrid = g => typeof g === 'string' && g.length === GRID_SIZE ** 2 && /^[.wrbilps]+$/.test(g) && g[CENTER] === '.';

export function cleanCustom(value) {
  if (!value || !isGrid(value.grid)) return null;
  const name = typeof value.name === 'string' ? value.name.trim().slice(0, 24) : '';
  return {
    name: name || 'My arena',
    grid: value.grid,
    mages: CUSTOM_MAGES.includes(value.mages) ? value.mages : 12,
  };
}

export const cleanFocus = value => (Number.isInteger(value) && value >= 0 && value <= 4 ? value : 2);

const at = i => [i % GRID_SIZE, Math.floor(i / GRID_SIZE)];
const isWall = (grid, x, y) => x >= 0 && y >= 0 && x < GRID_SIZE && y < GRID_SIZE && grid[y * GRID_SIZE + x] === 'w';

/** Tiles that walls cut off from the rest. Walls side by side join, walls corner to corner leave a gap. */
export function sealedTiles(grid) {
  const seen = new Set(),
    todo = [];
  const visit = (x, y) => {
    const i = y * GRID_SIZE + x;
    if (x < 0 || y < 0 || x >= GRID_SIZE || y >= GRID_SIZE || seen.has(i) || grid[i] === 'w') return;
    seen.add(i);
    todo.push(i);
  };
  // Everyone can walk around the outside of the grid
  for (let i = 0; i < GRID_SIZE; i++)
    for (const [x, y] of [
      [i, 0],
      [i, GRID_SIZE - 1],
      [0, i],
      [GRID_SIZE - 1, i],
    ])
      visit(x, y);
  while (todo.length) {
    const [x, y] = at(todo.pop());
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) visit(x + a, y + b);
  }
  return [...grid].flatMap((tile, i) => (tile === 'w' || seen.has(i) ? [] : [i]));
}

export function placeTiles(w, grid) {
  for (let i = 0; i < grid.length; i++) {
    const tile = grid[i],
      [gx, gy] = at(i),
      x = (gx - HALF) * CELL,
      z = (gy - HALF) * CELL;
    if (tile === 'w') {
      const right = isWall(grid, gx + 1, gy),
        down = isWall(grid, gx, gy + 1),
        side = right || isWall(grid, gx - 1, gy),
        pole = down || isWall(grid, gx, gy - 1);
      w.walls.push({ x, z, a: pole && !side ? 1.571 : 0 });
      // Blocks up to the next wall tile, close enough that nobody slips through
      for (let d = CELL / 4; d < CELL - 0.1; d += CELL / 4) {
        if (right) w.walls.push({ x: x + d, z, a: 0 });
        if (down) w.walls.push({ x, z: z + d, a: 1.571 });
      }
      if (!side && !pole) for (const d of [-1.75, 1.75]) w.walls.push({ x: x + d, z, a: 0 });
    } else if (tile === 'p') {
      const l = H(x, z);
      w.pads.push({ x, z, dx: -x / l, dz: -z / l }); // throws you toward the center
    } else if (tile === 's') w.shrines.push({ x, z, p: 0, by: -1, cool: 0 });
    else if (tile === 'r') {
      const turn = rnd(w) * 6.283;
      for (let k = 0; k < 3; k++) {
        const a = turn + k * 2.0944,
          r = 0.8 + rnd(w) * 0.7;
        w.rocks.push({
          id: w.nid++,
          x: x + Math.cos(a) * 2.1,
          z: z + Math.sin(a) * 2.1,
          r,
          k: k ? 0 : 1,
          b: 'M',
          hp: r * 42,
        });
      }
    } else if (tile !== '.') {
      const [t, r] = { b: ['bush', 3.2], i: ['ice', 4], l: ['lava', 3.1] }[tile];
      w.areas.push({ x, z, t, r });
    }
  }
}
