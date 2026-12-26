// Starts an online match on the host and on the guests.
import * as SIM from '../sim/index.js';
import { cleanCountry, country } from '../core/country.js';
import { show } from '../core/dom.js';
import { customSkill, selectedMap, selectedSkill } from '../core/progress.js';
import { floats, fresh, net, setMeId, setMode, setPickAsk, setWait, setWorld, w } from '../core/state.js';
import { cleanElement } from './clean.js';
import { cleanMap, cleanName } from './codec.js';
import { cleanCustom, CUSTOM_BASE } from '../sim/custom.js';
import { cleanPet } from '../sim/pets.js';
import { played } from '../ui/news.js';
import { myPet } from '../ui/pets.js';
import { stillPlaying } from './host.js';
import { MAX_PEOPLE } from './link.js';
import { myPeer, seen } from './room.js';
import { buildWorld } from '../render/world.js';
import { hud } from '../ui/hud.js';
import { drop, walkTip } from '../ui/input.js';
import { setShown } from '../ui/picks.js';
import { toast } from '../ui/widgets.js';

function begin(g, ps, id) {
  setMode('match');
  setMeId(id);
  setWait(0);
  fresh();
  const custom = cleanCustom(g.custom);
  const skill = Number.isInteger(g.skill) && g.skill >= 0 && g.skill <= 3 ? g.skill : 1;
  const seed = g.sd | 0,
    pets = ps.map(p => p[4]);
  setWorld(
    g.duel
      ? SIM.createDuel({ seed, hands: ps.map(p => p[2]), humans: 2, pets })
      : SIM.create({ seed, humans: ps.map(p => p[2]), map: cleanMap(g.mp), skill, custom, pets }),
  );
  ps.forEach((p, i) => {
    w.mages[i].name = cleanName(p[1]);
    w.mages[i].human = true;
    w.mages[i].country = cleanCountry(p[3]);
  });
  net.rocks = [...w.rocks];
  floats.length = 0;
  setPickAsk(null);
  setShown('');
  drop();
  buildWorld();
  show('hud');
  hud(true);
}

export function hostStart() {
  const me0 = myPeer(),
    cl = seen()
      .filter(p => !p.sameTab && p.presence.r === 'c')
      .slice(0, MAX_PEOPLE - 1);
  if (!cl.length || stillPlaying().length) return; // nobody to play with yet, or somebody has not finished
  const sd = (Math.random() * 1e6) | 0,
    ps = [
      [me0, net.nm, net.el, country(), myPet()],
      ...cl.map(p => [p.peer, cleanName(p.presence.nm), cleanElement(p.presence.el), cleanCountry(p.presence.cc), cleanPet(p.presence.pet)]),
    ];
  fresher(ps);
  const g = {
    id: net.gid, sd, ps, skill: net.custom ? customSkill() : selectedSkill(),
    mp: net.custom ? CUSTOM_BASE : selectedMap(), custom: net.custom,
  };
  begin(g, ps, 0);
  net.rm.presence({ g, s: null });
  toast(walkTip());
  played();
}

/** One round of a duel: the hands take the place of the first element. */
export function hostDuel(hands) {
  const p = seen().find(p => !p.sameTab && p.presence.r === 'c');
  if (!p) return;
  const ps = [
    [myPeer(), net.nm, hands[0], country(), myPet()],
    [p.peer, cleanName(p.presence.nm), hands[1], cleanCountry(p.presence.cc), cleanPet(p.presence.pet)],
  ];
  fresher(ps);
  const g = { id: net.gid, sd: (Math.random() * 1e6) | 0, ps, duel: true };
  begin(g, ps, 0);
  net.rm.presence({ g, s: null });
  played();
}

/** Forgets the match before this one. */
const fresher = ps =>
  Object.assign(net, {
    gid: 1 + ((Math.random() * 8e8) | 0),
    ids: ps.map(p => p[0]),
    ack: {},
    gone: {},
    lines: [],
    look: {},
    said: {},
    saidAt: {},
  });

export function joinMatch(g, i) {
  const ps = g.ps
    .slice(0, MAX_PEOPLE)
    .map(q => [q[0], cleanName(q[1]), g.duel ? (SIM.legalHand(q[2], []) ? q[2] : 'FWEF') : cleanElement(q[2]), q[3], cleanPet(q[4])]);
  if (g.duel && ps.length !== 2) return;
  Object.assign(net, {
    gid: g.id,
    n: 0,
    hist: [],
    lastEv: 7999,
    lastSq: -1,
    word: 0,
    lastS: '',
    pend: null,
    lastSnap: performance.now(),
  });
  begin(g, ps, i);
  w.puppet = true;
  w.gems = [];
  w.hearts = [];
  for (const m of w.mages) {
    m.tx = m.x;
    m.tz = m.z;
  }
  if (!g.duel) toast(walkTip());
  played();
}
