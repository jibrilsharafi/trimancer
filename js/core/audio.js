// Synthesized sound effects.
import { save } from './save.js';

let ac = null;
let lastS = 0;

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
  addEventListener(
    'pointerdown',
    () => {
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state === 'suspended') ac.resume().catch(() => {});
      } catch {}
    },
    true,
  );
}
