// Crystals and hearts.
import { hitWall, inside } from './arena.js';
import { H, rnd } from './math.js';

export function gem(w, x, z) {
  if (x === undefined) {
    const a = rnd(w) * 6.283,
      d = Math.sqrt(rnd(w)) * Math.max(2, w.ring - 2);
    x = Math.cos(a) * d;
    z = Math.sin(a) * d;
  }
  if (
    !inside(w, x, z, 2) ||
    hitWall(w, x, z, 0.5) ||
    w.rocks.some(o => H(o.x - x, o.z - z) < o.r + 0.5) ||
    w.areas.some(o => o.t === 'lava' && H(o.x - x, o.z - z) < o.r)
  )
    return;
  w.gems.push({ x, z });
}

export function heart(w, x, z) {
  if (x === undefined) {
    const a = rnd(w) * 6.283,
      d = Math.sqrt(rnd(w)) * Math.max(2, w.ring - 3);
    x = Math.cos(a) * d;
    z = Math.sin(a) * d;
  }
  if (
    inside(w, x, z, 2) &&
    !hitWall(w, x, z, 0.9) &&
    !w.rocks.some(o => H(o.x - x, o.z - z) < o.r + 0.8) &&
    !w.areas.some(o => o.t === 'lava' && H(o.x - x, o.z - z) < o.r + 0.5)
  )
    w.hearts.push({ x, z });
}
