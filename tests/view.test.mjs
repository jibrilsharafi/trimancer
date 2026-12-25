import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUND, ground, viewDistance } from '../js/render/view.js';

const TH = Math.tan((46 * Math.PI) / 360);

test('every screen shows the same square metres of ground', () => {
  const screens = [[390, 844], [320, 568], [844, 390], [750, 331], [1024, 768], [768, 1024], [1920, 1080], [3440, 1440], [800, 800]];
  for (const [width, height] of screens) {
    const seen = ground(viewDistance(TH, width / height), TH, width / height);
    assert.ok(Math.abs(seen.area - GROUND) < 0.01, `${width}x${height}: ${seen.area}`);
    assert.ok(Math.min(seen.ahead, seen.behind, seen.side) > 8.5, `${width}x${height} is too narrow on one side`);
  }
});
