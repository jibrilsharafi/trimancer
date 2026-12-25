import { net } from '../core/state.js';

/* ---------- Multiplayer: one phone hosts, the others send only their input ----------
   Everything travels as room presence (latest value wins, 4 KiB at most), so a lost message heals
   with the next one. The host sends a packed snapshot 20 times a second. */
let roomP = null;

export const getRoom = () =>
  roomP ||
  (roomP = (async () => (window.claude && window.claude.use ? window.claude.use('room') : null))().catch(() => null));

export const CANT =
  'This phone cannot connect. Open the page signed in to Claude, with the same account as the owner or one the owner invited by name. The public link alone is not enough.';

export const seen = () => (net ? net.rm.peers().filter(p => p.kind !== 'agent') : []);
export const myPeer = () => {
  const p = seen().find(p => p.sameTab);
  return p ? p.peer : '';
};

// Imported values are read-only, so other modules write through these
export const setRoomP = v => (roomP = v);
