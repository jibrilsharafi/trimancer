import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// history.js reaches the page through the widgets, so only its date function is read here
const code = readFileSync(new URL('../js/ui/history.js', import.meta.url), 'utf8');
const from = code.indexOf('const DAY'),
  to = code.indexOf('const clock');
const dayName = new Function(`${code.slice(from, to).replace('export ', '')}; return dayName;`)();

test('the day of a match is said as people say it', () => {
  const now = new Date(2026, 11, 26, 0, 30).getTime();
  assert.equal(dayName(new Date(2026, 11, 26, 0, 5).getTime(), now), 'Today');
  assert.equal(dayName(new Date(2026, 11, 25, 23, 50).getTime(), now), 'Yesterday');
  assert.equal(dayName(new Date(2026, 11, 3, 12).getTime(), now), '3 December');
  assert.equal(dayName(new Date(2025, 11, 26, 12).getTime(), now), '26 December 2025');
});
