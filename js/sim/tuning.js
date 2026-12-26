// Every number worth balancing. Edit it here, or try changes in lab.html first.
export const TUNE = {
  power: 2.3, // multiplies all spell damage
  heal: 80, // health from a heart
  // Damage of three equal elements, against the reactions and styles that a mix has
  pure: { F: 1.5, W: 1.15, E: 1.05 },
  ultCooldown: 16,
  // Degrees a player's spell may bend toward an enemy. Keys only have eight directions, 45 degrees apart
  aim: { keys: 15, touch: 6 },
  // First element: how the shot flies
  form: {
    F: { speed: 14.5, r: 0.6, cd: 1.35, range: 11 },
    W: { speed: 12, r: 1, cd: 1.7, range: 12 },
    E: { speed: 14.5, r: 1.05, cd: 1.85, range: 11.5 },
  },
  // Damage of each spell piece, before `power`
  dmg: {
    hit: { F: 9, W: 27, E: 24 }, // the shot itself
    burst: { F: 22, E: 10 }, // first blast or quake
    second: { F: 11, W: 2.6, E: 27 }, // each chain blast, each vortex tick, meteor
    third: { F: 4, W: 15, E: 8 }, // each wildfire tick, deep freeze, each aftershock
  },
  // Damage of each ultimate, 1 is normal
  ult: {
    FFFF: 1,
    FFFW: 1,
    FFFE: 1,
    FFWW: 1,
    FFWE: 1,
    FFEE: 1,
    FWWW: 1,
    FWWE: 1,
    FWEE: 1,
    FEEE: 1,
    WWWW: 1,
    WWWE: 1,
    WWEE: 1,
    WEEE: 1,
    EEEE: 1,
  },
  // Per element owned: damage per heat stack, healing in own water, shield points
  style: { heat: 0.055, flow: 6, shield: 16 },
  // Gain per upgrade level. Range also speeds spells up and widens the view; area also makes effects last longer.
  up: { dmg: 0.15, rate: 0.19, range: 0.2, size: 0.13, move: 0.085, hp: 0, style: 0.28 },
};

const leaves = (o, at = '') =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? leaves(v, `${at}${k}.`) : [[at + k, v]]));

/** Original values by path, such as "form.F.cd". */
export const DEFAULTS = Object.freeze(Object.fromEntries(leaves(TUNE)));

/** Go back to the original values, then apply changes such as { "form.F.cd": 1.5 }. */
export function applyTuning(changes = {}) {
  for (const [path, v] of Object.entries({ ...DEFAULTS, ...changes })) {
    if (!(path in DEFAULTS)) throw Error(`Unknown tuning value: ${path}`);
    if (!Number.isFinite(v)) throw Error(`${path} is not a number`);
    const keys = path.split('.'),
      last = keys.pop();
    keys.reduce((o, k) => o[k], TUNE)[last] = v;
  }
}
