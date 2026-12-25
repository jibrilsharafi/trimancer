// Tuning numbers and names. No logic here.
/* ---------- Simulation: plain JSON state, no DOM, no rendering. ----------
   step(world, inputs, dt) is all a future multiplayer host needs to run.
   Spells are built from "zones": delayed strikes, lingering pools and vortexes. */
export const FORM = {
  F: { speed: 14.5, r: 0.6, cd: 1.35, range: 11 },
  W: { speed: 12, r: 1, cd: 1.7, range: 12 },
  E: { speed: 14.5, r: 1.05, cd: 1.85, range: 11.5 },
};

export const NAMES = {
  FFF: 'Inferno',
  FFW: 'Frostfire Chain',
  FFE: 'Cluster Quake',
  FWF: 'Firestorm',
  FWW: 'Cold Star',
  FWE: 'Black Sun',
  FEF: 'Armageddon',
  FEW: 'Frozen Comet',
  FEE: 'Extinction',
  WFF: 'Boiling Tide',
  WFW: 'Blizzard',
  WFE: 'Storm Surge',
  WWF: 'Burning Whirlpool',
  WWW: 'Maelstrom',
  WWE: 'Deep Current',
  WEF: 'Volcanic Tsunami',
  WEW: 'Glacier Fall',
  WEE: 'Avalanche',
  EFF: 'Volcano',
  EFW: 'Permafrost',
  EFE: 'Great Rift',
  EWF: 'Magma Sink',
  EWW: 'Frozen Abyss',
  EWE: 'Quicksand',
  EEF: 'Eruption',
  EEW: 'Ice Age',
  EEE: 'Cataclysm',
};

// Fourth element: the recipe (order does not matter) decides a unique ultimate.
export const ULT = {
  FFFF: 'Supernova',
  FFFW: 'Geyser Field',
  FFFE: 'Meteor Storm',
  FFWW: 'Frostfire Spiral',
  FFWE: 'Primal Storm',
  FFEE: 'Ring of Fire',
  FWWW: 'Boiling Sea',
  FWWE: 'Typhoon',
  FWEE: 'World Breaker',
  FEEE: 'Magma Rift',
  WWWW: 'Absolute Zero',
  WWWE: 'Glacier March',
  WWEE: 'Great Deluge',
  WEEE: 'Sinkhole',
  EEEE: 'Tectonic Doom',
};

/* Styles. Every pick of an element makes its style stronger; two and three of a kind unlock more.
   Fire  Rampage: hits build heat (more damage, faster casting). II a kill heals and reloads. III victims explode.
   Water Flow: faster walk, own water heals and speeds up. II slowed enemies take more. III mist near death.
   Earth Bulwark: a recharging shield. II shrugs off knockback and slows. III it erupts when it breaks. */
export const TURN = 5.6;

export const UCD = 16;

export const BOTS =
  'Orlo Brina Cato Nim Vesper Tullo Isolde Pike Rue Moss Wren Dario Fenn Sable Juno Ombra Kit Lumen Bex Thorn Mira Zeno Pico Hazel Rook Ivo Tansy Quill Nera Gus Alba Otto Lyra Bram Cleo Dune Echo Faro Gwen Hugo Iris Jory Kaya Leif Milo Noor Opal Penn Rhea Saul Tess Ugo Vera Wolf Xeno Yara Zuri Aldo Brio Cora Drax Elio Fern Gale Hale Ines Jona Kurt Lior Maja Nilo Oren Pia'.split(
    ' ',
  );

// Round Wildlands, square Labyrinth, long Lava Isles. hx/hz are half sizes, r0 is where the storm starts.
export const ARENA = [
  { r: 1, hx: 92, hz: 92, r0: 92 },
  { hx: 77, hz: 77, r0: 109 },
  { hx: 98, hz: 56, r0: 113 },
];

export const HEAL = 80;
export const POWER = 2.3;

// Direct hit plus the first blast of each shape, before upgrades
export const HIT = { F: 31, W: 27, E: 34 };

// Range also speeds spells up and widens the view; area also makes effects last longer.
export const UP = { dmg: 0.15, rate: 0.135, range: 0.2, size: 0.13, move: 0.085, hp: 0, style: 0.28 };

export const MAXUP = 5;
export const FAV = { F: ['dmg', 'rate'], W: ['move', 'range'], E: ['hp', 'size'] };
export const WR = 1.15; // wall block radius
