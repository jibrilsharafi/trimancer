import test from 'node:test';
import assert from 'node:assert/strict';
import { shareText, whatsApp } from '../js/core/share.js';
import * as SIM from '../js/sim/index.js';

const match = (mage, world) => {
  const w = { map: 4, skill: 2, custom: null, mages: Array(30).fill({}), ...world },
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
  assert.match(text, /I placed 12 of 30 in Wizard Rage \(A & B, online\)/);
  assert.match(text, /1 kill,/);
  assert.match(text, /💧 level 2\n/);
  assert.doesNotMatch(text, /undefined|false/);
});

test('the WhatsApp link carries the whole message', () => {
  const text = shareText(...match({}, { custom: { name: 'A & B #1' } }), false);
  assert.equal(new URL(whatsApp(text)).searchParams.get('text'), text);
});
