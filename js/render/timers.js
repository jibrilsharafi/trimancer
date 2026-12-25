// Small circles under your mage: full when something is ready or active, a ring with the seconds while you wait.
import { PET, TIMES, cnt, shCap } from '../sim/index.js';

const PETS = { elf: ['bow', '#a5e887'], wisp: ['hp', '#8dffb0'], golem: ['guard', '#9be8ff'] };
const FIRE = '#ff8a3a',
  WATER = '#6fd3ff',
  EARTH = '#f0c465';

/** What to show for a mage: { icon, color, on, share, left }. A share goes from 0 to 1, left is in seconds. */
export function timers(m) {
  const list = [],
    add = (icon, color, on, share, left = 0) => list.push({ icon, color, on, share: Math.max(0, Math.min(1, share)), left }),
    wait = (icon, color, left, total) => add(icon, color, !(left > 0), 1 - Math.max(0, left) / total, Math.max(0, left));
  if (PETS[m.pet]) {
    const { every, calm = 0 } = PET[m.pet],
      quiet = calm - m.last; // a hit makes the wisp wait too
    wait(...PETS[m.pet], Math.max(m.wait, quiet), every);
  }
  if (m.heat > 0) {
    const left = Math.max(0, m.heatT) + TIMES.cool * (m.heat - 1);
    add('F', FIRE, true, left / (TIMES.heat + TIMES.cool * (2 * cnt(m, 'F') - 1)), left);
  }
  if (cnt(m, 'E')) {
    if (m.sh < shCap(m) && m.last < TIMES.shield) wait('E', EARTH, TIMES.shield - m.last, TIMES.shield);
    else add('E', EARTH, true, m.sh / shCap(m));
  }
  if (cnt(m, 'E') > 2) wait('dmg', EARTH, m.shcd, TIMES.erupt);
  if (cnt(m, 'W') > 2) wait('W', WATER, m.mcd, TIMES.mist);
  return list;
}

const shapes = {};
const shape = id => (shapes[id] ||= new Path2D(document.querySelector(`#${id} path`).getAttribute('d')));

/** Draws them in a row centred on x. */
export function drawTimers(fx, list, x, y) {
  list.forEach((t, i) => {
    const cx = x + (i - (list.length - 1) / 2) * 32;
    fx.beginPath();
    fx.arc(cx, y, 13, 0, 7);
    fx.fillStyle = '#07191de0';
    fx.fill();
    if (t.on) {
      fx.beginPath();
      fx.arc(cx, y, 9.5, 0, 7);
      fx.fillStyle = t.color;
      fx.fill();
    }
    fx.beginPath();
    fx.arc(cx, y, 12, -Math.PI / 2, -Math.PI / 2 + t.share * 2 * Math.PI);
    fx.lineWidth = 3;
    fx.strokeStyle = t.color;
    fx.stroke();
    fx.save();
    fx.translate(cx - 6.5, y - 6.5);
    fx.scale(13 / 24, 13 / 24);
    fx.globalAlpha = t.on ? 1 : 0.55;
    fx.fillStyle = t.on ? '#14110c' : t.color;
    fx.fill(shape(t.icon), 'evenodd');
    fx.restore();
    if (t.left <= 1 || t.icon === 'bow') return; // too short to read
    fx.font = '800 14px "Alegreya Sans",sans-serif';
    fx.lineWidth = 4;
    fx.strokeStyle = '#07191d';
    fx.fillStyle = '#fff3d9';
    fx.strokeText(Math.ceil(t.left), cx + 9, y + 14);
    fx.fillText(Math.ceil(t.left), cx + 9, y + 14);
  });
}
