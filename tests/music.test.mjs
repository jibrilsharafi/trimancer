import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHORDS,
  createPlayer,
  DRAW,
  ENDINGS,
  LENGTH,
  LEVELS,
  midi,
  moodOf,
  read,
  SCALE,
  SONG,
  STEPS,
} from '../js/core/music.js';

const parts = [...SONG, ...Object.entries(ENDINGS).map(([name, p]) => ({ name, ...p }))];
const each = fn => parts.forEach(p => ['lute', 'whistle'].forEach(v => p[v].forEach((bar, i) => fn(p, v, bar, i))));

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
    assert.equal(p.lute.length, p.chords.length, p.name);
    assert.equal(p.whistle.length, p.chords.length, p.name);
    for (const i of p.tok) assert.ok(i < p.chords.length);
    for (const c of p.chords.flatMap(c => c.split(' '))) assert.ok(CHORDS[c], c);
  }
  assert.equal(LENGTH, 36);
  const seconds = bpm => (LENGTH * 4 * 60) / bpm;
  for (const l of LEVELS) assert.ok(seconds(l.bpm) >= 60 && seconds(l.bpm) <= 90);
});

test('notes are in the scale, or marked as passing', () => {
  each((p, v, bar, i) => {
    for (const n of read(bar))
      assert.equal(!SCALE.includes(n.name.slice(0, -1)), n.passing, `${p.name} ${v} bar ${i + 1} ${n.name}`);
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
          tune = [...sounding(p.lute[i], s), ...sounding(p.whistle[i], s)],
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
const match = { ...menu, screen: 'match' };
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

test('the mood changes on a bar line', () => {
  const { p, run } = ready();
  run(menu, 1);
  while (p.state.heat === 0) {
    const before = p.state;
    run(match, 1 / 60);
    if (p.state.heat) assert.ok(before.step >= STEPS - 2 || before.step === 0);
  }
  assert.equal(p.state.bar, 0);
  run({ ...match, heat: 1 }, 3);
  assert.equal(p.state.heat, 3);
  run({ ...match, heat: 0.65 }, 3);
  assert.equal(p.state.heat, 3, 'a small drop keeps the arrangement');
  run({ ...match, heat: 0.1 }, 3);
  assert.equal(p.state.heat, 1);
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
    me = w.mages[0];
  assert.equal(moodOf(w, me, 'demo').screen, 'menu');
  assert.deepEqual(moodOf(w, me, 'match'), { screen: 'match', heat: 0, end: null });
  assert.equal(moodOf({ ...w, ring: 10 }, me, 'match').heat, 1);
  assert.ok(moodOf({ ...w, mages: [me, mage(true), ...Array(18).fill(mage(false))] }, me, 'match').heat > 0.8);
  assert.equal(moodOf(w, mage(false), 'match').end, 'loss');
  assert.equal(moodOf({ ...w, over: true }, me, 'match').end, 'win');
  assert.equal(moodOf({ ...w, practice: true }, me, 'match').screen, 'menu');
  // The last lesson is a real duel, but still a lesson
  assert.equal(moodOf({ ...w, ring: 5 }, me, 'practice').screen, 'menu');
});
