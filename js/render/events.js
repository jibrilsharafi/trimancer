// Turns simulation events into effects, sounds and messages.
import { label } from '../core/label.js';
import * as SIM from '../sim/index.js';
import { beep } from '../core/audio.js';
import { HEX, SAY } from '../core/content.js';
import { t } from '../core/lang.js';
import { killLine } from '../core/quips.js';
import { floats, hits, me, mode, setDeath, setWatch, w } from '../core/state.js';
import { burst, flash, mark, ringFx, shake, spike, spikeRing } from './effects.js';
import { shootArrow } from './pet.js';
import { R3 } from './scene.js';
import { toast } from '../ui/widgets.js';

export function events() {
  const p = me();
  for (const e of w.ev) {
    const far = Math.abs(e.x - R3.cx) > R3.wide || Math.abs(e.z - R3.cz) > R3.deep,
      mineE = p && e.id === p.id;
    if (e.t === 'say' && w.mages[e.id]) w.mages[e.id].say = { text: SAY[e.d], until: performance.now() + 2500 };
    if (e.t === 'break') {
      const g = R3.rk.get(e.id);
      if (g) {
        R3.world.remove(g);
        R3.rk.delete(e.id);
      }
    }
    if (e.t === 'dmg' && p && (e.by === p.id || e.id === p.id)) {
      floats.push({
        x: e.x + (Math.random() - 0.5),
        z: e.z,
        d: Math.max(1, Math.round(e.d)),
        l: 0.8,
        me: e.id === p.id,
      });
      if (floats.length > 30) floats.shift();
      if (e.id === p.id) {
        R3.shake = Math.max(R3.shake, 0.12);
        beep(150, 70, 0.12, 'square', 0.05);
      }
    }
    if (p && e.id === p.id && e.t === 'dmg') hits.push({ at: w.t, by: e.by, d: e.d });
    if (p && e.id === p.id && e.t === 'die' && !w.practice) {
      const k = w.mages[e.by];
      setDeath({
        at: w.t,
        by: e.by,
        k: k && k !== p ? { name: label(k), lvl: k.lvl, picks: k.picks, hp: Math.max(1, Math.ceil(k.hp)) } : null,
      });
      setWatch(k && k !== p ? k.id : -1);
      R3.shake = 0.7;
      flash(e.x, 1.4, e.z, 16, 0xff3a2a, 0.7);
      beep(200, 40, 0.9, 'sawtooth', 0.1);
      try {
        navigator.vibrate && navigator.vibrate(120);
      } catch {}
    }
    if (e.t === 'die' && p && e.by === p.id && e.id !== p.id && !w.practice)
      toast(killLine(label(w.mages[e.id]), p.picks));
    if (e.t === 'xp' && mineE) floats.push({ x: e.x, z: e.z - 1, d: t('+{n} XP', { n: e.d }), l: 1.5, c: '#ffe08a' });
    if (e.t === 'shrine' && mineE) toast(t('Shrine captured: +20 XP'));
    if (e.t === 'ult' && mineE) toast(t('{name}!', { name: t(SIM.ULT[e.k]) }));
    if (far) continue;
    if (e.t === 'ult') {
      const c = HEX[e.k[1]];
      flash(e.x, 1.4, e.z, 15, c, 0.5);
      flash(e.x, 1.6, e.z, 6, 0xffffff, 0.25);
      ringFx(e.x, e.z, 6, HEX[e.k[0]], 0.6);
      ringFx(e.x, e.z, 4, HEX[e.k[3]], 0.5);
      burst(e.x, 1.2, e.z, 26, c, 12, 0.34, 0.9, 1.2);
      shake(e, 0.35);
      beep(90, 720, 0.6, 'sawtooth', 0.09);
      if (!mineE && mode !== 'demo') floats.push({ x: e.x, z: e.z, d: t(SIM.ULT[e.k]), l: 1.6, c: '#ffe08a' });
    }
    if (e.t === 'cast') {
      const cx = e.x + Math.cos(e.a) * 1.1,
        cz = e.z + Math.sin(e.a) * 1.1;
      flash(cx, 1.2, cz, 3.6, HEX[e.f], 0.18);
      burst(cx, 1, cz, 8, HEX[e.f], 6, 0.18, 0.35);
      if (mineE)
        beep(
          ...{ F: [520, 900, 0.14, 'triangle'], W: [330, 150, 0.3, 'sine'], E: [110, 55, 0.25, 'triangle'] }[e.f],
          0.08,
        );
    }
    if (e.t === 'hit') {
      burst(e.x, 0.9, e.z, 8, HEX[e.f], 8, 0.2, 0.4);
      flash(e.x, 1, e.z, 4, HEX[e.f], 0.16);
    }
    if (e.t === 'spike') {
      for (let i = 0; i < 3; i++)
        spike(
          e.x + (Math.random() - 0.5) * e.r * 1.5,
          e.z + (Math.random() - 0.5) * e.r * 1.5,
          1.3 + Math.random() * 1.2,
          false,
          0.3,
          Math.random() * 6,
        );
      burst(e.x, 0.2, e.z, 4, 0xb98a4e, 5, 0.22, 0.4);
      if (Math.random() < 0.4) mark(e.x, e.z, 1.5);
    }
    if (e.t === 'boom') {
      const b = e.r;
      if (e.k === 'blast') {
        ringFx(e.x, e.z, b * 1.15, HEX.F);
        flash(e.x, 1, e.z, b * 4, 0xff7a3a, 0.34);
        flash(e.x, 1.2, e.z, b * 1.8, 0xfff0b0, 0.16);
        burst(e.x, 0.6, e.z, 16, 0xffa24a, b * 4.5, 0.38, 0.6);
        burst(e.x, 0.6, e.z, 8, 0x4a3a3b, b * 3, 0.4, 0.8, 1);
        mark(e.x, e.z, b);
        shake(e, 0.22);
        beep(180, 42, 0.26, 'sawtooth', 0.05);
      }
      if (e.k === 'meteor') {
        ringFx(e.x, e.z, b * 1.5, 0xffe9a0, 0.55);
        ringFx(e.x, e.z, b, HEX.F, 0.4);
        flash(e.x, 1.4, e.z, b * 5.5, 0xff6a2a, 0.5);
        flash(e.x, 1.4, e.z, b * 2.4, 0xffffff, 0.2);
        burst(e.x, 0.8, e.z, 34, 0xffa24a, 17, 0.5, 0.8);
        burst(e.x, 0.8, e.z, 18, 0x4a3a3b, 12, 0.6, 1, 1);
        spikeRing(e.x, e.z, b * 0.8, 9, 1.8, false, 0.9);
        mark(e.x, e.z, b * 1.2);
        shake(e, 0.55);
        beep(120, 28, 0.6, 'sawtooth', 0.1);
      }
      if (e.k === 'nova') {
        ringFx(e.x, e.z, b * 1.1, 0xdff6ff, 0.5);
        flash(e.x, 1, e.z, b * 3.4, HEX.W, 0.4);
        spikeRing(e.x, e.z, b * 0.95, 14, 2, true, 1.1);
        spikeRing(e.x, e.z, b * 0.45, 7, 2.6, true, 1.1);
        burst(e.x, 1, e.z, 16, 0xeafaff, 8, 0.24, 0.7);
        beep(1400, 500, 0.3, 'triangle', 0.05);
      }
      if (e.k === 'quake') {
        ringFx(e.x, e.z, b * 1.1, HEX.E, 0.5);
        spikeRing(e.x, e.z, b * 0.85, Math.round(b * 3.2), 1.5, false, 0.7);
        burst(e.x, 0.3, e.z, 14, 0xb98a4e, b * 3, 0.32, 0.6);
        mark(e.x, e.z, b * 0.9);
        shake(e, 0.25);
        beep(85, 36, 0.3, 'triangle', 0.1);
      }
      if (e.k === 'collapse') {
        ringFx(e.x, e.z, b * 1.5, HEX.W, 0.45);
        flash(e.x, 1, e.z, b * 4, HEX.W, 0.35);
        burst(e.x, 0.8, e.z, 24, 0x9fe0ff, 12, 0.32, 0.6, 1.2);
        shake(e, 0.2);
        beep(220, 700, 0.25, 'sine', 0.07);
      }
      if (e.k === 'steam') {
        burst(e.x, 1, e.z, 16, 0xf4f4f0, 5, 0.55, 0.9, 1);
        ringFx(e.x, e.z, b, 0xffffff);
      }
    }
    if (e.t === 'steam' && p && !far) floats.push({ x: e.x, z: e.z, d: t('Steam!'), l: 1 });
    if (e.t === 'crack') {
      burst(e.x, 1.2, e.z, 20, 0xdff6ff, 11, 0.32, 0.7);
      flash(e.x, 1.2, e.z, 6, 0xffffff, 0.2);
      if (p) floats.push({ x: e.x, z: e.z, d: t('Shatter!'), l: 1 });
      beep(1800, 300, 0.2, 'square', 0.04);
    }
    if (e.t === 'magma') {
      burst(e.x, 0.8, e.z, 18, 0xff8a3a, 8, 0.36, 0.7, 1.1);
      flash(e.x, 1, e.z, 6, 0xff7a3a, 0.25);
      if (p) floats.push({ x: e.x, z: e.z, d: t('Magma!'), l: 1 });
    }
    if (e.t === 'mist') {
      burst(e.x, 1, e.z, 30, 0xdff3fa, 6, 0.6, 1.1, 0.8);
      ringFx(e.x, e.z, 4, 0xdff3fa);
      if (mineE) toast(t('You vanish in the mist'));
    }
    if (e.t === 'break') {
      burst(e.x, 1, e.z, 16, e.k === 2 ? 0xff7a2e : e.k ? 0x9a8a78 : 0x3d8a62, 8, 0.34, 0.7);
      if (!e.k) beep(240, 90, 0.12, 'triangle', 0.05);
    }
    if (e.t === 'die') {
      burst(e.x, 1, e.z, 36, R3.COL[1 + (e.id % 9)], 12, 0.34, 0.9);
      flash(e.x, 1.2, e.z, 9, 0xfff3d9, 0.4);
      ringFx(e.x, e.z, 3, 0xfff3d9);
      beep(320, 60, 0.4, 'sawtooth', 0.05);
    }
    if (e.t === 'jump') burst(e.x, 0.5, e.z, 12, 0xfff3d9, 5, 0.2, 0.4);
    if (e.t === 'jump' && mineE) beep(260, 900, 0.35, 'sine', 0.08);
    if (e.t === 'heart') {
      burst(e.x, 1.2, e.z, 14, 0xff5c8a, 5, 0.24, 0.6, 1.2);
      ringFx(e.x, e.z, 2, 0xff5c8a);
      if (mineE) {
        floats.push({ x: e.x, z: e.z, d: '+' + e.d, l: 1.1, c: '#8dffb0' });
        beep(520, 1040, 0.22, 'sine', 0.09);
      }
    }
    if (e.t === 'arrow') {
      const pet = R3.mages[e.id]?.pet;
      if (pet?.visible) shootArrow(pet, e.x, e.z);
      if (mineE) beep(900, 500, 0.06, 'triangle', 0.03);
    }
    if (e.t === 'mend') {
      burst(e.x, 1.3, e.z, 6, 0x8dffb0, 3, 0.18, 0.6, 1.2);
      if (mineE) floats.push({ x: e.x, z: e.z, d: `+${e.d}`, l: 0.9, c: '#8dffb0' });
    }
    if (e.t === 'guard') {
      ringFx(e.x, e.z, 2.2, 0x9be8ff);
      flash(e.x, 1.2, e.z, 6, 0x9be8ff, 0.3);
      burst(e.x, 1.2, e.z, 14, 0xdff6ff, 8, 0.24, 0.5);
      if (p) floats.push({ x: e.x, z: e.z, d: t('Blocked!'), l: 1, c: '#9be8ff' });
      if (mineE) beep(700, 1400, 0.18, 'triangle', 0.08);
    }
    if (e.t === 'gem' && mineE) beep(880, 1320, 0.07, 'sine', 0.035);
    if (e.t === 'lvl' || e.t === 'pick' || e.t === 'shrine') {
      ringFx(e.x, e.z, e.t === 'shrine' ? 5 : 2.4, HEX[e.f] || 0xffe08a);
      if (mineE) beep(440, 1100, 0.3, 'triangle', 0.08);
    }
  }
  w.ev.length = 0;
}
