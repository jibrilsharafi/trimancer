import test from 'node:test';
import assert from 'node:assert/strict';
import { share, shareText } from '../js/core/share.js';
import * as SIM from '../js/sim/index.js';

const match = (mage, world) => {
  const w = { map: 4, skill: 2, custom: null, mages: Array.from({ length: 30 }, (_, i) => ({ bot: i > 1, human: i < 2 })), ...world },
    p = { place: 1, kills: 7, dealt: 1234.4, lvl: 14, picks: 'FFWE', ...mage };
  return [w, p, 200];
};

test('a win says where, how and with which spell', () => {
  const text = shareText(...match(), false);
  assert.match(text, /I beat 29 mages in Wizard Rage! \(Frozen Lake, Hard\)/);
  assert.match(text, /7 kills, 1234 damage, 3:20 survived/);
  assert.ok(text.includes(`🔥🔥💧⛰️ ${SIM.NAMES.FFW}, level 14, ultimate ${SIM.ULT[SIM.recipe('FFWE')]}`));
  assert.match(text, /https:\/\/jibrilsharafi\.github\.io\/wizard-rage\/$/);
});

test('a loss with an unfinished spell leaves nothing undefined', () => {
  const text = shareText(...match({ place: 12, kills: 1, picks: 'W', lvl: 2 }, { custom: { name: 'A & B' } }), true);
  assert.match(text, /I placed 12th in Wizard Rage \(A & B, online, 28 bots, 2 humans\)/);
  assert.match(text, /1 kill,/);
  assert.match(text, /💧 level 2\n/);
  assert.doesNotMatch(text, /undefined|false/);
});

test('sharing uses the menu of the phone, and copies where there is none', async t => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    set = value => Object.defineProperty(globalThis, 'navigator', { value, configurable: true });
  t.after(() => Object.defineProperty(globalThis, 'navigator', old));
  const sent = [],
    clipboard = { writeText: async text => sent.push(['copy', text]) },
    fail = name => async () => {
      throw Object.assign(Error(name), { name });
    };
  set({ clipboard, share: async ({ text }) => sent.push(['menu', text]) });
  assert.equal(await share({ text: 'a' }), false);
  set({ clipboard });
  assert.equal(await share({ text: 'b' }), true);
  set({ clipboard, share: fail('AbortError') });
  assert.equal(await share({ text: 'c' }), false);
  set({ clipboard, share: fail('NotAllowedError') });
  assert.equal(await share({ text: 'd' }), true);
  assert.deepEqual(sent, [['menu', 'a'], ['copy', 'b'], ['copy', 'd']]);
});
