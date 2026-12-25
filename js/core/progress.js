import { BY_SIZE, ARENA } from '../sim/constants.js';
import { save, store } from './save.js';

const mapRank = map => BY_SIZE.indexOf(map);
const eligible = run => run.pl === 1 && !run.custom && run.sk >= 0;
const limit = (value, max) => Number.isInteger(value) ? Math.max(0, Math.min(max, value)) : 0;

export const mapLimit = () => Math.min(BY_SIZE.length - 1, Math.max(
  limit(save.mapUnlock, BY_SIZE.length - 1),
  ...save.runs.filter(eligible).map(run => mapRank(run.mp) + 1),
));
export const skillLimit = () => Math.min(3, Math.max(
  limit(save.skillUnlock, 3), ...save.runs.filter(eligible).map(run => limit(run.sk, 3) + 1),
));
export const mapUnlocked = map => !!ARENA[map] && (save.rageUnlocked || mapRank(map) <= mapLimit());
export const skillUnlocked = skill => Number.isInteger(skill) && skill >= 0 && skill <= 3 &&
  (save.rageUnlocked || skill <= skillLimit());
export const customUnlocked = () => !!(save.rageUnlocked || save.masterWon ||
  save.runs.some(run => eligible(run) && run.sk === 3));
export const selectedMap = () => mapUnlocked(save.map) && Number.isInteger(save.map) ? save.map : BY_SIZE[0];
export const selectedSkill = () => skillUnlocked(save.skill) ? save.skill : 0;

export function progressWin(map, skill) {
  save.mapUnlock = Math.max(mapLimit(), Math.min(BY_SIZE.length - 1, mapRank(map) + 1));
  save.skillUnlock = Math.max(skillLimit(), Math.min(3, skill + 1));
  if (skill === 3) save.masterWon = true;
}

export function tapRage() {
  if (save.rageUnlocked) return false;
  save.rageTaps = limit(save.rageTaps, 9) + 1;
  if (save.rageTaps === 10) save.rageUnlocked = true;
  store();
  return !!save.rageUnlocked;
}
