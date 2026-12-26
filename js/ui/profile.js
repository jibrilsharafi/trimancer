// Settings. The screen for your mage and pet is in wardrobe.js.
import { $, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { eraseSave, save, store } from '../core/save.js';
import { bindable, castKey, keyName, refreshControls, ultKey } from './input.js';
import { openTutorial } from './tutorial.js';
import { initWardrobe } from './wardrobe.js';

let listening = null; // the key button waiting for a key

function drawSettings() {
  for (const b of $('layouts').children) b.setAttribute('aria-pressed', !!b.dataset.swap === !!save.swapTouch && !!b.dataset.one === !!save.oneHand);
  for (const [id, key] of [
    ['castKey', castKey()],
    ['ultKey', ultKey()],
  ])
    $(id).textContent = listening === id ? t('Press a key') : keyName(key);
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
          $('keyNote').textContent = t('{key} is already used by the game. Try another key.', { key: keyName(e.code) });
          return;
        }
        setKey(listening, e.code);
      }
      $('keyNote').textContent = t('Walk with WASD or the arrows, choose upgrades with 1, 2 and 3.');
      listening = null;
      drawSettings();
    },
    true,
  );
  $('settings').addEventListener('keyup', e => e.target.closest('.keys') && e.preventDefault());
  $('replayTutorial').onclick = () => openTutorial('F', null);
}

export function initProfile() {
  for (const b of document.querySelectorAll('[data-home]')) b.onclick = () => show('home');
  initSettings();
  initWardrobe();
}
