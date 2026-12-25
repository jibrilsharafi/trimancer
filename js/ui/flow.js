// Starts the demo, a match or a practice.
import * as SIM from '../sim/index.js';
import { show } from '../core/dom.js';
import { save } from '../core/save.js';
import { floats, fresh, seed, setMeId, setMode, setSeed, setWait, setWorld } from '../core/state.js';
import { leaveNet } from '../net/lobby.js';
import { buildWorld } from '../render/world.js';
import { hud } from './hud.js';
import { drop } from './input.js';
import { drawMaps } from './maps.js';
import { start, toast, trio } from './widgets.js';

export function demo() {
  leaveNet();
  setMeId(0);
  setMode('demo');
  setWorld(SIM.create({ seed: setSeed(seed + 1), map: save.map | 0 }));
  drawMaps();
  buildWorld();
  show('home');
}

export function play(e) {
  leaveNet();
  setMeId(0);
  fresh();
  setMode('match');
  setWait(0);
  setWorld(SIM.create({ seed: setSeed(seed + 1), player: e, map: save.map | 0, skill: save.skill }));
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
}
