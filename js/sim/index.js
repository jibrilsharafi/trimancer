/* ---------- Simulation: plain JSON state, no DOM, no rendering. ----------
   step(world, inputs, dt) is all a future multiplayer host needs to run.
   Spells are built from "zones": delayed strikes, lingering pools and vortexes. */

export { FORM, POWER, HEAL, WR, NAMES, ARENA, UP, MAXUP, HIT, ULT, UCD } from './constants.js';
export { create } from './worldgen.js';
export { step, walk } from './step.js';
export { ringAt, inward, biome } from './arena.js';
export { spell, need, main, cnt, shCap, pw, ptype, recipe } from './rules.js';
