// Progress and settings kept in localStorage.
const KEY = 'wizard-rage.v1',
  OLD_KEY = 'trimancer.v1'; // progress saved before the game was renamed
export let save = { seen: [], wins: 0, mute: false };
try {
  Object.assign(save, JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY) ?? '{}'));
} catch {}
export const store = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {}
};
if (save.skill === undefined) save.skill = 0;
if (!Array.isArray(save.runs)) save.runs = [];
