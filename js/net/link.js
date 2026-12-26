// Direct connection between phones over WebRTC. PeerJS only introduces them to each other.
//
//   guest 1 ──┐
//   guest 2 ──┼── host (runs the match)
//   ...     ──┘
//
// Everyone owns a small object of values. Setting some of them sends only those, and the host passes
// them on. Each guest has two channels: "slow" is reliable and ordered, for names and match starts;
// "fast" carries inputs and snapshots, where only the latest one matters.
import { fromGuest } from './clean.js';

// These servers tell each phone its public address. Add a TURN server here to also reach the
// networks that refuse direct connections (PeerJS's own default ones no longer exist).
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];

const PREFIX = 'wizard-rage-v6-',
  HOST = 'host',
  FAST = ['s', 'i'],
  LOOK = 'look', // a connection that only asks what a public game is like
  LOOK_LIMIT = 8000, // PeerJS takes five seconds to say that a game does not exist
  PING = 2000,
  SILENCE = 12000, // drop whoever has been quiet for this long
  FLOOD = 200, // messages from one guest between two pings: nobody playing sends so many
  OPEN_LIMIT = 15000,
  BACKLOG = 32768; // skip a snapshot rather than queue it behind this many bytes

/** People in one game, the host included. */
export const MAX_PEOPLE = 16;

const fail = code => Object.assign(Error(code), { code });
const pick = (o, keep) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => keep(k)));

const secret = () => [...crypto.getRandomValues(new Uint8Array(16))].map(n => n.toString(16).padStart(2, '0')).join('');
/** Same after a reload, so a guest who drops out can come back to their mage. */
function kept(name, fresh) {
  try {
    const value = sessionStorage.getItem(name) || fresh;
    sessionStorage.setItem(name, value);
    return value;
  } catch {
    return fresh;
  }
}
/** Everyone in a game knows the ids. The key goes to the host only, so nobody else can take your place. */
const guest = () => ({ id: kept('wizard-rage.guest', 'g' + secret().slice(0, 12)), key: kept('wizard-rage.key', secret()) });

/**
 * Opens a game as host, or joins one. Rejects with an error whose code is
 * "offline", "taken", "none", "full" or "blocked".
 */
export function openRoom(code, host, people = MAX_PEOPLE) {
  const { Peer } = globalThis;
  if (!Peer) return Promise.reject(fail('offline'));
  const self = host ? { id: HOST } : guest(),
    my = self.id,
    address = PREFIX + code.toLowerCase(),
    values = new Map([[my, {}]]),
    keys = new Map(), // id -> key, kept for as long as the game is open
    links = new Map(); // id -> { slow, fast, sent, got, out, last, heard }
  let onChange = () => {},
    onEnd = () => {},
    closed = false,
    timer = 0,
    tick = 0;
  const peer = new Peer(host ? address : undefined, { config: { iceServers: ICE } });

  const slow = (link, message) => {
    if (!link.slow.open) return;
    link.sent++;
    link.slow.send(message);
  };
  const fast = (link, d) => {
    const c = link.fast;
    if (!c || !c.open || (c.dataChannel && c.dataChannel.bufferedAmount > BACKLOG)) return;
    c.send({ after: link.sent, n: ++link.out, d });
  };
  const others = id => [...links].filter(([k]) => k !== id).map(([, link]) => link);
  const merge = (id, d) => values.set(id, { ...values.get(id), ...d });

  function close() {
    if (closed) return;
    closed = true;
    clearInterval(timer);
    globalThis.removeEventListener?.('pagehide', close);
    for (const { slow, fast } of links.values()) {
      slow.close();
      if (fast) fast.close();
    }
    links.clear();
    peer.destroy();
  }
  function drop(id, link) {
    if (closed || links.get(id) !== link) return; // already replaced by a newer connection
    if (!host) {
      close();
      onEnd();
      return;
    }
    links.delete(id);
    values.delete(id);
    link.slow.close();
    if (link.fast) link.fast.close();
    others(id).forEach(l => slow(l, { t: 'bye', id }));
    onChange();
  }

  /* ---- messages ---- */
  function onSlow(id, link, m) {
    if (!m || typeof m !== 'object') return;
    link.got++;
    link.heard = performance.now();
    if (m.t === 'ping') return;
    if (host) {
      if (++link.burst > FLOOD) return drop(id, link);
      if (m.t !== 'set') return;
      const d = fromGuest(pick(m.d, k => k !== 'i'));
      merge(id, d);
      others(id).forEach(l => slow(l, { t: 'set', id, d }));
    } else if (m.t === 'all') {
      for (const k of Object.keys(m.peers)) if (k !== my) merge(k, m.peers[k]);
    } else if (m.t === 'set' && m.id !== my) merge(String(m.id), m.d);
    else if (m.t === 'bye') values.delete(m.id);
    onChange();
  }
  function onFast(id, link, m) {
    // Values sent before the latest slow message belong to an older match
    if (!m || m.after !== link.got || !(m.n > link.last)) return;
    link.last = m.n;
    link.heard = performance.now();
    merge(
      id,
      host ? fromGuest(pick(m.d, k => k === 'i')) : pick(m.d, k => k === 's'),
    );
    onChange();
  }
  const newLink = conn => ({ slow: conn, fast: null, sent: 0, got: 0, out: 0, last: 0, burst: 0, heard: performance.now() });
  const wire = (id, link, conn, read) => {
    conn.on('data', m => links.get(id) === link && read(id, link, m));
    conn.on('close', () => drop(id, link));
    conn.on('error', () => drop(id, link));
  };

  /* ---- host: guests come in ---- */
  function welcome(conn) {
    if (conn.label === LOOK) {
      const card = room.card();
      if (card) conn.on('open', () => conn.send(card));
      setTimeout(() => conn.close(), card ? 3000 : 0);
      return;
    }
    const { id, key } = conn.metadata || {};
    if (typeof id !== 'string' || !/^g\w{1,19}$/.test(id) || typeof key !== 'string' || !/^\w{16,64}$/.test(key)) return conn.close();
    if (keys.has(id) && keys.get(id) !== key) return conn.close();
    if (conn.label === 'fast') {
      const link = links.get(id);
      if (!link || link.slow.peer !== conn.peer) return conn.close();
      link.fast = conn;
      wire(id, link, conn, onFast);
      return;
    }
    conn.on('open', () => {
      const old = links.get(id);
      if (!old && links.size >= people - 1) {
        conn.send({ t: 'full' });
        setTimeout(() => conn.close(), 500);
        return;
      }
      if (keys.has(id) && keys.get(id) !== key) return conn.close();
      keys.set(id, key);
      const link = newLink(conn);
      links.set(id, link);
      if (old) {
        old.slow.close();
        if (old.fast) old.fast.close();
      }
      values.set(id, { r: 'c' });
      wire(id, link, conn, onSlow);
      const peers = {};
      for (const [k, v] of values) peers[k] = pick(v, key => !FAST.includes(key));
      slow(link, { t: 'all', peers });
      others(id).forEach(l => slow(l, { t: 'set', id, d: { r: 'c' } }));
      onChange();
    });
  }

  const room = {
    peers: () => [...values].map(([id, presence]) => ({ peer: id, presence, sameTab: id === my })),
    onPeers(change, end) {
      onChange = change;
      onEnd = end;
      if (closed) end();
      else change();
    },
    /** Change some of my values and send them. */
    presence(d) {
      merge(my, d);
      const isFast = k => FAST.includes(k) && d[k] !== null,
        now = pick(d, isFast),
        sure = pick(d, k => !isFast(k));
      for (const link of links.values()) {
        if (Object.keys(sure).length) slow(link, { t: 'set', id: my, d: sure });
        if (Object.keys(now).length) fast(link, now);
      }
    },
    /** Send a snapshot to one guest only. */
    to(id, d) {
      const link = links.get(id);
      if (link) fast(link, d);
    },
    /** What a public game tells to those who are looking for one. Nothing when it is private. */
    card: () => null,
    leave: close,
  };

  return new Promise((resolve, reject) => {
    let settled = false,
      met = false; // the host exists and has answered through PeerJS
    const settle = error => {
      if (settled) return;
      settled = true;
      clearTimeout(limit);
      if (error) {
        close();
        return reject(error);
      }
      globalThis.addEventListener?.('pagehide', close);
      tick = performance.now();
      timer = setInterval(() => {
        const now = performance.now(),
          slept = now - tick > PING * 3; // this phone was locked, so silence proves nothing
        tick = now;
        for (const [id, link] of [...links]) {
          link.burst = 0;
          if (slept) link.heard = now;
          if (now - link.heard > SILENCE) drop(id, link);
          else slow(link, { t: 'ping' });
        }
      }, PING);
      resolve(room);
    };
    const limit = setTimeout(() => settle(fail(met ? 'blocked' : 'offline')), OPEN_LIMIT);
    peer.on('error', e => {
      if (e.type === 'unavailable-id') settle(fail('taken'));
      else if (e.type === 'peer-unavailable') settle(fail('none'));
      else if (e.type === 'browser-incompatible' || e.type === 'webrtc') settle(fail('blocked'));
      else settle(fail('offline')); // ignored once connected: a running match does not need PeerJS
    });
    peer.on('open', () => {
      if (settled) return;
      if (host) return settle();
      met = true;
      const conn = peer.connect(address, {
          label: 'slow',
          reliable: true,
          serialization: 'json',
          metadata: self,
        }),
        link = newLink(conn);
      conn.on('data', m => {
        if (m && m.t === 'full') return settle(fail('full'));
        if (!m || m.t !== 'all' || link.fast) return;
        link.fast = peer.connect(address, {
          label: 'fast',
          reliable: false,
          serialization: 'json',
          metadata: self,
        });
        wire(HOST, link, link.fast, onFast);
        settle();
      });
      links.set(HOST, link);
      wire(HOST, link, conn, onSlow);
      conn.on('close', () => settle(fail('blocked')));
      conn.on('error', () => settle(fail('blocked')));
    });
    if (host) {
      peer.on('connection', welcome);
      // Without PeerJS the match goes on, but nobody new could find this game
      peer.on('disconnected', () => setTimeout(() => !closed && !peer.destroyed && peer.reconnect(), 3000));
    }
  });
}

/**
 * Keeps asking these codes whether there is a public game, until the returned function is called.
 * show(games, state) gets the list of [code, card]. state is "looking" until every code has answered
 * once, then "ready", or "offline" when PeerJS cannot be reached.
 */
export function watchGames(codes, show, every = 4000) {
  const { Peer } = globalThis;
  let peer = null,
    timer = 0,
    stopped = false,
    state = 'looking',
    games = new Map();
  const list = () => codes.filter(c => games.has(c)).map(c => [c, games.get(c)]),
    later = (f, ms) => {
      clearTimeout(timer);
      if (!stopped) timer = setTimeout(f, ms);
    };
  function again() {
    peer?.destroy();
    peer = null;
    games = new Map();
    show([], (state = 'offline'));
    later(start, every);
  }
  function round() {
    if (globalThis.document?.hidden) return later(round, every);
    const heard = new Map(),
      asked = new Map();
    const done = code => {
      const conn = asked.get(code);
      if (!conn) return;
      asked.delete(code);
      conn.close(); // also frees the half-open connection to a game that does not exist
      if (!asked.size) end();
    };
    const end = () => {
      games = heard;
      show(list(), (state = 'ready'));
      later(round, every);
    };
    peer.missing = done;
    for (const code of codes) {
      const conn = peer.connect(PREFIX + code.toLowerCase(), { label: LOOK, reliable: true, serialization: 'json' });
      if (!conn) return;
      asked.set(code, conn);
      conn.on('data', card => {
        if (!asked.has(code) || stopped) return;
        if (card && typeof card === 'object') {
          heard.set(code, card);
          games.set(code, card);
          show(list(), state);
        }
        done(code);
      });
      conn.on('close', () => done(code));
      conn.on('error', () => done(code));
    }
    later(() => [...asked.keys()].forEach(done), LOOK_LIMIT);
  }
  function start() {
    const mine = (peer = new Peer(undefined, { config: { iceServers: ICE } })),
      lost = () => !stopped && mine === peer && again();
    later(lost, OPEN_LIMIT);
    mine.on('open', () => !stopped && mine === peer && round());
    mine.on('disconnected', lost);
    mine.on('error', e => {
      if (e.type !== 'peer-unavailable') return lost();
      const code = codes.find(c => String(e.message).endsWith(PREFIX + c.toLowerCase()));
      if (code && mine === peer) mine.missing(code);
    });
  }
  if (Peer) start();
  else show([], 'offline');
  return () => {
    stopped = true;
    clearTimeout(timer);
    peer?.destroy();
  };
}
