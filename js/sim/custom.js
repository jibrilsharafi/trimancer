// Compact, deterministic arena blueprint shared by the editor and room protocol.
export const CUSTOM_BASE = 3;
export const GRID_SIZE = 7;
export const CENTER = Math.floor(GRID_SIZE ** 2 / 2);
export const TILES = { '.': 'Open ground', w: 'Wall', b: 'Bush', i: 'Ice', l: 'Lava' };
export const EMPTY_GRID = '.'.repeat(GRID_SIZE ** 2);

export function cleanCustom(value) {
  if (!value || typeof value.grid !== 'string' || !/^[.wbil]{49}$/.test(value.grid)) return null;
  if (value.grid[CENTER] !== '.') return null;
  const name = typeof value.name === 'string' ? value.name.trim().slice(0, 24) : '';
  const mages = Number.isInteger(value.mages) ? Math.min(32, Math.max(12, value.mages)) : 12;
  return { name: name || 'Custom arena', grid: value.grid, mages };
}

export function placeTiles(w, grid) {
  for (let i = 0; i < grid.length; i++) {
    const tile = grid[i];
    if (tile === '.') continue;
    const x = (i % GRID_SIZE - 3) * 9;
    const z = (Math.floor(i / GRID_SIZE) - 3) * 9;
    if (tile === 'w') {
      for (const dx of [-1.6, 0, 1.6]) w.walls.push({ x: x + dx, z, a: 0 });
    } else {
      w.areas.push({ x, z, t: { b: 'bush', i: 'ice', l: 'lava' }[tile], r: 3.2 });
    }
  }
}

export const cleanFocus = value => (Number.isInteger(value) && value >= 0 && value <= 4 ? value : 2);
