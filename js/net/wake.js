// Keeps the screen on while connected: a locked phone stops the match it is hosting.
let wanted = false,
  lock = null;

async function apply() {
  if (!navigator.wakeLock || document.visibilityState !== 'visible') return;
  try {
    if (wanted && (!lock || lock.released)) lock = await navigator.wakeLock.request('screen');
    if (!wanted && lock) {
      const old = lock;
      lock = null;
      await old.release();
    }
  } catch {} // low battery, for example
}
export function keepAwake(on) {
  wanted = on;
  apply();
}
export const initWake = () => document.addEventListener('visibilitychange', apply);
