import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARENA, biome } from '../js/sim/index.js';
import { clip, lands, outline, soil } from '../js/render/soil.js';

const holds = (shape, x, y) =>
  shape.every(([ax, ay], i) => {
    const [bx, by] = shape[(i + 1) % shape.length];
    return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0;
  });

ARENA.forEach((a, map) => {
  test(`${a.name}: the ground has the colors of the rules`, () => {
    let wrong = 0;
    for (let i = 0; i < 4000; i++) {
      const x = (((i * 0.618034) % 1) * 2 - 1) * a.hx,
        y = (((i * 0.414214) % 1) * 2 - 1) * a.hz;
      if (a.r && Math.hypot(x, y) > a.hx) continue;
      if (lands(map).findLast(([, s]) => holds(s, x, y))?.[0] !== biome(x, y, map)) wrong++;
    }
    assert.ok(wrong < 8, `${wrong} points differ`); // round borders have straight sides
  });
  test(`${a.name}: nothing is painted past the edge, and every triangle faces up`, () => {
    for (const { position: p, index } of soil(map)) {
      assert.ok(p.length / 3 < 65536);
      for (let i = 0; i < p.length; i += 3)
        assert.ok(a.r ? Math.hypot(p[i], p[i + 2]) < a.hx + 4.01 : Math.abs(p[i]) < a.hx + 4.01 && Math.abs(p[i + 2]) < a.hz + 4.01);
      for (let i = 0; i < index.length; i += 3) {
        const [o, b, c] = [0, 1, 2].map(k => index[i + k] * 3);
        assert.ok((p[b] - p[o]) * (p[c + 2] - p[o + 2]) - (p[b + 2] - p[o + 2]) * (p[c] - p[o]) < 1e-3);
      }
    }
  });
});
test('a shape across the edge is cut there', () => {
  const cut = clip([[70, 0], [90, 0], [90, 9], [70, 9]], outline(1)); // prettier-ignore
  assert.equal(Math.max(...cut.map(p => p[0])), 81);
});
