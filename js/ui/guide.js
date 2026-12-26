// Guide: spell builder and reference tabs.
import * as SIM from '../sim/index.js';
import { did } from '../core/tally.js';
import { drawTrophyButton } from './trophies.js';
import { trophyIcon } from '../core/trophy-icons.js';
import { ultIcon } from '../core/ult-icons.js';
import { PETS, pieces, pureText, ULTD } from '../core/content.js';
import { $, ic, show } from '../core/dom.js';
import { decimals, t } from '../core/lang.js';
import { save } from '../core/save.js';
import { mode } from '../core/state.js';
import { demo, practice } from './flow.js';
import { tree } from './tree.js';

let sel = 'FWEE'; // the spell, then the element that decides the ultimate

/* ---- the pieces every tab is made of ---- */
/** A number or a fact in few words. kind: dmg, heal, xp, time, or nothing for the rest. */
const pill = (text, kind = '') => `<span class="pill ${kind}">${decimals(text)}</span>`;
const dmg = (n, more = '') => pill(t('{n} damage', { n }) + more, 'dmg'),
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
const pct = n => decimals(`+${+(n * 100).toFixed(1)}%`);

/* ---- spells ---- */
function book() {
  const three = sel.slice(0, 3),
    ult = SIM.recipe(sel),
    form = SIM.spell(three),
    first = [time(t('Every {n} s', { n: form.cd })), pill(`${form.range} m`)];
  $('all').innerHTML = tree(sel, save.seen);
  $('pieces').innerHTML =
    facts(
      pieces(three).map((q, i) => fact(ic(q.element), `<small>${q.part}</small>${q.name}`, q.line, [dmg(q.damage), ...(i ? [] : first), ...q.tags.map(tag => pill(tag))])),
      'steps-of',
    ) + (SIM.pure(three) > 1 ? pills([pill(pureText(three), 'xp')]) : '');
  $('steps').innerHTML =
    `<strong>${t('Ultimate')}</strong>${[...'FWE'].map(e => `<button class="${e}" data-e="${e}" aria-pressed="${sel[3] === e}">${ultIcon(SIM.recipe(three + e))}${t(SIM.ULT[SIM.recipe(three + e)])}</button>`).join('')}<p>${ULTD[ult]}</p>`;
  $('selN').textContent = t(SIM.NAMES[three]);
}

const TABS = [t('Spells'), t('Styles'), t('Upgrades'), t('Ultimates'), t('World')];
let tab = 0,
  level = 3; // the upgrade level that the Upgrades tab shows

const styles = () => {
  const { heat, flow, shield } = SIM.TUNE.style,
    n = pct(SIM.TUNE.up.style);
  return (
    lead(t('Every element you pick is also a style. Pick it again and the style grows.')) +
    card(
      `${ic('F')}${t('Rampage')}<small>${t('Hit streaks')}</small>`,
      facts([
        fact(ic('F'), t('Direct hits build heat'), '', [pill(t('{n} damage per stack', { n: pct(heat) }), 'dmg'), pill(t('+3% casting speed per stack')), pill(t('2 stacks per fire')), time(t('Lasts {n} s', { n: 4 }))]),
        fact(icons('FF'), t('A kill heals you and reloads your spell'), '', [heal(t('+{n} health', { n: 70 }))]),
        fact(icons('FFF'), t('Your victims explode'), '', [dmg(40)]),
        fact(ic('rate'), t('Fury upgrade'), '', [xp(t('{n} heat per level', { n }))]),
      ]),
      'F',
    ) +
    card(
      `${ic('W')}${t('Flow')}<small>${t('Hit and run')}</small>`,
      facts([
        fact(ic('W'), t('Your own water heals you'), t('Stand where your spells left water. You also walk faster.'), [
          heal(t('+{n} health per s, per water', { n: flow })),
          pill(t('+3.5% speed per water')),
          pill(t('+18% speed in your water')),
        ]),
        fact(icons('WW'), t('Slowed and frozen enemies take more'), '', [pill(t('+20% damage'), 'dmg')]),
        fact(icons('WWW'), t('Near death you turn to mist'), t('Nobody sees you, and you walk faster.'), [pill(t('Under 35% health')), time(t('For 1.8 s')), time(t('Every {n} s', { n: 14 }))]),
        fact(ic('rate'), t('Current upgrade'), '', [xp(t('{n} healing and speed per level', { n }))]),
      ]),
      'W',
    ) +
    card(
      `${ic('E')}${t('Bulwark')}<small>${t('Shielded')}</small>`,
      facts([
        fact(ic('E'), t('A shield over your health'), t('It is the gold part of your bar.'), [
          pill(t('{n} shield per earth', { n: shield }), 'xp'),
          pill(t('+4 per hit, per earth')),
          pill(t('+8 per s, per earth')),
          time(t('After 3 s without a hit')),
        ]),
        fact(icons('EE'), t('Hard to move'), '', [pill(t('Half the knockback')), pill(t('Weaker slows'))]),
        fact(icons('EEE'), t('The ground erupts when the shield breaks'), '', [dmg(45), time(t('Every {n} s', { n: 8 }))]),
        fact(ic('rate'), t('Plating upgrade'), '', [xp(t('{n} shield per level', { n }))]),
      ]),
      'E',
    ) +
    card(
      t('Three of the same'),
      `<p>${t('No reactions of its own, so all its damage is higher.')}</p><div class="trip">${[...'FWE'].map(e => `<div class="${e}"><span>${icons(e.repeat(3))}</span><b>${pct(SIM.pure(e.repeat(3)) - 1)}</b>${t('damage')}</div>`).join('')}</div>`,
    ) +
    card(
      t('Reactions'),
      facts([
        fact(`${ic('W')}<i>${t('on')}</i>${ic('F')}`, t('Steam'), t('Water on a burning enemy.'), [dmg(22), pill(t('Area'))]),
        fact(`${ic('E')}<i>${t('on')}</i>${ic('W')}`, t('Shatter'), t('Earth on a frozen enemy.'), [dmg(45)]),
        fact(`${ic('E')}<i>${t('on')}</i>${ic('F')}`, t('Magma'), t('Earth on a burning enemy.'), [dmg(20), pill(t('Area')), pill(t('Leaves lava'))]),
      ]) + pills([pill(t('+60% if you own both elements'), 'xp')]),
    )
  );
};

const upgrades = () => {
  const up = SIM.TUNE.up,
    s = (e, u) => SIM.spell(e, { [u]: level }),
    each = (u, value) => [...'FWE'].map(e => `<span class="pill ${e}">${ic(e)}${decimals(value(s(e, u), e))}</span>`),
    gain = u => (level ? `<em>${pct(up[u] * level)}</em>` : '');
  return (
    lead(t('You choose one of three, and every fourth choice is a new element. Tap a level to see its numbers.')) +
    `<div class="segments" id="levels" role="group" aria-label="${t('Upgrade level')}">${[0, 1, 2, 3, 4, 5].map(l => `<button data-l="${l}" aria-pressed="${l === level}">${l ? t('Lv {n}', { n: l }) : t('None')}</button>`).join('')}</div>` +
    facts(
      [
        fact(ic('dmg'), `${t('Damage')}${gain('dmg')}`, t('Of the direct hit.'), each('dmg', (q, e) => Math.round(q.dmg * SIM.hitDamage(e)))),
        fact(ic('rate'), `${t('Cooldown')}${gain('rate')}`, t('Cast more often, and slow down less when you do.'), each('rate', q => `${q.cd.toFixed(2)} s`)),
        fact(ic('range'), `${t('Range')}${gain('range')}`, t('Spells fly farther and faster, and you see more ground.'), each('range', q => `${q.range.toFixed(1)} m`)),
        fact(ic('size'), `${t('Area')}${gain('size')}`, t('Bigger effects, and pools last longer.'), [pill(t('{n}% size', { n: Math.round(s('F', 'size').size * 100) })), time(t('{n}% time', { n: 100 + level * 10 }))]),
        fact(ic('move'), `${t('Speed')}${gain('move')}`, '', [pill(`${(4.7 * (1 + level * up.move)).toFixed(1)} m/s`)]),
        fact(ic('hp'), t('Health'), t('Each level also heals 30 at once.'), [heal(t('+{n} max health', { n: level * 22 }))]),
        fact(icons('FWE'), `${t('Style')}${gain('style')}`, t('Fury for fire, Current for water, Plating for earth.'), [
          pill(`${ic('F')}${t('{n} per stack', { n: pct(SIM.TUNE.style.heat * (1 + level * up.style)) })}`, 'F'),
          pill(`${ic('W')}${t('{n} health per s', { n: +(SIM.TUNE.style.flow * (1 + level * up.style)).toFixed(1) })}`, 'W'),
          pill(`${ic('E')}${t('{n} shield', { n: Math.round(SIM.TUNE.style.shield * (1 + level * up.style)) })}`, 'E'),
        ]),
      ],
      'cards',
    )
  );
};

const ultimates = () =>
  lead(t('Your fourth element. Only the mix counts, not the order. The dot is you: in the middle it goes all around, at the bottom it goes ahead.')) +
  pills([time(t('Every {n} s', { n: SIM.TUNE.ultCooldown }))]) +
  `<div class="ults">${Object.keys(SIM.ULT)
    .map(
      k =>
        `<button data-u="${k}"><span>${ultIcon(k)}<i></i>${icons(k)}</span><b>${t(SIM.ULT[k])}</b><small>${ULTD[k]}</small><span class="go">${ic('start')}${t('Try')}</span></button>`,
    )
    .join('')}</div>`;

const world = () => {
  const { elf, wisp, golem } = SIM.PET;
  return (
    card(
      t('Level up'),
      facts([
        fact(trophyIcon('gems'), t('Crystal'), '', [xp(t('{n} XP', { n: 1 }))]),
        fact(trophyIcon('kills5'), t('Kill'), '', [xp(t('{n} XP', { n: 12 })), xp(t('+7 per level of the victim')), pill(t('+20% per level above you'))]),
        fact(trophyIcon('shrines'), t('Shrine'), t('Stand on it alone for 3 s.'), [xp(t('{n} XP', { n: 20 })), heal(t('+{n} health', { n: 60 })), time(t('Back after 35 s'))]),
        fact(icons('FWE'), t('New element'), '', [5, 9, 13].map(n => pill(t('Level {n}', { n })))),
      ]) +
        `<div class="need"><b>${t('XP for the next level')}</b>${[1, 2, 3, 5, 8, 12].map(l => `<span><small>${t('Lv {n}', { n: l })}</small>${SIM.need(l)}</span>`).join('')}</div>`,
    ) +
    card(
      t('Health'),
      `<p>${t('It never comes back by itself.')}</p>` +
        facts([
          fact(ic('mage'), t('You start with'), '', [heal(t('{n} health', { n: 300 })), pill(t('+5 per level'))]),
          fact(ic('hp'), t('Heart'), '', [heal(t('+{n} health', { n: SIM.TUNE.heal }))]),
          fact(trophyIcon('kills5'), t('Kill'), '', [heal(t('+{n} health', { n: 25 }))]),
          fact(ic('plus'), t('Level up'), '', [heal(t('+{n} health', { n: 15 }))]),
        ]),
    ) +
    card(
      t('Pets'),
      facts([
        fact(ic('eye'), PETS.owl[0], t('Points to the nearest enemy.'), [pill(t('Any range')), pill(t('In bushes, 4 m'))]),
        fact(ic('bow'), PETS.elf[0], t('Shoots the nearest enemy in sight.'), [dmg(elf.dmg), time(t('Every {n} s', { n: elf.every })), pill(`${elf.reach} m`)]),
        fact(ic('hp'), PETS.wisp[0], t('Heals you while nobody hurts you.'), [heal(t('+{n} health', { n: wisp.heal })), time(t('Every {n} s', { n: wisp.every })), time(t('After {n} s of calm', { n: wisp.calm }))]),
        fact(ic('guard'), PETS.golem[0], t('Blocks a spell that comes from the front.'), [pill(t('1 spell')), time(t('Every {n} s', { n: golem.every }))]),
      ]),
    ) +
    card(
      t('Circles under your mage'),
      `<p>${t('Full is ready. A ring counts the seconds left.')}</p><div class="circles">${[
        ['bow', '#a5e887', t('Your pet')],
        ['F', '#ff8a3a', t('Heat')],
        ['E', '#f0c465', t('Shield')],
        ['dmg', '#f0c465', t('Eruption, 3 earth')],
        ['W', '#6fd3ff', t('Mist, 3 water')],
      ]
        .map(([icon, color, name]) => `<span><i style="background:${color}">${ic(icon)}</i>${name}</span>`)
        .join('')}</div>`,
    ) +
    card(
      t('On the ground'),
      facts([
        fact('', t('Lava'), '', [dmg(12), time(t('Every {n} s', { n: 0.4 })), pill(t('Burns'))]),
        fact('', t('Ice'), '', [pill(t('+35% speed')), pill(t('You slide'))]),
        fact('', t('Bushes'), t('Hide you until you cast.'), [pill(t('Seen within 4 m'))]),
        fact('', t('Orange crystals'), t('Explode when hit, and hurt you too.'), [dmg(65)]),
        fact('', t('Rocks and trees'), t('Stop fire and water. Earth drills through.')),
        fact('', t('Walls'), t('Stop every spell, but blasts reach behind them.')),
        fact('', t('Jump pads'), t('Throw you far. Nothing hits you in the air.')),
      ]),
    ) +
    card(t('Bots'), `<p>${t('They have your body, your speed and your spells. Difficulty only makes them think better.')}</p>`)
  );
};

const WIKI = { 1: styles, 2: upgrades, 3: ultimates, 4: world };

function wiki() {
  $('tabs').innerHTML = TABS.map((name, i) => `<button data-t="${i}" aria-pressed="${i === tab}">${name}</button>`).join('');
  $('spells').hidden = tab !== 0;
  $('wiki').innerHTML = tab
    ? WIKI[tab]()
    : lead(t('Three elements in order make a spell: shape, power, aftermath. Tap to build one.') + (save.seen.length ? ` ${t('In gold, the {n} you completed.', { n: save.seen.length })}` : ''));
  const b = $('tabs').children[tab];
  $('tabs').scrollLeft = b.offsetLeft - 60;
}

export const openBook = (to = tab) => {
  if (mode !== 'demo') demo();
  tab = to;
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
