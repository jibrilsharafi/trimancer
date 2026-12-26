// Lobby screen: create, join and leave a game.
import * as SIM from '../sim/index.js';
import { EL, MAPS, SKILL } from '../core/content.js';
import { country } from '../core/country.js';
import { label } from '../core/label.js';
import { $, face, ic, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { customSkill, ownChosen, selectedMap, selectedSkill } from '../core/progress.js';
import { save } from '../core/save.js';
import { mode, net, setMeId, setNet, w } from '../core/state.js';
import { cleanMap, cleanName } from './codec.js';
import { readSnap } from './guest.js';
import { stillPlaying } from './host.js';
import { hostStart, joinMatch } from './match.js';
import { MAX_PEOPLE, openRoom, watchGames } from './link.js';
import { myPeer, seen } from './room.js';
import { keepAwake } from './wake.js';
import { CUSTOM_BASE } from '../sim/custom.js';
import { myArena } from '../ui/custom.js';
import { duelLost, dueling, duelMsg, followDuel, hostWait } from '../ui/duel.js';
import { demo } from '../ui/flow.js';
import { drawMaps, mapNow, onLocked } from '../ui/maps.js';
import { beforeMatch } from '../ui/tutorial.js';
import { myPet } from '../ui/pets.js';
import { openWatch } from '../ui/results.js';
import { shareButton, trio } from '../ui/widgets.js';

const lobMsg = text => {
  $('lobMsg').textContent = text || '';
  duelMsg(text);
};

const TROUBLE = {
  offline: t('Could not reach the service that connects players. Check your internet connection.'),
  none: t('No game with this code. Check it with your friend.'),
  full: t('This game is full.'),
  busy: t('All the public games are taken. Join one, or create a private game.'),
  blocked: t('The two devices could not connect. Turn off any VPN, or try with both on the same Wi-Fi.'),
};
let invited = false; // came from a friend's link, so joining is the only thing to do
let attempt = 0; // goes up when the player gives up waiting

/** Mages on the map the host has chosen. A guest hears it from the host, who may have drawn the arena. */
const magesHere = () => net.custom?.mages ?? SIM.ARENA[selectedMap()].mages;

/** Tells the room which map or arena the host has chosen. */
export function pickArena() {
  if (!net?.host) return;
  const arena = (net.custom = ownChosen() ? myArena() : null);
  net.rm.presence({ mp: arena ? CUSTOM_BASE : selectedMap(), customName: arena?.name || '', mages: magesHere() });
  renderLobby();
}

const newCode = () => {
  const c = 'BCDFLMNPRSTV',
    v = 'AEIOU',
    q = s => s[(Math.random() * s.length) | 0];
  return q(c) + q(v) + q(c) + q(v);
};
/* Public games use these codes, so whoever looks for one knows where to ask without any list on a server.
   Each has a letter that newCode() never uses, so a private game cannot end up here. */
export const PUBLIC = ['MAGO', 'GUFO', 'LAGO', 'MEGA', 'YOGA', 'KIWI', 'YETI', 'ZERO', 'HULA', 'JUDO', 'KOLA', 'ZETA'];

/* Who looks for an opponent opens the first of these that is free, or joins whoever is already waiting there.
   PeerJS gives a code to one device only, so two people who look at the same moment always meet. */
export const DUELS = ['WAND', 'KING', 'HERO', 'GARA', 'GELO', 'YARD', 'QUIZ', 'JOLT'];

async function findDuel(going) {
  for (const c of DUELS) {
    try {
      return [c, await openRoom(c, true, 2)];
    } catch (e) {
      if (e.code !== 'taken') throw e;
    }
    if (!going()) break;
    try {
      return [c, await openRoom(c, false)];
    } catch (e) {
      if (e.code === 'offline') throw e; // the others are full, or have just closed
    }
    if (!going()) break;
  }
  throw Object.assign(Error('busy'), { code: 'busy' });
}

async function open(code, anyone, people) {
  if (code) return [code, await openRoom(code, false)];
  if (anyone) {
    for (const c of PUBLIC)
      try {
        return [c, await openRoom(c, true)];
      } catch (e) {
        if (e.code !== 'taken') throw e;
      }
    throw Object.assign(Error('busy'), { code: 'busy' });
  }
  for (let i = 0; ; i++) {
    const c = newCode();
    try {
      return [c, await openRoom(c, true, people)];
    } catch (e) {
      if (e.code !== 'taken' || i > 4) throw e;
    }
  }
}

/** What people who look for a public game see of mine. */
const card = () => ({
  name: net.nm,
  people: seen().length,
  map: net.custom ? CUSTOM_BASE : selectedMap(),
  custom: net.custom?.name || '',
  skill: net.custom ? customSkill() : selectedSkill(),
  busy: !!net.busy,
});

/** Joins the game with this code, or creates one when there is no code. */
async function enter(joining, anyone = false, duel = false) {
  stopLooking();
  const nm = cleanName(save.nick),
    mine = ++attempt;
  lobMsg(t('Connecting...'));
  $('mkOpen').disabled = $('mkRoom').disabled = $('joinRoom').disabled = true;
  try {
    const [code, rm] = await (duel && anyone ? findDuel(() => mine === attempt) : open(joining, anyone, duel ? 2 : undefined)),
      host = rm.peers().some(p => p.sameTab && p.peer === 'host');
    if (mine !== attempt) {
      rm.leave();
      return;
    }
    setNet({
      rm,
      code,
      host,
      custom: null,
      el: 'F',
      nm,
      hp: null,
      gid: 0,
      ack: {},
      gone: {},
      lines: [],
      look: {},
      said: {},
      saidAt: {},
      word: 0,
      busy: false,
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
    if (anyone && !duel) rm.card = () => net && card();
    rm.presence({ r: host ? 'h' : 'c', nm, el: 'F', cc: country(), pet: myPet() });
    if (duel && host) hostWait(code, anyone);
    else pickArena();
    rm.onPeers(onPeers, () => dropNet(t('The connection to the host ended.')));
    renderLobby();
  } catch (e) {
    if (mine === attempt) lobMsg(TROUBLE[e.code] || t('Could not open the game. Try again in a moment.'));
  } finally {
    if (mine === attempt) $('mkOpen').disabled = $('mkRoom').disabled = $('joinRoom').disabled = false;
  }
}

/* ---- public games: the list keeps itself up to date while this screen is open ---- */
let stopWatching = null,
  shown = ''; // what the list shows, so that it is drawn again only when it changes

function stopLooking() {
  stopWatching?.();
  stopWatching = null;
}
function lookForGames() {
  if (stopWatching || invited || net) return;
  drawGames([], 'looking');
  stopWatching = watchGames(PUBLIC, drawGames);
}

const whole = (n, low, high) => (Number.isInteger(n) ? Math.min(high, Math.max(low, n)) : low);
function drawGames(games, state) {
  const now = JSON.stringify([games, state]);
  if (now === shown) return;
  shown = now;
  $('findT').className = `note ${state}`;
  $('findT').textContent =
    state === 'offline'
      ? TROUBLE.offline
      : games.length
        ? t(games.length === 1 ? '{n} public game open now' : '{n} public games open now', { n: games.length })
        : state === 'looking'
          ? t('Looking for public games...')
          : t('No public games now. New ones show up here by themselves.');
  $('games').textContent = '';
  for (const [code, c] of games) {
    const people = whole(c.people, 1, MAX_PEOPLE),
      li = document.createElement('li'),
      about = document.createElement('div'),
      name = document.createElement('b'),
      more = document.createElement('span'),
      join = document.createElement('button');
    name.textContent = cleanName(c.name);
    const map = c.map === CUSTOM_BASE && c.custom ? cleanName(c.custom) : MAPS[cleanMap(c.map)];
    const players = t('{n} of {max} players', { n: people, max: MAX_PEOPLE });
    more.textContent = `${players}, ${map}, ${SKILL[whole(c.skill, 0, 3)]}${c.busy ? `. ${t('Match running')}` : ''}`;
    join.className = 'plain';
    join.disabled = people >= MAX_PEOPLE;
    face(join, 'enter', t('Join'));
    join.setAttribute('aria-label', t('Join the game of {name}', { name: name.textContent }));
    join.onclick = () => beforeMatch('F', () => {
        show('lobby');
        enter(code);
      });
    about.append(name, more);
    li.append(about, join);
    $('games').append(li);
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
  const handled = duelLost();
  leaveNet();
  if (handled) return;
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
      const { du } = h.presence;
      if (du && du !== net.du) followDuel((net.du = du));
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
  if (!$('lobby').hidden && !dueling()) renderLobby();
}

let lobKey = '';
const hostBusy = () => !!seen().find(p => p.peer === net.hp)?.presence.busy;

export function renderLobby() {
  const on = !!net;
  $('lobOut').hidden = on;
  $('lobIn').hidden = !on;
  if (on) face($('lobBack'), 'leave', t('Leave game'));
  else face($('lobBack'), 'house', t('Home'));
  if (!on) {
    $('lobBack').disabled = false;
    $('findBox').hidden = $('friendT').hidden = $('mkRoom').hidden = invited;
    $('lobHow').hidden = !invited;
    if (!$('lobby').hidden) lookForGames();
    $('joinRoom').classList.toggle('main', invited);
    $('codeL').textContent = t(invited ? 'Game code' : 'Or join with their code');
    lobKey = '';
    return;
  }
  const ps = seen().filter(p => p.sameTab || p.presence.r),
    h = net.host || !!net.hp,
    busy = mode === 'match' && !w.over,
    playing = net.host ? stillPlaying() : [];
  const k = JSON.stringify([
    ps.map(p => [p.peer, p.presence.nm, p.presence.el, p.presence.r, p.presence.cc]),
    net.el,
    h,
    busy,
    playing.map(m => m.id),
    hostBusy(),
    mapNow(),
    net.custom?.name,
    net.customName,
    net.host ? magesHere() : seen().find(p => p.peer === net.hp)?.presence.mages,
    onLocked('lobby'),
    ownChosen(),
  ]);
  if (k === lobKey) return;
  lobKey = k;
  drawMaps();
  const { customName } = net; // only a guest has it
  $('lobbyArena').hidden = net.host || !customName;
  $('lobbyArena').textContent = customName ? t('Custom arena, {name}', { name: customName }) : '';
  $('lobIn').querySelector('.carousel').hidden = !net.host && !!customName;
  $('codeCap').textContent = t(PUBLIC.includes(net.code) ? 'Public game, anyone can join' : 'Game code');
  $('bigCode').textContent = net.code;
  const ul = $('who');
  ul.textContent = '';
  for (const p of ps) {
    const li = document.createElement('li'),
      e = 'FWE'.includes(p.presence.el) && p.presence.el ? p.presence.el : 'F',
      b = document.createElement('span');
    b.innerHTML = ic(e);
    const name = document.createElement('span');
    name.textContent =
        label({ human: true, country: p.presence.cc, name: cleanName(p.sameTab ? net.nm : p.presence.nm) }) +
          (p.sameTab ? ` (${t('you')})` : '') +
          (p.presence.r === 'h' ? `, ${t('host')}` : '');
    li.append(
      b,
      name,
    );
    ul.append(li);
  }
  $('whoT').textContent = t('Players, {n} of {max}', { n: ps.length, max: MAX_PEOPLE });
  $('elT').textContent = t('Your first element is {element}', { element: EL[net.el] });
  $('arenaT').textContent = t(net.host ? 'Map and difficulty' : 'Map, chosen by the host');
  for (const b of $('elTrio').children) b.setAttribute('aria-pressed', b.dataset.e === net.el);
  $('goNet').hidden = !net.host;
  const open = PUBLIC.includes(net.code),
    alone = ps.length < 2,
    mages = net.host ? magesHere() : seen().find(p => p.peer === net.hp)?.presence.mages,
    bots = Number.isInteger(mages) ? Math.min(mages, 100) - ps.length : 0;
  if (alone) {
    const li = document.createElement('li');
    li.className = 'coming';
    li.innerHTML = `<span>${ic('friends')}</span><span>${t(open ? 'Waiting for players' : 'Waiting for friends')}<i>.</i><i>.</i><i>.</i></span>`;
    ul.append(li);
  }
  if (bots > 0) {
    const li = document.createElement('li');
    li.className = 'bots';
    li.innerHTML = `<span>\u{1F916}</span><span>${t(bots === 1 ? '+{n} bot' : '+{n} bots', { n: bots })}</span>`;
    ul.append(li);
  }
  if (alone) face($('goNet'), 'friends', t(open ? 'Waiting for players' : 'Waiting for friends'));
  else face($('goNet'), 'start', t(busy ? 'Start new match' : 'Start match'));
  if (playing.length) face($('goNet'), 'start', t('Match running'));
  $('lobBack').disabled = !!playing.length;
  $('lobEye').hidden = !busy;
  $('goNet').disabled = alone || !!playing.length || (net.host && (onLocked('lobby') || (ownChosen() && !net.custom)));
  $('lobWait').textContent = net.host
    ? playing.length
      ? playing.length > 1
        ? t('{n} players are still in the match. You can start again when they finish.', { n: playing.length })
        : t('{name} is still in the match. You can start again when it ends for them.', { name: playing[0].name })
    : alone
      ? open
        ? t('You can start when at least one player joins. Keep this page open so others can find you.')
        : t('You can start when a friend joins. They open your link, or tap Play online and type {code}.', { code: net.code })
      : t('Start when you want, bots take the other places. Keep this page open, it runs the match.')
    : h
      ? t(hostBusy() ? 'A match is running. You play in the next one.' : 'You are in. The host starts the match.')
      : t('Looking for the game...');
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
    lobMsg(t('The code has four letters.'));
    return;
  }
  beforeMatch('F', () => {
    show('lobby');
    enter(c);
  });
};

/** Opens the lobby with the code already typed when the page comes from an invite link. */
export function openInvite() {
  const m = /^#join=([a-z]{4})$/i.exec(location.hash);
  if (!m || net) return;
  invited = true;
  show('lobby');
  renderLobby();
  $('code').value = m[1].toUpperCase();
  lobMsg(t('Tap Join to enter the game.'));
}

function openLobby() {
  invited = false;
  show('lobby');
  renderLobby();
  lobMsg('');
}

export const inviteLink = () => `${location.origin}${location.pathname}#join=${net.code}`;
/** Opens a duel for a friend, or finds anyone who wants one. */
export const enterDuel = anyone => enter('', anyone, true);
/** The player gave up waiting for the connection. */
export function stopEntering() {
  attempt++;
  stopLooking();
  $('mkOpen').disabled = $('mkRoom').disabled = $('joinRoom').disabled = false;
  lobMsg('');
}

export function initLobby() {
  $('toLobby').onclick = openLobby;
  const create = anyone => () => beforeMatch('F', () => {
      show('lobby');
      enter('', anyone);
    });
  $('mkOpen').onclick = create(true);
  $('mkRoom').onclick = create(false);
  // Without a clipboard the link is there to copy by hand
  shareButton($('invite'), t('Share invite link'), () => ({ title: 'Wizard Rage', url: inviteLink() }), () => lobMsg(inviteLink()));
  // A link only helps when friends can open this page too
  $('invite').hidden = !location.protocol.startsWith('http') || ['localhost', '127.0.0.1'].includes(location.hostname);
  addEventListener('hashchange', openInvite);
  $('joinRoom').onclick = doJoin;
  $('code').addEventListener('keydown', e => {
    if (e.key === 'Enter') doJoin();
  });
  $('lobBack').onclick = () => {
    stopEntering();
    demo();
  };
  $('goNet').onclick = hostStart;
  $('lobEye').onclick = () => openWatch('lobby');
  trio('elTrio', 0, setEl);
}

// Imported values are read-only, so other modules write through these
export const setLobKey = v => (lobKey = v);
