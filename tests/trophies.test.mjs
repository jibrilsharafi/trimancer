import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { save } from '../js/core/save.js';
import { did, importHistory, settle, watchMatch } from '../js/core/tally.js';
import { award, reached, tally, TROPHIES, won } from '../js/core/trophies.js';
import { create, step } from '../js/sim/index.js';

beforeEach(() => {
  for (const k of Object.keys(save)) delete save[k];
  Object.assign(save, { seen: [], wins: 0, runs: [], beaten: {} });
  importHistory();
});

/** A bare match on Courtyard: you and one enemy six meters apart. */
function match(more = {}) {
  const w = create({ seed: 4, map: 3, player: 'F', pets: ['golem'], ...more });
  w.mages.length = 2;
  for (const k of ['rocks', 'areas', 'walls', 'pads', 'gems', 'hearts', 'shrines']) w[k] = [];
  Object.assign(w.mages[0], { x: 0, z: 0 });
  Object.assign(w.mages[1], { x: 6, z: 0 });
  return w;
}
const see = (w, ...ev) => {
  w.ev = ev;
  watchMatch(w, w.mages[0], 1 / 60);
};
const end = (w, place, more = {}) => {
  w.over = true;
  Object.assign(w.mages[0], { place, kills: 3, ...more });
  see(w);
  return settle(w, w.mages[0]).map(t => t.id);
};

test('a new player has nothing, and ids are unique', () => {
  assert.deepEqual(TROPHIES.filter(t => won(t.id)), []);
  assert.equal(new Set(TROPHIES.map(t => t.id)).size, TROPHIES.length);
  for (const t of TROPHIES) assert.equal(reached(t), 0, t.id);
});

test('the first match gives its trophy once', () => {
  assert.deepEqual(end(match(), 7), ['play1']);
  assert.deepEqual(end(match(), 7), []);
  assert.equal(tally().losses, 2);
});

test('a win counts its element, pet, health, kills and ultimate', () => {
  save.wins = 1;
  const got = end(match(), 1, { hp: 60, kills: 1, picks: 'FFFF' });
  assert.deepEqual(got.sort(), ['close', 'noult', 'peace', 'play1', 'win1']);
  assert.deepEqual([tally().elements, tally().pets], [['F'], ['golem']]);
});

test('no ultimate means you had one and kept it', () => {
  assert.ok(!end(match(), 1, { picks: 'FFF' }).includes('noult'));
  const w = match();
  see(w, { t: 'ult', id: 0, k: 'FFFF' });
  assert.ok(!end(w, 1, { picks: 'FFFF' }).includes('noult'));
  assert.ok(won('ult1'));
});

test('only what you do counts', () => {
  const w = match();
  see(w, { t: 'gem', id: 0 }, { t: 'gem', id: 1 }, { t: 'steam', id: 1, by: 0 }, { t: 'magma', id: 0, by: 1 });
  assert.equal(tally().gems, 1);
  assert.deepEqual(tally().reactions, ['steam']);
});

test('two quick kills are a double, slow ones are not', () => {
  const w = match();
  w.t = 10;
  see(w, { t: 'die', id: 1, by: 0 });
  w.t = 14;
  see(w, { t: 'die', id: 1, by: 0 });
  assert.ok(!tally().done.includes('double'));
  w.t = 16;
  see(w, { t: 'die', id: 1, by: 0 });
  assert.ok(tally().done.includes('double'));
  assert.equal(tally().kills, 3);
});

test('the storm counts only outside its ring, lava does not', () => {
  const w = match();
  see(w, { t: 'die', id: 0, by: -1 });
  assert.ok(!tally().done.includes('storm'));
  w.mages[0].x = w.ring + 2;
  see(w, { t: 'die', id: 0, by: -1 });
  assert.ok(tally().done.includes('storm'));
});

test('bush time is one match long, and mist is not a bush', () => {
  const w = match();
  w.mages[0].hid = true;
  for (let i = 0; i < 600; i++) see(w);
  assert.ok(Math.abs(tally().bestBush - 10) < 0.1);
  w.mages[0].mist = 1;
  for (let i = 0; i < 600; i++) see(w);
  assert.ok(Math.abs(tally().bestBush - 10) < 0.1);
  const next = match();
  next.mages[0].hid = true;
  see(next);
  assert.ok(Math.abs(tally().bestBush - 10) < 0.1);
});

test('a real match tells who caused a reaction', () => {
  const w = match({ humans: ['W', 'F'], player: undefined });
  const [me, foe] = w.mages;
  Object.assign(me, { fx: 1, fz: 0, cd: 0 });
  foe.burn = 5;
  const by = [];
  for (let i = 0; i < 90; i++) {
    step(w, { 0: { x: 0, z: 0, fire: true } }, 1 / 60);
    by.push(...w.ev.splice(0).filter(e => e.t === 'steam').map(e => e.by));
  }
  assert.equal(by[0], 0);
});

test('older players get what their history proves and keep their look', () => {
  for (const k of Object.keys(save)) delete save[k];
  const run = { pl: 1, of: 12, hu: 1, k: 6, pk: 'EFF', by: '' };
  Object.assign(save, { seen: [], wins: 6, runs: [run, { ...run, pl: 2, k: 0 }], beaten: { 3: 2 }, hat: 2 });
  importHistory();
  for (const id of ['play1', 'win1', 'win5', 'kills5', 'second', 'hard']) assert.ok(won(id), id);
  assert.ok(!won('win25'));
  assert.deepEqual(save.kept, { pet: 'owl', hat: 2 });
  const before = structuredClone(save.tally);
  importHistory();
  assert.deepEqual(save.tally, before);
});

test('the platinum needs every other one', () => {
  for (const t of TROPHIES.slice(0, -2)) save.trophies[t.id] = 1;
  assert.deepEqual(award(), []);
  assert.equal(TROPHIES.at(-2).id, 'friend');
  did('friend');
  assert.ok(won('platinum'));
});
