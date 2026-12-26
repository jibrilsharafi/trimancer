// All spell, style and upgrade texts shown to the player.
import * as SIM from '../sim/index.js';
import { t } from './lang.js';

export const EL = { F: t('Fire'), W: t('Water'), E: t('Earth') };
export const HEX = { F: 0xff5a36, W: 0x49c6ff, E: 0xd9a441 };

export const STEP = [
  {
    t: t('Shape'),
    F: t('Fire bomb'),
    W: t('Tidal wave'),
    E: t('Fault line'),
    dF: t('Explodes and leaves flames'),
    dW: t('Pushes and slows, stopped by rocks'),
    dE: t('Spikes rip through the ground'),
  },
  {
    t: t('Power'),
    F: t('Chain blasts'),
    W: t('Vortex'),
    E: t('Meteor'),
    dF: t('Four more explosions march on'),
    dW: t('Drags enemies in, then bursts'),
    dE: t('A giant rock falls on the spot'),
  },
  {
    t: t('Aftermath'),
    F: t('Wildfire'),
    W: t('Deep freeze'),
    E: t('Aftershock'),
    dF: t('Fire that spreads mage to mage'),
    dW: t('Freezes the center, slows the rest'),
    dE: t('Two growing quakes that stun'),
  },
];

export const UPS = {
  dmg: [t('Damage'), t('Direct hit')],
  rate: [t('Cooldown'), t('Cast more often, and slow down less when you do')],
  range: [t('Range'), t('Spells fly farther and faster, and you see more of the map')],
  size: [t('Area'), t('Bigger effects that last longer')],
  move: [t('Speed'), t('Walking speed')],
  hp: [t('Health'), t('Maximum health')],
  style: [t('Style'), ''],
};

export const STY = { F: t('Rampage'), W: t('Flow'), E: t('Bulwark') };
export const ROM = ['I', 'II', 'III', 'IV'];
export const ROLES = { F: t('Hit streaks'), W: t('Hit and run'), E: t('Shielded') };

export const PERK = {
  F: [
    t('Every hit builds heat: more damage, faster spells'),
    t('More heat, and a kill heals you and reloads your spell'),
    t('More heat, and your victims explode'),
    t('The most heat there is'),
  ],
  W: [
    t('You walk faster; your own water heals you and speeds you up'),
    t('Stronger flow, and slowed enemies take 20% more'),
    t('Stronger flow, and near death you vanish in mist'),
    t('The strongest flow there is'),
  ],
  E: [
    t('A shield that recharges and grows when you hit'),
    t('Bigger shield; knockback and slows bother you less'),
    t('Bigger shield, and the ground erupts when it breaks'),
    t('The biggest shield there is'),
  ],
};

const STYLE = {
  F: [t('Fury'), t('Each heat stack adds more damage and speeds casting more')],
  W: [t('Current'), t('Your own water heals you more, and you walk faster')],
  E: [t('Plating'), t('A thicker shield that grows more with each hit')],
};

export const upName = (p, o) => (o === 'style' ? STYLE[SIM.main(p)] : UPS[o]);
export const upIcon = (p, o) => (o === 'style' ? SIM.main(p) : o);

export const ULTD = {
  FFFF: t('You explode like a star'),
  FFFW: t('Eruptions all around you'),
  FFFE: t('Nine meteors ahead'),
  FFWW: t('Fire and ice spiral out'),
  FFWE: t('Whirlpool under meteors'),
  FFEE: t('Three rings of blasts'),
  FWWW: t('Waves in every direction'),
  FWWE: t('A burning cyclone travels'),
  FWEE: t('Rifts, meteor, then ice'),
  FEEE: t('A lava rift opens ahead'),
  WWWW: t('Freezes the whole area'),
  WWWE: t('A wall of ice advances'),
  WWEE: t('Three giant waves'),
  WEEE: t('The ground swallows them'),
  EEEE: t('Quake after quake'),
};

// Damage of each spell piece and what else it does, read when shown so it follows the tuning
const NUM = [
  {
    F: () => [SIM.hitDamage('F'), t('Burns')],
    W: () => [SIM.hitDamage('W'), t('Up to 3 mages'), t('Pushes'), t('Slows')],
    E: () => [SIM.hitDamage('E'), t('Stuns'), t('Drills through rocks')],
  },
  {
    F: () => [SIM.TUNE.dmg.second.F * 4, t('Over 4 blasts')],
    W: () => [SIM.TUNE.dmg.second.W * 8.85, t('Drags in')],
    E: () => [SIM.TUNE.dmg.second.E, t('Lands a moment later')],
  },
  {
    F: () => [SIM.TUNE.dmg.third.F * 11, t('If they stay in it'), t('Spreads')],
    W: () => [SIM.TUNE.dmg.third.W, t('Freezes for 0.6 s'), t('Slows')],
    E: () => [SIM.TUNE.dmg.third.E * 2, t('Over 2 quakes'), t('Stuns')],
  },
];

/** The pieces of a spell in order: { part, element, name, line, damage, tags }. The damage counts the bonus of a pure spell. */
export const pieces = p =>
  STEP.map((s, i) => {
    const [damage, ...tags] = NUM[i][p[i]]();
    return {
      part: s.t,
      element: p[i],
      name: s[p[i]],
      line: s['d' + p[i]],
      damage: Math.round(damage * SIM.TUNE.power * SIM.pure(p.slice(0, 3))),
      tags,
    };
  });

export const MAPS = SIM.ARENA.map(a => t(a.name));
/** What to expect on each map, by map number. */
export const MAP_NOTE = [t('Fire, snow and canyon'), t('Maze of walls'), t('Lava rivers'), t('Rings of hedge'), t('Slippery ice')];
export const SKILL = [t('Easy'), t('Normal'), t('Hard'), t('Master')];

/* Looks for your own mage. Saves keep the position in these lists, so only add at the end.
   The shapes of hats and beards are in js/render/gear.js. */
/** Name, color, and what makes the special ones shine. */
export const ROBES = [
  [t('Ivory'), 0xf5efdf],
  [t('Plum'), 0x8a4fd0],
  [t('Forest'), 0x1d6b3c],
  [t('Ember'), 0xe2532a],
  [t('Glacier'), 0x3f9df0],
  [t('Rose'), 0xf07fb0],
  [t('Midnight'), 0x2c3a94],
  [t('Coal'), 0x4a4e57],
  [t('Mustard'), 0xf5c52c],
  [t('Crimson'), 0x9c1630],
  [t('Slime'), 0xa4dc2e],
  [t('Lagoon'), 0x14a89a],
  [t('Lavender'), 0xc9b2f7],
  [t('Starfire'), 0xff8a14, { emissive: 0x6e2600 }],
  [t('Void'), 0x1c1030, { emissive: 0x2a0860 }],
  [t('Platinum'), 0x7d93b0, { emissive: 0x0c2036, specular: 0xffffff, shininess: 12 }],
];
export const HATS = [
  t('Classic'),
  t('Tall'),
  t('Wide'),
  t('Crooked'),
  t('Straw'),
  t('Hood'),
  t('Mushroom'),
  t('Jester'),
  t('Traffic cone'),
  t('Cooking pot'),
  t('Rubber duck'),
  t('Crown'),
];
/** Name and shape. */
export const BEARDS = [
  [t('None'), ''],
  [t('Short'), 'short'],
  [t('Full'), 'full'],
  [t('Long'), 'long'],
  [t('Mustache'), 'mustache'],
  [t('Goatee'), 'goatee'],
  [t('Forked'), 'forked'],
  [t('Braided'), 'braided'],
  [t('Sideburns'), 'sideburns'],
];
/** The beard of who has never chosen one: full. */
export const BEARD = 2;
export const BEARD_COLORS = [
  [t('White'), 0xf4efe2],
  [t('Brown'), 0x5a3a28],
  [t('Ginger'), 0xd9742a],
  [t('Gray'), 0x9aa3a8],
  [t('Black'), 0x23262e],
  [t('Blue'), 0x3f86e0],
  [t('Moss'), 0x6fa53a],
  [t('Gold'), 0xffc62e],
];
/** What three equal elements give, such as "Pure fire: +50% damage". */
export const pureText = picks => {
  const n = Math.round((SIM.pure(picks) - 1) * 100);
  return {
    F: t('Pure fire: +{n}% damage', { n }),
    W: t('Pure water: +{n}% damage', { n }),
    E: t('Pure earth: +{n}% damage', { n }),
  }[picks[0]];
};

const { elf, wisp, golem } = SIM.PET;
const arc = Math.round((Math.acos(golem.front) * 360) / Math.PI);
/** Name and exact effect. The numbers come from the rules, so they follow every change of balance. */
export const PETS = {
  owl: [t('Owl'), t('Arrow with the distance in meters to the nearest enemy, at any range. Mages in a bush count only within 4 m. No cooldown.')],
  elf: [
    t('Elf'),
    t('{damage} damage every {every} s ({rate} per second) to the nearest enemy in sight within {reach} m. Never misses. Fury and pure elements raise it.', {
      damage: elf.dmg,
      every: elf.every,
      rate: (elf.dmg / elf.every).toFixed(1),
      reach: elf.reach,
    }),
  ],
  wisp: [
    t('Wisp'),
    t('Heals {heal} health every {every} s ({rate} per second), after {calm} s without taking damage.', {
      heal: wisp.heal,
      every: wisp.every,
      rate: (wisp.heal / wisp.every).toFixed(1),
      calm: wisp.calm,
    }),
  ],
  golem: [
    t('Golem'),
    t('Blocks 1 spell shot from the {arc}° in front of you, then recharges for {every} s. It does not stop blasts or pools.', {
      arc,
      every: golem.every,
    }),
  ],
};

/** What you can say online: one of these, over your mage. */
export const SAY = ['\u{1F44B}', '\u{1F602}', '\u{1F621}', '\u{1F631}', '\u{1F44F}', '\u{1F525}'];
export const SAY_NAME = [t('Hi'), t('Laugh'), t('Rage'), t('Scared'), t('Well played'), t('Fire')];
