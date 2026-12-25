import * as SIM from '../sim/index.js';
import { EL, MAPS, SKILL } from '../core/content.js';
import { $, esc, ic, show } from '../core/dom.js';
import { crowd, ordinal } from '../core/place.js';
import { save } from '../core/save.js';
import { mmss } from './widgets.js';

const dl = a => `<dl>${a.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;

/** Older online matches did not keep how many were people. */
const rivals = q => (q.hu || q.sk >= 0 ? crowd(q.of, q.hu || 1) : `${q.of} mages`);

function history() {
  const R = save.runs;
  if (!R.length) return '<p>No matches yet. Every match you finish shows up here, saved on this device only.</p>';
  return (
    `<div class="st">${[
      [R.length, 'matches'],
      [save.wins, 'wins'],
      [ordinal(Math.min(...R.map(q => q.pl))), 'best place'],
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
            ? `${l.length} played, average place ${ordinal(Math.round(l.reduce((a, q) => a + q.pl, 0) / l.length))}, ${(l.reduce((a, q) => a + q.k, 0) / l.length).toFixed(1)} kills`
            : 'Not played yet',
        ];
      }),
    ) +
    `<h3>Last matches</h3>` +
    R.slice(0, 30)
      .map(
        q =>
          `<div class="run"><b>${ordinal(q.pl)}</b><span>${[...q.pk].map(ic).join('')} ${SIM.NAMES[q.pk.slice(0, 3)] || 'Unfinished spell'}, level ${q.lv}</span><span>${q.k} ${q.k === 1 ? 'kill' : 'kills'}, ${q.dd} damage, ${mmss(q.t)}. ${esc(q.custom || MAPS[q.mp] || '')}, ${q.sk < 0 ? 'online' : SKILL[q.sk]}, ${rivals(q)}${q.by ? `. Lost to ${esc(q.by)}` : ''}</span></div>`,
      )
      .join('')
  );
}

export function initHistory() {
  $('toRuns').onclick = () => {
    $('runsBody').innerHTML = history();
    show('runs');
    $('runs').scrollTop = 0;
  };
}
