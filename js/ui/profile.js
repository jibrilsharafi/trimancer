import { $, show } from '../core/dom.js';
import { ROBES } from '../core/content.js';
import { save, store } from '../core/save.js';
import { cleanName } from '../net/codec.js';
import { refreshControls, castKey, ultKey, BINDINGS } from './input.js';
import { openTutorial } from './tutorial.js';

export function initProfile() {
  for (const button of document.querySelectorAll('[data-home]')) button.onclick = () => show('home');
  $('toSettings').onclick = () => {
    $('swapTouch').checked = !!save.swapTouch;
    $('castKey').value = castKey();
    $('ultKey').value = ultKey();
    show('settings');
  };
  $('swapTouch').onchange = e => {
    save.swapTouch = e.target.checked;
    store();
    refreshControls();
  };
  for (const [id, other, current] of [['castKey', 'ultKey', castKey], ['ultKey', 'castKey', ultKey]]) {
    const select = $(id);
    for (const [value, label] of Object.entries(BINDINGS)) select.add(new Option(label, value));
    select.onchange = () => {
      if ($(other).value === select.value) save[other] = $(other).value = current();
      save[id] = select.value;
      store();
      refreshControls();
    };
  }
  $('replayTutorial').onclick = () => openTutorial(() => show('settings'));
  $('toAccount').onclick = () => {
    $('profileName').value = save.nick || '';
    $('robe').value = ROBES[save.robe] ? save.robe : 0;
    $('hat').value = [1, 2].includes(save.hat) ? save.hat : 0;
    $('pet').value = ['wisp', 'ember'].includes(save.pet) ? save.pet : '';
    $('profileStats').innerHTML = `<div><b>${Number(save.wins) || 0}</b>Wins</div><div><b>${save.runs.length}</b>Logged matches</div>`;
    show('account');
  };
  $('profileName').onchange = () => {
    save.nick = cleanName($('profileName').value);
    $('profileName').value = $('nick').value = save.nick;
    store();
  };
  ROBES.forEach(([label], id) => $('robe').add(new Option(label, id)));
  for (const id of ['robe', 'hat', 'pet']) $(id).onchange = () => {
    save[id] = id === 'pet' ? $(id).value : Number($(id).value);
    store();
  };
}
