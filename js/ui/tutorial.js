// The playable tutorial: a practice field where every step waits until you have done it.
import * as SIM from '../sim/index.js';
import { beep } from '../core/audio.js';
import { $, show } from '../core/dom.js';
import { save, store } from '../core/save.js';
import { floats, me, seed, setMeId, setMode, setPickAsk, setSeed, setWorld, w } from '../core/state.js';
import { buildWorld } from '../render/world.js';
import { demo } from './flow.js';
import { hud } from './hud.js';
import { castKey, drop, keyName, ultKey } from './input.js';

const VERSION = 2; // raise it when the tutorial teaches something new enough to play again
const PAUSE = 0.9; // seconds between a finished step and the next one
const touch = () => matchMedia('(pointer: coarse)').matches;
const side = () => (save.swapTouch ? ['right', 'left'] : ['left', 'right']);

/** Puts the player at a level with one choice waiting. */
const grant = (p, level) => {
  p.lvl = level;
  p.n = level - 2;
  p.xp = 0;
  p.offer = null;
};
const around = (list, n, r, extra) => {
  const p = me();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283;
    list.push({ x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, ...extra });
  }
};

let from = {}; // what the player had when the step began

/* Each step: title, text, begin() to set the scene, done() from 0 to 1, and the button to point at. */
const STEPS = [
  {
    title: 'Walk',
    text: () =>
      touch()
        ? `Put your thumb on the ${side()[0]} side of the screen and drag. You walk where you drag.`
        : 'Walk with WASD or the arrow keys, or drag with the mouse.',
    begin: p => (from = { x: p.x, z: p.z, way: 0 }),
    done(p) {
      from.way += Math.hypot(p.x - from.x, p.z - from.z);
      from.x = p.x;
      from.z = p.z;
      return from.way / 12;
    },
  },
  {
    title: 'Aim and cast',
    text: () =>
      `The arrow around your mage shows where the spell goes. Walk toward a dummy and ${
        touch() ? `hold the big button on the ${side()[1]}` : `hold ${keyName(castKey())}`
      }. Hit it a few times.`,
    point: 'cast',
    begin: p => (from = { dealt: p.dealt }),
    done: p => (p.dealt - from.dealt) / (SIM.hitDamage(p.picks[0]) * 3),
  },
  {
    title: 'Energy points',
    text: () =>
      'Every gold crystal is 1 energy point. Points fill the bar at the top, and a full bar is a new level. Beaten mages give many more. Walk over the crystals.',
    point: 'lv',
    begin(p) {
      p.xp = 0;
      w.school = true;
      w.gems.length = 0;
      around(w.gems, 9, 5);
    },
    done(p) {
      if (w.gems.length < 3 && p.lvl < 2) around(w.gems, 6, 5);
      return p.lvl > 1 ? 1 : p.xp / SIM.need(1);
    },
    end: () => (w.school = false),
    quick: true, // the cards are already on screen
  },
  {
    title: 'Level up',
    text: () =>
      `A new level lets you choose one upgrade, and the match does not stop while you do. ${touch() ? 'Tap a card, or hold it to read more.' : 'Click a card or press 1, 2 or 3.'}`,
    done: p => (p.n >= p.lvl - 1 ? 1 : 0),
  },
  {
    title: 'Grow your spell',
    text: p =>
      p.picks.length < 2
        ? 'At level 5 you add an element, and your spell does one more thing. Choose the second one.'
        : 'At level 9 you add the last element. Every mix of three is a different spell.',
    begin: p => grant(p, 5),
    done(p) {
      if (p.picks.length === 2 && p.lvl === 5) grant(p, 9);
      return (p.picks.length - 1) / 2;
    },
  },
  {
    title: 'The ultimate',
    text: p =>
      p.picks.length < 4
        ? 'At level 13 you choose an ultimate, a huge spell with its own button and a long wait.'
        : `${touch() ? 'Tap the new button' : `Press ${keyName(ultKey())}`} to use it.`,
    point: 'ult',
    begin: p => grant(p, 13),
    done: p => (p.picks.length < 4 ? 0 : p.ucd > 0 ? 1 : 0.5),
  },
  {
    title: 'Hearts',
    text: () => 'Health does not come back by itself. Red hearts heal you, so go and get one.',
    begin(p) {
      p.hp = Math.round(p.max * 0.35);
      from = { hp: p.hp };
      w.hearts.length = 0;
      around(w.hearts, 3, 5.5);
    },
    done: p => (p.hp > from.hp ? 1 : 0),
  },
  {
    title: 'Shrines',
    text: () => 'Stand alone on the shrine in the middle for 3 seconds. It gives 20 energy points and heals you.',
    begin() {
      w.shrines[0].cool = 0;
      w.school = true;
    },
    done: () => (w.shrines[0].cool > 0 ? 1 : w.shrines[0].p),
    end: () => (w.school = false),
  },
  {
    title: 'Last mage standing wins',
    text: () =>
      'A storm closes in and burns whoever stays outside. Lava burns too, ice slides, bushes hide you, orange crystals explode and round pads throw you far away.',
    last: true,
  },
];

let step = -1,
  rest = 0, // seconds left before the next step
  resume = null;
const running = () => step >= 0;

function draw() {
  const s = STEPS[step],
    p = me(),
    text = s.text(p);
  if ($('coachP').textContent !== text) $('coachP').textContent = text;
  $('coachT').textContent = s.title;
  $('coachN').textContent = `${step + 1} of ${STEPS.length}`;
  $('coachGo').hidden = !s.last;
  $('coachBar').hidden = !!s.last;
}

const point = id => {
  document.querySelectorAll('.show-me').forEach(b => b.classList.remove('show-me'));
  if (id) $(id).classList.add('show-me');
};

function begin(i) {
  step = i;
  rest = 0;
  STEPS[i].begin?.(me());
  point(STEPS[i].point);
  draw();
}

/** Called every frame while the tutorial is on. */
export function coach(dt) {
  if (!running()) return;
  const s = STEPS[step];
  if (s.last) return;
  if (rest > 0) {
    rest -= dt;
    if (rest <= 0) begin(step + 1);
    return;
  }
  const x = Math.max(0, Math.min(1, s.done(me())));
  $('coachBar').style.setProperty('--x', `${x * 100}%`);
  draw();
  if (x < 1) return;
  s.end?.();
  point();
  rest = s.quick ? dt : PAUSE;
  beep(520, 880, 0.18, 'triangle', 0.08);
}

/** Leaves the field without finishing: the first match still asks for the tutorial. */
export function stopTutorial() {
  step = -1;
  resume = null;
  point();
  $('coach').hidden = true;
}

export function openTutorial(element, next) {
  demo(); // leaves any room or match first
  resume = next;
  setMeId(0);
  setMode('practice');
  setWorld(SIM.create({ seed: setSeed(seed + 1), player: element, practice: true }));
  w.lesson = true;
  w.shrines.forEach(s => (s.cool = 1e9)); // asleep until their step
  setPickAsk(null);
  floats.length = 0;
  drop();
  buildWorld();
  show('hud');
  $('coach').hidden = false;
  begin(0);
  hud(true);
}

/** Runs next now, or after the tutorial when it has never been played to the end. */
export function beforeMatch(element, next) {
  if (save.tutorial >= VERSION) next();
  else openTutorial(element, next);
}

export function initTutorial() {
  $('coachGo').onclick = () => {
    const next = resume;
    save.tutorial = VERSION;
    store();
    stopTutorial();
    demo();
    next?.();
  };
}
