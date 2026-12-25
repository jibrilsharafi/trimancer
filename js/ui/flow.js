// Starts the demo, a match or a practice.
import * as SIM from '../sim/index.js';
import { show } from '../core/dom.js';
import { customSkill, selectedMap, selectedSkill } from '../core/progress.js';
import { save } from '../core/save.js';
import { cleanCustom } from '../sim/custom.js';
import { floats, fresh, me, seed, setMeId, setMode, setSeed, setWait, setWorld } from '../core/state.js';
import { leaveNet } from '../net/lobby.js';
import { buildWorld } from '../render/world.js';
import { hud } from './hud.js';
import { drop } from './input.js';
import { drawMaps } from './maps.js';
import { myPet } from './pets.js';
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
      pets: [myPet()],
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
  setWorld(SIM.create({ seed: setSeed(seed + 1), player: p, practice: true, pets: [myPet()] }));
  floats.length = 0;
  drop();
  buildWorld();
  show('hud');
  hud(true);
  toast('Hold the big button for the spell, tap the small one for the ultimate');
}

/** Starts a solo match, after the tutorial for a new player. A blueprint means a custom arena. */
export const prepare = (element, blueprint) => beforeMatch(element, () => startMatch(element, cleanCustom(blueprint)));

export function initHome() {
  trio('first', 0, play, start);
}
