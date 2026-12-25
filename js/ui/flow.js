// Starts the demo, a match or a practice.
import * as SIM from '../sim/index.js';
import { $, show } from '../core/dom.js';
import { selectedMap, selectedSkill } from '../core/progress.js';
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

export function play(e) {
  prepare(e);
}

const FOCUS = ['Full offense', 'Offense', 'Balanced', 'Survival', 'Full survival'];
export const drawFocus = (id, value) => {
  $(id).value = cleanFocus(value);
  $(`${id}Name`).textContent = FOCUS[cleanFocus(value)];
};

function startMatch(e, custom) {
  leaveNet();
  setMeId(0);
  fresh();
  setMode('match');
  setWait(0);
  setWorld(SIM.create({
    seed: setSeed(seed + 1), player: e, map: selectedMap(), skill: selectedSkill(),
    custom, focuses: [cleanFocus(save.focus)],
  }));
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

export function initHome() {
  trio('first', 0, play, start);
  $('focus').oninput = () => drawFocus('focus', Number($('focus').value));
}

export function prepare(element, blueprint) {
  const custom = cleanCustom(blueprint);
  beforeMatch(() => {
    drawFocus('focus', save.focus);
    $('setupArena').textContent = custom ? custom.name : SIM.ARENA[selectedMap()].name;
    $('setupBack').onclick = () => show(custom ? 'custom' : 'home');
    $('startMatch').onclick = () => {
      save.focus = cleanFocus(Number($('focus').value));
      store();
      startMatch(element, custom);
    };
    show('setup');
  });
}
