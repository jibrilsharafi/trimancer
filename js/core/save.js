// Progress and settings kept in localStorage.
const KEY = 'wizard-rage.v1',
  OLD_KEY = 'trimancer.v1'; // progress saved before the game was renamed
export let save = { seen: [], wins: 0, mute: false };
try {
  Object.assign(save, JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY) ?? '{}'));
} catch {}
let erased = false;
export const store = () => {
  if (erased) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {}
};
/** Deletes everything kept on this device. Nothing is written again until the page reloads. */
export function eraseSave() {
  erased = true;
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(OLD_KEY); // or the progress from before the new name would come back
  } catch {}
}
if (save.skill === undefined) save.skill = 0;
if (!Array.isArray(save.runs)) save.runs = [];
