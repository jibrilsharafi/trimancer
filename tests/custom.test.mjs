import test from 'node:test';
import assert from 'node:assert/strict';
import { CENTER, cleanCustom, EMPTY_GRID, GRID_SIZE, sealedTiles } from '../js/sim/custom.js';
import { WR } from '../js/sim/constants.js';
import { create, step } from '../js/sim/index.js';

/** Draws tiles on an empty grid: grid({ w: [[x, y], ...] }). */
const grid = tiles => {
  const g = [...EMPTY_GRID];
  for (const [tile, list] of Object.entries(tiles)) for (const [x, y] of list) g[y * GRID_SIZE + x] = tile;
  return g.join('');
};
const row = (y, from, to) => Array.from({ length: to - from + 1 }, (_, i) => [from + i, y]);
const world = (g, more) => create({ seed: 33, custom: { name: 'Test', grid: g, mages: 12 }, player: 'F', ...more });

test('host and guest build the same arena from the blueprint', () => {
  const custom = { name: 'Test', mages: 20, grid: grid({ w: [[0, 0]], b: [[1, 0]], i: [[2, 0]], l: [[3, 0]], r: [[5, 0]], p: [[6, 0]], s: [[7, 0]] }) };
  const opts = { seed: 33, custom, skill: 3, humans: ['F', 'W'], focuses: [0, 4] };
  const host = create(opts),
    guest = create({ ...opts, custom: JSON.parse(JSON.stringify(cleanCustom(custom))) });
  assert.deepEqual(host, guest);
  assert.equal(host.mages.length, 20);
  assert.equal(host.mages[1].focus, 4);
  assert.deepEqual(host.areas.map(a => a.t), ['bush', 'ice', 'lava']);
  assert.equal(host.pads.length, 1);
  assert.equal(host.shrines.length, 2);
  for (let i = 0; i < 600; i++) step(host, {}, 1 / 30);
  assert.ok(host.mages.every(m => Number.isFinite(m.x) && Number.isFinite(m.z)));
});

test('blueprints with a wrong shape are refused', () => {
  for (const bad of [null, {}, { grid: '.' }, { grid: 'x'.repeat(GRID_SIZE ** 2) }, { grid: 'w'.repeat(GRID_SIZE ** 2) }])
    assert.equal(cleanCustom(bad), null);
  assert.equal(cleanCustom({ grid: EMPTY_GRID, mages: 5000 }).mages, 12);
});

test('nobody walks through walls painted side by side', () => {
  for (const turned of [false, true]) {
    const line = row(2, 0, GRID_SIZE - 1).map(([x, y]) => (turned ? [y, x] : [x, y])),
      w = world(grid({ w: line })),
      wall = turned ? 'x' : 'z',
      along = turned ? 'z' : 'x',
      at = -14; // third row, 7 metres a tile
    w.mages.length = 1;
    w.gems = [];
    const m = w.mages[0];
    for (let s = -28; s <= 28; s += 0.5) {
      Object.assign(m, { [along]: s, [wall]: at + 3, vx: 0, vz: 0, kx: 0, kz: 0, hp: 300, alive: true });
      for (let i = 0; i < 60; i++) {
        w.over = true;
        step(w, { 0: { x: turned ? -1 : 0, z: turned ? 0 : -1 } }, 1 / 30);
      }
      assert.ok(m[wall] > at, `slipped through at ${s}`);
    }
  }
});

test('walls that touch only at a corner leave room to pass', () => {
  const w = world(grid({ w: [[3, 2], [4, 3]] }));
  const gap = Math.min(...w.walls.flatMap(a => w.walls.filter(b => b.z > a.z + 1).map(b => Math.hypot(a.x - b.x, a.z - b.z))));
  assert.ok(gap > 2 * (WR + 0.55));
});

test('closed rooms are found', () => {
  const ring = [];
  for (let i = 3; i < 6; i++) for (let j = 3; j < 6; j++) if (i !== 4 || j !== 4) ring.push([i, j]);
  assert.deepEqual(sealedTiles(grid({ w: ring })), [CENTER]);
  assert.deepEqual(sealedTiles(grid({ w: ring.slice(1) })), [], 'a missing corner is a way out');
  assert.deepEqual(sealedTiles(EMPTY_GRID), []);
});

test('the focus slider changes which upgrades come up', () => {
  const share = focus => {
    let n = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const w = create({ seed, map: 3, player: 'F', focuses: [focus] }),
        m = w.mages[0];
      m.lvl = 2;
      step(w, {}, 1 / 60);
      n += m.offer.filter(o => ['hp', 'move', 'style'].includes(o)).length;
    }
    return n;
  };
  const [attack, even, survive] = [0, 2, 4].map(share);
  assert.ok(attack < even && even < survive, `${attack} ${even} ${survive}`);
});

test('levels and shrines stay off in practice and work in the tutorial', () => {
  for (const school of [false, true]) {
    const w = create({ seed: 5, player: 'F', practice: true }),
      m = w.mages[0];
    if (school) w.school = true;
    Object.assign(m, { x: 0, z: 0, xp: 5 });
    for (let i = 0; i < 240; i++) step(w, { 0: { x: 0, z: 0 } }, 1 / 60);
    assert.equal(m.lvl > 1, school);
    assert.equal(w.shrines[0].cool > 0, school);
  }
});
