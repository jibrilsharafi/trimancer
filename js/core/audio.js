// Synthesized sound effects, and the one audio context of the game.
import { save } from './save.js';

let ac = null;
let lastS = 0;

/** The audio context, or null until the first touch, click or key. */
export const context = () => ac;

export function beep(f, to, d, type = 'sine', v = 0.08) {
  if (save.mute || !ac) return;
  const t = ac.currentTime;
  if (t - lastS < 0.025) return;
  lastS = t;
  const o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g).connect(ac.destination);
  o.start();
  o.stop(t + d);
}

export function initAudio() {
  // A finger allows sound when it lifts, a mouse when it presses
  const unlock = () => {
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state !== 'running') ac.resume().catch(() => {});
    } catch {}
  };
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) addEventListener(e, unlock, true);
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (!document.hidden) ac.resume().catch(() => {});
    // The music needs a blink to fade out
    else setTimeout(() => document.hidden && ac.suspend().catch(() => {}), 100);
  });
}
