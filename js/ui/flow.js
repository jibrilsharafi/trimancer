// Starts the demo, a match or a practice.
import * as SIM from '../sim/index.js';
import { MAPS, SKILL, UPS } from '../core/content.js';
import { $, ic, show } from '../core/dom.js';
import { customSkill, selectedMap, selectedSkill } from '../core/progress.js';
import { save, store } from '../core/save.js';
import { cleanCustom, cleanFocus } from '../sim/custom.js';
import { floats, fresh, me, seed, setMeId, setMode, setSeed, setWait, setWorld } from '../core/state.js';
import { leaveNet } from '../net/lobby.js';
import { buildWorld } from '../render/world.js';
import { hud } from './hud.js';
import { drop } from './input.js';
import { drawMaps } from './maps.js';
import { beforeMatch } from './tutorial.js';
import { start, toast, trio } from './widgets.js';

export function demo() {
  leaveNet();
  setMeId(0);
  setMode('demo');
  setWorld(SIM.create({ seed: setSeed(seed + 1), map: selectedMap() }));
  drawMaps();
  buildWorld();
  show('home');
}

/** The home screen starts a match on the chosen map. */
export const play = element => prepare(element);

const FOCUS = ['Full offense', 'Offense', 'Balanced', 'Survival', 'Full survival'];
export const drawFocus = (id, value) => {
  const focus = cleanFocus(value);
  $(id).value = focus;
  $(`${id}Name`).textContent = FOCUS[focus];
};

/** Which upgrades each end of the slider brings more often. */
function drawLeanings(element, focus) {
  $('leanings').innerHTML = SIM.LEAN.map((list, i) => {
    const pull = Math.max(0, i ? focus - 2 : 2 - focus);
    return `<ul class="lean${pull}">${list
      .map(k => `<li>${ic(k === 'style' ? element : k)}${UPS[k][0]}</li>`)
      .join('')}</ul>`;
  }).join('');
}

function startMatch(element, custom) {
  leaveNet();
  setMeId(0);
  fresh();
  setMode('match');
  setWait(0);
  setWorld(
    SIM.create({
      seed: setSeed(seed + 1),
      player: element,
      map: selectedMap(),
      skill: custom ? customSkill() : selectedSkill(),
      custom,
      focuses: [cleanFocus(save.focus)],
    }),
  );
  if (save.nick) me().name = save.nick;
  floats.length = 0;
  drop();
  buildWorld();
  show('hud');
  hud(true);
  toast('Drag to walk. You cast where you walk.');
}

export function practice(p) {
  leaveNet();
  setMeId(0);
  setMode('practice');
  setWorld(SIM.create({ seed: setSeed(seed + 1), player: p, practice: true }));
  floats.length = 0;
  drop();
  buildWorld();
  show('hud');
  hud(true);
  toast('Hold the big button for the spell, tap the small one for the ultimate');
}

/** Asks for the focus, then starts. A blueprint means a custom arena. */
export function prepare(element, blueprint) {
  const custom = cleanCustom(blueprint);
  beforeMatch(element, () => {
    const draw = focus => {
      drawFocus('focus', focus);
      drawLeanings(element, cleanFocus(focus));
    };
    draw(save.focus);
    $('focus').oninput = () => draw(Number($('focus').value));
    $('setupArena').textContent = custom
      ? `${custom.name}, ${SKILL[customSkill()]}`
      : `${MAPS[selectedMap()]}, ${SKILL[selectedSkill()]}`;
    $('setupBack').onclick = () => show(custom ? 'custom' : 'home');
    $('startMatch').onclick = () => {
      save.focus = cleanFocus(Number($('focus').value));
      store();
      startMatch(element, custom);
    };
    show('setup');
  });
}

export function initHome() {
  trio('first', 0, play, start);
}
