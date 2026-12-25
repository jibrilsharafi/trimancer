// Guide: spell builder, reference tabs and past runs.
import * as SIM from '../sim/index.js';
import { EL, MAPS, SKILL, STEP, ULTD, describe } from '../core/content.js';
import { $, ic, show } from '../core/dom.js';
import { save } from '../core/save.js';
import { mode } from '../core/state.js';
import { demo, practice } from './flow.js';
import { tree } from './tree.js';
import { mmss } from './widgets.js';

let sel = 'FWEE'; // the spell, then the element that decides the ultimate

function book() {
  $('steps').innerHTML = STEP.map(
    (s, i) =>
      `<div><strong>${i + 1}. ${s.t}</strong>${[...'FWE'].map(e => `<button class="${e}" data-i="${i}" data-e="${e}" aria-pressed="${sel[i] === e}">${ic(e)}${s[e]}</button>`).join('')}</div>`,
  ).join('');
  const three = sel.slice(0, 3);
  $('steps').innerHTML +=
    `<div><strong>4. Ultimate</strong>${[...'FWE'].map(e => `<button class="${e}" data-i="3" data-e="${e}" aria-pressed="${sel[3] === e}">${ic(e)}${SIM.ULT[SIM.recipe(three + e)]}</button>`).join('')}</div>`;
  const ult = SIM.recipe(sel);
  $('selN').textContent = SIM.NAMES[three];
  $('selD').textContent = `${describe(three)}\n4. Ultimate, ${SIM.ULT[ult]}: ${ULTD[ult]}.`;
  $('count').innerHTML =
    `<h2>Spell tree</h2><p>Tap a spell to choose it. ★ marks the ${save.seen.length} of 27 you completed in matches.</p>`;
  $('all').innerHTML = tree(three, save.seen);
}

const TABS = ['Spells', 'Styles', 'Upgrades', 'Ultimates', 'World', 'My runs'];
let tab = 0;
const D = x => Math.round(x * SIM.TUNE.power);
const dl = a => `<dl>${a.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const WIKI = {
  1: () =>
    `<p>Every element you pick is also a style. Picking it again makes the style stronger. Your main style is the element you picked most.</p>` +
    [
      [
        'F',
        'Rampage: hit streaks',
        [
          ['Heat', 'Each direct hit adds 1 stack, up to 2 per fire you own. Fades 4 s after your last hit.'],
          ['Per stack', `+${+(SIM.TUNE.style.heat * 100).toFixed(1)}% damage, 3% faster casting`],
          ['2 fire', 'A kill heals 70 and reloads your spell'],
          ['3 fire', 'Your victims explode'],
          ['Fury upgrade', 'Each level makes every stack 28% stronger'],
        ],
      ],
      [
        'W',
        'Flow: hit and run',
        [
          ['Walking', '+3.5% speed per water you own'],
          [
            'Your own water',
            `Standing in water your spells leave heals ${SIM.TUNE.style.flow} HP per second per water you own, and you walk 18% faster`,
          ],
          ['2 water', '+20% damage to slowed or frozen enemies'],
          ['3 water', 'Under 35% health you turn to mist for 1.8 s: hidden and faster. Once every 14 s'],
          [
            'Current upgrade',
            'Each level makes the healing and the walking bonus 28% stronger. It only heals inside water you made',
          ],
        ],
      ],
      [
        'E',
        'Bulwark: shielded',
        [
          [
            'Shield',
            `${SIM.TUNE.style.shield} points per earth you own. Refills 8 per second per earth, once you go 3 s without being hit`,
          ],
          ['Per hit you land', '+4 shield per earth'],
          ['2 earth', 'Knockback halved, slows much weaker'],
          ['3 earth', 'When the shield breaks, the ground erupts'],
          ['Plating upgrade', 'Each level makes the shield 28% thicker'],
        ],
      ],
    ]
      .map(([e, t, l]) => `<h3>${ic(e)}${t}</h3>${dl(l)}`)
      .join('') +
    `<h3>Reactions</h3><p>They need a status already on the enemy. If you own both elements they hit 60% harder.</p>` +
    dl([
      ['Steam', 'Water on a burning enemy. 22 area damage'],
      ['Shatter', 'Earth on a frozen enemy. 45 damage'],
      ['Magma', 'Earth on a burning enemy. 20 area damage and a pool of lava'],
    ]),
  2: () => {
    const row = (n, f) => `<tr><td>${n}</td>${[0, 1, 3, 5].map(l => `<td>${f(l)}</td>`).join('')}</tr>`,
      s = (e, u, l) => SIM.spell(e, { [u]: l });
    return (
      `<p>Each upgrade has 5 levels. You are offered three at a time, more often the ones that suit your style. Every fourth choice is a new element.</p><div class="scroll"><table><tr><th>Level</th>${[0, 1, 3, 5].map(l => `<th>${l}</th>`).join('')}</tr>${[...'FWE'].map(e => row(`${EL[e]} damage`, l => Math.round(s(e, 'dmg', l).dmg * SIM.hitDamage(e)))).join('')}${[...'FWE'].map(e => row(`${EL[e]} cooldown, s`, l => s(e, 'rate', l).cd.toFixed(2))).join('')}${[...'FWE'].map(e => row(`${EL[e]} range, m`, l => s(e, 'range', l).range.toFixed(1))).join('')}${row('Area', l => Math.round(s('F', 'size', l).size * 100) + '%')}${row('Walking, m/s', l => (4.7 * (1 + l * SIM.TUNE.up.move)).toFixed(1))}${row('Extra health', l => '+' + l * 22)}${row('Style strength', l => Math.round(100 * (1 + l * SIM.TUNE.up.style)) + '%')}</table></div>` +
      dl([
        ['Range', 'Also makes spells fly 8% faster and shows 5% more map per level'],
        ['Area', 'Also makes pools and whirlpools last 10% longer per level'],
        ['Health', 'Also heals 30 at once'],
        ['Style', 'Called Fury for fire, Current for water, Plating for earth. See Styles'],
      ])
    );
  },
  3: () =>
    `<p>The fourth element gives a second button with a ${SIM.TUNE.ultCooldown} s cooldown. Only the mix counts, not the order. Tap one to try it.</p>` +
    `<div class="ults">${Object.keys(SIM.ULT)
      .map(
        k =>
          `<button data-u="${k}"><span>${[...k].map(ic).join('')}</span><b>${SIM.ULT[k]}</b><small>${ULTD[k]}</small></button>`,
      )
      .join('')}</div>`,
  4: () =>
    `<h3>Levels</h3>` +
    dl([
      ['Crystal', '1 XP'],
      ['Kill', '12 XP + 7 per level of the victim, and 20% more for each level they were above you'],
      ['Shrine', 'Stand on it alone for 3 s: 20 XP and 60 health. Returns after 35 s'],
      ['Next level', [1, 2, 3, 5, 8, 12].map(l => `${SIM.need(l)} XP at level ${l}`).join(', ')],
      ['Elements', 'New ones at levels 5, 9 and 13'],
    ]) +
    `<h3>Health</h3>` +
    dl([
      ['Start', '300, +5 per level'],
      ['Heart', `Heals ${SIM.TUNE.heal}`],
      ['Kill', 'Heals 25'],
      ['Level up', 'Heals 15'],
      ['On its own', 'Never comes back'],
    ]) +
    `<h3>On the ground</h3>` +
    dl([
      ['Lava', '12 damage every 0.4 s, and you burn'],
      ['Ice', '35% faster, but you slide'],
      ['Bushes', 'Hide you until someone is within 4 m or you cast'],
      ['Orange crystals', 'Explode when hit, for anyone nearby, you too'],
      ['Rocks and trees', 'Stop fire and water. Earth drills through'],
      ['Walls', 'Stop every flying spell, but blasts reach behind them'],
      ['Jump pads', 'Throw you far; nothing can hit you in the air'],
    ]) +
    `<h3>Rivals</h3><p>Bots have your exact body: same health, speed, turning and spells. Difficulty only changes how well they think: how fast they react, how far ahead they aim, what they dodge and when they run.</p>`,
  5: () => {
    const R = save.runs;
    if (!R.length) return '<p>No matches yet. Every match you finish shows up here, saved on this phone only.</p>';
    const av = f => R.reduce((a, q) => a + f(q), 0) / R.length;
    return (
      `<div class="st">${[
        [R.length, 'matches'],
        [save.wins, 'wins'],
        [Math.min(...R.map(q => q.pl)), 'best place'],
        [Math.max(...R.map(q => q.k)), 'most kills'],
      ]
        .map(([a, b]) => `<div><b>${a}</b>${b}</div>`)
        .join('')}</div><h3>By first element</h3>` +
      dl(
        [...'FWE'].map(e => {
          const l = R.filter(q => q.pk[0] === e);
          return [
            `<span style="display:flex;gap:6px;align-items:center">${ic(e)}${EL[e]}</span>`,
            l.length
              ? `${l.length} played, average place ${Math.round(l.reduce((a, q) => a + q.pl, 0) / l.length)}, ${(l.reduce((a, q) => a + q.k, 0) / l.length).toFixed(1)} kills`
              : 'Not played yet',
          ];
        }),
      ) +
      `<h3>Last matches</h3>` +
      R.slice(0, 30)
        .map(
          q =>
            `<div class="run"><b>${q.pl}/${q.of}</b><span>${[...q.pk].map(ic).join('')} ${SIM.NAMES[q.pk.slice(0, 3)] || 'Unfinished spell'}, level ${q.lv}</span><span>${q.k} ${q.k === 1 ? 'kill' : 'kills'}, ${q.dd} damage, ${mmss(q.t)}. ${MAPS[q.mp] || ''}, ${q.sk < 0 ? 'with friends' : SKILL[q.sk]}${q.by ? `. Lost to ${esc(q.by)}` : ''}</span></div>`,
        )
        .join('')
    );
  },
};

function wiki() {
  $('tabs').innerHTML = TABS.map((t, i) => `<button data-t="${i}" aria-pressed="${i === tab}">${t}</button>`).join('');
  $('spells').hidden = tab !== 0;
  $('wiki').innerHTML = tab
    ? WIKI[tab]()
    : `<p>Three choices in order make the spell, 27 in all. The fourth adds one of 15 ultimates.</p>`;
  const b = $('tabs').children[tab];
  $('tabs').scrollLeft = b.offsetLeft - 60;
}

export const openBook = (t = tab) => {
  if (mode !== 'demo') demo();
  tab = t;
  book();
  show('book');
  wiki();
  $('book').scrollTop = 0;
};

export function initGuide() {
  $('tabs').onclick = e => {
    const b = e.target.closest('button');
    if (b) {
      tab = +b.dataset.t;
      wiki();
      $('book').scrollTop = 0;
    }
  };
  $('steps').onclick = e => {
    const b = e.target.closest('button');
    if (b) {
      const i = +b.dataset.i;
      sel = sel.slice(0, i) + b.dataset.e + sel.slice(i + 1);
      book();
    }
  };
  // A node replaces the first elements and keeps the rest; a whole spell goes back up to its description
  const choose = e => {
    const k = e.target.closest('[data-k]')?.dataset.k;
    if (!k) return;
    sel = k + sel.slice(k.length);
    book();
    if (k.length === 3) $('book').scrollTo({ top: 0, behavior: 'smooth' });
    else $('all').querySelector(`[data-k="${k}"]`).focus({ preventScroll: true });
  };
  $('all').onclick = choose;
  $('all').onkeydown = e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    choose(e);
  };
  $('wiki').onclick = e => {
    const b = e.target.closest('[data-u]');
    if (b) practice(b.dataset.u);
  };
  $('back').onclick = () => openBook();
  $('toBook').onclick = () => openBook(0);
  $('toRuns').onclick = () => openBook(5);
  $('try').onclick = () => practice(sel);
  $('closeBook').onclick = () => show('home');
}
