// Guide: spell builder and reference tabs.
import * as SIM from '../sim/index.js';
import { did } from '../core/tally.js';
import { drawTrophyButton } from './trophies.js';
import { trophyIcon } from '../core/trophy-icons.js';
import { ultIcon } from '../core/ult-icons.js';
import { PETS, pieces, pureText, ULTD } from '../core/content.js';
import { $, ic, show } from '../core/dom.js';
import { save } from '../core/save.js';
import { mode } from '../core/state.js';
import { demo, practice } from './flow.js';
import { tree } from './tree.js';

let sel = 'FWEE'; // the spell, then the element that decides the ultimate

/* ---- the pieces every tab is made of ---- */
/** A number or a fact in few words. kind: dmg, heal, xp, time, or nothing for the rest. */
const pill = (text, kind = '') => `<span class="pill ${kind}">${text}</span>`;
const dmg = (n, more = '') => pill(`${n} damage${more}`, 'dmg'),
  heal = text => pill(text, 'heal'),
  xp = text => pill(text, 'xp'),
  time = text => pill(text, 'time');
const pills = list => (list.length ? `<div class="pills">${list.join('')}</div>` : '');
/** A picture, a name, one line that says what happens, and the numbers. */
const fact = (icon, name, line, list = []) =>
  `<li>${icon ? `<span class="badge">${icon}</span>` : ''}<div><b>${name}</b>${line ? `<p>${line}</p>` : ''}${pills(list)}</div></li>`;
const facts = (list, more = '') => `<ul class="facts ${more}">${list.join('')}</ul>`;
const card = (title, inside, more = '') => `<section class="card ${more}"><h3>${title}</h3>${inside}</section>`;
const lead = text => `<p class="lead">${text}</p>`;
const icons = picks => [...picks].map(ic).join('');
const pct = n => `+${+(n * 100).toFixed(1)}%`;

/* ---- spells ---- */
function book() {
  const three = sel.slice(0, 3),
    ult = SIM.recipe(sel),
    form = SIM.spell(three),
    first = [time(`Every ${form.cd} s`), pill(`${form.range} m`)];
  $('all').innerHTML = tree(sel, save.seen);
  $('pieces').innerHTML =
    facts(
      pieces(three).map((q, i) => fact(ic(q.element), `<small>${q.part}</small>${q.name}`, q.line, [dmg(q.damage), ...(i ? [] : first), ...q.tags.map(t => pill(t))])),
      'steps-of',
    ) + (SIM.pure(three) > 1 ? pills([pill(pureText(three), 'xp')]) : '');
  $('steps').innerHTML =
    `<strong>Ultimate</strong>${[...'FWE'].map(e => `<button class="${e}" data-e="${e}" aria-pressed="${sel[3] === e}">${ultIcon(SIM.recipe(three + e))}${SIM.ULT[SIM.recipe(three + e)]}</button>`).join('')}<p>${ULTD[ult]}</p>`;
  $('selN').textContent = SIM.NAMES[three];
}

const TABS = ['Spells', 'Styles', 'Upgrades', 'Ultimates', 'World'];
let tab = 0,
  level = 3; // the upgrade level that the Upgrades tab shows

const styles = () => {
  const { heat, flow, shield } = SIM.TUNE.style,
    per = what => pill(`${pct(SIM.TUNE.up.style)} ${what} per level`, 'xp');
  return (
    lead('Every element you pick is also a style. Pick it again and the style grows.') +
    card(
      `${ic('F')}Rampage<small>Hit streaks</small>`,
      facts([
        fact(ic('F'), 'Direct hits build heat', '', [pill(`${pct(heat)} damage per stack`, 'dmg'), pill('+3% casting speed per stack'), pill('2 stacks per fire'), time('Lasts 4 s')]),
        fact(icons('FF'), 'A kill heals you and reloads your spell', '', [heal('+70 health')]),
        fact(icons('FFF'), 'Your victims explode', '', [dmg(40)]),
        fact(ic('rate'), 'Fury upgrade', '', [per('heat')]),
      ]),
      'F',
    ) +
    card(
      `${ic('W')}Flow<small>Hit and run</small>`,
      facts([
        fact(ic('W'), 'Your own water heals you', 'Stand where your spells left water. You also walk faster.', [
          heal(`+${flow} health per s, per water`),
          pill('+3.5% speed per water'),
          pill('+18% speed in your water'),
        ]),
        fact(icons('WW'), 'Slowed and frozen enemies take more', '', [pill('+20% damage', 'dmg')]),
        fact(icons('WWW'), 'Near death you turn to mist', 'Nobody sees you, and you walk faster.', [pill('Under 35% health'), time('For 1.8 s'), time('Every 14 s')]),
        fact(ic('rate'), 'Current upgrade', '', [per('healing and speed')]),
      ]),
      'W',
    ) +
    card(
      `${ic('E')}Bulwark<small>Shielded</small>`,
      facts([
        fact(ic('E'), 'A shield over your health', 'It is the gold part of your bar.', [
          pill(`${shield} shield per earth`, 'xp'),
          pill('+4 per hit, per earth'),
          pill('+8 per s, per earth'),
          time('After 3 s without a hit'),
        ]),
        fact(icons('EE'), 'Hard to move', '', [pill('Half the knockback'), pill('Weaker slows')]),
        fact(icons('EEE'), 'The ground erupts when the shield breaks', '', [dmg(45), time('Every 8 s')]),
        fact(ic('rate'), 'Plating upgrade', '', [per('shield')]),
      ]),
      'E',
    ) +
    card(
      'Three of the same',
      `<p>No reactions of its own, so all its damage is higher.</p><div class="trip">${[...'FWE'].map(e => `<div class="${e}"><span>${icons(e.repeat(3))}</span><b>${pct(SIM.pure(e.repeat(3)) - 1)}</b>damage</div>`).join('')}</div>`,
    ) +
    card(
      'Reactions',
      facts([
        fact(`${ic('W')}<i>on</i>${ic('F')}`, 'Steam', 'Water on a burning enemy.', [dmg(22), pill('Area')]),
        fact(`${ic('E')}<i>on</i>${ic('W')}`, 'Shatter', 'Earth on a frozen enemy.', [dmg(45)]),
        fact(`${ic('E')}<i>on</i>${ic('F')}`, 'Magma', 'Earth on a burning enemy.', [dmg(20), pill('Area'), pill('Leaves lava')]),
      ]) + pills([pill('+60% if you own both elements', 'xp')]),
    )
  );
};

const upgrades = () => {
  const up = SIM.TUNE.up,
    s = (e, u) => SIM.spell(e, { [u]: level }),
    each = (u, value) => [...'FWE'].map(e => `<span class="pill ${e}">${ic(e)}${value(s(e, u), e)}</span>`),
    gain = u => (level ? `<em>${pct(up[u] * level)}</em>` : '');
  return (
    lead('You choose one of three, and every fourth choice is a new element. Tap a level to see its numbers.') +
    `<div class="segments" id="levels" role="group" aria-label="Upgrade level">${[0, 1, 2, 3, 4, 5].map(l => `<button data-l="${l}" aria-pressed="${l === level}">${l ? `Lv ${l}` : 'None'}</button>`).join('')}</div>` +
    facts(
      [
        fact(ic('dmg'), `Damage${gain('dmg')}`, 'Of the direct hit.', each('dmg', (q, e) => Math.round(q.dmg * SIM.hitDamage(e)))),
        fact(ic('rate'), `Cooldown${gain('rate')}`, 'Cast more often, and slow down less when you do.', each('rate', q => `${q.cd.toFixed(2)} s`)),
        fact(ic('range'), `Range${gain('range')}`, 'Spells fly farther and faster, and you see more ground.', each('range', q => `${q.range.toFixed(1)} m`)),
        fact(ic('size'), `Area${gain('size')}`, 'Bigger effects, and pools last longer.', [pill(`${Math.round(s('F', 'size').size * 100)}% size`), time(`${100 + level * 10}% time`)]),
        fact(ic('move'), `Speed${gain('move')}`, '', [pill(`${(4.7 * (1 + level * up.move)).toFixed(1)} m/s`)]),
        fact(ic('hp'), 'Health', 'Each level also heals 30 at once.', [heal(`+${level * 22} max health`)]),
        fact(icons('FWE'), `Style${gain('style')}`, 'Fury for fire, Current for water, Plating for earth.', [
          pill(`${ic('F')}${pct(SIM.TUNE.style.heat * (1 + level * up.style))} per stack`, 'F'),
          pill(`${ic('W')}${+(SIM.TUNE.style.flow * (1 + level * up.style)).toFixed(1)} health per s`, 'W'),
          pill(`${ic('E')}${Math.round(SIM.TUNE.style.shield * (1 + level * up.style))} shield`, 'E'),
        ]),
      ],
      'cards',
    )
  );
};

const ultimates = () =>
  lead('Your fourth element. Only the mix counts, not the order. The dot is you: in the middle it goes all around, at the bottom it goes ahead.') +
  pills([time(`Every ${SIM.TUNE.ultCooldown} s`)]) +
  `<div class="ults">${Object.keys(SIM.ULT)
    .map(
      k =>
        `<button data-u="${k}"><span>${ultIcon(k)}<i></i>${icons(k)}</span><b>${SIM.ULT[k]}</b><small>${ULTD[k]}</small><span class="go">${ic('start')}Try</span></button>`,
    )
    .join('')}</div>`;

const world = () => {
  const { elf, wisp, golem } = SIM.PET;
  return (
    card(
      'Level up',
      facts([
        fact(trophyIcon('gems'), 'Crystal', '', [xp('1 XP')]),
        fact(trophyIcon('kills5'), 'Kill', '', [xp('12 XP'), xp('+7 per level of the victim'), pill('+20% per level above you')]),
        fact(trophyIcon('shrines'), 'Shrine', 'Stand on it alone for 3 s.', [xp('20 XP'), heal('+60 health'), time('Back after 35 s')]),
        fact(icons('FWE'), 'New element', '', [pill('Level 5'), pill('Level 9'), pill('Level 13')]),
      ]) +
        `<div class="need"><b>XP for the next level</b>${[1, 2, 3, 5, 8, 12].map(l => `<span><small>Lv ${l}</small>${SIM.need(l)}</span>`).join('')}</div>`,
    ) +
    card(
      'Health',
      `<p>It never comes back by itself.</p>` +
        facts([
          fact(ic('mage'), 'You start with', '', [heal('300 health'), pill('+5 per level')]),
          fact(ic('hp'), 'Heart', '', [heal(`+${SIM.TUNE.heal} health`)]),
          fact(trophyIcon('kills5'), 'Kill', '', [heal('+25 health')]),
          fact(ic('plus'), 'Level up', '', [heal('+15 health')]),
        ]),
    ) +
    card(
      'Pets',
      facts([
        fact(ic('eye'), PETS.owl[0], 'Points to the nearest enemy.', [pill('Any range'), pill('In bushes, 4 m')]),
        fact(ic('bow'), PETS.elf[0], 'Shoots the nearest enemy in sight.', [dmg(elf.dmg), time(`Every ${elf.every} s`), pill(`${elf.reach} m`)]),
        fact(ic('hp'), PETS.wisp[0], 'Heals you while nobody hurts you.', [heal(`+${wisp.heal} health`), time(`Every ${wisp.every} s`), time(`After ${wisp.calm} s of calm`)]),
        fact(ic('guard'), PETS.golem[0], 'Blocks a spell that comes from the front.', [pill('1 spell'), time(`Every ${golem.every} s`)]),
      ]),
    ) +
    card(
      'Circles under your mage',
      `<p>Full is ready. A ring counts the seconds left.</p><div class="circles">${[
        ['bow', '#a5e887', 'Your pet'],
        ['F', '#ff8a3a', 'Heat'],
        ['E', '#f0c465', 'Shield'],
        ['dmg', '#f0c465', 'Eruption, 3 earth'],
        ['W', '#6fd3ff', 'Mist, 3 water'],
      ]
        .map(([icon, color, name]) => `<span><i style="background:${color}">${ic(icon)}</i>${name}</span>`)
        .join('')}</div>`,
    ) +
    card(
      'On the ground',
      facts([
        fact('', 'Lava', '', [dmg(12), time('Every 0.4 s'), pill('Burns')]),
        fact('', 'Ice', '', [pill('+35% speed'), pill('You slide')]),
        fact('', 'Bushes', 'Hide you until you cast.', [pill('Seen within 4 m')]),
        fact('', 'Orange crystals', 'Explode when hit, and hurt you too.', [dmg(65)]),
        fact('', 'Rocks and trees', 'Stop fire and water. Earth drills through.'),
        fact('', 'Walls', 'Stop every spell, but blasts reach behind them.'),
        fact('', 'Jump pads', 'Throw you far. Nothing hits you in the air.'),
      ]),
    ) +
    card('Bots', `<p>They have your body, your speed and your spells. Difficulty only makes them think better.</p>`)
  );
};

const WIKI = { 1: styles, 2: upgrades, 3: ultimates, 4: world };

function wiki() {
  $('tabs').innerHTML = TABS.map((t, i) => `<button data-t="${i}" aria-pressed="${i === tab}">${t}</button>`).join('');
  $('spells').hidden = tab !== 0;
  $('wiki').innerHTML = tab
    ? WIKI[tab]()
    : lead(`Three elements in order make a spell: shape, power, aftermath. Tap to build one.${save.seen.length ? ` In gold, the ${save.seen.length} you completed.` : ''}`);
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
    const b = e.target.closest('[data-u], [data-l]');
    if (!b) return;
    if (b.dataset.u) return practice(b.dataset.u);
    level = Number(b.dataset.l);
    $('wiki').innerHTML = upgrades();
    $('levels').children[level].focus({ preventScroll: true });
  };
  $('back').onclick = () => openBook();
  $('toBook').onclick = () => {
    did('manual');
    drawTrophyButton();
    openBook(0);
  };
  $('try').onclick = () => practice(sel);
  $('closeBook').onclick = () => show('home');
}
