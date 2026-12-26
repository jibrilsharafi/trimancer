// Per-frame network work for host and guests.
import * as SIM from '../sim/index.js';
import { ended, meId, mode, net, w } from '../core/state.js';
import { puppet } from './guest.js';
import { hostInputs, queueEvents, snap } from './host.js';
import { toast, toastT } from '../ui/widgets.js';

export function netStep(own, dt) {
  if (net.host) {
    const o = hostInputs(own),
      n = dt > 0.02 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      SIM.step(w, o, dt / n);
      for (const i in o) o[i].pick = null;
    }
    queueEvents();
    net.acc += dt;
    if (net.acc >= 0.05) {
      net.acc = Math.min(0.05, net.acc - 0.05);
      const s = snap();
      net.size = s.length;
      net.rm.presence({ s });
    }
    return;
  }
  if (own.pick !== null) net.pend = [w.mages[meId].n, own.pick];
  net.fireT = own.fire ? 0.15 : net.fireT - dt;
  puppet(own, dt);
  net.acc += dt;
  if (net.acc >= 0.05) {
    net.acc = Math.min(0.05, net.acc - 0.05);
    const p = w.mages[meId],
      n = ++net.n;
    net.hist.push({ n, x: p.x, z: p.z, t: performance.now() });
    if (net.hist.length > 60) net.hist.shift();
    net.rm.presence({
      i: [
        net.gid,
        n % 8000,
        Math.round(own.x * 100),
        Math.round(own.z * 100),
        net.fireT > 0 ? 1 : 0,
        own.ult ? 1 : 0,
        net.pend ? net.pend[0] : -1,
        net.pend ? net.pend[1] : 0,
        net.lastEv,
        own.device === 'keys' ? 1 : 0,
      ],
    });
  }
}

export function netWatch() {
  // runs every frame while connected
  const quiet = performance.now() - net.lastSnap > 1500;
  if (!net.host && mode === 'match' && !ended && quiet && toastT <= 0) toast('Waiting for the host...');
}
