// Starts an online match on the host and on the guests.
import * as SIM from '../sim/index.js';
import { cleanCountry, country } from '../core/country.js';
import { show } from '../core/dom.js';
import { save } from '../core/save.js';
import { floats, fresh, net, setMeId, setMode, setPickAsk, setWait, setWorld, w } from '../core/state.js';
import { cleanName } from './codec.js';
import { myPeer, seen } from './room.js';
import { buildWorld } from '../render/world.js';
import { hud } from '../ui/hud.js';
import { drop } from '../ui/input.js';
import { setShown } from '../ui/picks.js';
import { toast } from '../ui/widgets.js';

function begin(sd, els, names, countries, id, map) {
  setMode('match');
  setMeId(id);
  setWait(0);
  fresh();
  setWorld(SIM.create({ seed: sd, humans: els, map, skill: save.skill }));
  names.forEach((n, i) => {
    w.mages[i].name = cleanName(n);
    w.mages[i].human = true;
    w.mages[i].country = cleanCountry(countries[i]);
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
      .slice(0, 3),
    el = p => (['F', 'W', 'E'].includes(p.presence.el) ? p.presence.el : 'F');
  if (!cl.length) return;
  const sd = (Math.random() * 1e6) | 0,
    ps = [
      [me0, net.nm, net.el, country()],
      ...cl.map(p => [p.peer, cleanName(p.presence.nm), el(p), cleanCountry(p.presence.cc)]),
    ];
  Object.assign(net, {
    gid: 1 + ((Math.random() * 8e8) | 0),
    ids: ps.map(p => p[0]),
    ack: {},
    gone: {},
    evq: [],
    eq: 0,
  });
  begin(
    sd,
    ps.map(p => p[2]),
    ps.map(p => p[1]),
    ps.map(p => p[3]),
    0,
    save.map | 0,
  );
  net.rm.presence({ g: { id: net.gid, sd, ps, mp: save.map | 0 }, s: null });
  toast('Drag to walk. You cast where you walk.');
}

export function joinMatch(g, i) {
  const ps = g.ps
    .slice(0, 4)
    .map(q => [String(q[0]), cleanName(q[1]), ['F', 'W', 'E'].includes(q[2]) ? q[2] : 'F', q[3]]);
  Object.assign(net, {
    gid: g.id,
    n: 0,
    hist: [],
    lastEv: 7999,
    lastSq: -1,
    lastS: '',
    pend: null,
    lastSnap: performance.now(),
  });
  begin(
    g.sd | 0,
    ps.map(p => p[2]),
    ps.map(p => p[1]),
    ps.map(p => p[3]),
    i,
    Math.min(2, Math.max(0, g.mp | 0)),
  );
  w.puppet = true;
  w.gems = [];
  w.hearts = [];
  for (const m of w.mages) {
    m.tx = m.x;
    m.tz = m.z;
  }
  toast('Drag to walk. You cast where you walk.');
}
