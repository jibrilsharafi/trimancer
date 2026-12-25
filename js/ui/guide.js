// Guide: spell builder and reference tabs.
import * as SIM from '../sim/index.js';
import { SIGHT } from '../render/sight.js';
import { ultIcon } from '../core/ult-icons.js';
import { EL, PETS, pureText, ULTD, describe } from '../core/content.js';
import { $, ic, show } from '../core/dom.js';
import { save } from '../core/save.js';
import { mode } from '../core/state.js';
import { demo, practice } from './flow.js';
import { tree } from './tree.js';

let sel = 'FWEE'; // the spell, then the element that decides the ultimate

function book() {
  const three = sel.slice(0, 3),
    ult = SIM.recipe(sel);
  $('all').innerHTML = tree(sel, save.seen);
  $('steps').innerHTML =
    `<strong>+ Ultimate</strong>${[...'FWE'].map(e => `<button class="${e}" data-e="${e}" aria-pressed="${sel[3] === e}">${ultIcon(SIM.recipe(three + e))}${SIM.ULT[SIM.recipe(three + e)]}</button>`).join('')}`;
  $('selN').textContent = SIM.NAMES[three];
  $('selD').textContent = `${describe(three)}\n4. Ultimate, ${SIM.ULT[ult]}: ${ULTD[ult]}.`;
}

const TABS = ['Spells', 'Styles', 'Upgrades', 'Ultimates', 'World'];
let tab = 0;
const D = x => Math.round(x * SIM.TUNE.power);
const dl = a => `<dl>${a.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;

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
    `<h3>Three of the same</h3><p>A spell made of one element has no reactions of its own, so all its damage is higher.</p>` +
    dl([...'FWE'].map(e => [EL[e], pureText(e.repeat(3)).split(': ')[1]])) +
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
    `<p>The dot in each picture is you. In the middle, the ultimate goes all around you. At the bottom, it goes where you look.</p><div class="ults">${Object.keys(SIM.ULT)
      .map(
        k =>
          `<button data-u="${k}"><span>${ultIcon(k)}<i></i>${[...k].map(ic).join('')}</span><b>${SIM.ULT[k]}</b><small>${ULTD[k]}</small></button>`,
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
      ['On its own', 'Never comes back, unless you have a wisp'],
    ]) +
    `<h3>Pets</h3>` +
    dl(Object.values(PETS)) +
    `<p>The circles under your mage are timers for your pet, fury, shield and rescues. A full one is ready or active, a ring with a number tells the seconds left.</p>` +
    `<h3>On the ground</h3>` +
    dl([
      ['Lava', '12 damage every 0.4 s, and you burn'],
      ['Ice', '35% faster, but you slide'],
      ['Bushes', 'Hide you until someone is within 4 m or you cast'],
      ['Orange crystals', 'Explode when hit, for anyone nearby, you too'],
      ['Rocks and trees', 'Stop fire and water. Earth drills through. Breaking them gives no XP'],
      ['Walls', 'Stop every flying spell, but blasts reach behind them'],
      ['Jump pads', 'Throw you far; nothing can hit you in the air'],
    ]) +
    `<h3>Sight</h3><p>Everyone sees the same circle of ground, ${SIGHT} m wide on each side, on a phone held either way, a tablet or a computer. Outside it the ground is darker, and mages and spells do not show. Every Range upgrade makes it 5% wider.</p>` +
    `<h3>Rivals</h3><p>Bots have your exact body: same health, speed, turning and spells. Difficulty only changes how well they think: how fast they react, how far ahead they aim, what they dodge and when they run.</p>`,
};

function wiki() {
  $('tabs').innerHTML = TABS.map((t, i) => `<button data-t="${i}" aria-pressed="${i === tab}">${t}</button>`).join('');
  $('spells').hidden = tab !== 0;
  $('wiki').innerHTML = tab
    ? WIKI[tab]()
    : `<p>Three elements in order make a spell, a fourth adds the ultimate. Tap to choose, then try it.${save.seen.length ? ` In gold, the ${save.seen.length} you completed.` : ''}</p>`;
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
    if (!b) return;
    sel = sel.slice(0, 3) + b.dataset.e;
    book();
  };
  // A node replaces the first elements and keeps the rest
  const choose = e => {
    const k = e.target.closest('[data-k]')?.dataset.k;
    if (!k) return;
    sel = k + sel.slice(k.length);
    book();
    $('all').querySelector(`[data-k="${k}"]`).focus({ preventScroll: true });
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
  $('try').onclick = () => practice(sel);
  $('closeBook').onclick = () => show('home');
}
