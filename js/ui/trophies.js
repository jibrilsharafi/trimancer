// The trophy page, shared with the match history, and the lines that tell what you have just won.
import { BEARD_COLORS, BEARDS, HATS, PETS, ROBES } from '../core/content.js';
import { $, ic, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { number } from '../core/place.js';
import { save, store } from '../core/save.js';
import { TROPHY_TEXT } from '../core/trophy-content.js';
import { trophyIcon } from '../core/trophy-icons.js';
import { award, reached, TROPHIES, won } from '../core/trophies.js';
import { prizes } from '../core/unlocks.js';
import { history } from './history.js';

const TIERS = { bronze: t('Bronze'), silver: t('Silver'), gold: t('Gold') };
const NEXT = 3; // how many of the closest ones to show first

const text = (kind, value) =>
  ({
    pet: () => t('{name} pet', { name: PETS[value][0] }),
    robe: () => t('{name} robe', { name: ROBES[value][0] }),
    hat: () => t('{name} hat', { name: HATS[value] }),
    beard: () => t('{name} beard', { name: BEARDS[value][0] }),
    beardColor: () => t('{name} beard color', { name: BEARD_COLORS[value][0] }),
  })[kind]();
/** "Owl pet, Plum robe", or nothing. */
export const prizeText = id => prizes(id).map(([kind, value]) => text(kind, value)).join(', ');

function card(trophy) {
  const [name, how] = TROPHY_TEXT[trophy.id],
    { goal } = trophy,
    done = !!won(trophy.id),
    n = reached(trophy),
    prize = prizeText(trophy.id);
  return `<li class="trophy ${trophy.tier}${done ? ' won' : ''}"><span class="medal">${trophyIcon(trophy.id)}</span><div><b>${name}</b><p>${how}</p>${
    prize ? `<p class="prize">${ic(done ? 'check' : 'lock')}${prize}</p>` : ''
  }${!done && goal > 1 ? `<div class="far"><i style="width:${(n / goal) * 100}%"></i></div><small>${t('{n} of {all}', { n: number(n), all: number(goal) })}</small>` : ''}</div></li>`;
}

const list = (title, items) => (items.length ? `<h3>${title}</h3><ul class="trophies">${items.map(card).join('')}</ul>` : '');

function trophies() {
  const got = TROPHIES.filter(x => won(x.id)),
    last = TROPHIES.at(-1),
    share = Math.floor((got.length / TROPHIES.length) * 100),
    next = TROPHIES.filter(x => !won(x.id) && x !== last && x.goal > 1 && reached(x) > 0)
      .sort((a, b) => reached(b) / b.goal - reached(a) / a.goal)
      .slice(0, NEXT);
  return (
    `<div class="complete"><b>${share}%</b><span>${t('{n} of {all} trophies', { n: got.length, all: TROPHIES.length })}</span><div class="far"><i style="width:${share}%"></i></div></div>` +
    `<ul class="trophies">${card(last)}</ul>` +
    list(t('Almost there'), next) +
    Object.entries(TIERS)
      .map(([tier, name]) => {
        const all = TROPHIES.filter(x => x.tier === tier);
        return list(t('{tier}, {n} of {all}', { tier: name, n: all.filter(x => won(x.id)).length, all: all.length }), all.filter(x => !next.includes(x)));
      })
      .join('')
  );
}

/** One line for each trophy just won, for the last screen of a match. */
export const trophyLines = got =>
  got
    .map(({ id, tier }) => {
      const prize = prizeText(id);
      return `<p class="opened ${tier}">${trophyIcon(id)}<span><b>${TROPHY_TEXT[id][0]}</b>${prize ? `<br>${t('{prize}, in Mage and pet', { prize })}` : ''}</span></p>`;
    })
    .join('');

/** The dot on the home button, while there are trophies you have not looked at. */
export function drawTrophyButton() {
  const fresh = TROPHIES.filter(x => won(x.id)).length - (save.trophiesSeen || 0);
  $('toRuns').classList.toggle('fresh', fresh > 0);
  $('toRuns').setAttribute('aria-label', fresh > 0 ? t('Trophies and matches, {n} new', { n: fresh }) : t('Trophies and matches'));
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
    save.trophiesSeen = TROPHIES.filter(x => won(x.id)).length;
    store();
    drawTrophyButton();
    show('runs');
    draw('trophies');
  };
  drawTrophyButton();
}
