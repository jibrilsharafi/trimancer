import test from 'node:test';
import assert from 'node:assert/strict';
import { frame, project } from '../js/render/sight.js';

const TH = Math.tan((46 * Math.PI) / 360);
const SCREENS = {
  'phone upright': [390, 844],
  'small phone upright': [320, 568],
  'phone on its side': [844, 390],
  'phone on its side with bars': [750, 331],
  tablet: [1024, 768],
  'tablet upright': [768, 1024],
  computer: [1920, 1080],
  'wide monitor': [3440, 1440],
  'two wide monitors': [5120, 1440],
  'thin window': [300, 1000],
  'low window': [1600, 250],
  square: [800, 800],
};

for (const [name, [width, height]] of Object.entries(SCREENS))
  test(`the whole circle is on screen, as large as it can be: ${name}`, () => {
    const { distance, shift } = frame(TH, width / height);
    let reach = 0,
      top = 0,
      bottom = 0;
    for (let i = 0; i < 360; i++) {
      const a = (i / 180) * Math.PI,
        [x, y] = project(Math.cos(a), shift + Math.sin(a), distance, TH, width / height);
      reach = Math.max(reach, Math.abs(x), Math.abs(y));
      top = Math.max(top, y);
      bottom = Math.max(bottom, -y);
    }
    assert.ok(reach <= 1 && reach > 0.96, `reaches ${reach}`);
    assert.ok(Math.abs(top - bottom) < 0.001, 'in the middle');
  });
