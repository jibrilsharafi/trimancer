import { $, show } from '../core/dom.js';
import { customUnlocked } from '../core/progress.js';
import { save, store } from '../core/save.js';
import { CENTER, cleanCustom, EMPTY_GRID, GRID_SIZE, TILES } from '../sim/custom.js';
import { openLobby } from '../net/lobby.js';
import { prepare } from './flow.js';
import { start, trio } from './widgets.js';

const SYMBOLS = { '.': '·', w: '■', b: '♣', i: '❄', l: '≈' };
const arena = () => cleanCustom(save.customArena) || { name: 'Custom arena', grid: EMPTY_GRID, mages: 12 };

function paint(button, tile) {
  const index = Number(button.dataset.cell);
  button.dataset.tile = tile;
  button.textContent = index === CENTER ? '✦' : SYMBOLS[tile];
  button.setAttribute('aria-label',
    `Row ${Math.floor(index / GRID_SIZE) + 1}, column ${index % GRID_SIZE + 1}: ${index === CENTER ? 'Shrine' : TILES[tile]}`);
}

export function initCustom() {
  const grid = $('mapGrid');
  for (let i = 0; i < GRID_SIZE ** 2; i++) {
    const b = document.createElement('button');
    b.dataset.cell = i;
    b.disabled = i === CENTER;
    grid.append(b);
  }
  for (const [tile, title] of Object.entries(TILES)) $('brush').add(new Option(title, tile));
  $('brush').value = 'w';
  const update = changes => {
    save.customArena = cleanCustom({ ...arena(), ...changes });
    store();
  };
  $('toCustom').onclick = () => {
    const unlocked = customUnlocked();
    $('customTools').hidden = !unlocked;
    $('customLocked').hidden = unlocked;
    const map = arena();
    $('arenaName').value = map.name;
    $('arenaMages').value = map.mages;
    [...grid.children].forEach((b, i) => paint(b, map.grid[i]));
    show('custom');
  };
  $('arenaName').onchange = () => {
    update({ name: $('arenaName').value });
    $('arenaName').value = arena().name;
  };
  $('arenaMages').onchange = () => update({ mages: Number($('arenaMages').value) });
  grid.onclick = e => {
    const button = e.target.closest('button');
    if (!button || button.disabled) return;
    const tiles = [...arena().grid];
    const tile = $('brush').value;
    tiles[Number(button.dataset.cell)] = tile;
    update({ grid: tiles.join('') });
    paint(button, tile);
  };
  $('clearMap').onclick = () => {
    update({ grid: EMPTY_GRID });
    [...grid.children].forEach(b => paint(b, '.'));
  };
  $('customFriends').onclick = () => openLobby(true);
  trio('customFirst', 0, e => prepare(e, arena()), start);
}
