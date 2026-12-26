// What is open to play. Every map has its own ladder of difficulties, and a win on a map opens the next one.
import { BY_SIZE } from '../sim/constants.js';
import { save, store } from './save.js';

export const MASTER = 3;
const RAGE_TAPS = 10,
  RAGE_PAUSE = 1500; // milliseconds between two taps before the count starts again

const rank = map => BY_SIZE.indexOf(map);
const isSkill = n => Number.isInteger(n) && n >= 0 && n <= MASTER;

/** The hardest difficulty beaten on a map, -1 before the first win. */
export const beaten = map => (isSkill(save.beaten?.[map]) ? save.beaten[map] : -1);

const note = (map, skill) => {
  if (BY_SIZE.includes(map) && isSkill(skill) && skill > beaten(map)) save.beaten = { ...save.beaten, [map]: skill };
};

/** Wins from before the ladders existed still count. They live in the match history, which only keeps the last 60. */
export function importWins() {
  if (save.beaten) return;
  save.beaten = {};
  for (const run of save.runs) if (run.pl === 1 && !run.custom) note(run.mp, run.sk);
}

// Beating a big map opens the smaller ones too
const reach = () => Math.max(Number(save.mapUnlock) || 0, ...BY_SIZE.map((map, i) => (beaten(map) < 0 ? 0 : i + 1)));
export const mapUnlocked = map => BY_SIZE.includes(map) && (!!save.rageUnlocked || rank(map) <= reach());

/** The hardest difficulty open on a map: one above the hardest you have beaten there. */
export const skillLimit = map => (save.rageUnlocked ? MASTER : Math.min(MASTER, beaten(map) + 1));
export const skillUnlocked = (map, skill) => isSkill(skill) && mapUnlocked(map) && skill <= skillLimit(map);
export const customUnlocked = () =>
  !!(save.rageUnlocked || save.masterWon || BY_SIZE.some(map => beaten(map) === MASTER));

export const selectedMap = () => (Number.isInteger(save.map) && mapUnlocked(save.map) ? save.map : BY_SIZE[0]);
export const selectedSkill = () => Math.min(isSkill(save.skill) ? save.skill : 0, skillLimit(selectedMap()));
/** True when the player chose their own arena instead of a map. */
export const ownChosen = () => !!save.playOwn && customUnlocked();
export const customSkill = () => (isSkill(save.customSkill) ? save.customSkill : 1);

/** Counts a solo win and returns what it opened: { skill, map, custom }. */
export function recordWin(map, skill) {
  const next = BY_SIZE[rank(map) + 1],
    before = { skill: skillLimit(map), next: next === undefined || mapUnlocked(next), custom: customUnlocked() };
  note(map, skill);
  return {
    skill: skillLimit(map) > before.skill ? skillLimit(map) : null,
    map: before.next ? null : next,
    custom: customUnlocked() && !before.custom,
  };
}

let taps = 0,
  tapped = -Infinity;

/** Quick taps on Rage so far. */
export const rageTaps = () => taps;

/** The secret on the home screen: ten quick taps on "Rage" open everything, ten more go back to what was won. */
export function tapRage(now) {
  taps = now - tapped > RAGE_PAUSE || taps >= RAGE_TAPS ? 1 : taps + 1;
  tapped = now;
  if (taps < RAGE_TAPS) return false;
  save.rageUnlocked = !save.rageUnlocked;
  store();
  return true;
}

importWins();
