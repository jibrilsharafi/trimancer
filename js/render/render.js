// Draws one frame of the 3D scene.
import { HEX } from '../core/content.js';
import { ended, me, mode, w, wait, watched } from '../core/state.js';
import { burst, flash, float1 } from './effects.js';
import { dress } from './gear.js';
import { overlay } from './overlay.js';
import { flyArrows } from './pet.js';
import { inSight, R3 } from './scene.js';
import { frame, SIGHT, TILT } from './sight.js';
import { calm } from './viewport.js';
import { drawZones } from './zones.js';

/** Close-up of your mage for the account screen, in the middle of what the sheet leaves free. */
function booth(cam, th, W, H) {
  const { x, z } = w.mages[0],
    sheet = document.querySelector('#account .low').getBoundingClientRect(),
    beside = sheet.left > W * 0.3,
    top = 62, // the title
    wide = beside ? sheet.left : W,
    high = (beside ? H : sheet.top) - top,
    D = (H / 2 / th) * Math.max(4.7 / high, 5.6 / wide); // room for the hat above and a pet beside
  cam.position.set(x, 2 + D * 0.2, z + D * 0.98);
  cam.lookAt(x, 2, z);
  cam.setViewOffset(W, H, W / 2 - wide / 2, H / 2 - top - high / 2, W, H);
}

export function render(dt, now) {
  const { T, ren, sc, cam, G, M, obj, col } = R3,
    p = me(),
    f =
      (p && (p.alive ? p : wait < 1.2 && !ended ? p : watched())) ||
      (mode === 'demo' ? w.mages.find(m => m.alive) : null);
  if (f) {
    const k = 1 - Math.exp(-(p && p.alive ? 9 : 1.6) * dt),
      q = 1 - Math.exp(-2.4 * dt),
      on = p && p.alive;
    R3.ax += ((on ? p.fx * 2.6 : 0) - R3.ax) * q;
    R3.az += ((on ? p.fz * 2.6 : 0) - R3.az) * q;
    R3.cx += (f.x + R3.ax - R3.cx) * k;
    R3.cz += (f.z + R3.az - R3.cz) * k;
  }
  const W = innerWidth,
    H = innerHeight,
    as = W / H,
    th = Math.tan((cam.fov * Math.PI) / 360),
    zoom = (R3.zoom = R3.zoom + ((p ? 1 + (p.up.range || 0) * 0.05 : 0.88) - R3.zoom) * Math.min(1, dt * 3)),
    sight = SIGHT * zoom,
    view = frame(th, as),
    D = view.distance * sight,
    lz = R3.cz - view.shift * sight; // the camera looks here, so that the circle is in the middle of the screen
  R3.sight = p && !w.booth ? sight : Infinity; // the match behind the menus has no limits
  R3.dark.visible = R3.sight < Infinity;
  R3.dark.position.set(R3.cx, 0.2, R3.cz);
  R3.dark.scale.set(sight, 1, sight);
  R3.shake = Math.max(0, R3.shake - dt);
  const s = calm ? 0 : R3.shake * 1.6,
    sx = (Math.random() - 0.5) * s,
    sz = (Math.random() - 0.5) * s;
  if (w.booth) booth(cam, th, W, H);
  else {
    if (cam.view?.enabled) cam.clearViewOffset();
    cam.position.set(R3.cx + sx, D * TILT.up, lz + D * TILT.back + sz);
    cam.lookAt(R3.cx + sx, 0, lz + sz);
  }
  sc.fog.near = D + 20;
  sc.fog.far = D + 85;
  w.mages.forEach((m, i) => {
    const o = R3.mages[i],
      seen =
        m.alive &&
        inSight(m) &&
        !(p && m !== p && m.hid && Math.hypot(m.x - p.x, m.z - p.z) > 4);
    o.g.visible = seen;
    if (!seen) {
      o.pet?.hide();
      return;
    }
    const y = m.air > 0 ? Math.sin((1 - m.air / 0.85) * Math.PI) * 6 : 0;
    o.g.position.set(m.x, 0, m.z);
    const mv = Math.hypot(m.vx, m.vz);
    o.ph += dt * (2 + mv * 2);
    const want = Math.atan2(m.fx, m.fz);
    let d = want - o.b.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    o.b.rotation.y += d * Math.min(1, dt * 16);
    o.b.position.y = y + Math.abs(Math.sin(o.ph)) * (mv > 0.5 ? 0.18 : 0.04);
    o.b.rotation.z = mv > 0.5 ? Math.sin(o.ph) * 0.07 : 0;
    o.pet?.follow(m, y, dt, now);
    if (!m.dummy && dress(o, m.lvl) && !y) {
      flash(m.x, 1.6, m.z, 7, 0xffd35a, 0.5);
      burst(m.x, 1.4, m.z, 22, 0xffd35a, 7, 0.26, 0.9, 1);
    }
    o.b.scale.setScalar(1.18 + o.rank * 0.045); // only the looks: everyone is hit at the same distance
    if (o.gem) o.gem.material = M.o[m.picks[0]];
    if (o.halo) {
      o.halo.rotation.y = now * 0.9;
      o.halo.scale.setScalar(1.25 + Math.sin(now * 3 + i) * 0.06);
      if (Math.random() < dt * 7)
        float1(m.x + (Math.random() - 0.5) * 1.8, 0.4, m.z + (Math.random() - 0.5) * 1.8, 2.4, 0xffdc6b, 0.17, 0.9);
    }
    o.fz.visible = m.frz > 0;
    o.orb.material = M.o[m.picks[0]];
    o.orb.scale.setScalar(m.cd < 0.15 ? 1.7 : 0.9);
    o.mini.forEach((q, k) => {
      q.visible = k < m.picks.length && !m.dummy && !y;
      if (q.visible) {
        q.material = M.o[m.picks[k]];
        const a = now * 2.2 + (k * 6.283) / m.picks.length;
        q.position.set(Math.cos(a) * 1.1, 0.95, Math.sin(a) * 1.1);
      }
    });
    if (m.heat > 0 && Math.random() < dt * m.heat * 3.5)
      float1(
        m.x + (Math.random() - 0.5) * 1.1,
        0.3 + Math.random(),
        m.z + (Math.random() - 0.5) * 1.1,
        3.4,
        0xffc04a,
        0.15,
        0.5,
      );
    if (m.mist > 0 && Math.random() < dt * 30)
      float1(m.x + (Math.random() - 0.5), 0.8, m.z + (Math.random() - 0.5), 1, 0xdff3fa, 0.4, 0.6);
    if (m.burn > 0 && Math.random() < dt * 26)
      float1(
        m.x + (Math.random() - 0.5) * 0.8,
        0.6 + Math.random() * 1.4,
        m.z + (Math.random() - 0.5) * 0.8,
        3,
        Math.random() < 0.5 ? HEX.F : 0xffc04a,
        0.28,
        0.45,
      );
    if (m.slow > 0 && Math.random() < dt * 9) burst(m.x, 0.5, m.z, 1, 0xbfeaff, 1.5, 0.15, 0.5);
    if (m.stun > 0 && m.frz <= 0 && Math.random() < dt * 14)
      float1(m.x + Math.cos(now * 9) * 0.7, 3.1, m.z + Math.sin(now * 9) * 0.7, 0.3, 0xffe08a, 0.17, 0.4);
  });
  const n = { F: 0, W: 0, E: 0 };
  for (const s of w.shots) {
    if (!inSight(s, s.r)) continue;
    const a = R3.shots[s.form];
    let o = a[n[s.form]];
    if (!o) {
      o = new T.Group();
      o.body = new T.Mesh(G[s.form], M[s.form]);
      o.add(o.body);
      if (s.form === 'F') {
        const c = new T.Mesh(G.F, M.hot);
        c.scale.setScalar(0.62);
        c.position.y = 0.35;
        o.add(c);
      }
      if (s.form === 'W') {
        const c = new T.Mesh(G.W, M.foam);
        c.scale.set(1.12, 0.35, 1.06);
        c.position.y = 0.5;
        o.add(c);
        const b = new T.Mesh(G.W, M.W);
        b.scale.set(0.8, 0.7, 0.75);
        b.position.x = -0.7;
        o.add(b);
      }
      o.glow = new T.Sprite(R3.glow(0xffffff));
      o.add(o.glow);
      sc.add(o);
      a.push(o);
    }
    n[s.form]++;
    o.visible = true;
    o.glow.material.color.setHex(HEX[s.p[2] || s.form]);
    o.glow.material.opacity = s.form === 'E' ? 0.4 : 0.85;
    o.glow.scale.setScalar((s.form === 'F' ? 5.6 : 4) + Math.sin(now * 30 + s.id) * 0.5);
    o.position.set(s.x, s.form === 'F' ? Math.max(0.9, s.r) : 0.6, s.z);
    o.scale.setScalar(s.form === 'E' ? s.r * 0.7 : s.r);
    if (s.form === 'W') o.rotation.y = -Math.atan2(s.vz, s.vx);
    else o.body.rotation.set(now * 9, 0, now * 7);
    const c =
        s.form === 'F'
          ? [0xff5a36, 0xffa24a, 0xffe08a]
          : s.form === 'W'
            ? [0x49c6ff, 0xc9f1ff, 0x2b8fe0]
            : [0x8a6238, 0xd9a441, 0x6d5a48],
      e = s.p[2];
    for (let k = dt * 60 + Math.random(); k > 1; k--)
      burst(
        s.x - s.vx * 0.02 + (Math.random() - 0.5) * s.r * 1.8,
        0.4 + Math.random() * 0.7,
        s.z - s.vz * 0.02 + (Math.random() - 0.5) * s.r * 1.8,
        1,
        e && Math.random() < 0.4 ? HEX[e] : c[(Math.random() * 3) | 0],
        1.4,
        0.18 + Math.min(0.4, s.r * 0.2),
        0.55,
      );
  }
  for (const k in n) for (let i = n[k]; i < R3.shots[k].length; i++) R3.shots[k][i].visible = false;
  drawZones(dt, now);
  flyArrows(dt);
  for (const s of R3.spikes)
    if (s.visible) {
      s.l -= dt;
      if (s.l <= 0) s.visible = false;
      else {
        const a = 1 - s.l / s.m,
          k = a < 0.15 ? a / 0.15 : a > 0.65 ? (1 - a) / 0.35 : 1;
        s.scale.set(0.75, Math.max(0.01, s.h * k), 0.75);
      }
    }
  for (const m of w.areas)
    if (m.t === 'lava' && Math.abs(m.x - R3.cx) < 22 && Math.random() < dt * 5)
      float1(m.x + (Math.random() - 0.5) * m.r, 0.1, m.z + (Math.random() - 0.5) * m.r, 2.5, 0xffa24a, 0.22, 0.9);
  R3.sh.forEach((o, i) => {
    const s = w.shrines[i],
      on = s.cool <= 0;
    o.c.rotation.y = now * 1.5;
    o.c.position.y = 2.4 + Math.sin(now * 2) * 0.2;
    o.c.scale.setScalar(on ? 2.4 : 1);
    // Whether a shrine is ready is news, and news stop at the edge of the circle
    const known = inSight(s, 3);
    o.gl.visible = on && known;
    if (!known) o.c.scale.setScalar(1);
  });
  let live = 0;
  R3.parts.forEach((q, i) => {
    if (q.l > 0) {
      q.l -= dt;
      q.x += q.vx * dt;
      q.y = Math.max(0.1, q.y + q.vy * dt);
      q.z += q.vz * dt;
      q.vy -= q.g * dt;
    } else if (q.dead && q.new === undefined) return;
    q.dead = q.l <= 0;
    if (q.new !== undefined) {
      R3.pm.setColorAt(i, col.setHex(q.new));
      q.new = undefined;
    }
    obj.position.set(q.x || 0, q.y || 0, q.z || 0);
    obj.rotation.set(0, 0, 0);
    obj.scale.setScalar(q.l > 0 ? (q.s * q.l) / q.m : 0);
    obj.updateMatrix();
    R3.pm.setMatrixAt(i, obj.matrix);
  });
  R3.pm.instanceMatrix.needsUpdate = true;
  R3.pm.instanceColor.needsUpdate = true;
  let gn = 0;
  for (const q of w.gems) {
    if (gn >= 400) break;
    if (!inSight(q)) continue;
    obj.position.set(q.x, 0.5 + Math.sin(now * 3 + q.x) * 0.1, q.z);
    obj.rotation.set(0, now * 2, 0);
    obj.scale.set(1, 1.35, 1);
    obj.updateMatrix();
    R3.gm.setMatrixAt(gn++, obj.matrix);
  }
  R3.gm.count = gn;
  R3.gm.instanceMatrix.needsUpdate = true;
  R3.hearts.forEach((o, i) => {
    const h = w.hearts[i];
    o.visible = !!h && inSight(h);
    if (!o.visible) return;
    const k = 1 + Math.max(0, Math.sin(now * 5 + h.x)) * 0.16;
    o.position.set(h.x, 1.15 + Math.sin(now * 2.2 + h.z) * 0.12, h.z);
    o.scale.setScalar(k);
  });
  for (const m of R3.rings)
    if (m.visible) {
      m.l -= dt;
      if (m.l <= 0) m.visible = false;
      else {
        m.scale.setScalar(m.r * (1.05 - (m.l / m.m) * 0.8));
        m.material.opacity = m.l / m.m;
      }
    }
  for (const s of R3.flashes)
    if (s.visible) {
      s.l -= dt;
      if (s.l <= 0) s.visible = false;
      else {
        const k = s.l / s.m;
        s.material.opacity = k;
        s.scale.setScalar(s.r * (1.25 - k * 0.6));
      }
    }
  for (const s of R3.marks)
    if (s.visible) {
      s.l -= dt;
      if (s.l <= 0) s.visible = false;
      else s.material.opacity = Math.min(0.3, s.l * 0.12);
    }
  R3.storm.scale.set(w.ring, 1, w.ring);
  R3.wall.scale.set(w.ring, 1, w.ring);
  R3.storm.visible = R3.wall.visible = !w.practice;
  R3.mine.visible = !!(p && p.alive && !w.booth);
  if (p) {
    R3.mine.position.set(p.x, 0.07, p.z);
  }
  ren.render(sc, cam);
  overlay(dt, W, H);
}
