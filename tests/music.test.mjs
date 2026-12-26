import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHORDS,
  createPlayer,
  DARK,
  DRAW,
  ENDINGS,
  LENGTH,
  LEVELS,
  MATCH,
  midi,
  moodOf,
  OPENING,
  read,
  SCALE,
  SONG,
  STEPS,
} from '../js/core/music.js';

const fight = [OPENING, ...MATCH],
  parts = [...SONG, ...Object.entries(ENDINGS).map(([name, p]) => ({ name, ...p })), ...fight];
const tunes = p => ['lute', 'whistle', 'fiddle'].filter(v => p[v]);
const each = fn => parts.forEach(p => tunes(p).forEach(v => p[v].forEach((bar, i) => fn(p, v, bar, i))));

test('every bar is as long as a bar', () => {
  each((p, v, bar, i) => {
    const sum = bar.split(' ').reduce((n, word) => n + +word.split(':')[1], 0);
    assert.equal(sum, STEPS, `${p.name} ${v} bar ${i + 1}`);
  });
  for (const l of LEVELS)
    for (const k of ['bass', 'strum', 'drum', 'last', 'shake']) assert.equal(l[k].length, STEPS, k);
});

test('every voice has the same number of bars', () => {
  for (const p of parts) {
    assert.equal(tunes(p).length, 2, p.name);
    for (const v of tunes(p)) assert.equal(p[v].length, p.chords.length, p.name);
    for (const i of p.tok || []) assert.ok(i < p.chords.length);
    for (const c of p.chords.flatMap(c => c.split(' '))) assert.ok(CHORDS[c], c);
  }
  assert.deepEqual(LENGTH, { menu: 36, match: 44 });
  LEVELS.forEach((l, i) => {
    const seconds = ((i ? LENGTH.match : LENGTH.menu) * 4 * 60) / l.bpm;
    assert.ok(seconds >= 60 && seconds <= 90);
  });
});

test('notes are in the scale, or marked as passing', () => {
  each((p, v, bar, i) => {
    const scale = fight.includes(p) ? DARK : SCALE;
    for (const n of read(bar))
      assert.equal(!scale.includes(n.name.slice(0, -1)), n.passing, `${p.name} ${v} bar ${i + 1} ${n.name}`);
  });
});

test('the voices do not rub on the strong beats', () => {
  // Minor second, major seventh and minor ninth between notes that sound together
  const sounding = (bar, s) => read(bar).filter(n => n.at <= s && s < n.at + n.len);
  for (const p of parts)
    for (let i = 0; i < p.chords.length; i++)
      for (const s of [0, 4, 8, 12]) {
        const names = p.chords[i].split(' '),
          chord = CHORDS[names[s < 8 ? 0 : names.length - 1]],
          tune = tunes(p).flatMap(v => sounding(p[v][i], s)),
          all = [...tune.map(n => n.m), midi(chord[0])];
        for (const a of all)
          for (const b of all) assert.ok(![1, 11].includes(Math.abs(a - b) % 12), `${p.name} bar ${i + 1} step ${s}`);
      }
});

test('the instruments are in tune', () => {
  const rate = 22050;
  for (const [voice, notes] of [
    ['bass', [41, 45, 52]],
    ['lute', [55, 62, 69, 77]],
    ['whistle', [69, 77]],
    ['fiddle', [69, 77]],
  ])
    for (const m of notes) {
      const d = DRAW[voice](rate, m);
      const force = cents => {
        const k = (2 * Math.PI * 440 * 2 ** ((m - 69) / 12 + cents / 1200)) / rate,
          n = rate * 0.8;
        let a = 0,
          b = 0;
        for (let i = 0; i < n; i++) {
          const v = d[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
          a += v * Math.cos(k * i);
          b += v * Math.sin(k * i);
        }
        return Math.hypot(a, b);
      };
      const found = [-30, -20, -10, 0, 10, 20, 30].sort((a, b) => force(b) - force(a))[0];
      assert.equal(found, 0, `${voice} ${m} is ${found} cents off`);
    }
});

/** Just enough of an audio context to count what is played. */
function fake() {
  const started = [];
  const param = () => ({
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    cancelScheduledValues() {},
  });
  const node = extra => ({
    connect: n => n,
    disconnect() {},
    gain: param(),
    pan: param(),
    playbackRate: param(),
    ...extra,
  });
  const ctx = {
    currentTime: 0,
    sampleRate: 8000,
    destination: {},
    createGain: () => node(),
    createConvolver: () => node(),
    createStereoPanner: () => node(),
    createBuffer: (_, n, rate) => ({ duration: n / rate, getChannelData: () => new Float32Array(n) }),
    createBufferSource: () =>
      node({
        start(at) {
          started.push(at);
          this.at = at;
        },
        stop(at) {
          this.end = at;
          open.add(this);
        },
      }),
  };
  const open = new Set();
  const go = seconds => {
    ctx.currentTime += seconds;
    for (const s of open) if (s.end <= ctx.currentTime && open.delete(s)) s.onended();
  };
  return { ctx, go, started };
}
const menu = { screen: 'menu', heat: 0, end: null, muted: false, hidden: false };
const match = { ...menu, screen: 'match', match: 'first' };
function ready(state = menu) {
  const f = fake(),
    p = createPlayer(f.ctx);
  while (!p.state.ready) p.pump(state);
  p.pump(state);
  const run = (s, seconds) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      f.go(1 / 60);
      p.pump(s);
    }
  };
  return { ...f, p, run };
}

test('the tune of the match is another tune', () => {
  const menuBars = new Set(SONG.flatMap(p => [...p.lute, ...p.whistle]).filter(bar => bar !== '-:16'));
  for (const p of fight) for (const v of tunes(p)) for (const bar of p[v]) assert.ok(!menuBars.has(bar), bar);
  // Faster at once, and a little more at every step
  assert.ok(LEVELS[1].bpm >= LEVELS[0].bpm * 1.2);
  const busy = l => ['bass', 'strum', 'drum', 'shake'].reduce((n, k) => n + l[k].replaceAll('.', '').length, 0);
  for (const i of [1, 2, 3]) {
    assert.ok(LEVELS[i].bpm > LEVELS[i - 1].bpm);
    assert.ok(busy(LEVELS[i]) >= busy(LEVELS[i - 1]) + 6);
  }
});

test('the player plans a moment ahead, and calling it twice changes nothing', () => {
  const { ctx, p, run, started } = ready();
  run(menu, 3);
  const n = started.length;
  p.pump(menu);
  p.pump(menu);
  assert.equal(started.length, n);
  assert.ok(Math.max(...started) < ctx.currentTime + 0.4);
});

test('a frozen page skips notes instead of playing them all at once', () => {
  const { ctx, go, p, run, started } = ready(match);
  run(match, 2);
  const n = started.length;
  go(1.5);
  p.pump(match);
  assert.ok(started.slice(n).every(at => at >= ctx.currentTime));
  assert.ok(started.length - n < 14);
});

/** Plays until the opening starts again, and says how long it took to sound. */
function begins({ ctx, p, run, started }, state) {
  const n = started.length,
    from = ctx.currentTime;
  run(state, 1 / 60);
  assert.deepEqual([p.state.song, p.state.bar], ['match', 0]);
  return Math.min(...started.slice(n)) - from;
}

test('a match begins at once, wherever the menu tune is', () => {
  for (const wait of [0.3, 1.13, 2.02, 7.7]) {
    const game = ready();
    game.run(menu, wait);
    assert.ok(begins(game, match) < 0.1);
    // The blow comes with everything together
    const first = game.started.at(-1) && game.started.filter(at => at > game.ctx.currentTime).sort((a, b) => a - b);
    assert.ok(first.filter(at => at < first[0] + 0.03).length >= 8);
  }
});

test('every new match starts from its opening, the same one goes on', () => {
  const game = ready(match),
    { p, run } = game;
  run(match, 9);
  assert.ok(p.state.bar > 3);
  assert.ok(begins(game, { ...match, match: 'second' }) < 0.1);
  run({ ...match, match: 'second' }, 5);
  assert.ok(p.state.bar > 1);
  let again = 'second';
  for (const end of ['win', 'loss'])
    for (const wait of [1, 12]) {
      run({ ...match, match: again }, 2);
      run({ ...match, match: again, end }, wait);
      assert.equal(p.state.song, 'menu');
      again = end + wait;
      assert.ok(begins(game, { ...match, match: again }) < 0.1);
    }
});

test('back in the menus the menu tune starts again', () => {
  const { p, run } = ready(match);
  run(match, 5.3);
  run(menu, 0.1);
  assert.equal(p.state.song, 'menu');
  assert.ok(p.state.bar === 0 && p.state.heat === 0);
  // Dead and then home: the calm tune is already there, and does not start twice
  run(match, 3);
  run({ ...match, end: 'loss' }, 12);
  const { bar } = p.state;
  assert.ok(bar > 0);
  run(menu, 0.1);
  assert.ok(p.state.bar >= bar);
});

test('the first frames of a match may be slow', () => {
  const { go, p, run, started } = ready();
  run(menu, 2);
  p.pump(match);
  const n = started.length,
    from = started.slice(-20).sort((a, b) => a - b)[0];
  go(0.9);
  p.pump(match);
  assert.ok(
    started.slice(0, n).some(at => at > from + 0.7),
    'planned before the frame froze',
  );
});

test('a match that began in silence still has its opening', () => {
  const game = ready();
  game.run(menu, 2);
  game.run({ ...match, muted: true }, 3);
  assert.ok(begins(game, match) < 0.1);
  // The same match, muted and back, goes on from its section
  game.run(match, 12);
  game.run({ ...match, muted: true }, 1);
  game.run(match, 0.1);
  assert.ok(game.p.state.bar >= OPENING.chords.length);
});

test('the heat changes on a bar line', () => {
  const { p, run } = ready(match);
  run(match, 1);
  for (const [heat, level] of [
    [0.5, 2],
    [1, 3],
  ]) {
    while (p.state.heat < level) {
      const before = p.state;
      run({ ...match, heat }, 1 / 60);
      if (p.state.heat === level) assert.ok(before.step >= STEPS - 2 || before.step === 0);
    }
  }
  run({ ...match, heat: 0.65 }, 30);
  assert.equal(p.state.heat, 3, 'a small drop keeps the arrangement');
  run({ ...match, heat: 0.1 }, 8);
  assert.equal(p.state.heat, 3, 'a short relief too');
  run({ ...match, heat: 0.1 }, 20);
  assert.equal(p.state.heat, 1);
});

test('heat that goes up and down does not shake the band', () => {
  const { p, run } = ready(match);
  let changes = 0;
  for (let i = 0; i < 30; i++) {
    const was = p.state.heat;
    run({ ...match, heat: i % 2 ? 0.05 : 0.5 }, 4);
    changes += p.state.heat !== was;
  }
  assert.ok(changes <= 1, `${changes} changes`);
});

test('an ending plays once, then the calm tune', () => {
  for (const end of ['win', 'loss']) {
    const { p, run } = ready(match);
    run(match, 2);
    run({ ...match, end }, 1);
    assert.equal(p.state.ending, end);
    run({ ...match, end }, 9);
    assert.equal(p.state.ending, null);
    assert.equal(p.state.heat, 0);
    assert.equal(p.state.song, 'menu');
  }
});

test('muted or hidden, nothing plays and nothing stays', () => {
  for (const off of [{ muted: true }, { hidden: true }]) {
    const { p, run, started } = ready(match);
    run(match, 2);
    assert.ok(p.live > 0);
    run({ ...match, ...off }, 0.5);
    assert.equal(p.live, 0);
    const n = started.length;
    run({ ...match, ...off }, 2);
    assert.equal(started.length, n);
    run(match, 1);
    assert.ok(started.length > n);
  }
});

test('nodes stay few at full heat', () => {
  const { p, run } = ready({ ...match, heat: 1 });
  // The first bar is planned all at once, and none of its notes may be lost
  assert.ok(p.live < 80, `${p.live} notes planned`);
  run({ ...match, heat: 1 }, 2);
  let most = 0;
  for (let i = 0; i < 400; i++) {
    run({ ...match, heat: 1 }, 0.1);
    most = Math.max(most, p.live);
  }
  assert.ok(most < 48, `${most} notes at once`);
});

test('the mood follows the match', () => {
  const mage = alive => ({ alive }),
    w = { map: 0, ring: 92, over: false, mages: Array.from({ length: 10 }, () => mage(true)) },
    me = Object.assign(w.mages[0], { hp: 100, max: 100 });
  assert.equal(moodOf(w, me, 'demo').screen, 'menu');
  assert.deepEqual(moodOf(w, me, 'match'), { screen: 'match', match: w, heat: 0, end: null });
  assert.equal(moodOf({ ...w, ring: 10 }, me, 'match').heat, 1);
  assert.ok(moodOf({ ...w, mages: [me, mage(true), ...Array(18).fill(mage(false))] }, me, 'match').heat > 0.7);
  // Badly hurt brings the second step, never the third
  const hurt = moodOf(w, { alive: true, hp: 15, max: 100 }, 'match').heat;
  assert.ok(hurt > 0.35 && hurt < 0.7);
  assert.equal(moodOf({ ...w, mages: [me, mage(true)] }, me, 'match').heat, 0, 'a duel begins calm');
  assert.equal(moodOf(w, { ...me, alive: false }, 'match').end, 'loss');
  assert.equal(moodOf({ ...w, over: true }, me, 'match').end, 'win');
  assert.equal(moodOf({ ...w, practice: true }, me, 'match').screen, 'menu');
  // The last lesson is a real duel, but still a lesson
  assert.equal(moodOf({ ...w, ring: 5 }, me, 'practice').screen, 'menu');
});
