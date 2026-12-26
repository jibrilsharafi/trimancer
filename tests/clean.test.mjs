import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanInput, fromGuest } from '../js/net/clean.js';
import { queueEvents, hostInputs } from '../js/net/host.js';
import { setNet, setWorld } from '../js/core/state.js';
import * as SIM from '../js/sim/index.js';

test('strange values from a guest become harmless', () => {
  const evil = JSON.parse('{"nm":{"toString":1},"el":"FW","cc":["IT"],"pet":"dragon","i":[1,1e999],"r":"h","g":{}}');
  assert.deepEqual(fromGuest(evil), { nm: 'Mage', el: 'F', cc: '', pet: '', i: [1, 0, -100, -100, 0, 0, -1, 0, 0, 0, -1, 0] });
  assert.ok(fromGuest({ nm: 'a'.repeat(1e6) }).nm.length <= 12);
  assert.deepEqual(fromGuest(null), {});
  assert.equal(cleanInput('hello'), null);
});

test('a guest cannot stop the match of the host', () => {
  const w = SIM.create({ seed: 3, map: 3, humans: ['F', 'W'] });
  for (const bad of [
    [7, 1, 1e999, -1e999, 1, 1, 1e999, 1e999, 30000, 1, 1e9, 0.5],
    [7, -5, 'x', {}, [], 'a', null, null, -1e9, 0, -7, 'word'],
  ]) {
    setWorld(w);
    setNet({
      gid: 7, ids: ['host', 'g1'], ack: {}, gone: {}, lines: [], look: {}, said: {}, saidAt: {}, sq: 0, rocks: [...w.rocks],
      rm: { peers: () => [{ peer: 'g1', presence: fromGuest(JSON.parse(JSON.stringify({ i: bad }).replaceAll('null', '1e999'))) }] },
    });
    for (let i = 0; i < 60; i++) {
      const o = hostInputs({ x: 0, z: 0 });
      SIM.step(w, o, 1 / 60);
      queueEvents();
      w.ev.length = 0;
    }
    assert.ok(Number.isFinite(w.mages[1].x) && Number.isFinite(w.mages[1].z));
  }
});
