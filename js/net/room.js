// Who is in the current game.
import { net } from '../core/state.js';

export const seen = () => (net ? net.rm.peers() : []);
export const myPeer = () => {
  const p = seen().find(p => p.sameTab);
  return p ? p.peer : '';
};
