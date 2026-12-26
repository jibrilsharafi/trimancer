// The trophy page, shared with the match history, and the lines that tell what you have just won.
import { BEARD_COLORS, BEARDS, HATS, PETS, ROBES } from '../core/content.js';
import { $, ic, show } from '../core/dom.js';
import { save, store } from '../core/save.js';
import { TROPHY_TEXT } from '../core/trophy-content.js';
import { trophyIcon } from '../core/trophy-icons.js';
import { award, reached, TROPHIES, won } from '../core/trophies.js';
import { prizes } from '../core/unlocks.js';
import { history } from './history.js';

const TIERS = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' };
const NEXT = 3; // how many of the closest ones to show first

const text = (kind, value) =>
  ({
    pet: () => `${PETS[value][0]} pet`,
    robe: () => `${ROBES[value][0]} robe`,
    hat: () => `${HATS[value]} hat`,
    beard: () => `${BEARDS[value][0]} beard`,
    beardColor: () => `${BEARD_COLORS[value][0]} beard color`,
  })[kind]();
/** "Owl pet, Plum robe", or nothing. */
export const prizeText = id => prizes(id).map(([kind, value]) => text(kind, value)).join(', ');

const number = n => n.toLocaleString('en-US');

function card(t) {
  const [name, how] = TROPHY_TEXT[t.id],
    done = !!won(t.id),
    n = reached(t),
    prize = prizeText(t.id);
  return `<li class="trophy ${t.tier}${done ? ' won' : ''}"><span class="medal">${trophyIcon(t.id)}</span><div><b>${name}</b><p>${how}</p>${
    prize ? `<p class="prize">${ic(done ? 'check' : 'lock')}${prize}</p>` : ''
  }${!done && t.goal > 1 ? `<div class="far"><i style="width:${(n / t.goal) * 100}%"></i></div><small>${number(n)} of ${number(t.goal)}</small>` : ''}</div></li>`;
}

const list = (title, items) => (items.length ? `<h3>${title}</h3><ul class="trophies">${items.map(card).join('')}</ul>` : '');

function trophies() {
  const got = TROPHIES.filter(t => won(t.id)),
    last = TROPHIES.at(-1),
    share = Math.floor((got.length / TROPHIES.length) * 100),
    next = TROPHIES.filter(t => !won(t.id) && t !== last && t.goal > 1 && reached(t) > 0)
      .sort((a, b) => reached(b) / b.goal - reached(a) / a.goal)
      .slice(0, NEXT);
  return (
    `<div class="complete"><b>${share}%</b><span>${got.length} of ${TROPHIES.length} trophies</span><div class="far"><i style="width:${share}%"></i></div></div>` +
    `<ul class="trophies">${card(last)}</ul>` +
    list('Almost there', next) +
    Object.entries(TIERS)
      .map(([tier, name]) => {
        const all = TROPHIES.filter(t => t.tier === tier);
        return list(`${name}, ${all.filter(t => won(t.id)).length} of ${all.length}`, all.filter(t => !next.includes(t)));
      })
      .join('')
  );
}

/** One line for each trophy just won, for the last screen of a match. */
export const trophyLines = got =>
  got
    .map(({ id, tier }) => {
      const prize = prizeText(id);
      return `<p class="opened ${tier}">${trophyIcon(id)}<span><b>${TROPHY_TEXT[id][0]}</b>${prize ? `<br>${prize}, in Mage and pet` : ''}</span></p>`;
    })
    .join('');

/** The dot on the home button, while there are trophies you have not looked at. */
export function drawTrophyButton() {
  const fresh = TROPHIES.filter(t => won(t.id)).length - (save.trophiesSeen || 0);
  $('toRuns').classList.toggle('fresh', fresh > 0);
  $('toRuns').setAttribute('aria-label', fresh > 0 ? `Trophies and matches, ${fresh} new` : 'Trophies and matches');
}

function draw(tab) {
  for (const b of $('runTabs').children) b.setAttribute('aria-pressed', b.dataset.tab === tab);
  $('runsBody').innerHTML = tab === 'trophies' ? trophies() : history();
  $('runs').scrollTop = 0;
}

export function initTrophies() {
  $('runTabs').onclick = e => {
    const b = e.target.closest('button');
    if (b) draw(b.dataset.tab);
  };
  $('toRuns').onclick = () => {
    award();
    save.trophiesSeen = TROPHIES.filter(t => won(t.id)).length;
    store();
    drawTrophyButton();
    show('runs');
    draw('trophies');
  };
  drawTrophyButton();
}
