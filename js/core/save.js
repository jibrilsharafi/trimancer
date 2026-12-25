// Progress and settings kept in localStorage.
export let save = { seen: [], wins: 0, mute: false };
try {
  Object.assign(save, JSON.parse(localStorage.getItem('trimancer.v1') || '{}'));
} catch {}
export const store = () => {
  try {
    localStorage.setItem('trimancer.v1', JSON.stringify(save));
  } catch {}
};
if (save.skill === undefined) save.skill = 1;
if (!Array.isArray(save.runs)) save.runs = [];
