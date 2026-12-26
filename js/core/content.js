// All spell, style and upgrade texts shown to the player.
import * as SIM from '../sim/index.js';

export const EL = { F: 'Fire', W: 'Water', E: 'Earth' };
export const HEX = { F: 0xff5a36, W: 0x49c6ff, E: 0xd9a441 };

export const STEP = [
  {
    t: 'Shape',
    F: 'Fire bomb',
    W: 'Tidal wave',
    E: 'Fault line',
    dF: 'Explodes and leaves flames',
    dW: 'Pushes and slows, stopped by rocks',
    dE: 'Spikes rip through the ground',
    sF: 'A fire bomb explodes and leaves burning ground.',
    sW: 'A growing wave sweeps enemies away and leaves slippery water that slows.',
    sE: 'A line of stone spikes tears through the ground, stunning everyone it hits.',
  },
  {
    t: 'Power',
    F: 'Chain blasts',
    W: 'Vortex',
    E: 'Meteor',
    dF: 'Four more explosions march on',
    dW: 'Drags enemies in, then bursts',
    dE: 'A giant rock falls on the spot',
    sF: 'Four more explosions march onward from the impact.',
    sW: 'A whirlpool opens, drags enemies in and bursts.',
    sE: 'A meteor crashes down on the spot a moment later.',
  },
  {
    t: 'Aftermath',
    F: 'Wildfire',
    W: 'Deep freeze',
    E: 'Aftershock',
    dF: 'Fire that spreads mage to mage',
    dW: 'Freezes the center, slows the rest',
    dE: 'Two growing quakes that stun',
    sF: 'Then wildfire covers the area and jumps from mage to mage.',
    sW: 'Then an ice nova freezes whoever stays in the center and slows the rest.',
    sE: 'Then two growing shockwaves stun whoever stayed.',
  },
];

export const UPS = {
  dmg: ['Damage', 'Direct hit'],
  rate: ['Cooldown', 'Cast more often, and slow down less when you do'],
  range: ['Range', 'Spells fly farther and faster, and you see more of the map'],
  size: ['Area', 'Bigger effects that last longer'],
  move: ['Speed', 'Walking speed'],
  hp: ['Health', 'Maximum health'],
  style: ['Style', ''],
};

export const STY = { F: 'Rampage', W: 'Flow', E: 'Bulwark' };
export const ROM = ['I', 'II', 'III', 'IV'];
export const ROLES = { F: 'Hit streaks', W: 'Hit and run', E: 'Shielded' };

export const PERK = {
  F: [
    'Every hit builds heat: more damage, faster spells',
    'More heat, and a kill heals you and reloads your spell',
    'More heat, and your victims explode',
    'The most heat there is',
  ],
  W: [
    'You walk faster; your own water heals you and speeds you up',
    'Stronger flow, and slowed enemies take 20% more',
    'Stronger flow, and near death you vanish in mist',
    'The strongest flow there is',
  ],
  E: [
    'A shield that recharges and grows when you hit',
    'Bigger shield; knockback and slows bother you less',
    'Bigger shield, and the ground erupts when it breaks',
    'The biggest shield there is',
  ],
};

const STYLE = {
  F: ['Fury', 'Each heat stack adds more damage and speeds casting more'],
  W: ['Current', 'Your own water heals you more, and you walk faster'],
  E: ['Plating', 'A thicker shield that grows more with each hit'],
};

export const upName = (p, o) => (o === 'style' ? STYLE[SIM.main(p)] : UPS[o]);
export const upIcon = (p, o) => (o === 'style' ? SIM.main(p) : o);

export const ULTD = {
  FFFF: 'You explode like a star',
  FFFW: 'Eruptions all around you',
  FFFE: 'Nine meteors ahead',
  FFWW: 'Fire and ice spiral out',
  FFWE: 'Whirlpool under meteors',
  FFEE: 'Three rings of blasts',
  FWWW: 'Waves in every direction',
  FWWE: 'A burning cyclone travels',
  FWEE: 'Rifts, meteor, then ice',
  FEEE: 'A lava rift opens ahead',
  WWWW: 'Freezes the whole area',
  WWWE: 'A wall of ice advances',
  WWEE: 'Three giant waves',
  WEEE: 'The ground swallows them',
  EEEE: 'Quake after quake',
};

// Damage of each spell piece, read when shown so it follows the tuning
const NUM = [
  {
    F: () => [SIM.hitDamage('F'), 'hit and blast'],
    W: () => [SIM.hitDamage('W'), 'hit, up to 3 mages'],
    E: () => [SIM.hitDamage('E'), 'hit and quake'],
  },
  {
    F: () => [SIM.TUNE.dmg.second.F * 4, 'over 4 blasts'],
    W: () => [SIM.TUNE.dmg.second.W * 8.85, 'drag and burst'],
    E: () => [SIM.TUNE.dmg.second.E, 'crash'],
  },
  {
    F: () => [SIM.TUNE.dmg.third.F * 11, 'if they stay in the fire'],
    W: () => [SIM.TUNE.dmg.third.W, 'plus 0.6 s frozen in the center'],
    E: () => [SIM.TUNE.dmg.third.E * 2, 'over 2 quakes'],
  },
];

export const describe = p =>
  STEP.map((s, i) => {
    const [damage, how] = NUM[i][p[i]]();
    return `${i + 1}. ${s[p[i]]}: ${s['s' + p[i]]} About ${Math.round(damage * SIM.TUNE.power)} damage, ${how}.`;
  }).join('\n');

export const MAPS = SIM.ARENA.map(a => a.name);
/** What to expect on each map, by map number. */
export const MAP_NOTE = ['Fire, snow and canyon', 'Maze of walls', 'Lava rivers', 'Rings of hedge', 'Slippery ice'];
export const SKILL = ['Easy', 'Normal', 'Hard', 'Master'];

/* Looks for your own mage. Saves keep the position in these lists, so only add at the end.
   The shapes of hats and beards are in js/render/gear.js. */
/** Name, color, and what makes the special ones shine. */
export const ROBES = [
  ['Ivory', 0xf5efdf],
  ['Plum', 0x8a4fd0],
  ['Forest', 0x1d6b3c],
  ['Ember', 0xe2532a],
  ['Glacier', 0x3f9df0],
  ['Rose', 0xf07fb0],
  ['Midnight', 0x2c3a94],
  ['Coal', 0x4a4e57],
  ['Mustard', 0xf5c52c],
  ['Crimson', 0x9c1630],
  ['Slime', 0xa4dc2e],
  ['Lagoon', 0x14a89a],
  ['Lavender', 0xc9b2f7],
  ['Starfire', 0xff8a14, { emissive: 0x6e2600 }],
  ['Void', 0x1c1030, { emissive: 0x2a0860 }],
  ['Platinum', 0x7d93b0, { emissive: 0x0c2036, specular: 0xffffff, shininess: 12 }],
];
export const HATS = [
  'Classic',
  'Tall',
  'Wide',
  'Crooked',
  'Straw',
  'Hood',
  'Mushroom',
  'Jester',
  'Traffic cone',
  'Cooking pot',
  'Rubber duck',
  'Crown',
];
/** Name and shape. */
export const BEARDS = [
  ['None', ''],
  ['Short', 'short'],
  ['Full', 'full'],
  ['Long', 'long'],
  ['Mustache', 'mustache'],
  ['Goatee', 'goatee'],
  ['Forked', 'forked'],
  ['Braided', 'braided'],
  ['Sideburns', 'sideburns'],
];
/** The beard of who has never chosen one: full. */
export const BEARD = 2;
export const BEARD_COLORS = [
  ['White', 0xf4efe2],
  ['Brown', 0x5a3a28],
  ['Ginger', 0xd9742a],
  ['Gray', 0x9aa3a8],
  ['Black', 0x23262e],
  ['Blue', 0x3f86e0],
  ['Moss', 0x6fa53a],
  ['Gold', 0xffc62e],
];
/** What three equal elements give, such as "Pure fire: +50% damage". */
export const pureText = picks => `Pure ${EL[picks[0]].toLowerCase()}: +${Math.round((SIM.pure(picks) - 1) * 100)}% damage`;

const { elf, wisp, golem } = SIM.PET;
const arc = Math.round((Math.acos(golem.front) * 360) / Math.PI);
/** Name and exact effect. The numbers come from the rules, so they follow every change of balance. */
export const PETS = {
  owl: ['Owl', 'Arrow with the distance in meters to the nearest enemy, at any range. Mages in a bush count only within 4 m. No cooldown.'],
  elf: [
    'Elf',
    `${elf.dmg} damage every ${elf.every} s (${(elf.dmg / elf.every).toFixed(1)} per second) to the nearest enemy in sight within ${elf.reach} m. Never misses. Fury and pure elements raise it.`,
  ],
  wisp: ['Wisp', `Heals ${wisp.heal} health every ${wisp.every} s (${(wisp.heal / wisp.every).toFixed(1)} per second), after ${wisp.calm} s without taking damage.`],
  golem: ['Golem', `Blocks 1 spell shot from the ${arc}° in front of you, then recharges for ${golem.every} s. It does not stop blasts or pools.`],
};
