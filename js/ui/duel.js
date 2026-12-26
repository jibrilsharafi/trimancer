// The duel: choose a hand in secret, see both, fight, best of three. Against a bot, or against a person online.
// Online the device that created the game decides everything, the other one follows what it says.
import { beep } from '../core/audio.js';
import { EL, SKILL, STEP } from '../core/content.js';
import { $, esc, face, ic, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { save, store } from '../core/save.js';
import { floats, fresh, me, net, seed, setEnded, setMeId, setMode, setSeed, setWait, setWorld, w } from '../core/state.js';
import { tally } from '../core/trophies.js';
import { ultIcon } from '../core/ult-icons.js';
import { cleanDuel } from '../net/clean.js';
import { cleanName } from '../net/codec.js';
import { enterDuel, inviteLink, leaveNet, stopEntering } from '../net/lobby.js';
import { hostDuel } from '../net/match.js';
import { seen } from '../net/room.js';
import { buildWorld } from '../render/world.js';
import { DUEL_MAP } from '../sim/constants.js';
import * as SIM from '../sim/index.js';
import { demo } from './flow.js';
import { hud } from './hud.js';
import { drop } from './input.js';
import { played } from './news.js';
import { myPet } from './pets.js';
import { beforeMatch } from './tutorial.js';
import { mmss, shareButton, toast } from './widgets.js';

const PICK = 20, // seconds to choose
  LATE = 3, // more for a slow connection, then the host picks for the guest
  SHOW = 5, // seconds to look at both hands
  AFTER = 1.8, // seconds between the last blow and the next screen
  GONE = 8; // seconds without the other player before the duel is won

/* The running duel, or null. Sides are 0 for the host or the only player, 1 for the other.
   phase: 'wait' for a person, 'pick', 'show' both hands, 'fight', 'over'. */
let D = null;
export const dueling = () => !!D;
/** The match stands still behind the cards. */
export const duelPaused = () => !!D && D.phase !== 'fight';
export const duelLine = () => (D ? `${t('Round {n}', { n: D.round })} · ${D.wins[D.side]} : ${D.wins[1 - D.side]}` : '');

const boss = () => D && D.side === 0; // this device decides
const running = () => !!D && !['wait', 'over'].includes(D.phase);
const start = (about, side) => ({
  id: 0,
  side,
  phase: 'wait',
  ...SIM.newSeries(),
  hands: [null, null],
  draft: ['', '', '', ''],
  told: '', // the last card touched, explained under the others
  left: 0,
  again: [false, false],
  log: [],
  time: 0,
  dealt: 0,
  gone: 0,
  note: '',
  tie: false,
  winner: undefined,
  why: '',
  after: 0,
  drawn: '',
  ...about,
});
const foeName = () => (D.online ? cleanName(foe()?.presence.nm ?? D.name) : D.name);
const foe = () => seen().find(p => !p.sameTab && p.presence.r === (net.host ? 'c' : 'h'));

/* ---- rounds, on the device that decides ---- */
function newDuel() {
  Object.assign(D, start({}, D.side), { id: 1 + ((Math.random() * 8e8) | 0), online: D.online, name: D.name, skill: D.skill, code: D.code, open: D.open });
  if (!D.online) D.deal = SIM.dealBot(D.skill);
  nextRound();
}
function nextRound() {
  D.hands = [null, null];
  D.draft = ['', '', '', ''];
  D.told = '';
  if (D.round > 2) return reveal(D.used.map(u => SIM.randomHand(u))); // one card left in each place
  D.phase = 'pick';
  D.left = PICK;
  D.botReady = 2 + Math.random() * 6;
  publish();
}
function reveal(hands) {
  D.hands = hands;
  D.phase = 'show';
  D.left = SHOW;
  publish();
}
function fight() {
  if (D.online && !foe()) return; // gone or cut off: wait, and after a while the duel is won
  D.phase = 'fight';
  if (D.online) hostDuel(D.hands);
  else {
    setMeId(0);
    fresh();
    setMode('match');
    setWait(0);
    setWorld(SIM.createDuel({ seed: setSeed(seed + 1), hands: D.hands, skill: D.skill, pets: [myPet()] }));
    if (save.nick) me().name = save.nick;
    w.mages[1].name = D.name;
    floats.length = 0;
    drop();
    buildWorld();
    show('hud');
    hud(true);
    played();
  }
  publish();
  announce();
}
const announce = () => toast(t('Round {n}', { n: D.round }));

function score() {
  const { hands } = D,
    s = SIM.scoreRound(D, hands, w.winner);
  if (s.again) {
    D.note = t('You both fell. Same spells, once more.');
    D.tie = true;
    return reveal(hands);
  }
  Object.assign(D, { round: s.round, wins: s.wins, used: s.used, tie: false });
  logRound(w.winner, hands);
  if (s.winner === undefined) return nextRound();
  finish(s.winner);
}
function logRound(winner, hands) {
  D.log.push({ winner, hands });
  const mine = winner === D.side;
  D.note = t(mine ? 'You won round {n}' : 'You lost round {n}', { n: D.log.length });
  D.time += w.t;
  D.dealt += me()?.dealt || 0;
}
function finish(winner, why = '') {
  if (D.phase === 'over') return;
  D.phase = 'over';
  D.winner = winner;
  D.why = why;
  D.again = [false, false];
  record(winner === D.side);
  publish();
  beep(winner === D.side ? 520 : 300, winner === D.side ? 1040 : 150, 0.6, 'triangle', 0.1);
}

/** Duels are in the match history and have their own count. They open no maps and give no trophies. */
function record(won) {
  const c = tally(),
    hand = D.log.at(-1)?.hands[D.side] || D.hands[D.side] || 'F';
  c.duels++;
  if (won) c.duelWins++;
  save.runs = [
    {
      at: Date.now(), pl: won ? 1 : 2, of: 2, hu: D.online ? 2 : 1, k: D.wins[D.side], dd: Math.round(D.dealt), t: Math.round(D.time),
      lv: 13, pk: hand, up: {}, mp: DUEL_MAP, sk: D.online ? -1 : D.skill, by: '', duel: [D.wins[D.side], D.wins[1 - D.side]], foe: foeName(),
    },
    ...save.runs,
  ].slice(0, 60);
  store();
}

/* ---- online ---- */
function publish() {
  D.drawn = '';
  if (!D.online || D.side || !net) return;
  const { id, phase, round, wins, used, hands, winner, again, tie } = D;
  net.rm.presence({
    // The hands travel only when both are chosen, or a changed program could peek
    du: { id, phase, round, wins, used, hands: phase === 'pick' ? null : hands, ready: hands.map(Boolean), winner, again, tie: !!tie, left: Math.ceil(D.left) },
  });
}
/** This device created the game: wait for somebody. */
export function hostWait(code, open) {
  D = start({ online: true, code, open, name: '' }, 0);
  publish();
  show('duel');
}
/** The other device says how the duel goes. */
export function followDuel(value) {
  const du = cleanDuel(value);
  if (!du) return;
  if (!D) D = start({ online: true, name: foe() ? cleanName(foe().presence.nm) : '' }, 1);
  const old = D.phase,
    fresher = du.id !== D.id || du.round !== D.round;
  if (du.id !== D.id) D = { ...start({ online: true, name: D.name }, 1), id: du.id };
  const scored = du.wins[0] + du.wins[1] > D.log.length;
  if (scored && D.hands[0]) logRound(du.wins[1] > D.wins[1] ? 1 : 0, D.hands);
  else if (du.tie && du.phase === 'show') D.note = t('You both fell. Same spells, once more.');
  if (du.phase === 'pick' && (fresher || old !== 'pick')) {
    D.draft = ['', '', '', ''];
    D.sent = '';
    D.told = '';
  }
  if (du.phase !== old || fresher) D.left = du.left;
  Object.assign(D, { round: du.round, wins: du.wins, used: du.used, again: du.again, ready: du.ready, tie: du.tie });
  if (du.hands) D.hands = du.hands;
  if (du.phase === 'over' && old !== 'over') finish(du.winner);
  D.phase = du.phase;
  D.drawn = '';
  if (du.phase === 'fight') {
    if (old !== 'fight') announce();
  } else show('duel');
}
/** The connection is over. Whoever stays wins a duel that had begun. True when it was dealt with here. */
export function duelLost() {
  if (!D) return false;
  if (running()) finish(D.side, 'left');
  else if (D.phase === 'wait') return false;
  D.gone = Infinity;
  D.drawn = '';
  show('duel');
  return true;
}
/** Leaving on purpose. Against a person it counts as lost once the duel has begun. */
export function endDuel() {
  if (!D) return;
  if (D.online && running() && D.gone < GONE) {
    D.phase = 'over';
    record(false);
  }
  D = null;
}

function lockIn() {
  const mine = D.used[D.side],
    hand = D.draft.map((e, slot) => e || SIM.randomHand(mine)[slot]).join('');
  D.draft = [...hand];
  if (boss()) D.hands[0] = hand;
  else {
    D.sent = hand;
    net?.rm.presence({ hand: [D.id, D.round, hand] });
  }
  beep(420, 620, 0.12, 'triangle', 0.07);
  publish();
}
const locked = () => (boss() ? !!D.hands[0] : !!D.sent);

function rematch() {
  D.again[D.side] = true;
  D.drawn = '';
  if (!D.online) return newDuel();
  if (D.side) net?.rm.presence({ again: D.id });
  else publish();
}

/** What the guest has sent, when it is about this moment. */
function listen(dt) {
  const p = foe();
  D.gone = p ? 0 : D.gone + dt;
  if (p) D.name = cleanName(p.presence.nm);
  if (D.phase === 'wait') {
    if (p) newDuel();
    return;
  }
  if (D.gone > GONE || (!p && D.phase === 'over')) {
    if (running()) finish(0, 'left');
    D.gone = Infinity;
    D.drawn = '';
    show('duel');
    leaveNet();
    return;
  }
  if (!p) return;
  const [id, round, hand] = p.presence.hand || [];
  if (D.phase === 'pick' && !D.hands[1] && id === D.id && round === D.round && SIM.legalHand(hand, D.used[1])) {
    D.hands[1] = hand;
    publish();
  }
  if (D.phase === 'over' && !D.again[1] && p.presence.again === D.id) {
    D.again[1] = true;
    publish();
  }
  if (D.phase === 'over' && D.again[0] && D.again[1]) newDuel();
}

/** Once per frame. */
export function duelStep(dt) {
  if (!D) return;
  D.left -= dt;
  if (D.phase === 'pick' && D.left <= 0 && !locked()) lockIn();
  if (boss() && D.online && net) listen(dt);
  if (boss() && D.phase === 'pick') {
    if (!D.online && !D.hands[1] && D.left < PICK - D.botReady) {
      D.hands[1] = D.deal[D.round - 1];
      D.drawn = '';
    }
    if (!D.hands[1] && D.left < -LATE) D.hands[1] = SIM.randomHand(D.used[1]);
    if (D.hands[0] && D.hands[1]) {
      D.note = '';
      reveal(D.hands);
    }
  } else if (boss() && D.phase === 'show' && D.left <= 0) fight();
  if (D.phase === 'fight' && w.duel && w.over) {
    D.after = (D.after || 0) + dt;
    if (D.after > AFTER) {
      setEnded(true);
      drop();
      if (boss()) {
        D.after = 0;
        score();
        show('duel');
      }
    }
  } else D.after = 0;
  if (!$('duel').hidden) draw();
}

/* ---- screen ---- */
const PLACES = ['Shape', 'Power', 'Aftermath', 'Ultimate'];
const cardName = (slot, e) => (slot < 3 ? STEP[slot][e] : EL[e]);
const spellOf = hand => t(SIM.NAMES[hand.slice(0, 3)]);
const ultOf = hand => t(SIM.ULT[SIM.recipe(hand)]);
const icons = hand => `<span class="ics">${[...hand].map(ic).join('')}</span>`;
const button = (id, icon, text, look = 'plain wide', off = false) => `<button class="${look}" id="${id}"${off ? ' disabled' : ''}>${ic(icon)}<span>${text}</span></button>`;

const scoreboard = () =>
  `<div class="score"><span>${t('You')}</span><b>${D.wins[D.side]} : ${D.wins[1 - D.side]}</b><span>${esc(foeName())}</span></div>`;

const intro = () => `<div class="pills rules">
<span class="pill">${ic('swords')}${t('One on one, best of three')}</span>
<span class="pill">${ic('eye')}${t('You both choose in secret')}</span>
<span class="pill">${ic('check')}${t('Every card works once per duel')}</span></div>
<h3>${t('Against a bot')}</h3>
<div class="segments" role="group" aria-label="${t('Difficulty')}">${SKILL.map((s, k) => `<button data-skill="${k}" aria-pressed="${k === duelSkill()}">${s}</button>`).join('')}</div>
${button('duelBot', 'start', t('Duel a bot'), 'big')}
<h3>${t('Against a person')}</h3>
${button('duelAny', 'friends', t('Find an opponent'))}
${button('duelFriend', 'plus', t('Create private duel'))}
<p class="note">${t('Your friend opens your link, or types your code in Play online.')}</p>
<p id="duelMsg" role="status">${message}</p>`;

const waiting = () => `${D.open || D.side ? '' : `<p class="cap">${t('Game code')}</p><b class="code">${D.code}</b><button class="plain wide" id="duelInvite"></button>`}
<p class="coming">${ic('friends')} ${D.side ? t('You are in') : D.open ? t('Looking for an opponent') : t('Waiting for your friend')}<i>.</i><i>.</i><i>.</i></p>
<p class="note">${t('The duel starts by itself. Keep this page open.')}</p>`;

function picking() {
  const mine = D.used[D.side],
    theirs = D.used[1 - D.side],
    done = locked(),
    hand = done ? (boss() ? D.hands[0] : D.sent) : D.draft.join(''),
    full = done || D.draft.every(Boolean),
    three = done || D.draft.slice(0, 3).every(Boolean),
    other = D.side ? D.ready?.[0] : !!D.hands[1];
  return `${scoreboard()}<p class="say">${D.note ? `${D.note}. ` : ''}${t('Choose your mage')} <b id="duelTime"></b></p>
<div class="deck${done ? ' done' : ''}">${PLACES.map(
    (name, slot) =>
      `<div role="group" aria-label="${t(name)}"><h4>${t(name)}</h4>${[...'FWE']
        .map(e => {
          const gone = mine.some(h => h[slot] === e);
          return `<button class="${e}" data-slot="${slot}" data-e="${e}" aria-pressed="${hand[slot] === e || D.draft[slot] === e}"${gone || done ? ' disabled' : ''}>${ic(e)}<span>${cardName(slot, e)}</span>${gone ? `<em>${t('Used')}</em>` : ''}</button>`;
        })
        .join('')}</div>`,
  ).join('')}</div>
<p class="made">${three ? `<b>${spellOf(hand)}</b>${full ? ` ${ultIcon(SIM.recipe(hand))} <b>${ultOf(hand)}</b>` : ''}` : D.told || t('Each card works once, so keep some good ones.')}</p>
${done ? `<p class="coming">${other ? t('Ready') : t('Waiting for {name}', { name: esc(foeName()) })}<i>.</i><i>.</i><i>.</i></p>` : `<div class="row">${button('duelLock', 'check', t('Lock in'), 'big', !full)}${button('duelMix', 'dice', t('Surprise me'), 'plain')}</div>`}
${theirs.length ? `<div class="theirs"><p>${t('What {name} has left', { name: esc(foeName()) })}</p>${[0, 1, 2, 3].map(slot => `<span class="ics">${[...'FWE'].map(e => (theirs.some(h => h[slot] === e) ? `<s>${ic(e)}</s>` : ic(e))).join('')}</span>`).join('')}</div>` : ''}`;
}

const side = (who, hand) => `<article><h3>${who}</h3>${icons(hand)}<b>${spellOf(hand)}</b><span>${ultIcon(SIM.recipe(hand))}${ultOf(hand)}</span></article>`;
const showing = () => `${scoreboard()}<p class="say">${D.note ? `${D.note}${D.tie ? '' : '. '}` : ''}${D.round > 2 && !D.tie ? t('Your last cards') : ''} <b id="duelTime"></b></p>
<div class="versus">${side(t('You'), D.hands[D.side])}<i>${ic('swords')}</i>${side(esc(foeName()), D.hands[1 - D.side])}</div>`;

function ending() {
  const won = D.winner === D.side,
    alone = D.gone >= GONE || (D.online && !net),
    me1 = D.again[D.side],
    them = D.again[1 - D.side];
  return `<h2 class="result">${t(won ? 'You won the duel!' : 'You lost the duel')}</h2>${scoreboard()}
${D.why === 'left' ? `<p class="say">${t('{name} left the duel', { name: esc(foeName()) })}</p>` : ''}
<ol class="rounds">${D.log.map(r => `<li class="${r.winner === D.side ? 'won' : ''}">${icons(r.hands[D.side])}<span>${spellOf(r.hands[D.side])}</span>${ic(r.winner === D.side ? 'check' : 'skull')}<span>${spellOf(r.hands[1 - D.side])}</span>${icons(r.hands[1 - D.side])}</li>`).join('')}</ol>
<p class="note">${Math.round(D.dealt)} ${t('damage')}, ${mmss(D.time)}</p>
${alone ? '' : me1 ? `<p class="coming">${t('Waiting for {name}', { name: esc(foeName()) })}<i>.</i><i>.</i><i>.</i></p>` : `${them ? `<p class="say">${t('{name} wants a rematch', { name: esc(foeName()) })}</p>` : ''}${button('duelAgain', 'start', t('Rematch'), 'big')}`}
<button class="plain wide" id="duelShare"></button>`;
}

const duelSkill = () => (Number.isInteger(save.duelSkill) && SKILL[save.duelSkill] ? save.duelSkill : 1);
let message = '';
/** A line under the buttons, such as why the connection failed. */
export function duelMsg(text) {
  message = text || '';
  if ($('duelMsg')) $('duelMsg').textContent = message;
}

const SCREENS = { wait: waiting, pick: picking, show: showing, over: ending };
let last = '';
function draw() {
  const time = Math.max(0, Math.ceil(D?.left || 0));
  const key = D && [D.id, D.phase, D.round, D.wins, D.hands, D.draft, D.sent, D.ready, D.again, D.gone >= GONE, foeName(), D.note].join();
  if (D ? D.drawn !== key : last !== 'intro') {
    if (D) D.drawn = key;
    last = D ? key : 'intro';
    if (D && D.phase === 'fight') return;
    const focus = document.activeElement?.dataset,
      at = focus?.slot && `[data-slot="${focus.slot}"][data-e="${focus.e}"]`;
    if ($('duelBody').className !== (D ? D.phase : 'intro')) $('duel').scrollTop = 0;
    $('duelBody').className = D ? D.phase : 'intro';
    $('duelBody').innerHTML = D ? SCREENS[D.phase]() : intro();
    if (at) $('duelBody').querySelector(at)?.focus({ preventScroll: true });
    if (D && D.phase !== 'over') face($('duelBack'), 'leave', t('Leave duel'));
    else face($('duelBack'), 'house', t('Home'));
    if ($('duelInvite')) shareButton($('duelInvite'), t('Share invite link'), () => ({ title: 'Wizard Rage', url: inviteLink() }), () => {});
    if ($('duelShare')) shareButton($('duelShare'), t('Share result'), () => ({ text: resultText() }));
  }
  if ($('duelTime')) {
    $('duelTime').textContent = time;
    $('duelTime').classList.toggle('late', D.phase === 'pick' && time <= 5);
  }
}

const SIGN = { F: '🔥', W: '💧', E: '⛰️' };
const signs = hand => [...hand].map(e => SIGN[e]).join('');
const resultText = () =>
  [
    `${D.winner === D.side ? '🏆' : '🧙'} ${t(D.winner === D.side ? 'I won a duel in Wizard Rage, {score}' : 'I lost a duel in Wizard Rage, {score}', { score: `${D.wins[D.side]} : ${D.wins[1 - D.side]}` })}`,
    ...D.log.map(r => `${signs(r.hands[D.side])} ${r.winner === D.side ? '✅' : '❌'} ${signs(r.hands[1 - D.side])}`),
    '',
    `${t('Can you do better?')} https://jibrilsharafi.github.io/wizard-rage/`,
  ].join('\n');

function openDuel() {
  last = '';
  duelMsg('');
  show('duel');
  draw();
}

export function initDuel() {
  $('toDuel').onclick = openDuel;
  $('duelBack').onclick = () => {
    stopEntering();
    demo();
  };
  const join = open => beforeMatch('F', () => {
      openDuel();
      duelMsg(t('Connecting...'));
      enterDuel(open);
    });
  $('duelBody').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.skill) {
      save.duelSkill = +b.dataset.skill;
      store();
      last = '';
      draw();
      $('duelBody').querySelector(`[data-skill="${save.duelSkill}"]`).focus({ preventScroll: true });
    }
    if (b.dataset.slot && !locked()) {
      const slot = +b.dataset.slot,
        el = b.dataset.e;
      D.draft[slot] = el;
      D.told = slot < 3 ? `${STEP[slot]['d' + el]}.` : '';
    }
    if (b.id === 'duelMix') D.draft = [...SIM.randomHand(D.used[D.side])];
    if (b.id === 'duelLock' && !locked()) lockIn();
    if (b.id === 'duelAgain') rematch();
    if (b.id === 'duelAny') join(true);
    if (b.id === 'duelFriend') join(false);
    if (b.id === 'duelBot')
      beforeMatch('F', () => {
        leaveNet();
        const names = ['Orlo', 'Brina', 'Vesper', 'Isolde', 'Wren', 'Zeno'];
        D = start({ online: false, skill: duelSkill(), name: `${names[(Math.random() * names.length) | 0]}` }, 0);
        show('duel');
        newDuel();
      });
    if (D && !$('duel').hidden) draw();
  };
}
