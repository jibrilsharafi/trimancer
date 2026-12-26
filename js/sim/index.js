/* ---------- Simulation: plain JSON state, no DOM, no rendering. ----------
   step(world, inputs, dt) is all a future multiplayer host needs to run.
   Spells are built from "zones": delayed strikes, lingering pools and vortexes. */

export { TUNE, DEFAULTS, applyTuning } from './tuning.js';
export { WR, NAMES, ARENA, BY_SIZE, DUEL_MAP, MAXUP, ULT } from './constants.js';
export { create } from './worldgen.js';
export { cardsLeft, createDuel, dealBot, DUEL_WINS, legalHand, newSeries, randomHand, scoreRound } from './duel.js';
export { TIMES } from './constants.js';
export { PET, cleanPet, nearestFoe } from './pets.js';
export { fall } from './combat.js';
export { aim } from './aim.js';
export { step, walk } from './step.js';
export { ringAt, inward, biome } from './arena.js';
export { pure, spell, need, main, cnt, shCap, pw, ptype, recipe, hitDamage, ultCooldown } from './rules.js';
