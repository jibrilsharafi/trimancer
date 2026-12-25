// Particles, rings, flashes, ground marks and spikes.
import { mode } from '../core/state.js';
import { R3 } from './scene.js';

export function burst(x, y, z, n, hex, sp, sz, life = 0.5, up = 0.7) {
  for (let i = 0; i < n; i++) {
    const p = R3.parts[(R3.pi = (R3.pi + 1) % R3.parts.length)],
      a = Math.random() * 6.28,
      u = Math.random();
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = Math.cos(a) * sp * u;
    p.vz = Math.sin(a) * sp * u;
    p.vy = Math.random() * sp * up;
    p.g = 9;
    p.l = p.m = life * (0.6 + Math.random() * 0.4);
    p.s = sz;
    p.new = hex;
  }
}

export function float1(x, y, z, vy, hex, sz, life) {
  const p = R3.parts[(R3.pi = (R3.pi + 1) % R3.parts.length)];
  p.x = x;
  p.y = y;
  p.z = z;
  p.vx = p.vz = 0;
  p.vy = vy;
  p.g = 0;
  p.l = p.m = life;
  p.s = sz;
  p.new = hex;
}

export function ringFx(x, z, r, hex, life = 0.4) {
  const m = R3.rings[(R3.ri = (R3.ri + 1) % R3.rings.length)];
  m.position.set(x, 0.15, z);
  m.material.color.setHex(hex);
  m.l = m.m = life;
  m.r = r;
  m.visible = true;
}

export function flash(x, y, z, size, hex, life = 0.22) {
  const s = R3.flashes[(R3.fi = (R3.fi + 1) % R3.flashes.length)];
  s.position.set(x, y, z);
  s.material.color.setHex(hex);
  s.l = s.m = life;
  s.r = size;
  s.visible = true;
}

export function mark(x, z, r) {
  const s = R3.marks[(R3.ki = (R3.ki + 1) % R3.marks.length)];
  s.position.set(x, 0.05 + R3.ki * 0.0007, z);
  s.scale.setScalar(r);
  s.l = 5;
  s.visible = true;
}

// Spikes of rock or ice that shoot up and sink back
export function spike(x, z, h, ice, tilt = 0, a = 0, life = 0.7) {
  const s = R3.spikes[(R3.si = (R3.si + 1) % R3.spikes.length)];
  s.material = ice ? R3.M.iceSpike : R3.M.rockSpike;
  s.position.set(x, 0, z);
  s.rotation.set(Math.sin(a) * tilt, a, -Math.cos(a) * tilt);
  s.h = h;
  s.l = s.m = life;
  s.visible = true;
}

export const spikeRing = (x, z, r, n, h, ice, life) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + Math.random() * 0.4,
      q = r * (0.75 + Math.random() * 0.25);
    spike(x + Math.cos(a) * q, z + Math.sin(a) * q, h * (0.7 + Math.random() * 0.6), ice, 0.45, a, life);
  }
};

export const shake = (e, v) => {
  const d = Math.hypot(e.x - R3.cx, e.z - R3.cz);
  if (mode !== 'demo' && d < 14) R3.shake = Math.max(R3.shake, v * (1 - d / 18));
};
