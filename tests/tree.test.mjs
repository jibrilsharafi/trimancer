import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { NAMES, create, step, ultCooldown } from '../js/sim/index.js';
import { tree } from '../js/ui/tree.js';
import { draw } from '../tools/tree.mjs';

test('the spell tree in the readme matches the game (npm run tree redraws it)', async () => {
  const saved = await readFile(new URL('../docs/spell-tree.svg', import.meta.url), 'utf8');
  assert.equal(saved.replaceAll('\r\n', '\n'), await draw());
});

test('the guide tree shows every spell, one chosen path and the completed ones', () => {
  const svg = tree('WFE', ['FFF']);
  for (const name of Object.values(NAMES)) assert.ok(svg.includes(`aria-label="${name}"`), name);
  assert.equal(svg.match(/aria-pressed="true"/g).length, 3);
  assert.equal(svg.match(/class="seen"/g).length, 1);
});

test('ultimates come back quickly in practice only', () => {
  const cast = practice => {
    const w = create({ seed: 1, player: 'FWEE', practice }),
      m = w.mages[0];
    step(w, { 0: { x: 1, z: 0, ult: true } }, 1 / 60);
    assert.ok(m.ucd > 0);
    return ultCooldown(w, m);
  };
  assert.ok(cast(true) < 5);
  assert.equal(cast(false), 16);
});
