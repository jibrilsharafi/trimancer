// Map and difficulty selectors.
import * as SIM from '../sim/index.js';
import { MAPS, SKILL } from '../core/content.js';
import { $ } from '../core/dom.js';
import { save, store } from '../core/save.js';
import { mode, net, seed, setSeed, setWorld } from '../core/state.js';
import { buildWorld } from '../render/world.js';

export const mapNow = () => (net && !net.host ? net.mp | 0 : save.map | 0);

export function drawMaps() {
  $('tag').textContent = `${SIM.ARENA[mapNow()].mages} mages, one storm. You cast where you walk.`;
  for (const d of document.querySelectorAll('.skill')) {
    d.hidden = !!(net && !net.host);
    d.innerHTML = SKILL.map((n, i) => `<button data-k="${i}" aria-pressed="${i === save.skill}">${n}</button>`).join(
      '',
    );
  }
  for (const d of document.querySelectorAll('.maps:not(.skill)'))
    d.innerHTML = SIM.BY_SIZE.map(
      i =>
        `<button data-m="${i}" aria-pressed="${i === mapNow()}" ${net && !net.host && i !== mapNow() ? 'disabled' : ''}>${MAPS[i]}<small>${SIM.ARENA[i].mages} mages</small></button>`,
    ).join('');
}

export function initMaps() {
  addEventListener('click', e => {
    const b = e.target.closest('.maps button');
    if (!b || (net && !net.host)) return;
    if (b.dataset.k) {
      save.skill = +b.dataset.k;
      store();
      drawMaps();
      return;
    }
    save.map = +b.dataset.m;
    store();
    drawMaps();
    if (net) net.rm.presence({ mp: save.map });
    if (mode === 'demo') {
      setWorld(SIM.create({ seed: setSeed(seed + 1), map: save.map }));
      buildWorld();
    }
  });
}
