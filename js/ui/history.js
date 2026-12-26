// The list of finished matches: one line each, and the rest when you open it.
import * as SIM from '../sim/index.js';
import { MAPS, SKILL, upIcon, upName } from '../core/content.js';
import { esc, ic } from '../core/dom.js';
import { t } from '../core/lang.js';
import { crowd, locale, number, ordinal } from '../core/place.js';
import { save } from '../core/save.js';
import { tally } from '../core/trophies.js';
import { mmss } from './widgets.js';

const DAY = 864e5;
const midnight = at => new Date(at).setHours(0, 0, 0, 0);
/** "Today", "Yesterday", "24 December", with the year when it is another one. */
export function dayName(at, now = Date.now()) {
  const days = Math.round((midnight(now) - midnight(at)) / DAY);
  if (days === 0) return t('Today');
  if (days === 1) return t('Yesterday');
  const other = new Date(at).getFullYear() !== new Date(now).getFullYear();
  return new Date(at).toLocaleDateString(locale, { day: 'numeric', month: 'long', ...(other && { year: 'numeric' }) });
}
const clock = at => new Date(at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

/** Older online matches did not keep how many were people. */
const rivals = q => (q.hu || q.sk >= 0 ? crowd(q.of, q.hu || 1) : t('{n} mages', { n: q.of }));

/** What got you: a name is never translated. */
const killer = by => (by === 'Yourself' ? t('Yourself') : by === 'Storm' ? t('Storm') : esc(by));

const tiles = list => `<div class="tiles">${list.map(([n, name]) => `<div><b>${n}</b>${name}</div>`).join('')}</div>`;

const pill = (icon, text) => `<span class="pill">${ic(icon)}${text}</span>`;

function match(q) {
  const mage = { picks: q.pk },
    ups = Object.entries(q.up || {}),
    ultimate = q.pk.length > 3 && SIM.ULT[SIM.recipe(q.pk)];
  return `<details class="match${q.pl === 1 ? ' first' : ''}"><summary><b>${q.duel ? `${q.duel[0]} : ${q.duel[1]}` : ordinal(q.pl)}</b><span class="picks">${[...q.pk].map(ic).join('')}</span><span>${t('Lv {n}', { n: q.lv })}</span><time>${clock(q.at)}</time></summary>
<div class="inside"><div class="pills">${q.duel ? pill('swords', t('Duel')) : pill('atlas', esc(q.custom || MAPS[q.mp] || ''))}${q.sk < 0 ? pill('friends', t('Online')) : pill('rise', SKILL[q.sk])}${pill('mage', q.duel && q.foe ? esc(q.foe) : rivals(q))}</div>${tiles([
    q.duel ? [q.k, t(q.k === 1 ? 'round won' : 'rounds won')] : [q.k, t(q.k === 1 ? 'kill' : 'kills')],
    [number(Math.round(q.dd)), t('damage')],
    [mmss(q.t), t(q.duel ? 'of fighting' : 'survived')],
  ])}<dl>${[
    [t('Spell'), t(SIM.NAMES[q.pk.slice(0, 3)] || 'Unfinished')],
    ultimate && [t('Ultimate'), t(ultimate)],
    q.by && [t('Lost to'), killer(q.by)],
  ]
    .filter(Boolean)
    .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`)
    .join('')}</dl>${
    ups.length ? `<div class="pills">${ups.map(([k, n]) => pill(upIcon(mage, k), `${upName(mage, k)[0]} ${n}`)).join('')}</div>` : ''
  }</div></details>`;
}

export function history() {
  const runs = save.runs;
  if (!runs.length) return `<p>${t('No matches yet. Every match you finish shows up here, saved on this device only.')}</p>`;
  const c = tally(),
    matches = runs.filter(q => !q.duel),
    best = key => Math.max(0, ...matches.map(q => q[key])),
    played = Math.max(c.matches, matches.length);
  let day = '';
  return (
    tiles([
      [number(played), t(played === 1 ? 'match' : 'matches')],
      [number(save.wins), t(save.wins === 1 ? 'win' : 'wins')],
      [`${Math.round((save.wins / (played || 1)) * 100)}%`, t('win rate')],
      [number(Math.max(c.bestKills, best('k'))), t('most kills')],
      [number(Math.round(Math.max(c.bestDamage, best('dd')))), t('most damage')],
      [Math.max(c.bestLevel, best('lv')), t('highest level')],
    ]) +
    (c.duels ? `<div class="pills">${pill('swords', t('{won} of {all} duels won', { won: c.duelWins, all: c.duels }))}</div>` : '') +
    runs
      .map(q => {
        const name = dayName(q.at),
          title = name === day ? '' : `<h3>${name}</h3>`;
        day = name;
        return title + match(q);
      })
      .join('')
  );
}
