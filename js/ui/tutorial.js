// The playable tutorial: a practice field where every step waits until you have done it.
import * as SIM from '../sim/index.js';
import { beep } from '../core/audio.js';
import { $, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { save, store } from '../core/save.js';
import { floats, me, seed, setMeId, setMode, setPickAsk, setSeed, setWorld, w } from '../core/state.js';
import { flash, ringFx } from '../render/effects.js';
import { buildWorld } from '../render/world.js';
import { demo } from './flow.js';
import { hud } from './hud.js';
import { castKey, drop, keyName, ultKey } from './input.js';

const VERSION = 2; // raise it when the tutorial teaches something new enough to play again
const PAUSE = 0.9; // seconds between a finished step and the next one
const touch = () => matchMedia('(pointer: coarse)').matches;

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

const closest = list => {
  const p = me();
  return list.reduce((a, o) => (!a || Math.hypot(o.x - p.x, o.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? o : a), null);
};

let from = {}; // what the step has to remember

/** Sets up the last fight: one easy mage, and a storm already close. */
function duel(p) {
  const [, rival] = w.mages;
  w.practice = false;
  w.over = false;
  w.shots = [];
  w.zones = [];
  w.t = 0;
  while (SIM.ringAt(w, w.t) > 24) w.t++;
  for (const m of w.mages.slice(2)) m.alive = false;
  const side = p.x > 0 ? -1 : 1; // the far side of the shrine
  Object.assign(rival, { dummy: false, bot: true, name: t('Rival'), alive: true, hp: 220, max: 220, x: side * 11, z: -4, cd: 2, kx: 0, kz: 0 });
  rival.ai.k = 0.2;
  Object.assign(p, { alive: true, hp: p.max, burn: 0, place: 0 });
  if (Math.hypot(p.x, p.z) > 18) Object.assign(p, { x: 0, z: 5, vx: 0, vz: 0 });
  buildWorld();
}

/* Each step: a title and one short line, begin() to set the scene, done() from 0 to 1,
   goal() for the arrow around the mage, and the button to point at. */
const STEPS = [
  {
    title: t('Walk'),
    text: () => t(touch() ? 'Drag with your thumb and reach the lights.' : 'Reach the lights with WASD or the arrow keys.'),
    hand: true,
    begin(p) {
      w.hearts.length = 0; // they come later
      from = { spots: [[7, 0], [7, 7], [0, 7]].map(([x, z]) => ({ x: p.x + x, z: p.z + z })), glow: 0 };
    },
    goal: () => from.spots[0],
    done(p, dt) {
      const spot = from.spots[0];
      if ((from.glow -= dt) <= 0) {
        from.glow = 0.5;
        ringFx(spot.x, spot.z, 2.2, 0xffe08a, 0.8);
        flash(spot.x, 1, spot.z, 5, 0xffe08a, 0.5);
      }
      if (Math.hypot(p.x - spot.x, p.z - spot.z) < 2) {
        from.spots.shift();
        from.glow = 0;
        beep(660, 990, 0.12, 'sine', 0.07);
      }
      return 1 - from.spots.length / 3;
    },
  },
  {
    title: t('Cast'),
    text: () =>
      save.oneHand
        ? t('Walk toward the dummy and tap anywhere.')
        : touch()
          ? t('Walk toward the dummy and hold the big button.')
          : t('Walk toward the dummy and hold {key}.', { key: keyName(castKey()) }),
    point: 'cast',
    begin: p => (from = { dealt: p.dealt }),
    goal: () => closest(w.mages.filter(m => m.dummy)),
    done: p => (p.dealt - from.dealt) / (SIM.hitDamage(p.picks[0]) * 3),
  },
  {
    title: t('XP'),
    text: () => t('Every crystal is 1 XP. Fill the bar to level up.'),
    point: 'lv',
    begin(p) {
      p.xp = 0;
      w.school = true;
      w.gems.length = 0;
      around(w.gems, 9, 5);
    },
    goal: () => closest(w.gems),
    done(p) {
      if (w.gems.length < 3 && p.lvl < 2) around(w.gems, 6, 5);
      return p.lvl > 1 ? 1 : p.xp / SIM.need(1);
    },
    end: () => (w.school = false),
    quick: true, // the cards are already on screen
  },
  {
    title: t('Level up'),
    text: () =>
      t(
        touch()
          ? 'Tap a card to get stronger. The match never waits.'
          : 'Press 1, 2 or 3 to get stronger. The match never waits.',
      ),
    done: p => (p.n >= p.lvl - 1 ? 1 : 0),
  },
  {
    title: t('Mix elements'),
    text: p =>
      p.picks.length < 2
        ? t('Level 5! Add a second element.')
        : p.lvl < 9
          ? t('Your spell has changed. Try it!')
          : t('Level 9! Add the last one. Every mix is a different spell.'),
    begin(p) {
      grant(p, 5);
      from = { cd: p.cd };
    },
    goal: () => closest(w.mages.filter(m => m.dummy)),
    done(p, dt) {
      // One shot with every new spell before going on
      if (p.picks.length === 2 && p.lvl === 5) {
        if (p.cd > from.cd + 0.2) from.shot ??= 1.2; // the wait starts again after a cast
        if (from.shot && (from.shot -= dt) <= 0) grant(p, 9);
      }
      from.cd = p.cd;
      return p.picks.length < 2 ? 0 : p.picks.length < 3 ? 0.5 : 1;
    },
  },
  {
    title: t('The ultimate'),
    text: p =>
      p.picks.length < 4
        ? t('Level 13! Choose your ultimate.')
        : touch()
          ? t('Tap the new button and watch.')
          : t('Press {key} and watch.', { key: keyName(ultKey()) }),
    point: 'ult',
    begin: p => grant(p, 13),
    done: p => (p.picks.length < 4 ? 0 : p.ucd > 0 ? 1 : 0.5),
    pause: 2.5, // time to enjoy it
  },
  {
    title: t('Hearts'),
    text: () => t('You are hurt, and health does not come back. Grab a heart!'),
    begin(p) {
      p.hp = Math.round(p.max * 0.35);
      from = { hp: p.hp };
      w.hearts.length = 0;
      around(w.hearts, 3, 5.5);
    },
    goal: () => closest(w.hearts),
    done: p => (p.hp > from.hp ? 1 : 0),
  },
  {
    title: t('Shrine'),
    text: () => t('Stay on the shrine for 3 seconds to win 20 XP.'),
    begin() {
      w.shrines[0].cool = 0;
      w.school = true;
    },
    goal: () => w.shrines[0],
    done: () => (w.shrines[0].cool > 0 ? 1 : w.shrines[0].p),
    end: () => (w.school = false),
  },
  {
    title: t('Last mage standing'),
    text: () =>
      t(
        from.lost
          ? 'Try again! Stay out of the storm and beat your rival.'
          : 'The storm is closing. Stay inside and beat your rival!',
      ),
    begin(p) {
      from = { lost: false };
      duel(p);
    },
    goal: () => w.mages[1],
    done(p) {
      const [, rival] = w.mages;
      if (!rival.alive) return 1;
      if (!p.alive) {
        from.lost = true;
        duel(p);
      }
      return 1 - rival.hp / rival.max;
    },
    end() {
      w.practice = true; // nothing can hurt the winner
    },
  },
  {
    title: t('You won!'),
    text: () => t('You are ready for a real match.'),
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
  $('coachN').textContent = t('{n} of {all}', { n: step + 1, all: STEPS.length });
  $('coachGo').hidden = !s.last;
  $('coachSkip').hidden = !!s.last;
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
  $('hand').hidden = !(STEPS[i].hand && touch());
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
  const x = Math.max(0, Math.min(1, s.done(me(), dt)));
  w.goal = x < 1 ? s.goal?.() : null;
  $('coachBar').style.setProperty('--x', `${x * 100}%`);
  draw();
  if (x < 1) return;
  s.end?.();
  point();
  rest = s.quick ? dt : s.pause || PAUSE;
  w.goal = null;
  beep(520, 880, 0.18, 'triangle', 0.08);
}

/** Leaves the field without finishing: the first match still asks for the tutorial. */
export function stopTutorial() {
  step = -1;
  resume = null;
  point();
  $('coach').hidden = $('hand').hidden = true;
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

/** Runs next now, or after the tutorial when it has never been played to the end. Ten taps on Rage skip it. */
export function beforeMatch(element, next) {
  if (save.tutorial >= VERSION || save.rageUnlocked) next();
  else openTutorial(element, next);
}

export function initTutorial() {
  // Skipping counts as done: Settings can play it again
  $('coachGo').onclick = $('coachSkip').onclick = () => {
    const next = resume;
    save.tutorial = VERSION;
    store();
    stopTutorial();
    demo();
    next?.();
  };
}
