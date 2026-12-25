// One hand: decides when the spell casts by itself. It never aims: you still have to walk toward the enemy.
import * as SIM from '../sim/index.js';

const FRONT = 0.8; // cosine of the widest angle that counts as in front, about 37 degrees
const NEAR = 4; // meters from which a bush hides an enemy

/** True when an enemy that mage p can see is in front of it and in reach. From a bush only your tap casts, or it would give you away. */
export function foeAhead(w, p) {
  if (p.hid) return false;
  const { range, r } = SIM.spell(p.picks, p.up);
  return w.mages.some(e => {
    if (e === p || !e.alive || e.air > 0) return false;
    const x = e.x - p.x,
      z = e.z - p.z,
      d = Math.hypot(x, z);
    return d <= range + r && !(e.hid && d >= NEAR) && x * p.fx + z * p.fz >= d * FRONT;
  });
}
