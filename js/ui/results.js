// Death and end screens, and the match history.
import { label } from '../core/label.js';
import * as SIM from '../sim/index.js';
import { beep } from '../core/audio.js';
import { MAPS, SKILL, upIcon, upName } from '../core/content.js';
import { $, face, ic, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { crowd, humansIn, ordinal } from '../core/place.js';
import { deathLine, winLine } from '../core/quips.js';
import { recordWin } from '../core/progress.js';
import { shareText } from '../core/share.js';
import { save } from '../core/save.js';
import { death, hits, me, net, setEnded, w, watchNext } from '../core/state.js';
import { renderLobby, setLobKey } from '../net/lobby.js';
import { settle } from '../core/tally.js';
import { demo } from './flow.js';
import { spellName } from './hud.js';
import { drop } from './input.js';
import { drawTrophyButton, trophyLines } from './trophies.js';
import { hideTip, mmss, shareButton } from './widgets.js';

/** Keeps the match and returns what is worth saying about it: records, then trophies. */
function addRun(p, T, by) {
  if (w.practice || p.saved) return '';
  p.saved = true;
  const old = save.runs.filter(q => q.mp === w.map && (q.custom || '') === (w.custom?.name || '') && q.of === w.mages.length),
    first = !old.length,
    bp = Math.min(99, ...old.map(q => q.pl)),
    bk = Math.max(0, ...old.map(q => q.k)),
    bd = Math.max(0, ...old.map(q => q.dd));
  save.runs = [
    {
      at: Date.now(),
      pl: p.place,
      of: w.mages.length,
      hu: humansIn(w),
      k: p.kills,
      dd: Math.round(p.dealt),
      t: Math.round(T),
      lv: p.lvl,
      pk: p.picks,
      up: { ...p.up },
      mp: w.map,
      sk: net ? -1 : w.skill,
      ...(w.custom ? { custom: w.custom.name } : {}),
      by,
    },
    ...save.runs,
  ].slice(0, 60);
  p.got = settle(w, p);
  drawTrophyButton();
  return first
    ? ''
    : p.place < bp
      ? t('Your best placement yet')
      : p.kills > bk
        ? t('Your most kills yet')
        : p.dealt > bd
          ? t('Your most damage yet')
          : '';
}

function report(p, T, note) {
  const s = p.picks.slice(0, 3),
    left = 3 - s.length,
    level =
      p.picks.length > 3
        ? t('Level {n}, ultimate {name}', { n: p.lvl, name: t(SIM.ULT[SIM.recipe(p.picks)]) })
        : left
          ? t(left === 1 ? 'Level {n}, {left} more element to complete it' : 'Level {n}, {left} more elements to complete it', { n: p.lvl, left })
          : t('Level {n}', { n: p.lvl });
  return (
    trophyLines(p.got || []) +
    (note ? `<p class="best">${note}</p>` : '') +
    `<div class="st">${[
      [ordinal(p.place), crowd(w.mages.length, humansIn(w))],
      [mmss(T), t('survived')],
      [p.kills, t(p.kills === 1 ? 'kill' : 'kills')],
      [Math.round(p.dealt), t('damage')],
    ]
      .map(([a, b]) => `<div><b>${a}</b>${b}</div>`)
      .join('')}</div>
  <div class="bd"><span class="ics">${[...p.picks].map(ic).join('')}</span><span><b>${spellName(p)}</b>${level}</span></div>` +
    (Object.keys(p.up).length
      ? `<div class="uc">${Object.keys(p.up)
          .map(k => `<span>${ic(upIcon(p, k))}${upName(p, k)[0]} ${p.up[k]}</span>`)
          .join('')}</div>`
      : '')
  );
}

/** What a win has just opened, one line each. */
function unlocks(got) {
  return [
    got.map !== null && t('{map} is open.', { map: MAPS[got.map] }),
    got.skill !== null && t('{skill} is open on {map}.', { skill: SKILL[got.skill], map: MAPS[w.map] }),
    got.custom && t('You can build your own arena, it is after the last map.'),
  ]
    .filter(Boolean)
    .map(line => `<p class="opened">${ic('check')}${line}</p>`)
    .join('');
}

const drawGo = id => (net ? face($(id), 'arrow', t('Back to lobby')) : face($(id), 'house', t('Home')));

function drawShare(id, p, T) {
  $(id).hidden = !!w.practice;
  const text = shareText(w, p, T, !!net);
  shareButton($(id), t('Share result'), () => ({ text }));
}

export function showDeath() {
  const p = me(),
    k = death && death.k,
    T = death ? death.at : w.t,
    by = $('deadBy');
  setEnded(true);
  hideTip();
  drop();
  const quit = death?.by === -2;
  $('deadJoke').textContent = quit ? '' : deathLine(k?.picks, death?.by === p.id);
  by.textContent = k
    ? `${t('{name} got you, level {level} with {hp} health left', { name: k.name, level: k.lvl, hp: k.hp })} `
    : death && death.by === p.id
      ? t('Your own explosion got you')
      : quit ? t('You left the match') : t('The storm got you');
  if (k) {
    const s = document.createElement('span');
    s.innerHTML = [...k.picks].map(ic).join('');
    by.append(s);
  }
  $('deadS').innerHTML = report(p, T, addRun(p, T, k ? k.name : death && death.by === p.id ? 'Yourself' : 'Storm'));
  const sum = {};
  for (const q of hits) if (T - q.at < 8) sum[q.by] = (sum[q.by] || 0) + q.d;
  const l = Object.entries(sum)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4),
    mx = l.length ? l[0][1] : 1,
    ul = $('deadL');
  ul.textContent = '';
  for (const [id, v] of l) {
    const li = document.createElement('li'),
      n = document.createElement('span'),
      b = document.createElement('span'),
      i = document.createElement('i'),
      d = document.createElement('span'),
      m = w.mages[id];
    n.textContent = +id === p.id ? t('Yourself') : m ? label(m) : t('Storm, lava');
    i.style.width = (v / mx) * 100 + '%';
    b.append(i);
    d.textContent = Math.round(v);
    li.append(n, b, d);
    ul.append(li);
  }
  drawGo('deadGo');
  drawShare('deadShare', p, T);
  show('dead');
}

export function finishMatch() {
  const p = me(),
    won = p.place === 1;
  let news = '';
  if (won && !w.practice && !p.saved) {
    save.wins++;
    if (!net && !w.custom) news = unlocks(recordWin(w.map, w.skill));
  }
  $('endT').textContent = won ? t('You won!') : t('You placed {place}', { place: ordinal(p.place) });
  $('endJoke').textContent = won ? winLine() : '';
  $('endD').innerHTML = news + report(p, death ? death.at : w.t, won ? addRun(p, w.t, '') : '');
  drawGo('endGo');
  drawShare('endShare', p, death ? death.at : w.t);
  setEnded(true);
  hideTip();
  drop();
  show('end');
  if (won) beep(520, 1040, 0.6, 'triangle', 0.1);
}

/** With friends the way out is the lobby, so the group stays together. */
function goOn() {
  if (!net) return demo();
  show('lobby');
  setLobKey('');
  renderLobby();
}
let watchFrom = 'dead';
/** Watches the mages still alive, from the screen after death or from the lobby. */
export function openWatch(from) {
  if (w.over) return;
  watchFrom = from;
  drawWatch();
  show('watch');
}
/** When the match ends there is nobody else to watch, and the only way is the lobby. */
export function drawWatch() {
  for (const b of $('watch').querySelectorAll('[data-watch]')) b.hidden = w.over;
  $('watch').classList.toggle('over', w.over);
  face($('watchX'), 'arrow', w.over || watchFrom === 'lobby' ? t('Back to lobby') : t('Back'));
}

export function initResults() {
  $('deadGo').onclick = $('endGo').onclick = goOn;
  $('deadEye').onclick = () => openWatch('dead');
  $('watchX').onclick = () => (w.over || watchFrom === 'lobby' ? goOn() : show('dead'));
  for (const b of $('watch').querySelectorAll('[data-watch]')) b.onclick = () => watchNext(+b.dataset.watch);
  addEventListener('keydown', e => {
    if ($('watch').hidden || w.over || !/^Arrow(Left|Right)$/.test(e.code)) return;
    watchNext(e.code === 'ArrowLeft' ? -1 : 1);
  });
}
