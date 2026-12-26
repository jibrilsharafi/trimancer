// A little help with aiming: the spell bends a few degrees toward an enemy that is almost in front.
import { clear } from './arena.js';
import { blocked, safe } from './combat.js';
import { H } from './math.js';
import { spell } from './rules.js';
import { TUNE } from './tuning.js';

const turn = a => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Where a spell cast now would fly, as [x, z]. device: "keys" or "touch", anything else gets no help.
 * Between where an enemy is and where it will be when the spell arrives, the aim is already good and stays as it is.
 */
export function aim(w, m, device) {
  const most = ((TUNE.aim[device] || 0) * Math.PI) / 180;
  if (!most) return [m.fx, m.fz];
  const s = spell(m.picks, m.up),
    look = Math.atan2(m.fz, m.fx);
  let best = most,
    bend = 0;
  for (const e of w.mages) {
    if (!e.alive || e === m || safe(e)) continue;
    const dx = e.x - m.x,
      dz = e.z - m.z,
      d = H(dx, dz);
    if (d > s.range + s.r || (e.hid && d >= 4)) continue;
    const t = d / s.speed,
      now = turn(Math.atan2(dz, dx) - look),
      later = now + turn(Math.atan2(dz + (e.vz || 0) * t, dx + (e.vx || 0) * t) - look - now),
      low = Math.min(now, later),
      high = Math.max(now, later),
      need = low > 0 ? low : high < 0 ? high : 0;
    if (Math.abs(need) >= best || !clear(w, m, e) || (s.form !== 'E' && blocked(w, m, e))) continue;
    best = Math.abs(need);
    bend = need;
  }
  return [Math.cos(look + bend), Math.sin(look + bend)];
}
