import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPace, limits, sharpness } from '../js/render/pace.js';

const PHONE = limits(390, 844, 3, true);

/** Plays `seconds` on a device: cost(ratio, time) is the work of a frame, shown at the next refresh of the screen. */
function run(pace, seconds, cost, { hz = 60, least = 0 } = {}) {
  const beat = 1000 / hz,
    seen = [];
  for (let t = 0; t < seconds * 1000; ) {
    const ms = Math.max(least, Math.ceil(cost(pace.ratio, t) / beat - 0.01) * beat);
    t += ms;
    if (pace.frame(Math.min(60, ms))) seen.push({ t, ratio: pace.ratio });
  }
  return seen;
}
const start = (to = PHONE) => {
  const p = createPace();
  p.fit(to);
  return p;
};
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.06, `${a} is not ${b}`);

test('the pixels follow the screen, within a limit', () => {
  near(PHONE.top, 3);
  near(PHONE.start, 2);
  near(limits(1280, 720, 1, false).top, 2);
  assert.ok(limits(1920, 1080, 1, false).top > 1.4);
  near(limits(3840, 2160, 1, false).top, 1);
  near(limits(1920, 1080, 2, false).top, 2);
  assert.ok(limits(412, 915, 3.5, true).top < 3);
  near(limits(1024, 1366, 2, true).top, 2);
  near(sharpness(390, 844, 3), 3);
});
test('a fast phone climbs to every pixel it has and stays there', () => {
  const p = start();
  near(p.ratio, 2);
  assert.equal(run(p, 300, () => 6).length, 2);
  near(p.ratio, 3);
});
test('hiccups, pauses and short bursts change nothing', () => {
  const p = start(limits(1280, 720, 1, false));
  assert.equal(run(p, 60, (_, t) => (t % 1000 < 17 ? 200 : 10)).length, 0);
  assert.equal(run(p, 60, (_, t) => (t % 10000 < 500 ? 70 : 10)).length, 0);
});
test('a weak phone gets fewer pixels until it is smooth, then rarely tries more', () => {
  const p = start(),
    seen = run(p, 600, r => 2 + r * r * 8);
  assert.ok(seen[0].t < 4000);
  assert.ok(2 + p.ratio ** 2 * 8 < 17);
  assert.ok(seen.length < 16, `${seen.length} changes`);
});
test('a phone at 12 frames a second goes down too', () => {
  const p = start();
  run(p, 20, r => 20 + r * r * 16);
  near(p.ratio, 1);
});
test('a battery saver at 30 frames a second keeps its pixels', () => {
  const p = start(),
    seen = run(p, 600, () => 6, { least: 33.4 });
  near(p.ratio, 2);
  assert.ok(seen.length <= 3);
  run(p, 60, () => 6);
  near(p.ratio, 3);
});
test('a slow processor keeps its pixels', () => {
  const p = start();
  assert.ok(run(p, 300, () => 28).length <= 3);
  near(p.ratio, 2);
});
test('on a 120 Hz screen more pixels never cost frames', () => {
  const p = start();
  run(p, 100, r => r * r * 1.9, { hz: 120 });
  near(p.ratio, 2);
  assert.ok(run(start(), 100, r => r * r * 3.5, { hz: 120 }).every(s => s.ratio >= 1.9));
});
test('the pixels come back when a heavy moment is over', () => {
  const p = start(limits(1280, 720, 1, false));
  run(p, 20, r => 4 + r * r * 8);
  assert.ok(p.ratio < 1.5);
  run(p, 90, r => 4 + r * r);
  near(p.ratio, 2);
});
test('turning the phone keeps the steps taken', () => {
  const p = start();
  run(p, 20, r => 2 + r * r * 8);
  const before = p.ratio;
  p.fit(limits(844, 390, 3, true));
  near(p.ratio, before);
});
