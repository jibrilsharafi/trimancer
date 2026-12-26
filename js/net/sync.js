// Per-frame network work for host and guests.
import * as SIM from '../sim/index.js';
import { SAY } from '../core/content.js';
import { t } from '../core/lang.js';
import { ended, meId, mode, net, w, watched } from '../core/state.js';
import { puppet } from './guest.js';
import { away, hostInputs, queueEvents, say, snap } from './host.js';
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
      net.sq = (net.sq + 1) % 8000;
      net.ids.forEach((id, i) => i && !away(i) && net.rm.to(id, { s: snap(i) }));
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
        p.alive ? -1 : (watched()?.id ?? -1),
        net.word,
      ],
    });
  }
}

/** Sends one of the emojis. A guest adds a number that grows, so the host shows each one once. */
export function sayEmoji(k) {
  if (net.host) say(meId, k);
  else net.word = ((Math.floor(net.word / SAY.length) % 900) + 1) * SAY.length + k;
}

export function netWatch() {
  // runs every frame while connected
  if (net.host) {
    const busy = mode === 'match' && !w.over;
    if (busy !== net.busy) net.rm.presence({ busy: (net.busy = busy) });
  }
  const quiet = performance.now() - net.lastSnap > 1500;
  if (!net.host && mode === 'match' && !ended && quiet && toastT <= 0) toast(t('Waiting for the host...'));
}
