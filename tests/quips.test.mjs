import test from 'node:test';
import assert from 'node:assert/strict';
import { deathLine, killLine, QUIPS } from '../js/core/quips.js';

test('a kill gets a line of its element, never the same twice in a row', () => {
  let last;
  for (let i = 0; i < 20; i++) {
    const line = killLine('Rue', 'WFE');
    assert.ok(QUIPS.W.some(([them]) => line === them.replace('{name}', 'Rue')), line);
    assert.notEqual(line, last);
    last = line;
  }
});
test('every way to go has a line', () => {
  for (const e of 'FWE') {
    const line = deathLine(e);
    assert.ok(QUIPS[e].some(([, you]) => you === line), line);
  }
  assert.ok(deathLine(undefined, false));
  assert.ok(deathLine(undefined, true));
});
