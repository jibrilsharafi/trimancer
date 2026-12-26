// Starts an online match on the host and on the guests.
import * as SIM from '../sim/index.js';
import { cleanCountry, country } from '../core/country.js';
import { show } from '../core/dom.js';
import { customSkill, selectedMap, selectedSkill } from '../core/progress.js';
import { floats, fresh, net, setMeId, setMode, setPickAsk, setWait, setWorld, w } from '../core/state.js';
import { cleanMap, cleanName } from './codec.js';
import { cleanCustom, CUSTOM_BASE } from '../sim/custom.js';
import { cleanPet } from '../sim/pets.js';
import { played } from '../ui/news.js';
import { myPet } from '../ui/pets.js';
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
  setWorld(SIM.create({
    seed: g.sd | 0, humans: ps.map(p => p[2]), map: cleanMap(g.mp), skill, custom,
    pets: ps.map(p => p[4]),
  }));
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
      .slice(0, MAX_PEOPLE - 1),
    el = p => (['F', 'W', 'E'].includes(p.presence.el) ? p.presence.el : 'F');
  if (!cl.length) return; // nobody to play with yet
  const sd = (Math.random() * 1e6) | 0,
    ps = [
      [me0, net.nm, net.el, country(), myPet()],
      ...cl.map(p => [p.peer, cleanName(p.presence.nm), el(p), cleanCountry(p.presence.cc), cleanPet(p.presence.pet)]),
    ];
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
  const g = {
    id: net.gid, sd, ps, skill: net.custom ? customSkill() : selectedSkill(),
    mp: net.custom ? CUSTOM_BASE : selectedMap(), custom: net.custom,
  };
  begin(g, ps, 0);
  net.rm.presence({ g, s: null });
  toast(walkTip());
  played();
}

export function joinMatch(g, i) {
  const ps = g.ps
    .slice(0, MAX_PEOPLE)
    .map(q => [String(q[0]), cleanName(q[1]), ['F', 'W', 'E'].includes(q[2]) ? q[2] : 'F', q[3], cleanPet(q[4])]);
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
  toast(walkTip());
  played();
}
