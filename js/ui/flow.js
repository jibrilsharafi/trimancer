// Starts the demo, a match or a practice.
import * as SIM from '../sim/index.js';
import { show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { customSkill, ownChosen, selectedMap, selectedSkill } from '../core/progress.js';
import { save, store } from '../core/save.js';
import { floats, fresh, me, seed, setMeId, setMode, setSeed, setWait, setWorld } from '../core/state.js';
import { leaveNet } from '../net/lobby.js';
import { buildWorld } from '../render/world.js';
import { hud } from './hud.js';
import { arena, myArena } from './custom.js';
import { endDuel } from './duel.js';
import { drop, walkTip } from './input.js';
import { drawMaps } from './maps.js';
import { played } from './news.js';
import { myPet } from './pets.js';
import { beforeMatch } from './tutorial.js';
import { start, toast, trio } from './widgets.js';

export function demo() {
  store(); // what you picked up counts, even when you leave before the end
  endDuel();
  leaveNet();
  setMeId(0);
  setMode('demo');
  setWorld(SIM.create({ seed: setSeed(seed + 1), map: selectedMap(), custom: ownChosen() ? arena() : null }));
  drawMaps();
  buildWorld();
  show('home');
}

function startMatch(element) {
  const custom = ownChosen() ? myArena() : null;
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
  toast(walkTip());
  played();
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
  toast(
    t(
      save.oneHand
        ? 'Tap anywhere for the spell, tap the small button for the ultimate.'
        : 'Hold the big button for the spell, tap the small one for the ultimate.',
    ),
  );
}

/** Starts a solo match on the chosen map or arena, after the tutorial for a new player. */
export const play = element => beforeMatch(element, () => startMatch(element));

export function initHome() {
  trio('first', 0, play, start);
}
