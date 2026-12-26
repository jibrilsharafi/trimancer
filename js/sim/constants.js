// Names and fixed sizes. Numbers worth balancing are in tuning.js.
/* ---------- Simulation: plain JSON state, no DOM, no rendering. ----------
   step(world, inputs, dt) is all a future multiplayer host needs to run.
   Spells are built from "zones": delayed strikes, lingering pools and vortexes. */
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

export const BOTS =
  'Orlo Brina Cato Nim Vesper Tullo Isolde Pike Rue Moss Wren Dario Fenn Sable Juno Ombra Kit Lumen Bex Thorn Mira Zeno Pico Hazel Rook Ivo Tansy Quill Nera Gus Alba Otto Lyra Bram Cleo Dune Echo Faro Gwen Hugo Iris Jory Kaya Leif Milo Noor Opal Penn Rhea Saul Tess Ugo Vera Wolf Xeno Yara Zuri Aldo Brio Cora Drax Elio Fern Gale Hale Ines Jona Kurt Lior Maja Nilo Oren Pia Alma Basil Cleta Dag Edda Frida Gil Hedda Ilio Jude Kira Lars Mina Nico Olga Pavo Quin Rina Sven Tilda Ulla Vito Wanda Ximo Yuri Zelda Anselm Berta Corin Dalia'.split(
    ' ',
  );

/* Maps. hx/hz are half sizes (r: round), r0 is where the storm starts: it waits, then closes in `close` seconds.
   The rest is how much to scatter around. A map keeps its number forever: saved runs and friends' phones use it. */
export const ARENA = [
  {
    name: 'Wildlands',
    mages: 100,
    r: 1,
    hx: 92,
    hz: 92,
    r0: 92,
    wait: 35,
    close: 195,
    shrines: 46,
    bush: 32,
    pads: 12,
    rocks: 175,
    gems: 420,
    hearts: 44,
  },
  {
    name: 'Labyrinth',
    mages: 70,
    hx: 77,
    hz: 77,
    r0: 109,
    wait: 25,
    close: 195,
    shrines: 46,
    bush: 34,
    pads: 12,
    rocks: 110,
    gems: 420,
    hearts: 44,
  },
  {
    name: 'Lava Isles',
    mages: 50,
    hx: 98,
    hz: 56,
    r0: 113,
    wait: 25,
    close: 195,
    shrines: 46,
    bush: 34,
    pads: 18,
    rocks: 125,
    gems: 420,
    hearts: 44,
  },
  {
    name: 'Courtyard',
    mages: 12,
    r: 1,
    hx: 44,
    hz: 44,
    r0: 44,
    wait: 35,
    close: 130,
    shrines: 0,
    bush: 11,
    pads: 5,
    rocks: 34,
    gems: 95,
    hearts: 10,
  },
  {
    name: 'Frozen Lake',
    mages: 30,
    r: 1,
    hx: 66,
    hz: 66,
    r0: 66,
    wait: 35,
    close: 160,
    shrines: 36,
    bush: 18,
    pads: 7,
    rocks: 80,
    gems: 215,
    hearts: 23,
  },
  // Only for duels, see duel.js. The storm closes to nothing, so every round ends
  {
    name: 'Ring',
    duel: true,
    mages: 2,
    r: 1,
    hx: 26,
    hz: 26,
    r0: 39,
    wait: 30,
    close: 60,
    shrines: 0,
    bush: 0,
    pads: 0,
    rocks: 0,
    gems: 0,
    hearts: 0,
  },
];
export const DUEL_MAP = ARENA.findIndex(a => a.duel);
/** Map numbers from the smallest match to the largest, without the one of the duels. */
export const BY_SIZE = ARENA.map((_, i) => i)
  .filter(i => i !== DUEL_MAP)
  .sort((a, b) => ARENA[a].mages - ARENA[b].mages);

export const MAXUP = 5;
export const FAV = { F: ['dmg', 'rate'], W: ['move', 'range'], E: ['hp', 'size'] };
export const WR = 1.15; // wall block radius

/** Seconds: how long heat lasts and then each stack, how long a shield waits after a hit, and the two rescues. */
export const TIMES = { heat: 4, cool: 0.9, shield: 3, erupt: 8, mist: 14 };
