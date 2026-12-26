// Balance lab page: runs many bot matches and shows who wins.
import { ARENA, BY_SIZE, NAMES, ULT } from '../sim/index.js';
import { ic } from '../core/dom.js';
import { EL, MAPS, SKILL, UPS } from '../core/content.js';
import { COLOR, matchupChart, strengthChart } from './charts.js';
import { runAll } from './pool.js';
import { compare, isClear, matchups, rank } from './stats.js';
import { tuningForm } from './tuning-form.js';

const $ = id => document.getElementById(id);
const VIEWS = {
  element: { tab: 'Elements', label: k => EL[k], icons: k => k, color: k => COLOR[k] },
  spell: { tab: 'Spells', label: k => NAMES[k], icons: k => k, color: k => COLOR[k[0]] },
  ultimate: { tab: 'Ultimates', label: k => ULT[k], icons: k => k, color: () => '#c9a94f' },
  upgrade: {
    tab: 'Upgrades',
    label: k => (k === 'style' ? 'Style' : UPS[k][0]),
    icons: () => '',
    color: () => '#c9a94f',
  },
  matchup: { tab: 'Matchups' },
  match: { tab: 'Matches' },
};
let view = 'element',
  changes = {},
  run = null, // { before: [], after: [] | null, start }
  stopper = null,
  drawnAt = 0;

const icons = k => [...k].map(ic).join('');
const signed = v => (v > 0 ? '+' : '') + v.toFixed(1);
const clock = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
const table = (head, rows) =>
  `<table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows
    .map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;
const named = (k, v) => `<span class="name">${icons(v.icons(k))}${v.label(k)}</span>`;

/** Finished matches. With changes, only seeds that both versions have played. */
function results() {
  const both = run.before.map((m, i) => m && (!run.after || run.after[i]));
  return {
    before: run.before.filter((_, i) => both[i]),
    after: run.after && run.after.filter((_, i) => both[i]),
  };
}

function drawRanking(shown, before) {
  const v = VIEWS[view],
    rows = rank(shown, view),
    old = before && rank(before, view),
    delta = before && compare(before, shown, view);
  if (!rows.length) {
    $('chart').hidden = true;
    $('table').innerHTML =
      '<p>Bots choose freely in this mode, so there is nothing to rank here. Pick another start.</p>';
    return;
  }
  strengthChart($('chart'), rows, { ...v, before: old });
  const verdict = r => (isClear(r) ? (r.strength > 0 ? '▲ Strong' : '▼ Weak') : 'Even');
  const head = [v.tab.slice(0, -1), 'Strength', 'Verdict', 'Wins', 'Win rate', 'Top 15%', 'Kills', 'Damage', 'Mages'];
  if (delta) head.splice(3, 0, 'Change');
  $('table').innerHTML = table(
    head,
    rows.map(r => {
      const cells = [
        named(r.key, v),
        `${signed(r.strength)} ± ${Number.isFinite(r.margin) ? r.margin.toFixed(1) : '?'}`,
        verdict(r),
        r.wins,
        `${r.winRate.toFixed(1)}%`,
        `${r.top.toFixed(0)}%`,
        r.kills.toFixed(2),
        Math.round(r.dealt),
        r.n,
      ];
      if (delta) {
        const d = delta[r.key];
        cells.splice(3, 0, d ? `${signed(d.change)}${isClear(d) ? (d.change > 0 ? ' ▲' : ' ▼') : ''}` : '');
      }
      return cells;
    }),
  );
}

function drawMatchups(shown) {
  const cells = matchups(shown),
    names = [...'FWE'].map(e => EL[e]);
  matchupChart($('chart'), cells, names);
  $('table').innerHTML = table(
    ['Killer', ...names.map(n => `against ${n}`)],
    cells.map((r, i) => [
      named('FWE'[i], VIEWS.element),
      ...r.map(c => (c ? `${c.share.toFixed(1)}% of ${c.total}` : '')),
    ]),
  );
}

function drawMatches(shown) {
  $('chart').hidden = true;
  $('table').innerHTML = table(
    ['Seed', 'Map', 'Winner', 'Build', 'Level', 'Kills', 'Damage', 'Length'],
    shown.map(m => {
      const k = m.mages[m.winner];
      return k
        ? [
            m.seed,
            MAPS[m.map],
            k.name,
            `<span class="name">${icons(k.picks)}${NAMES[k.picks.slice(0, 3)] || ''}</span>`,
            k.lvl,
            k.kills,
            k.dealt,
            clock(m.time),
          ]
        : [m.seed, MAPS[m.map], 'Nobody', '', '', '', '', clock(m.time)];
    }),
  );
}

function draw() {
  drawnAt = performance.now();
  $('tabs').innerHTML = Object.entries(VIEWS)
    .map(([k, v]) => `<button data-v="${k}" aria-pressed="${k === view}">${v.tab}</button>`)
    .join('');
  const data = run && results(),
    shown = data && (data.after || data.before);
  $('empty').hidden = !!(shown && shown.length);
  $('results').hidden = !$('empty').hidden;
  if (!shown || !shown.length) return;
  const el = rank(shown, 'element'),
    time = Math.round(shown.reduce((a, m) => a + m.time, 0) / shown.length);
  $('tiles').innerHTML = [
    [shown.length, data.after ? 'matches with changes' : 'matches'],
    [clock(time), 'average length'],
    ...el.map(r => [`${icons(r.key)}${((100 * r.wins) / shown.length).toFixed(0)}%`, `of wins to ${EL[r.key]}`]),
  ]
    .map(([a, b]) => `<div><b>${a}</b>${b}</div>`)
    .join('');
  $('chart').hidden = false;
  if (view === 'matchup') drawMatchups(shown);
  else if (view === 'match') drawMatches(shown);
  else drawRanking(shown, data.after && data.before);
}

async function start() {
  const n = Math.max(2, Math.min(5000, $('matches').valueAsNumber | 0)),
    seed = $('seed').valueAsNumber | 0,
    map = $('map').value,
    from = $('start').value,
    tuned = { ...changes },
    jobs = [];
  $('matches').value = n;
  for (let i = 0; i < n; i++) {
    const job = {
      seed: seed + i,
      map: map === 'all' ? BY_SIZE[i % BY_SIZE.length] : +map,
      skill: +$('skill').value,
      start: from === 'game' ? from : +from,
    };
    jobs.push({ ...job, tuning: {} });
    if (Object.keys(tuned).length) jobs.push({ ...job, tuning: tuned });
  }
  const pair = jobs.length > n,
    mine = (run = { before: Array(n).fill(null), after: pair ? Array(n).fill(null) : null });
  let done = 0;
  stopper = new AbortController();
  $('run').textContent = 'Stop';
  $('status').textContent = '';
  $('bar').hidden = false;
  $('bar').max = jobs.length;
  $('bar').value = 0;
  try {
    await runAll(
      jobs,
      (result, i) => {
        if (pair) mine[i % 2 ? 'after' : 'before'][i >> 1] = result;
        else mine.before[i] = result;
        $('bar').value = ++done;
        if (performance.now() - drawnAt > 1500) draw();
      },
      stopper.signal,
    );
    $('status').textContent = stopper.signal.aborted ? `Stopped after ${done} of ${jobs.length} matches` : '';
  } catch (e) {
    $('status').textContent = `The simulation failed: ${e.message}`;
  }
  stopper = null;
  $('bar').hidden = true;
  label();
  draw();
}

function label() {
  const n = Object.keys(changes).length;
  if (!stopper) $('run').textContent = n ? 'Compare with current values' : 'Run matches';
  $('count').textContent = n ? `${n} changed` : '';
  $('reset').disabled = $('copy').disabled = !n;
  $('play').href = 'index.html' + (n ? '#tune=' + encodeURIComponent(JSON.stringify(changes)) : '');
  $('play').textContent = n ? 'Play with changes' : 'Play';
}

$('map').innerHTML =
  '<option value="all">All maps</option>' +
  BY_SIZE.map(i => `<option value="${i}">${MAPS[i]}, ${ARENA[i].mages}</option>`).join('');
$('skill').innerHTML = SKILL.map((n, i) => `<option value="${i}" ${i === 3 ? 'selected' : ''}>${n}</option>`).join('');
const form = tuningForm($('tuning'), c => {
  changes = c;
  label();
});
$('settings').onsubmit = e => {
  e.preventDefault();
  stopper ? stopper.abort() : start();
};
$('reset').onclick = () => form.reset();
$('copy').onclick = async () => {
  await navigator.clipboard.writeText(JSON.stringify(changes, null, 2));
  $('copy').textContent = 'Copied';
  setTimeout(() => ($('copy').textContent = 'Copy changes'), 1500);
};
$('tabs').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  view = b.dataset.v;
  draw();
};
$('export').onclick = async () => {
  $('export').disabled = true;
  try {
    const r = await fetch('/export');
    if (!r.ok) throw Error(r.status === 404 ? 'start the project with npm start' : await r.text());
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await r.blob());
    a.download = 'wizard-rage.html';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    $('status').textContent = '';
  } catch (e) {
    $('status').textContent = `Export failed: ${e.message}`;
  }
  $('export').disabled = false;
};
draw();
