// Settings, and the screen for your mage and pet.
import * as SIM from '../sim/index.js';
import { BEARD, BEARD_COLORS, BEARDS, HATS, ROBES } from '../core/content.js';
import { $, show } from '../core/dom.js';
import { eraseSave, save, store } from '../core/save.js';
import { meId, seed, setMeId, setMode, setWorld, w } from '../core/state.js';
import { cleanName } from '../net/codec.js';
import { leaveNet } from '../net/lobby.js';
import { buildWorld } from '../render/world.js';
import { demo } from './flow.js';
import { bindable, castKey, keyName, refreshControls, ultKey } from './input.js';
import { drawPets, myPet } from './pets.js';
import { openTutorial } from './tutorial.js';

/* ---- settings ---- */
let listening = null; // the key button waiting for a key

function drawSettings() {
  for (const b of $('layouts').children) b.setAttribute('aria-pressed', !!b.dataset.swap === !!save.swapTouch && !!b.dataset.one === !!save.oneHand);
  for (const [id, key] of [
    ['castKey', castKey()],
    ['ultKey', ultKey()],
  ])
    $(id).textContent = listening === id ? 'Press a key' : keyName(key);
}

function setKey(id, code) {
  const [mine, other] = id === 'castKey' ? [castKey(), 'ultKey'] : [ultKey(), 'castKey'],
    taken = id === 'castKey' ? ultKey() : castKey();
  if (code === taken) save[other] = mine; // the two swap
  save[id] = code;
  store();
  refreshControls();
}

/** The reset button asks once more before it deletes anything. */
function askReset(on) {
  $('reset').hidden = on;
  $('resetAsk').hidden = !on;
}

function initSettings() {
  $('reset').onclick = () => {
    askReset(true);
    $('resetAsk').scrollIntoView({ block: 'nearest' });
    $('resetNo').focus();
  };
  $('resetNo').onclick = () => {
    askReset(false);
    $('reset').focus();
  };
  $('resetYes').onclick = () => {
    eraseSave();
    location.reload();
  };
  $('toSettings').onclick = () => {
    listening = null;
    askReset(false);
    drawSettings();
    show('settings');
  };
  $('layouts').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    save.swapTouch = !!b.dataset.swap;
    save.oneHand = !!b.dataset.one;
    store();
    refreshControls();
    drawSettings();
  };
  for (const id of ['castKey', 'ultKey']) {
    $(id).onclick = () => {
      listening = id;
      drawSettings();
    };
    $(id).onblur = () => {
      listening = null;
      drawSettings();
    };
  }
  // Before everything else, so that Space or Enter do not press the button again
  addEventListener(
    'keydown',
    e => {
      if (!listening) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.code !== 'Escape') {
        if (!bindable(e.code)) {
          $('keyNote').textContent = `${keyName(e.code)} is already used by the game. Try another key.`;
          return;
        }
        setKey(listening, e.code);
      }
      $('keyNote').textContent = 'Walk with WASD or the arrows, choose upgrades with 1, 2 and 3.';
      listening = null;
      drawSettings();
    },
    true,
  );
  $('settings').addEventListener('keyup', e => e.target.closest('.keys') && e.preventDefault());
  $('replayTutorial').onclick = () => openTutorial('F', null);
}

/* ---- account ---- */
/** Shows your mage alone on the grass, facing you. */
function pose() {
  const world = SIM.create({ seed, player: w.booth ? w.mages[meId].picks : 'F', practice: true, pets: [myPet()] });
  world.mages.length = 1;
  for (const k of ['rocks', 'areas', 'walls', 'pads', 'shrines', 'gems', 'hearts']) world[k] = [];
  Object.assign(world.mages[0], { x: 0, z: 0, fx: 0.2, fz: 0.98 });
  world.booth = true;
  setWorld(world);
  buildWorld();
}

/** One choice: the names, and the colors when it is made of swatches. */
const looks = (id, names, colors, usual = 0) => ({ names, colors, now: () => (names[save[id]] ? save[id] : usual) });
const LOOKS = {
  robe: looks('robe', ROBES.map(r => r[0]), ROBES.map(r => r[1])),
  hat: looks('hat', HATS),
  beard: looks('beard', BEARDS.map(b => b[0]), null, BEARD),
  beardColor: looks('beardColor', BEARD_COLORS.map(c => c[0]), BEARD_COLORS.map(c => c[1])),
};

function drawLooks() {
  for (const [id, { now }] of Object.entries(LOOKS))
    for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.v === String(now()));
}

function initAccount() {
  for (const [id, { names, colors }] of Object.entries(LOOKS)) {
    $(id).innerHTML = names
      .map((name, v) =>
        colors
          ? `<button data-v="${v}" aria-label="${name}" style="--c:#${colors[v].toString(16).padStart(6, '0')}"></button>`
          : `<button data-v="${v}">${name}</button>`,
      )
      .join('');
    $(id).onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      save[id] = Number(b.dataset.v);
      store();
      drawLooks();
      pose();
    };
  }
  $('pets').addEventListener('click', pose);
  $('toAccount').onclick = () => {
    leaveNet();
    setMeId(0);
    setMode('practice');
    pose();
    $('profileName').value = save.nick || '';
    drawLooks();
    drawPets();
    show('account');
    $('robe').querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest', inline: 'center' });
    $('account').querySelector('.sheet').scrollTop = 0;
  };
  $('profileName').onchange = () => {
    const typed = $('profileName').value.trim();
    save.nick = typed ? cleanName(typed) : '';
    $('profileName').value = save.nick;
    store();
  };
  $('accountBack').onclick = demo;
}

export function initProfile() {
  for (const b of document.querySelectorAll('[data-home]')) b.onclick = () => show('home');
  initSettings();
  initAccount();
}
