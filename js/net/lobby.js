// Lobby screen: create, join and leave a game.
import { country } from '../core/country.js';
import { label } from '../core/label.js';
import { $, ic, show } from '../core/dom.js';
import { customUnlocked, selectedMap } from '../core/progress.js';
import { save, store } from '../core/save.js';
import { mode, net, setMeId, setNet, w } from '../core/state.js';
import { cleanMap, cleanName } from './codec.js';
import { readSnap } from './guest.js';
import { hostStart, joinMatch } from './match.js';
import { openRoom } from './link.js';
import { myPeer, seen } from './room.js';
import { keepAwake } from './wake.js';
import { cleanFocus, CUSTOM_BASE } from '../sim/custom.js';
import { myArena } from '../ui/custom.js';
import { demo, drawFocus } from '../ui/flow.js';
import { drawMaps, mapNow, onLocked } from '../ui/maps.js';
import { beforeMatch } from '../ui/tutorial.js';
import { drawPets, myPet } from '../ui/pets.js';
import { trio } from '../ui/widgets.js';

const lobMsg = t => {
  $('lobMsg').textContent = t || '';
};

const TROUBLE = {
  offline: 'Could not reach the service that connects phones. Check your internet connection.',
  none: 'No game with this code. Check it with your friend.',
  full: 'This game already has four players.',
  blocked: 'The two phones could not connect. Turn off any VPN, or try with both on the same Wi-Fi.',
};
let attempt = 0; // goes up when the player gives up waiting
let wantsCustom = false;
const hostArena = () => (wantsCustom ? myArena() : null);

function publishArena() {
  const arena = net.custom;
  net.rm.presence({ mp: arena ? CUSTOM_BASE : selectedMap(), customName: arena?.name || '' });
}

const newCode = () => {
  const c = 'BCDFLMNPRSTV',
    v = 'AEIOU',
    q = s => s[(Math.random() * s.length) | 0];
  return q(c) + q(v) + q(c) + q(v);
};
async function open(code) {
  if (code) return [code, await openRoom(code, false)];
  for (let i = 0; ; i++) {
    const c = newCode();
    try {
      return [c, await openRoom(c, true)];
    } catch (e) {
      if (e.code !== 'taken' || i > 4) throw e;
    }
  }
}

/** Joins the game with this code, or creates one when there is no code. */
async function enter(joining) {
  const nm = cleanName($('nick').value),
    mine = ++attempt,
    host = !joining;
  save.nick = nm;
  store();
  lobMsg('Connecting...');
  $('mkRoom').disabled = $('joinRoom').disabled = true;
  try {
    const [code, rm] = await open(joining);
    if (mine !== attempt) {
      rm.leave();
      return;
    }
    setNet({
      rm,
      code,
      host,
      custom: host ? hostArena() : null,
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
      pend: null,
      fireT: 0,
    });
    keepAwake(true);
    lobMsg('');
    rm.presence({ r: host ? 'h' : 'c', nm, el: 'F', cc: country(), pet: myPet() });
    if (host) publishArena();
    rm.onPeers(onPeers, () => dropNet('The connection to the host ended.'));
    drawPets();
    renderLobby();
  } catch (e) {
    if (mine === attempt) lobMsg(TROUBLE[e.code] || 'Could not open the game. Try again in a moment.');
  } finally {
    if (mine === attempt) $('mkRoom').disabled = $('joinRoom').disabled = false;
  }
}

export function leaveNet() {
  if (!net) return;
  const n = net;
  setNet(null);
  setMeId(0);
  keepAwake(false);
  n.rm.leave();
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
      net.mp = cleanMap(h.presence.mp);
      net.customName = typeof h.presence.customName === 'string' ? h.presence.customName.slice(0, 24) : '';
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
    ps.map(p => [p.peer, p.presence.nm, p.presence.el, p.presence.r, p.presence.cc]),
    net.el,
    h,
    busy,
    mapNow(),
    net.custom?.name,
    net.customName,
    onLocked('lobby'),
  ]);
  if (k === lobKey) return;
  lobKey = k;
  drawMaps();
  const customName = net.host ? net.custom?.name : net.customName;
  $('arenaKind').hidden = !(net.host && customUnlocked());
  for (const b of $('arenaKind').children) b.setAttribute('aria-pressed', !!b.dataset.own === !!net.custom);
  $('lobbyArena').hidden = !customName;
  $('lobbyArena').textContent = customName ? `Custom arena, ${customName}` : '';
  $('lobIn').querySelector('.carousel').hidden = !!customName;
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
        label({ human: true, country: p.presence.cc, name: cleanName(p.sameTab ? net.nm : p.presence.nm) }) +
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
  $('goNet').disabled = ps.length < 2 || (net.host && !net.custom && onLocked('lobby'));
  $('lobWait').textContent = net.host
    ? 'Friends open your link, or tap Friends and type the code. Stay on this page, your phone runs the match.'
    : h
      ? 'Waiting for the host to start.'
      : 'Looking for the game...';
}

export function setEl(e) {
  if (!net) return;
  net.el = e;
  net.rm.presence({ el: e });
  renderLobby();
}

const doJoin = () => {
  const c = $('code').value.trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(c)) {
    lobMsg('The code has four letters.');
    return;
  }
  beforeMatch('F', () => {
    show('lobby');
    enter(c);
  });
};

async function invite() {
  const url = `${location.origin}${location.pathname}#join=${net.code}`;
  try {
    if (navigator.share) await navigator.share({ title: 'Wizard Rage', url });
    else {
      await navigator.clipboard.writeText(url);
      lobMsg('Link copied');
    }
  } catch (e) {
    if (e.name !== 'AbortError') lobMsg(url); // no clipboard here, so show it
  }
}

/** Opens the lobby with the code already typed when the page comes from an invite link. */
export function openInvite() {
  const m = /^#join=([a-z]{4})$/i.exec(location.hash);
  if (!m || net) return;
  show('lobby');
  renderLobby();
  $('code').value = m[1].toUpperCase();
  lobMsg('Type your name and tap Join.');
}

export function openLobby(custom = false) {
  wantsCustom = custom;
  show('lobby');
  renderLobby();
  lobMsg('');
}

export function initLobby() {
  $('nick').value = save.nick || '';
  $('toLobby').onclick = () => openLobby();
  $('mkRoom').onclick = () => beforeMatch('F', () => {
      show('lobby');
      enter();
    });
  $('arenaKind').onclick = e => {
    const b = e.target.closest('button');
    if (!b || !net?.host) return;
    wantsCustom = !!b.dataset.own;
    net.custom = hostArena();
    if (wantsCustom && !net.custom) lobMsg('Your arena has closed ground. Open a gap in Custom game first.');
    publishArena();
    renderLobby();
  };
  $('lobbyFocus').oninput = () => {
    save.focus = cleanFocus(Number($('lobbyFocus').value));
    store();
    drawFocus('lobbyFocus', save.focus);
    if (net) net.rm.presence({ focus: save.focus });
  };
  $('invite').onclick = invite;
  // A link only helps when friends can open this page too
  $('invite').hidden = !location.protocol.startsWith('http') || ['localhost', '127.0.0.1'].includes(location.hostname);
  addEventListener('hashchange', openInvite);
  $('joinRoom').onclick = doJoin;
  $('code').addEventListener('keydown', e => {
    if (e.key === 'Enter') doJoin();
  });
  $('lobBack').onclick = () => {
    attempt++;
    $('mkRoom').disabled = $('joinRoom').disabled = false;
    lobMsg('');
    demo();
  };
  $('goNet').onclick = hostStart;
  trio('elTrio', 0, setEl);
}

// Imported values are read-only, so other modules write through these
export const setLobKey = v => (lobKey = v);
