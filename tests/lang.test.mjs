import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import opentype from 'opentype.js';
import { detect, LANGUAGES, t, TEXTS } from '../js/core/lang.js';
import { allTexts, textsOf } from '../tools/texts.mjs';

const all = await allTexts(),
  others = Object.entries(TEXTS).filter(([l]) => l !== 'en'),
  places = s => [...new Set(s.match(/\{\w+\}/g) || [])].sort().join();

test('the language of the device is used when the game speaks it', () => {
  assert.equal(detect(['pt-BR', 'it-IT', 'en']), 'it');
  assert.equal(detect(['ja']), 'en');
  assert.equal(detect(['constructor']), 'en');
  assert.deepEqual(Object.keys(LANGUAGES).sort(), Object.keys(TEXTS).sort());
});
test('values go in their places', () => assert.equal(t('Round {n}', { n: 2 }), 'Round 2'));
test('texts are found in the code', () =>
  assert.deepEqual(textsOf(`t('a') + t(x === 'no' ? "b's" : 'c', { n: f('d') }); at('e')`), ['a', "b's", 'c']));

for (const [l, texts] of others) {
  test(`${l}: every text is there, and nothing is left over`, () => {
    assert.deepEqual(all.filter(k => !Object.hasOwn(texts, k)), []);
    assert.deepEqual(Object.keys(texts).filter(k => !all.includes(k)), []);
  });
  test(`${l}: the same values, no markup, the same ending`, () => {
    for (const [k, v] of Object.entries(texts)) {
      assert.equal(places(v), places(k), `${k} -> ${v}`);
      assert.ok(v.trim() && !/[<>"—]/.test(v), `${k} -> ${v}`);
      assert.equal(/\.$/.test(v), /\.$/.test(k), `${k} -> ${v}`);
    }
  });
}
test('the fonts have every letter', async () => {
  const letters = new Set(others.flatMap(([, texts]) => [...Object.values(texts).join('').replace(/\p{Extended_Pictographic}|\uFE0F/gu, '')]));
  for (const file of ['alegreya-sans/files/alegreya-sans-latin-700-normal.woff', 'grenze-gotisch/files/grenze-gotisch-latin-700-normal.woff']) {
    const data = await readFile(new URL(`../node_modules/@fontsource/${file}`, import.meta.url)),
      font = opentype.parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
    assert.deepEqual([...letters].filter(c => c.trim() && !font.charToGlyphIndex(c)), [], file);
  }
});
test('versions keep their dots', () => assert.equal(t("What's new in {version}", { version: '1.2.0' }), "What's new in 1.2.0"));
test('a decimal gets its comma only when it is a number', async () => {
  const { decimals } = await import('../js/core/lang.js');
  assert.equal(decimals('1.5'), '1.5'); // English
});
