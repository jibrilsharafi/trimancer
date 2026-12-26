// Mage and pet: the mage on the grass, and a tab for each part. What is locked can be tried on, but not saved.
import * as SIM from '../sim/index.js';
import { BEARD_COLORS, BEARDS, HATS, PETS, ROBES } from '../core/content.js';
import { $, ic, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { save, store } from '../core/save.js';
import { meId, seed, setMeId, setMode, setWorld, w } from '../core/state.js';
import { TROPHY_TEXT } from '../core/trophy-content.js';
import { isOpen, opener } from '../core/unlocks.js';
import { cleanName } from '../net/codec.js';
import { leaveNet } from '../net/lobby.js';
import { myLook } from '../render/gear.js';
import { R3 } from '../render/scene.js';
import { beardPicture, hatPicture, petPicture } from '../render/thumbs.js';
import { calm } from '../render/viewport.js';
import { buildWorld } from '../render/world.js';
import { demo } from './flow.js';
import { myPet } from './pets.js';

const HOLD = 2500; // milliseconds the mage stays as you turned it
const HEAD = 1.55; // how much closer the camera comes for hats and beards, at most
let part = 'robe',
  trying = null, // { kind, value } of something locked, only while it is on the mage
  angle = 0,
  zoom = 1,
  near = 1, // the zoom it goes to
  turned = { by: 0, at: -Infinity, from: null };

const css = color => `#${color.toString(16).padStart(6, '0')}`;
const numbers = list => list.map((_, i) => i);
const wearing = () => {
  const look = { ...myLook(), pet: myPet() };
  if (trying) look[trying.kind] = trying.value;
  return look;
};

/* What each tab offers. A choice shows a color or a picture. */
const KINDS = {
  robe: { values: numbers(ROBES), name: v => t('{name} robe', { name: ROBES[v][0] }), color: v => ROBES[v][1] },
  hat: { values: numbers(HATS), name: v => t('{name} hat', { name: HATS[v] }), picture: v => hatPicture(v, wearing().robe) },
  beardColor: { values: numbers(BEARD_COLORS), name: v => t('{name} beard', { name: BEARD_COLORS[v][0] }), color: v => BEARD_COLORS[v][1] },
  beard: {
    values: numbers(BEARDS),
    name: v => (v ? t('{name} beard', { name: BEARDS[v][0] }) : t('No beard')),
    picture: v => beardPicture(v, wearing().beardColor, wearing().robe),
  },
  pet: { values: Object.keys(PETS), name: v => PETS[v]?.[0] ?? t('No pet yet'), picture: petPicture },
};
/* What a screen reader calls each group. */
const GROUP = { robe: t('robe'), hat: t('hat'), beardColor: t('Beard color'), beard: t('beard'), pet: t('pet') };
const PARTS = { robe: ['robe'], hat: ['hat'], beard: ['beardColor', 'beard'], pet: ['pet'] };

/** Shows your mage alone on the grass, with what it wears or tries on. */
function pose() {
  const look = wearing(),
    close = part === 'hat' || part === 'beard',
    world = SIM.create({ seed, player: w.booth ? w.mages[meId].picks : 'F', practice: true, pets: [close ? '' : look.pet] });
  world.mages.length = 1;
  for (const k of ['rocks', 'areas', 'walls', 'pads', 'shrines', 'gems', 'hearts']) world[k] = [];
  Object.assign(world.mages[0], { x: 0, z: 0, fx: Math.sin(angle), fz: Math.cos(angle) });
  world.booth = true;
  world.look = look;
  setWorld(world);
  buildWorld();
  const { b, g, crest, hair, mini } = R3.mages[0];
  b.rotation.y = angle;
  for (const orb of mini.splice(0)) g.remove(orb); // they would fly in front of the face
  g.updateMatrixWorld(true);
  // The camera looks at a height of 2: a tall hat needs room above, a long beard below
  const box = o => new R3.T.Box3().setFromObject(o),
    above = box(crest).max.y * 1.18 - 2,
    below = part === 'beard' && hair ? (2 - box(hair).min.y * 1.18) * 1.2 : 0; // it also hangs forward, closer to the camera
  near = close ? Math.min(HEAD, 2.2 / Math.max(above, below)) : 1;
}

/** Turns the mage a little to each side, or where you drag it, and brings the camera to the head. Stops when the screen closes. */
function turn(now) {
  const { cam } = R3;
  if ($('account').hidden || !w.booth) {
    cam.zoom = zoom = 1;
    cam.updateProjectionMatrix();
    return;
  }
  requestAnimationFrame(turn);
  if (turned.from === null && now - turned.at > HOLD) turned.by += (0 - turned.by) * 0.06;
  angle = turned.by + (calm ? 0.25 : 0.12 + Math.sin(now / 1500) * 0.42);
  Object.assign(w.mages[0], { fx: Math.sin(angle), fz: Math.cos(angle) });
  zoom += (near - zoom) * (calm ? 1 : 0.15);
  cam.zoom = zoom;
}

function initTurning() {
  const stage = $('stage');
  stage.onpointerdown = e => {
    stage.setPointerCapture(e.pointerId);
    turned.from = e.clientX;
  };
  stage.onpointermove = e => {
    if (turned.from === null) return;
    turned.by += (e.clientX - turned.from) * 0.012;
    turned.from = e.clientX;
  };
  stage.onpointerup = stage.onpointercancel = () => {
    if (turned.from === null) return;
    turned = { by: Math.atan2(Math.sin(turned.by), Math.cos(turned.by)), at: performance.now(), from: null };
  };
}

/** One line for what you see: its name, and what opens it when it is locked. */
function drawNote(kind) {
  const value = wearing()[kind],
    name = `<b>${KINDS[kind].name(value)}</b>`;
  if (trying) {
    const [trophy, how] = TROPHY_TEXT[opener(kind, value)];
    $('lookNote').innerHTML = `${ic('lock')}<span>${name}. ${how}<br><small>${t('Trophy: {name}', { name: trophy })}</small></span>`;
  } else $('lookNote').innerHTML = `<span>${name}${kind === 'pet' && !value ? `<br><small>${TROPHY_TEXT[opener('pet', 'owl')][1]}</small>` : ''}</span>`;
  $('petNote').textContent = (part === 'pet' && PETS[value]?.[1]) || '';
}

function choice(kind, value) {
  const { name, color, picture } = KINDS[kind],
    open = isOpen(kind, value),
    worn = (kind === 'pet' ? myPet() : myLook()[kind]) === value,
    tried = trying?.kind === kind && trying.value === value;
  return `<button data-kind="${kind}" data-v="${value}" class="${open ? '' : 'locked'}${tried ? ' tried' : ''}" aria-pressed="${worn}" aria-label="${open ? name(value) : t('{name}, locked', { name: name(value) })}"${
    color ? ` style="--c:${css(color(value))}"` : ''
  }>${picture ? `<img src="${picture(value)}" alt="">` : ''}${open ? '' : ic('lock')}</button>`;
}

function draw(kind = PARTS[part].at(-1)) {
  for (const b of $('parts').children) b.setAttribute('aria-pressed', b.dataset.part === part);
  $('looks').innerHTML = PARTS[part]
    .map(
      k =>
        `<div class="${KINDS[k].color ? 'swatches' : 'pictures'} ${k}" role="group" aria-label="${GROUP[k]}">${KINDS[k].values
          .map(v => choice(k, v))
          .join('')}</div>`,
    )
    .join('');
  drawNote(kind);
}

function choose({ dataset: { kind, v } }) {
  const value = kind === 'pet' ? v : Number(v);
  turned.at = -Infinity; // back to the front, to see it
  trying = isOpen(kind, value) ? null : { kind, value };
  if (!trying) {
    save[kind] = value;
    store();
  }
  draw(kind);
  const chosen = $('looks').querySelector(`[data-kind="${kind}"][data-v="${value}"]`);
  chosen.focus({ preventScroll: true });
  chosen.scrollIntoView({ block: 'nearest' });
  pose();
}

function open() {
  leaveNet();
  setMeId(0);
  setMode('practice');
  part = 'robe';
  trying = null;
  turned.by = 0;
  $('profileName').value = save.nick || '';
  pose();
  draw();
  show('account');
  $('looks').scrollTop = 0;
  requestAnimationFrame(turn);
}

export function initWardrobe() {
  initTurning();
  $('toAccount').onclick = open;
  $('accountBack').onclick = demo;
  $('parts').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    part = b.dataset.part;
    trying = null;
    draw();
    $('looks').scrollTop = 0;
    pose();
  };
  $('looks').onclick = e => {
    const b = e.target.closest('button');
    if (b) choose(b);
  };
  $('profileName').onchange = () => {
    const typed = $('profileName').value.trim();
    save.nick = typed ? cleanName(typed) : '';
    $('profileName').value = save.nick;
    store();
  };
}
