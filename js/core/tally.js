// Counts what you do in real matches, for the trophies.
import { humansIn } from './place.js';
import { save, store } from './save.js';
import { award, tally } from './trophies.js';

const DOUBLE = 3, // seconds between two kills
  CLOSE = 60, // health left
  JUMP = 1.5; // meters in one frame: more than this is a correction from the network
const REACTION = { steam: 'steam', crack: 'shatter', magma: 'magma' };

const add = (list, value) => {
  if (value && !list.includes(value)) list.push(value);
};
const mark = id => add(tally().done, id);
const inBush = (w, m) => !(m.air > 0) && w.areas.some(a => a.t === 'bush' && Math.hypot(a.x - m.x, a.z - m.z) < a.r);

let run = null;

/** Reads one frame of a match, before its events are cleared. p is your mage. */
export function watchMatch(w, p, dt) {
  if (run?.w !== w) run = { w, x: p.x, z: p.z, bush: 0, lastKill: -Infinity, ult: false, over: null };
  const t = tally();
  for (const e of w.ev) {
    const mine = e.id === p.id,
      byMe = e.by === p.id;
    if (mine && e.t === 'gem') t.gems++;
    if (mine && e.t === 'heart') t.hearts++;
    if (mine && e.t === 'shrine') t.shrines++;
    if (mine && e.t === 'jump') t.pads++;
    if (mine && e.t === 'guard') t.guards++;
    if (mine && e.t === 'ult') {
      run.ult = true;
      add(t.ults, e.k);
    }
    if (byMe && !mine && REACTION[e.t]) add(t.reactions, REACTION[e.t]);
    if (e.t !== 'die') continue;
    if (mine) {
      if (byMe) mark('self');
      else if (e.by === -1 && Math.hypot(p.x, p.z) > w.ring) mark('storm');
    } else if (byMe) {
      t.kills++;
      if (w.t - run.lastKill < DOUBLE) mark('double');
      run.lastKill = w.t;
      if (p.alive && inBush(w, p)) mark('ambush');
    }
  }
  if (p.alive && !run.over) {
    const step = Math.hypot(p.x - run.x, p.z - run.z);
    if (step < JUMP) t.meters += step;
    if (p.hid && !(p.mist > 0)) run.bush += dt;
    t.bestBush = Math.max(t.bestBush, run.bush);
  }
  run.x = p.x;
  run.z = p.z;
  if (w.over) run.over ??= { hp: p.hp };
}

/** Counts how a match ended, once, and returns the trophies it gave. */
export function settle(w, p) {
  const t = tally(),
    won = p.place === 1,
    own = run?.w === w ? run : { ult: false, over: null };
  t.matches++;
  t.bestKills = Math.max(t.bestKills, p.kills);
  t.bestDamage = Math.max(t.bestDamage, Math.round(p.dealt));
  t.bestLevel = Math.max(t.bestLevel, p.lvl);
  if (humansIn(w) > 1) mark('friend');
  if (!won) t.losses++;
  if (p.place === 2) mark('second');
  if (p.place === w.mages.length) mark('last');
  if (won) {
    add(t.elements, p.picks[0]);
    add(t.pets, p.pet);
    if (w.custom) mark('arena');
    if ((own.over?.hp ?? p.hp) <= CLOSE) mark('close');
    if (p.kills <= 1) mark('peace');
    if (p.picks.length > 3 && !own.ult) mark('noult');
  }
  const got = award();
  store();
  return got;
}

/** For things done outside a match, such as opening the guide. */
export function did(id) {
  if (tally().done.includes(id)) return;
  mark(id);
  award();
  store();
}

/** Who played before the trophies gets what the match history proves, and keeps the look and the pet of now. */
export function importHistory() {
  if (save.trophies) return;
  const runs = save.runs,
    t = tally();
  if (runs.length || save.wins) {
    save.kept = { pet: save.pet || 'owl' };
    for (const k of ['robe', 'hat', 'beard', 'beardColor']) if (save[k] !== undefined) save.kept[k] = save[k];
  }
  t.matches = Math.max(runs.length, save.wins);
  for (const q of runs) {
    t.kills += q.k;
    t.bestKills = Math.max(t.bestKills, q.k);
    t.bestDamage = Math.max(t.bestDamage, q.dd || 0);
    t.bestLevel = Math.max(t.bestLevel, q.lv || 0);
    if (q.pl > 1) t.losses++;
    if (q.pl === 2) mark('second');
    if (q.pl === q.of) mark('last');
    if (q.hu > 1) mark('friend');
    if (q.by === 'Yourself') mark('self');
    if (q.pl !== 1) continue;
    add(t.elements, q.pk[0]);
    if (q.custom) mark('arena');
    if (q.k <= 1) mark('peace');
  }
  award();
  store();
}

importHistory();
