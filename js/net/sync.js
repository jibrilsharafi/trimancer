// Per-frame network work for host and guests.
import * as SIM from '../sim/index.js';
import { ended, meId, mode, net, w } from '../core/state.js';
import { puppet } from './guest.js';
import { hostInputs, queueEvents, snap } from './host.js';
import { dropNet } from './lobby.js';
import { seen } from './room.js';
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
      net.rm.presence({ s }).catch(e => console.warn('presence', e && e.code, e && e.message));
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
    net.rm
      .presence({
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
        ],
      })
      .catch(() => {});
  }
}

export function netWatch() {
  // runs every frame while connected
  const now = performance.now();
  if (net.host) return;
  const h = seen().find(p => (net.hp ? p.peer === net.hp : p.presence.r === 'h' && !p.sameTab));
  if (!h) {
    if (!net.hostGone) net.hostGone = now;
    if (now - net.hostGone > (net.hp ? 6000 : 8000))
      dropNet(net.hp ? 'The host left, so the match ended.' : 'No game with this code. Check it with your friend.');
  } else net.hostGone = 0;
  if (net && mode === 'match' && !ended && now - net.lastSnap > 1500 && toastT <= 0) toast('Waiting for the host...');
}
