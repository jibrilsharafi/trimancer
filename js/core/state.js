// Shared state of the running game. Other modules read these values and change them through the setters.
export let w = null;
export let mode = 'demo';
export let seed = (Date.now() % 1e6) | 0;
export let wait = 0;
export const stick = { on: false, id: null, ox: 0, oy: 0, x: 0, z: 0 };
export const keys = {};
export let castOn = false;
export let ultAsk = 0;
export let castAsk = false;
export let pickAsk = null;
export const me = () => (mode === 'demo' ? null : w.mages[meId]);
export let meId = 0;
export let net = null;
export let ended = false;
export let hits = [];
export let death = null;
let watch = -1;
export const floats = [];
export const fresh = () => {
  ended = false;
  hits = [];
  death = null;
  watch = -1;
};

// After death the camera follows the killer, then whoever is still standing, people first
export const watched = () => {
  const k = w.mages[watch];
  if (k && k.alive) return k;
  const n = w.mages.find(m => m.alive);
  if (n) watch = n.id;
  return n;
};
/** Follows the next mage still standing, or the one before with -1. */
export const watchNext = step => {
  const n = w.mages.length,
    from = watched()?.id ?? 0;
  for (let i = 1; i <= n; i++) {
    const id = (from + step * i + n * i) % n;
    if (w.mages[id].alive) return (watch = id);
  }
  return watch;
};

// Imported values are read-only, so other modules write through these
export const setWait = v => (wait = v);
export const setWorld = v => (w = v);
export const setSeed = v => (seed = v);
export const setMode = v => (mode = v);
export const setDeath = v => (death = v);
export const setWatch = v => (watch = v);
export const setCastOn = v => (castOn = v);
export const setCastAsk = v => (castAsk = v);
export const setUltAsk = v => (ultAsk = v);
export const setPickAsk = v => (pickAsk = v);
export const setMeId = v => (meId = v);
export const setEnded = v => (ended = v);
export const setNet = v => (net = v);
