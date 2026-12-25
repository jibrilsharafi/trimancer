// Plotly charts for the balance lab.
const INK = '#fff3d9',
  DIM = '#b9cfc8',
  LINE = '#2b5a60',
  PANEL = '#0c272d';
// Slightly darker than in the game so they read well as small marks
export const COLOR = { F: '#f0532f', W: '#2f9fd6', E: '#b5822f' };
const font = { family: '"Alegreya Sans",system-ui,sans-serif', size: 15, color: INK };
const base = { paper_bgcolor: PANEL, plot_bgcolor: PANEL, font, hoverlabel: { font }, showlegend: false };
const config = { responsive: true, displaylogo: false, modeBarButtonsToRemove: ['select2d', 'lasso2d'] };
const signed = v => (v > 0 ? '+' : '') + v.toFixed(1);

/** One dot per row with its margin of error. `before` adds a hollow dot for the current values. */
export function strengthChart(el, rows, { label, color, before }) {
  const list = [...rows].reverse(),
    y = list.map(r => label(r.key)),
    old = before && new Map(before.map(r => [r.key, r.strength])),
    finite = r => (Number.isFinite(r.margin) ? r.margin : 0);
  const data = [
    {
      type: 'scatter',
      mode: 'markers',
      name: before ? 'With changes' : 'Strength',
      x: list.map(r => r.strength),
      y,
      error_x: { type: 'data', array: list.map(finite), color: DIM, thickness: 1.5, width: 0 },
      marker: { size: 11, color: list.map(r => color(r.key)), line: { color: PANEL, width: 2 } },
      text: list.map(r => `${signed(r.strength)} ± ${finite(r).toFixed(1)}<br>${r.wins} wins, ${r.n} mages`),
      hovertemplate: '<b>%{y}</b><br>%{text}<extra></extra>',
    },
  ];
  if (old)
    data.unshift({
      type: 'scatter',
      mode: 'markers',
      name: 'Current values',
      x: list.map(r => old.get(r.key) ?? null),
      y,
      marker: { size: 11, symbol: 'circle-open', color: DIM, line: { width: 2 } },
      hovertemplate: '<b>%{y}</b><br>Current values: %{x:+.1f}<extra></extra>',
    });
  Plotly.react(
    el,
    data,
    {
      ...base,
      showlegend: !!old,
      legend: { orientation: 'h', x: 0, y: 1, yanchor: 'bottom' },
      height: 110 + list.length * 25,
      margin: { l: 150, r: 20, t: old ? 40 : 14, b: 50 },
      xaxis: {
        title: { text: 'Strength, points above or below the average mage' },
        gridcolor: LINE,
        zeroline: true,
        zerolinecolor: INK,
        zerolinewidth: 1,
        ticksuffix: ' ',
      },
      yaxis: { type: 'category', categoryorder: 'array', categoryarray: y, showgrid: false, automargin: true },
    },
    config,
  );
}

export function matchupChart(el, cells, names) {
  Plotly.react(
    el,
    [
      {
        type: 'heatmap',
        x: names,
        y: names,
        z: cells.map(r => r.map(c => c && c.share)),
        text: cells.map(r => r.map(c => (c ? `${c.share.toFixed(0)}%` : ''))),
        customdata: cells.map(r => r.map(c => (c ? `${c.won} of ${c.total} kills` : ''))),
        texttemplate: '%{text}',
        textfont: { size: 20, color: INK },
        zmin: 25,
        zmid: 50,
        zmax: 75,
        colorscale: [
          [0, '#a83a5c'],
          [0.5, '#3d4a4c'],
          [1, '#2b7fb0'],
        ],
        xgap: 3,
        ygap: 3,
        showscale: false,
        hoverongaps: false,
        hovertemplate: '%{y} against %{x}: %{text}<br>%{customdata}<extra></extra>',
      },
    ],
    {
      ...base,
      height: 380,
      margin: { l: 80, r: 20, t: 60, b: 20 },
      xaxis: { side: 'top', title: { text: 'Loser' }, showgrid: false, zeroline: false, fixedrange: true },
      yaxis: { autorange: 'reversed', title: { text: 'Killer' }, showgrid: false, zeroline: false, fixedrange: true },
    },
    config,
  );
}
