import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { bundle } from '../tools/build.mjs';

test('the single file loads nothing from outside', async () => {
  const page = await bundle();
  assert.doesNotMatch(page, /<script[^>]+src=|<link[^>]+href="(?!data:)|@import|url\((?!data:)/);
  assert.equal(page.match(/<link rel="(apple-touch-)?icon"[^>]* href="data:image/g).length, 2);
  const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 3);
  for (const [, code] of scripts) new vm.Script(code);
  assert.equal(page.match(/@font-face/g).length, 5);
});
