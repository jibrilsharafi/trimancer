// Arena editor: pick a tile, then tap or drag over the grid.
import { $, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { customUnlocked } from '../core/progress.js';
import { save, store } from '../core/save.js';
import { CENTER, cleanCustom, CUSTOM_MAGES, EMPTY_GRID, GRID_SIZE, sealedTiles } from '../sim/custom.js';
import { demo } from './flow.js';

const TILES = {
  w: ['wall', t('Wall')],
  r: ['rocks', t('Rocks')],
  b: ['bush', t('Bush')],
  i: ['ice', t('Ice')],
  l: ['lava', t('Lava')],
  p: ['pad', t('Jump')],
  s: ['shrine', t('Shrine')],
  '.': ['grass', t('Erase')],
};

/** Arenas drawn on the first, smaller grid keep their place in the middle. */
const widen = grid => {
  if (typeof grid !== 'string' || grid.length !== 49) return grid;
  const edge = '.'.repeat(GRID_SIZE);
  return edge + grid.match(/.{7}/g).map(row => `.${row}.`).join('') + edge;
};
/** The saved arena, or an empty one. */
export const arena = () =>
  cleanCustom(save.customArena && { ...save.customArena, grid: widen(save.customArena.grid) }) ||
  cleanCustom({ grid: EMPTY_GRID });

let brush = 'w',
  painting = null; // pointer that is drawing

export const tileLook = (tile, i) => `tile-${TILES[i === CENTER ? 's' : tile][0]}`;

const change = changes => {
  save.customArena = cleanCustom({ ...arena(), ...changes });
  store();
};

function draw() {
  const { grid, mages } = arena();
  [...$('mapGrid').children].forEach((b, i) => {
    const name = TILES[i === CENTER ? 's' : grid[i]][1];
    b.className = tileLook(grid[i], i);
    b.setAttribute(
      'aria-label',
      t('Row {row}, column {column}: {tile}', {
        row: Math.floor(i / GRID_SIZE) + 1,
        column: (i % GRID_SIZE) + 1,
        tile: i === CENTER || grid[i] !== '.' ? name : t('Grass'),
      }),
    );
  });
  for (const b of $('brush').children) b.setAttribute('aria-pressed', b.dataset.tile === brush);
  for (const b of $('arenaMages').children) b.setAttribute('aria-pressed', Number(b.dataset.n) === mages);
  const closed = sealedTiles(grid).length > 0;
  $('arenaNote').textContent = t(
    closed
      ? 'Some ground is closed in by walls. Open a gap to play here.'
      : 'Tap or drag to paint. The shrine in the middle always stays.',
  );
}

function paint(i) {
  const { grid } = arena();
  if (i < 0 || i === CENTER || grid[i] === brush) return;
  change({ grid: grid.slice(0, i) + brush + grid.slice(i + 1) });
  draw();
}

/** A new arena, the same seen from both sides, that never closes anyone in. */
function surprise() {
  for (;;) {
    const tiles = [...EMPTY_GRID];
    const put = (i, tile) => {
      if (i !== CENTER) tiles[i] = tiles[tiles.length - 1 - i] = tile;
    };
    const any = n => Math.floor(Math.random() * n);
    for (let k = 0; k < 4; k++) {
      let x = any(GRID_SIZE),
        y = any(5);
      const across = any(2);
      for (let n = 2 + any(3); n--; ) {
        if (x < GRID_SIZE && y < GRID_SIZE) put(y * GRID_SIZE + x, 'w');
        if (across) x++;
        else y++;
      }
    }
    for (const tile of 'rrrbbbiillp') put(any(CENTER), tile);
    const grid = tiles.join('');
    if (!sealedTiles(grid).length) return grid;
  }
}

function open() {
  $('arenaName').value = arena().name;
  draw();
  show('custom');
  $('custom').scrollTop = 0;
}

export function initCustom() {
  const grid = $('mapGrid');
  grid.innerHTML = '<button></button>'.repeat(GRID_SIZE ** 2);
  grid.children[CENTER].disabled = true;
  $('brush').innerHTML = Object.entries(TILES)
    .map(([tile, [look, name]]) => `<button data-tile="${tile}"><i class="tile-${look}"></i>${name}</button>`)
    .join('');
  $('arenaMages').innerHTML = CUSTOM_MAGES.map(n => `<button data-n="${n}">${n}</button>`).join('');
  $('home').addEventListener('click', e => e.target.closest('.on .edit') && open());
  $('arenaDone').onclick = demo; // back home, with the arena as it is now
  $('arenaName').onchange = () => {
    change({ name: $('arenaName').value });
    $('arenaName').value = arena().name;
  };
  $('arenaMages').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    change({ mages: Number(b.dataset.n) });
    draw();
  };
  $('brush').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    brush = b.dataset.tile;
    draw();
  };
  // The finger may move faster than its events, so fill in the tiles between two of them
  let last = null;
  const under = e => {
    const r = grid.getBoundingClientRect(),
      x = Math.floor(((e.clientX - r.left) / r.width) * GRID_SIZE),
      y = Math.floor(((e.clientY - r.top) / r.height) * GRID_SIZE);
    return { x, y };
  };
  const stroke = e => {
    const to = under(e),
      a = last || to,
      n = Math.max(1, Math.abs(to.x - a.x), Math.abs(to.y - a.y));
    for (let k = 0; k <= n; k++) {
      const x = Math.round(a.x + ((to.x - a.x) * k) / n),
        y = Math.round(a.y + ((to.y - a.y) * k) / n);
      if (x >= 0 && y >= 0 && x < GRID_SIZE && y < GRID_SIZE) paint(y * GRID_SIZE + x);
    }
    last = to;
  };
  grid.addEventListener('pointerdown', e => {
    if (e.button || painting !== null) return;
    painting = e.pointerId;
    last = null;
    grid.setPointerCapture(e.pointerId);
    stroke(e);
  });
  grid.addEventListener('pointermove', e => {
    if (e.pointerId === painting) stroke(e);
  });
  for (const type of ['pointerup', 'pointercancel'])
    grid.addEventListener(type, e => {
      if (e.pointerId === painting) painting = null;
    });
  grid.addEventListener('click', e => {
    if (e.detail === 0) paint([...grid.children].indexOf(e.target)); // keyboard and screen readers
  });
  $('clearMap').onclick = () => {
    change({ grid: EMPTY_GRID });
    draw();
  };
  $('mixMap').onclick = () => {
    change({ grid: surprise() });
    draw();
  };
}

/** The saved arena, ready to play, or null while it is locked or closed in. */
export const myArena = () => {
  const a = arena();
  return customUnlocked() && !sealedTiles(a.grid).length ? a : null;
};
