// Map previews and shared home/lobby selection.
import * as SIM from '../sim/index.js';
import { MAPS, SKILL } from '../core/content.js';
import { $ } from '../core/dom.js';
import { mapUnlocked, selectedMap, selectedSkill, skillUnlocked } from '../core/progress.js';
import { save, store } from '../core/save.js';
import { mode, net, seed, setSeed, setWorld } from '../core/state.js';
import { buildWorld } from '../render/world.js';

const previews = new Map();
const themes = ['#417457', '#987d5d', '#985938', '#4b805e', '#79aab5'];
const features = ['Mixed biomes', 'Maze walls', 'Lava rivers', 'Hedge rings', 'Slippery ice'];
const tiles = { lava: '#ff8340', ice: '#b5e7ee', bush: '#214739' };
const cursors = new WeakMap();

export const mapNow = () => (net && !net.host ? net.mp ?? SIM.BY_SIZE[0] : selectedMap());

function preview(canvas, map) {
  if (!previews.has(map)) previews.set(map, SIM.create({ seed: 35, map }));
  const w = previews.get(map), a = SIM.ARENA[map], ctx = canvas.getContext('2d');
  ctx.fillStyle = '#10282d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  const scale = 47 / Math.max(a.hx, a.hz);
  ctx.scale(scale, scale);
  ctx.fillStyle = themes[map];
  if (a.r) {
    ctx.beginPath();
    ctx.arc(0, 0, a.hx, 0, Math.PI * 2);
    ctx.fill();
  } else ctx.fillRect(-a.hx, -a.hz, a.hx * 2, a.hz * 2);
  for (const tile of w.areas) {
    ctx.fillStyle = tiles[tile.t];
    ctx.beginPath();
    ctx.arc(tile.x, tile.z, tile.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#182a2c';
  for (const wall of w.walls) ctx.fillRect(wall.x, wall.z, 2 / scale, 2 / scale);
  ctx.fillStyle = '#ffe08a';
  for (const shrine of w.shrines) ctx.fillRect(shrine.x - 2 / scale, shrine.z - 2 / scale, 4 / scale, 4 / scale);
}

function card(d, move = 0, focus = '') {
  const maps = SIM.BY_SIZE;
  const guest = !!(net && !net.host);
  const selected = maps.indexOf(mapNow());
  const cursor = guest ? selected : ((cursors.get(d) ?? selected) + move + maps.length) % maps.length;
  cursors.set(d, cursor);
  const map = maps[cursor];
  const locked = !mapUnlocked(map);
  d.classList.add('map-browser');
  d.innerHTML = `<div class="map-card">
    <canvas aria-hidden="true" width="145" height="104"></canvas>
    <div><strong>${MAPS[map]}</strong><small>${SIM.ARENA[map].mages} mages · ${features[map]}</small>
    ${guest ? '' : `<nav aria-label="Browse maps">
    <button data-turn="-1" aria-label="Previous map">‹</button>
    <button data-m="${map}" aria-pressed="${selected === cursor}" ${locked ? 'disabled' : ''}>${locked ? 'Locked' : selected === cursor ? 'Selected' : 'Select'}</button>
    <button data-turn="1" aria-label="Next map">›</button></nav>
    ${locked ? `<small>Win on ${MAPS[maps[cursor - 1]]} to unlock</small>` : ''}`}
    </div></div>`;
  preview(d.querySelector('canvas'), map);
  if (focus) d.querySelector(focus)?.focus({ preventScroll: true });
}

export function drawMaps() {
  $('tag').textContent = `${SIM.ARENA[selectedMap()].mages} mages, one storm. You cast where you walk.`;
  for (const d of document.querySelectorAll('.skill')) {
    d.hidden = !!(net && !net.host);
    d.innerHTML = SKILL.map((n, i) => {
      const unlocked = skillUnlocked(i);
      return `<button data-k="${i}" aria-pressed="${i === selectedSkill()}" ${unlocked ? '' : 'disabled'}>${n}${unlocked ? '' : `<small>Win on ${SKILL[i - 1]}</small>`}</button>`;
    }).join('');
  }
  for (const d of document.querySelectorAll('.maps:not(.skill)')) card(d);
}

export function initMaps() {
  addEventListener('click', e => {
    const b = e.target.closest('.maps button');
    if (!b || (net && !net.host)) return;
    if (b.dataset.turn) {
      card(b.closest('.map-browser'), Number(b.dataset.turn), `[data-turn="${b.dataset.turn}"]`);
      return;
    }
    const screen = b.closest('.screen').id;
    if (b.dataset.k) {
      if (!skillUnlocked(Number(b.dataset.k))) return;
      save.skill = Number(b.dataset.k);
    } else {
      const map = Number(b.dataset.m);
      if (!mapUnlocked(map)) return;
      save.map = map;
      for (const d of document.querySelectorAll('.map-browser')) cursors.set(d, SIM.BY_SIZE.indexOf(map));
      if (net) net.rm.presence({ mp: map });
      if (mode === 'demo') {
        setWorld(SIM.create({ seed: setSeed(seed + 1), map }));
        buildWorld();
      }
    }
    store();
    drawMaps();
    const selector = b.dataset.k ? `#${screen} [data-k="${b.dataset.k}"]` : `#${screen} [data-m="${b.dataset.m}"]`;
    document.querySelector(selector)?.focus({ preventScroll: true });
  });
  for (const d of document.querySelectorAll('.maps:not(.skill)')) {
    let start = null;
    d.addEventListener('pointerdown', e => {
      if (!e.target.closest('button')) start = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    d.addEventListener('pointercancel', () => (start = null));
    d.addEventListener('pointerup', e => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      start = null;
      if (Math.abs(dx) >= 35 && Math.abs(dx) > Math.abs(dy)) card(d, dx < 0 ? 1 : -1);
    });
  }
}
