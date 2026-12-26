// Upgrade and element choices during a match.
import * as SIM from '../sim/index.js';
import { PERK, pureText, ROM, STEP, STY, ULTD, upIcon, upName } from '../core/content.js';
import { $, ic } from '../core/dom.js';
import { t } from '../core/lang.js';
import { save, store } from '../core/save.js';
import { me, pickAsk, setPickAsk } from '../core/state.js';
import { ultIcon } from '../core/ult-icons.js';
import { change } from './hud.js';
import { hideTip, setTipT, toast } from './widgets.js';

let openedPick = 0;

// The match never stops. Tap a chip to take it, hold it to read what it does.
let shown = '';

let hold = null;

export function choose(i) {
  const p = me();
  if (!p || !p.offer || !p.offer[i] || pickAsk !== null || performance.now() - openedPick < 250) return;
  setPickAsk(i);
  hideTip();
  if (SIM.ptype(p) === 'el') {
    const s = p.picks + p.offer[i];
    if (s.length === 3) {
      if (!save.seen.includes(s)) {
        save.seen.push(s);
        store();
      }
      toast(t('{name}!', { name: t(SIM.NAMES[s]) }));
    }
    if (s.length === 4) toast(t('Ultimate: {name}!', { name: t(SIM.ULT[SIM.recipe(s)]) }));
  }
  $('pick').hidden = true;
  shown = '';
}

function explain(i) {
  const p = me(),
    o = p && p.offer && p.offer[i];
  if (!o) return;
  const el = SIM.ptype(p) === 'el',
    n = p.picks.length,
    u = el && n === 3 && SIM.recipe(p.picks + o),
    l = p.up[o] || 0;
  const pure = el && n === 2 && SIM.pure(p.picks + o) > 1;
  $('tip').innerHTML = el
    ? `<b>${u ? t(SIM.ULT[u]) : STEP[n][o]}</b><br>${u ? ULTD[u] : STEP[n]['d' + o]}.<br>${STY[o]} ${ROM[SIM.cnt(p, o)]}: ${PERK[o][SIM.cnt(p, o)]}.${pure ? `<br>${pureText(p.picks + o)}.` : ''}${n === 2 ? `<br>${t('Completes {name}.', { name: t(SIM.NAMES[p.picks + o]) })}` : ''}`
    : `<b>${t('{name}, level {n} of {max}', { name: upName(p, o)[0], n: l, max: SIM.MAXUP })}</b><br>${upName(p, o)[1]}.<br>${change(p, o, l, l + 1)}`;
  // Under the cards when they are at the top, over them when they are beside the thumb
  const box = $('pick').firstElementChild.getBoundingClientRect(),
    low = box.top > innerHeight * 0.25;
  $('tip').style.top = low ? 'auto' : box.bottom + 8 + 'px';
  $('tip').style.bottom = low ? innerHeight - box.top + 8 + 'px' : 'auto';
  $('tip').hidden = false;
  setTipT(6);
}

export function askPick() {
  const p = me(),
    el = SIM.ptype(p) === 'el',
    n = p.picks.length,
    due = p.lvl - 1 - p.n,
    key = [p.n, due].join();
  if (key === shown) return;
  if (+shown.split(',')[0] !== p.n || !shown) openedPick = performance.now();
  shown = key;
  $('pickT').textContent =
    (el ? t(n === 3 ? 'Choose your ultimate' : 'New element') : t('Upgrade')) + (due > 1 ? ` ×${due}` : '');
  $('next').innerHTML = p.offer
    .map((o, i) =>
      el
        ? `<button class="${o}" data-i="${i}">${n === 3 ? ultIcon(SIM.recipe(p.picks + o)) : ic(o)}<b>${n === 3 ? t(SIM.ULT[SIM.recipe(p.picks + o)]) : STEP[n][o]}</b><span>${n === 2 && SIM.pure(p.picks + o) > 1 ? pureText(p.picks + o) : `${STY[o]} ${ROM[SIM.cnt(p, o)]}`}</span></button>`
        : `<button class="up" data-i="${i}">${ic(upIcon(p, o))}<b>${upName(p, o)[0]}</b><span>${change(p, o, p.up[o] || 0, (p.up[o] || 0) + 1)}</span></button>`,
    )
    .join('');
  $('pick').hidden = false;
}

export function initPicks() {
  $('next').addEventListener('pointerdown', e => {
    const b = e.target.closest('button');
    if (!b) return;
    e.preventDefault();
    const i = +b.dataset.i;
    hold = {
      id: e.pointerId,
      i,
      long: false,
      t: setTimeout(() => {
        if (hold) {
          hold.long = true;
          explain(i);
        }
      }, 350),
    };
  });
  addEventListener('pointerup', e => {
    if (!hold || e.pointerId !== hold.id) return;
    clearTimeout(hold.t);
    if (hold.long) hideTip();
    else choose(hold.i);
    hold = null;
  });
  addEventListener('pointercancel', e => {
    if (hold && e.pointerId === hold.id) {
      clearTimeout(hold.t);
      hideTip();
      hold = null;
    }
  });
  $('next').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b && e.detail === 0) choose(+b.dataset.i);
  }); // keyboard and screen readers
}

// Imported values are read-only, so other modules write through these
export const setShown = v => (shown = v);
