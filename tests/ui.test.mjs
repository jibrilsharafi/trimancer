// The rules for buttons in AGENTS.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const page = read('index.html');
const code = ['core', 'net', 'ui'].flatMap(d => readdirSync(new URL(`../js/${d}`, import.meta.url)).map(f => read(`js/${d}/${f}`))).join('\n');
const icons = new Set([...page.matchAll(/<symbol id="(\w+)"/g)].map(m => m[1]));
const buttons = [...page.matchAll(/<button([^>]*)>(.*?)<\/button>/g)].map(([, attributes, inside]) => ({
  attributes,
  text: inside.replace(/<[^>]*>/g, ''),
}));

test('every action button has an icon', () => {
  const free = ['castKey', 'ultKey', 'resetNo']; // keys to choose, and Cancel
  for (const { attributes, text } of buttons.filter(b => /class="(plain|big)/.test(b.attributes))) {
    const id = /id="(\w+)"/.exec(attributes)?.[1];
    if (free.includes(id)) continue;
    if (text) assert.match(attributes, /data-icon=/, text);
    else assert.match(code, new RegExp(`(face|shareButton|drawShare|drawGo)\\((\\$\\()?'${id}'`), id);
  }
});

test('every icon exists', () => {
  const used = [...page.matchAll(/data-icon="(\w+)"/g), ...code.matchAll(/face\([^;]*?\), '(\w+)'/g)].map(m => m[1]);
  assert.ok(used.length > 15);
  for (const icon of used) assert.ok(icons.has(icon), icon);
});

test('no id is used twice', () => {
  const ids = [...page.matchAll(/ id="(\w+)"/g)].map(m => m[1]);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test('buttons say where they go', () => {
  for (const { text } of buttons) assert.doesNotMatch(text, /^(Done|Close|OK)$|\bthe\b/, text);
});
