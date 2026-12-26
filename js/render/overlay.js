// 2D layer: health bars, floating numbers, arrows and the walking pad.
import * as SIM from '../sim/index.js';
import { $ } from '../core/dom.js';
import { label } from '../core/label.js';
import { t } from '../core/lang.js';
import { floats, me, stick, w } from '../core/state.js';
import { rank } from './gear.js';
import { R3 } from './scene.js';
import { drawTimers, timers } from './timers.js';
import { fx } from './viewport.js';
import { device, padHome } from '../ui/input.js';

/** The arrows around your mage. They come after every name and health bar, and go around your own. */
function arrows(p, pt, below) {
  const [x, y] = pt(p.x, 0, p.z),
    unit = pt(p.x + 1, 0, p.z)[0] - x, // pixels in a metre
    bar = y - pt(p.x, 4 + R3.mages[w.mages.indexOf(p)].rank * 0.16, p.z)[1] + 14; // from the feet to the top of your bar
  const draw = (dx, dz, near, size, color, text) => {
    const [ox, oy] = pt(p.x + dx * 0.5, 0, p.z + dz * 0.5),
      a = Math.atan2(oy - y, ox - x),
      up = Math.max(0, Math.min(1, (-Math.sin(a) - 0.15) / 0.4)),
      down = Math.max(0, Math.min(1, (Math.sin(a) - 0.3) / 0.4)),
      ease = k => k * k * (3 - 2 * k),
      // farther out when it points at the bar, or at the circles under the mage
      far = near + Math.max(0, bar + 14 - 1.6 * unit) * ease(up) + (text ? Math.max(0, below - near) * ease(down) : 0);
    fx.save();
    fx.translate(x + Math.cos(a) * far, y + Math.sin(a) * far);
    fx.rotate(a);
    fx.scale(size, size);
    fx.beginPath();
    fx.moveTo(15, 0);
    fx.lineTo(-9, -11);
    fx.lineTo(-4, 0);
    fx.lineTo(-9, 11);
    fx.closePath();
    fx.lineWidth = 4;
    fx.strokeStyle = '#07191d';
    fx.stroke();
    fx.fillStyle = color;
    fx.fill();
    fx.restore();
    if (!text) return;
    fx.font = '800 14px "Alegreya Sans",sans-serif';
    fx.lineWidth = 3;
    fx.strokeStyle = '#07191d';
    fx.fillStyle = '#fff3d9';
    fx.strokeText(text, x + Math.cos(a) * (far + 28), y + Math.sin(a) * (far + 26) + 5);
    fx.fillText(text, x + Math.cos(a) * (far + 28), y + Math.sin(a) * (far + 26) + 5);
  };
  // Where the tutorial wants you, or where the owl sees the nearest enemy
  const target = w.goal || ((p.pet === 'owl' || w.duel) && SIM.nearestFoe(w, p));
  if (target) {
    const dx = target.x - p.x,
      dz = target.z - p.z,
      d = Math.hypot(dx, dz) || 1;
    // An enemy this close is in plain sight, and the arrow would cover its name
    if (w.goal || d > 8) draw(dx / d, dz / d, 1.6 * unit + 34, 1, w.goal ? '#ffe08a' : '#ff5c8a', `${Math.round(d)} m`);
  }
  draw(...SIM.aim(w, p, device), 1.6 * unit, 0.8, '#ffe08a'); // where a spell would fly
}

export function overlay(dt, W, H) {
  fx.clearRect(0, 0, W, H);
  const v = R3.v,
    pt = (x, y, z) => {
      v.set(x, y, z).project(R3.cam);
      return [((v.x + 1) * W) / 2, ((1 - v.y) * H) / 2];
    },
    p = me(),
    hidden = !!(p && p.alive && p.hid);
  $('cover').classList.toggle('on', hidden);
  fx.textAlign = 'center';
  fx.lineJoin = 'round';
  if (!p || w.booth) return;
  for (const s of w.shrines)
    if (s.p > 0 && s.cool <= 0) {
      const [x, y] = pt(s.x, 4.6, s.z);
      fx.lineWidth = 7;
      fx.strokeStyle = '#07191dcc';
      fx.beginPath();
      fx.arc(x, y, 17, 0, 7);
      fx.stroke();
      fx.lineWidth = 5;
      fx.strokeStyle = '#ffe08a';
      fx.beginPath();
      fx.arc(x, y, 17, -1.57, -1.57 + s.p * 6.283);
      fx.stroke();
    }
  w.mages.forEach((m, i) => {
    if (!m.alive || !R3.mages[i].g.visible) return;
    const [x, y] = pt(m.x, 4 + R3.mages[i].rank * 0.16, m.z); // over the hat, which tells the level
    if (x < -40 || x > W + 40 || y < -20 || y > H + 20) return;
    const mine = m === p,
      b = mine ? 78 : 56,
      tall = mine ? 17 : 14,
      hp = Math.max(1, Math.ceil(m.hp)),
      sh = m.sh > 1 ? Math.round(m.sh) : 0,
      part = b / Math.max(m.max, m.hp + sh), // a shield over full health makes room for itself
      green = part * Math.max(0, m.hp);
    fx.fillStyle = '#07191de0';
    fx.fillRect(x - b / 2 - 2, y - tall + 8, b + 4, tall + 4);
    fx.fillStyle = mine ? '#2fa866' : '#d43f78';
    fx.fillRect(x - b / 2, y - tall + 10, green, tall);
    if (sh) {
      fx.fillStyle = '#c98f2b';
      fx.fillRect(x - b / 2 + green, y - tall + 10, part * sh, tall);
    }
    if (mine && m.heat > 0) {
      fx.fillStyle = '#ff8a3a';
      fx.fillRect(x - b / 2, y + 13, (b * m.heat) / Math.max(2, 2 * SIM.cnt(m, 'F')), 4);
    }
    fx.font = `800 ${mine ? 16 : 13}px "Alegreya Sans",sans-serif`;
    fx.lineWidth = 3;
    fx.strokeStyle = '#07191d';
    fx.fillStyle = '#fff3d9';
    const n = sh ? `${hp} +${sh}` : mine ? `${hp}/${m.max}` : hp;
    fx.strokeText(n, x, y + (mine ? 6.5 : 7));
    fx.fillText(n, x, y + (mine ? 6.5 : 7));
    if (!mine) {
      fx.font = '700 13px "Alegreya Sans",sans-serif';
      fx.fillStyle = m.human ? '#8fe3ff' : rank(m.lvl) > 1 ? '#ffd35a' : '#fff3d9';
      const s = m.dummy ? t('Dummy') : `${label(m)} · ${t('Lv {n}', { n: m.lvl })}`;
      fx.strokeText(s, x, y - 10);
      fx.fillText(s, x, y - 10);
    }
  });
  // Emojis, over the names
  w.mages.forEach((m, i) => {
    const left = m.alive && m.say ? m.say.until - performance.now() : 0,
      o = R3.mages[i];
    if (left <= 0 || !o.g.visible) return;
    const [x, y] = pt(m.x, 4 + o.rank * 0.16, m.z);
    fx.globalAlpha = Math.min(1, left / 300);
    fx.font = `${Math.round(38 * Math.min(1, (2500 - left) / 120))}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
    fx.fillStyle = '#fff';
    fx.fillText(m.say.text, x, y - (m === p ? 16 : 28));
    fx.globalAlpha = 1;
  });
  const [px, py] = pt(p.x, 0, p.z),
    low = 2.1 * (pt(p.x + 1, 0, p.z)[0] - px), // just past the tip of the aim arrow
    row = p.alive ? timers(p) : [];
  if (p.alive) arrows(p, pt, low + (row.length ? 48 : 0) + (hidden ? 20 : 0));
  drawTimers(fx, row, px, py + low + 20);
  if (hidden) {
    const y = py + low + (row.length ? 52 : 18);
    fx.font = '800 15px "Alegreya Sans",sans-serif';
    fx.lineWidth = 4;
    fx.strokeStyle = '#07191d';
    fx.fillStyle = '#b8f5b0';
    fx.strokeText(t('Hidden'), px, y);
    fx.fillText(t('Hidden'), px, y);
  }
  for (let i = floats.length; i--;) {
    const q = floats[i];
    q.l -= dt;
    if (q.l <= 0) {
      floats.splice(i, 1);
      continue;
    }
    const [x, y] = pt(q.x, 2.6 + (0.8 - q.l) * 2.4, q.z);
    fx.globalAlpha = Math.min(1, q.l * 2.5);
    fx.font = '800 20px "Alegreya Sans",sans-serif';
    fx.lineWidth = 4;
    fx.strokeStyle = '#07191d';
    fx.fillStyle = q.c ? q.c : q.me ? '#ff8a70' : '#fff3d9';
    fx.strokeText(q.d, x, y);
    fx.fillText(q.d, x, y);
    fx.globalAlpha = 1;
  }
  if (p.alive && !w.practice && Math.hypot(p.x, p.z) > w.ring) {
    fx.fillStyle = '#c0306a40';
    fx.fillRect(0, 0, W, H);
    fx.font = '800 22px "Alegreya Sans",sans-serif';
    fx.fillStyle = '#fff3d9';
    fx.fillText(t('In the storm! Follow the arrow'), W / 2, H * 0.36);
    const q = SIM.inward(w, p.x, p.z),
      a = Math.atan2(q.z, q.x);
    fx.save();
    fx.translate(W / 2, H * 0.5);
    fx.rotate(a);
    fx.beginPath();
    fx.moveTo(86, 0);
    fx.lineTo(62, -14);
    fx.lineTo(62, 14);
    fx.fill();
    fx.restore();
  }
  if (p.alive && !$('hud').hidden) {
    const s = stick,
      [hx, hy] = padHome(),
      x = s.on ? s.ox : hx,
      y = s.on ? s.oy : hy;
    fx.globalAlpha = s.on ? 1 : 0.3;
    fx.beginPath();
    fx.arc(x, y, 48, 0, 7);
    fx.fillStyle = '#fff3d922';
    fx.fill();
    fx.strokeStyle = '#fff3d980';
    fx.lineWidth = 2;
    fx.stroke();
    fx.beginPath();
    fx.arc(x + s.x * 42, y + s.z * 42, 24, 0, 7);
    fx.fillStyle = '#fff3d9cc';
    fx.fill();
    fx.globalAlpha = 1;
  }
}
