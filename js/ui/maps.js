// Map carousel and difficulty ladder, shared by the home screen, the lobby and the custom game.
import * as SIM from '../sim/index.js';
import { MAPS, MAP_NOTE, SKILL } from '../core/content.js';
import { $, ic } from '../core/dom.js';
import {
  beaten,
  customSkill,
  customUnlocked,
  mapUnlocked,
  MASTER,
  selectedMap,
  selectedSkill,
  skillLimit,
} from '../core/progress.js';
import { save, store } from '../core/save.js';
import { mode, net, seed, setSeed, setWorld, w } from '../core/state.js';
import { buildWorld } from '../render/world.js';

const ORDER = SIM.BY_SIZE;
const REST = 90; // milliseconds without scrolling before the carousel counts as still
const reels = []; // one per screen: { root, reel, cards, at, sel, held, timer }

const isGuest = () => !!(net && !net.host);
/** The map this phone is looking at: a guest follows the host. */
export const mapNow = () => (isGuest() ? (net.mp ?? ORDER[0]) : selectedMap());
const reelOf = screen => reels.find(c => c.root.closest('.screen').id === screen);
/** True while the card in the middle is a map that is still locked. */
export const onLocked = screen => {
  const c = reelOf(screen);
  return !isGuest() && !!c && !mapUnlocked(ORDER[c.at]);
};

/* ---- carousel: the browser scrolls and snaps, this only reads where it stopped ---- */
const nearest = c => {
  const middle = c.reel.scrollLeft + c.reel.clientWidth / 2;
  let best = 0,
    gap = Infinity;
  c.cards.forEach((card, i) => {
    const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - middle);
    if (d < gap) {
      gap = d;
      best = i;
    }
  });
  return best;
};

function goTo(c, i, smooth) {
  const card = c.cards[Math.max(0, Math.min(ORDER.length - 1, i))];
  c.reel.scrollTo({
    left: card.offsetLeft + card.offsetWidth / 2 - c.reel.clientWidth / 2,
    behavior: smooth ? 'smooth' : 'instant',
  });
}

function mark(c, i) {
  if (c.at === i) return;
  c.at = i;
  paint(c);
}

/** The carousel stopped: the map in the middle is the choice, unless it is locked. */
function settle(c) {
  if (c.held || !c.reel.clientWidth || isGuest()) return;
  mark(c, nearest(c));
  const map = ORDER[c.at];
  if (!mapUnlocked(map)) return drawSkills();
  c.sel = map;
  if (map !== selectedMap()) {
    save.map = map;
    store();
    if (net) net.rm.presence({ mp: map });
  }
  drawSkills();
  showBehind();
}

let behind = 0;
/** Shows the chosen map behind the menu, once the finger has really stopped. */
function showBehind() {
  clearTimeout(behind);
  behind = setTimeout(() => {
    if (mode !== 'demo' || w.map === selectedMap()) return;
    if (reels.some(c => c.held)) return showBehind();
    setWorld(SIM.create({ seed: setSeed(seed + 1), map: selectedMap() }));
    buildWorld();
  }, 160);
}

function paint(c) {
  const guest = isGuest();
  c.root.classList.toggle('fixed', guest);
  c.cards.forEach((card, i) => {
    const map = ORDER[i],
      locked = !guest && !mapUnlocked(map),
      won = beaten(map);
    card.classList.toggle('on', i === c.at);
    card.classList.toggle('locked', locked);
    card.querySelector('.state').innerHTML = guest
      ? ''
      : locked
        ? `${ic('lock')}Win on ${MAPS[ORDER[i - 1]]}`
        : SKILL.map((_, k) => `<i class="${k <= won ? 'won' : ''}"></i>`).join('');
    card.querySelector('.state').setAttribute(
      'aria-label',
      locked ? '' : won < 0 ? 'Not beaten yet' : `Beaten on ${SKILL[won]}`,
    );
  });
  [...c.dots.children].forEach((dot, i) => dot.classList.toggle('on', i === c.at));
  c.root.querySelector('[data-turn="-1"]').disabled = c.at === 0;
  c.root.querySelector('[data-turn="1"]').disabled = c.at === ORDER.length - 1;
}

function build(root) {
  root.innerHTML = `<div class="reel" tabindex="0" role="group" aria-label="Maps, swipe or use the arrow keys">${ORDER.map(
    map => `<article class="map m${map}"><h3>${MAPS[map]}</h3><p>${SIM.ARENA[map].mages} mages</p><p>${MAP_NOTE[map]}</p><p class="state"></p></article>`,
  ).join('')}</div>
  <button class="turn" data-turn="-1" aria-label="Previous map">‹</button><button class="turn" data-turn="1" aria-label="Next map">›</button>
  <div class="dots" aria-hidden="true">${'<i></i>'.repeat(ORDER.length)}</div>`;
  const reel = root.querySelector('.reel'),
    c = { root, reel, cards: [...reel.children], dots: root.querySelector('.dots'), at: 0, sel: null, held: false, timer: 0 };
  reels.push(c);
  const rest = () => {
    clearTimeout(c.timer);
    c.timer = setTimeout(() => settle(c), REST);
  };
  reel.addEventListener('scroll', () => {
    if (isGuest()) return;
    mark(c, nearest(c));
    rest();
  });
  // While a finger is down nothing is decided, even if it stops for a moment
  reel.addEventListener('touchstart', () => (c.held = true), { passive: true });
  for (const t of ['touchend', 'touchcancel'])
    reel.addEventListener(t, () => {
      c.held = false;
      rest();
    });
  reel.addEventListener('click', e => {
    const card = e.target.closest('.map');
    if (card && !isGuest()) goTo(c, c.cards.indexOf(card), true);
  });
  reel.addEventListener('keydown', e => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step || isGuest()) return;
    e.preventDefault();
    goTo(c, c.at + step, true);
  });
  root.addEventListener('click', e => {
    const b = e.target.closest('.turn');
    if (b) goTo(c, c.at + Number(b.dataset.turn), true);
  });
  // A hidden carousel forgets where it was, and a turned phone changes the size of the cards
  new ResizeObserver(() => {
    if (reel.clientWidth) goTo(c, c.at, false);
  }).observe(reel);
}

/** Puts the chosen map in the middle, unless the player is looking around. */
function follow(c) {
  const map = mapNow();
  if (c.held || c.sel === map) return;
  c.sel = map;
  c.at = ORDER.indexOf(map);
  if (c.reel.clientWidth) goTo(c, c.at, isGuest());
}

/* ---- difficulty ---- */
const usesCustom = d => d.closest('.screen').id === 'custom' || !!net?.custom;

function hint(d, custom, locked) {
  if (custom || isGuest()) return '';
  if (locked) return `Win on ${MAPS[ORDER[reelOf(d.closest('.screen').id).at - 1]]} to open this map`;
  const map = selectedMap(),
    limit = skillLimit(map);
  if (net) return 'Only solo wins open new maps and difficulties';
  if (limit < MASTER) return `Win on ${SKILL[limit]} here to open ${SKILL[limit + 1]}`;
  if (!customUnlocked()) return 'Win on Master to open custom games';
  return beaten(map) === MASTER ? `${MAPS[map]} mastered` : 'Every difficulty is open here';
}

export function drawSkills() {
  for (const d of document.querySelectorAll('.skill')) {
    const custom = usesCustom(d),
      locked = !custom && onLocked(d.closest('.screen').id),
      map = selectedMap(),
      now = custom ? customSkill() : selectedSkill(),
      limit = custom ? MASTER : locked ? -1 : skillLimit(map);
    d.hidden = isGuest();
    d.innerHTML = SKILL.map((name, k) => {
      const open = k <= limit,
        won = !custom && !locked && k <= beaten(map);
      return `<button data-k="${k}" aria-pressed="${!locked && k === now}" ${open ? '' : 'disabled'}>${open ? (won ? ic('check') : '') : ic('lock')}${name}</button>`;
    }).join('');
    const line = d.nextElementSibling;
    if (line?.classList.contains('hint')) line.textContent = hint(d, custom, locked);
  }
  const locked = onLocked('home');
  for (const b of $('first').children) b.disabled = locked;
}

export function drawMaps() {
  $('tag').textContent = `${SIM.ARENA[selectedMap()].mages} mages, one storm. You cast where you walk.`;
  for (const c of reels) {
    follow(c);
    paint(c);
  }
  drawSkills();
}

export function initMaps() {
  document.querySelectorAll('.carousel').forEach(build);
  addEventListener('click', e => {
    const b = e.target.closest('.skill button');
    if (!b || isGuest()) return;
    const row = b.parentElement,
      k = Number(b.dataset.k);
    save[usesCustom(row) ? 'customSkill' : 'skill'] = k;
    store();
    drawSkills();
    row.children[k].focus({ preventScroll: true });
  });
}
