// Lobby screen: create, join and leave a game.
import { $, ic, show } from '../core/dom.js';
import { save, store } from '../core/save.js';
import { mode, net, setMeId, setNet, w } from '../core/state.js';
import { cleanName } from './codec.js';
import { readSnap } from './guest.js';
import { hostStart, joinMatch } from './match.js';
import { CANT, getRoom, myPeer, seen, setRoomP } from './room.js';
import { demo } from '../ui/flow.js';
import { drawMaps, mapNow } from '../ui/maps.js';
import { trio } from '../ui/widgets.js';

const lobMsg = t => {
  $('lobMsg').textContent = t || '';
};

async function enter(code, host) {
  const nm = cleanName($('nick').value);
  save.nick = nm;
  store();
  lobMsg('Connecting...');
  $('mkRoom').disabled = $('joinRoom').disabled = true;
  try {
    const r = await Promise.race([getRoom(), new Promise(f => setTimeout(() => f(null), 15000))]);
    if (!r) {
      setRoomP(null);
      lobMsg(CANT);
      return;
    }
    const rm = await r.join('trimancer-' + code.toLowerCase());
    setNet({
      rm,
      code,
      host,
      el: 'F',
      nm,
      hp: null,
      gid: 0,
      ack: {},
      gone: {},
      evq: [],
      eq: 0,
      acc: 0,
      sq: 0,
      n: 0,
      hist: [],
      lastEv: 7999,
      lastSnap: 0,
      ping: 0,
      born: performance.now(),
      pend: null,
      fireT: 0,
    });
    rm.onPeers(onPeers, e =>
      dropNet(e.code === 'revoked' ? 'Access to this page changed.' : 'The connection to the game ended.'),
    );
    rm.presence({ r: host ? 'h' : 'c', nm, el: 'F', mp: host ? save.map | 0 : null }).catch(() => {});
    lobMsg('');
    renderLobby();
  } catch (e) {
    lobMsg(
      (e && e.code === 'not_granted') || (e && e.code === 'not_permitted')
        ? CANT
        : 'Could not open the game. Try again in a moment.',
    );
  } finally {
    $('mkRoom').disabled = $('joinRoom').disabled = false;
  }
}

export function leaveNet() {
  if (!net) return;
  const n = net;
  setNet(null);
  setMeId(0);
  try {
    n.rm.leave().catch(() => {});
  } catch {}
}

export function dropNet(msg) {
  leaveNet();
  demo();
  show('lobby');
  renderLobby();
  lobMsg(msg);
}

function onPeers() {
  if (!net) return;
  if (!net.host) {
    const h = seen().find(p => (net.hp ? p.peer === net.hp : p.presence.r === 'h' && !p.sameTab));
    if (h) {
      net.hp = h.peer;
      net.hostGone = 0;
      net.mp = Math.min(2, Math.max(0, h.presence.mp | 0));
      const g = h.presence.g;
      if (g && g.id && g.id !== net.gid && Array.isArray(g.ps)) {
        const i = g.ps.findIndex(q => q && q[0] === myPeer());
        if (i > 0) joinMatch(g, i);
      }
      if (net && net.gid && g && g.id === net.gid && typeof h.presence.s === 'string' && h.presence.s !== net.lastS) {
        net.lastS = h.presence.s;
        try {
          readSnap(h.presence.s);
        } catch (e) {
          console.warn('snapshot', e);
        }
      }
    }
  }
  if (!$('lobby').hidden) renderLobby();
}

let lobKey = '';

export function renderLobby() {
  const on = !!net;
  $('lobOut').hidden = on;
  $('lobIn').hidden = !on;
  if (!on) {
    lobKey = '';
    return;
  }
  const ps = seen().filter(p => p.sameTab || p.presence.r),
    h = net.host || !!net.hp,
    busy = mode === 'match' && !w.over;
  const k = JSON.stringify([
    ps.map(p => [p.peer, p.presence.nm, p.presence.el, p.presence.r]),
    net.el,
    h,
    busy,
    mapNow(),
  ]);
  if (k === lobKey) return;
  lobKey = k;
  drawMaps();
  $('bigCode').textContent = net.code;
  const ul = $('who');
  ul.textContent = '';
  for (const p of ps) {
    const li = document.createElement('li'),
      e = 'FWE'.includes(p.presence.el) && p.presence.el ? p.presence.el : 'F',
      b = document.createElement('span');
    b.innerHTML = ic(e);
    li.append(
      b,
      document.createTextNode(
        cleanName(p.sameTab ? net.nm : p.presence.nm) +
          (p.sameTab ? ' (you)' : '') +
          (p.presence.r === 'h' ? ', host' : ''),
      ),
    );
    ul.append(li);
  }
  for (const b of $('elTrio').children) b.setAttribute('aria-pressed', b.dataset.e === net.el);
  $('goNet').hidden = !net.host;
  $('goNet').textContent =
    ps.length < 2 ? 'Waiting for a friend' : busy ? 'Start a new match for everyone' : 'Start the match';
  $('goNet').disabled = ps.length < 2;
  $('lobWait').textContent = net.host
    ? 'Friends open this page, tap Friends and type the code. Keep your screen on: your phone runs the match.'
    : h
      ? 'Waiting for the host to start.'
      : 'Looking for the game...';
}

export function setEl(e) {
  if (!net) return;
  net.el = e;
  net.rm.presence({ el: e }).catch(() => {});
  renderLobby();
}

const doJoin = () => {
  const c = $('code').value.trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(c)) {
    lobMsg('The code has four letters.');
    return;
  }
  enter(c, false);
};

export function initLobby() {
  $('nick').value = save.nick || '';
  $('toLobby').onclick = () => {
    show('lobby');
    renderLobby();
    lobMsg('');
  };
  $('mkRoom').onclick = () => {
    const c = 'BCDFLMNPRSTV',
      v = 'AEIOU',
      q = s => s[(Math.random() * s.length) | 0];
    enter(q(c) + q(v) + q(c) + q(v), true);
  };
  $('joinRoom').onclick = doJoin;
  $('code').addEventListener('keydown', e => {
    if (e.key === 'Enter') doJoin();
  });
  $('lobBack').onclick = () => {
    lobMsg('');
    demo();
  };
  $('goNet').onclick = hostStart;
  trio('elTrio', 0, setEl);
}

// Imported values are read-only, so other modules write through these
export const setLobKey = v => (lobKey = v);
