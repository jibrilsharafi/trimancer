// The tune of the game: first the notes, then the instruments, then the player.
import { ARENA } from '../sim/constants.js';
import { context } from './audio.js';

/* ---------- The score ----------
   D dorian, four beats in a bar, 16 steps in a bar.
   `D5:3` is a note and its steps, `-` a rest. `*` marks a passing note, outside the scale. `>` lets the note sag.
   The figure of the tune: a long-short tumble, a hiccup on the third beat, two notes that answer it. */
export const STEPS = 16;
export const SCALE = ['D', 'E', 'F', 'G', 'A', 'B', 'C'];

const HOOK = [
  'D5:3 A4:1 F4:2 A4:2 -:2 B4:2 A4:4',
  'B4:3 G4:1 D4:2 G4:2 -:2 A4:2 G4:4',
  'A4:3 F4:1 C4:2 F4:2 E4:2 G4:2 E4:2 C4:2',
  'D4:4 -:6 G#4*:2 A4:4',
];
const CLIMB = [
  'D5:3 A4:1 F4:2 A4:2 -:2 B4:2 C5:4',
  'E5:3 C5:1 G4:2 C5:2 -:2 D5:2 E5:4',
  'F5:6 D5:2 C5:2 A4:2 E5:2 C5:2',
  'A4:2 G4:2 E4:2 C4:2 D4:4 -:4',
];

/** `tok` lists the bars where a wood block fills the hiccup. A `still` section goes on tiptoe.
    Where the whistle has the `lead`, the lute plays softly under it and answers in its rests. */
export const SONG = [
  {
    name: 'A',
    chords: ['Dm', 'G', 'F C', 'Dm Am', 'Dm Am', 'C', 'F Am', 'Am Dm'],
    lute: [...HOOK, ...CLIMB],
    whistle: ['-:16', '-:16', '-:16', '-:4 F5:2 D5:2 -:8', '-:16', '-:16', '-:16', '-:10 C5:2 A4:4'],
    tok: [0, 1, 4, 5],
  },
  {
    name: "A'",
    lead: 'whistle',
    chords: ['Dm', 'G', 'F C', 'Dm Am', 'Dm Am', 'C', 'F Am', 'G Dm'],
    lute: [
      '-:4 D4:2 F4:2 A4:2 -:2 F4:2 D4:2',
      '-:4 B3:2 D4:2 B4:2 -:2 D4:2 B3:2',
      '-:2 F4:2 A4:2 C4:2 G4:4 E4:2 G4:2',
      '-:4 A4:2 F4:2 D4:2 -:2 E4:4',
      '-:4 D4:2 F4:2 A4:2 -:2 E4:2 A4:2',
      '-:4 E4:2 G4:2 C5:2 -:2 G4:2 C4:2',
      '-:4 A4:2 C5:2 C5:2 A4:2 E4:2 A4:2',
      'D4:4 B3:2 G4:2 D4:2 F4:2 A4:2 D4:2',
    ],
    whistle: [
      HOOK[0],
      'B4:3 G4:1 D5:2 G4:2 -:2 A4:2 G4:4',
      'A4:3 F4:1 C5:2 F5:2 E5:4 D5:2 C5:2',
      'D5:4 -:6 G#4*:2 A4:4',
      CLIMB[0],
      CLIMB[1],
      'F5:3 E5:1 D5:2 F5:2 E5:2 C5:2 A4:2 C5:2',
      'B4:2 G4:2 A4:2 C5:2 D5:8',
    ],
    tok: [0, 1, 4, 5],
  },
  {
    name: 'B',
    lead: 'whistle',
    chords: ['F', 'C', 'G', 'Dm', 'F', 'C', 'G', 'Am'],
    lute: [
      '-:2 F4:2 A4:2 F4:2 -:2 F4:2 A4:2 F4:2',
      '-:2 G4:2 C5:2 G4:2 -:2 E4:2 G4:2 E4:2',
      '-:2 D4:2 G4:2 D4:2 -:2 D4:2 G4:2 D4:2',
      '-:8 D5:3 A4:1 F4:2 A4:2',
      '-:2 F4:2 A4:2 F4:2 -:2 F4:2 A4:2 F4:2',
      '-:2 G4:2 C5:2 G4:2 -:2 E4:2 G4:2 C5:2',
      '-:2 D4:2 G4:2 D4:2 B4:2 -:2 G4:2 B3:2',
      '-:8 E5:3 C5:1 A4:2 C5:2',
    ],
    whistle: [
      'C5:6 A4:2 C5:4 F5:4',
      'E5:6 D5:2 C5:4 G4:4',
      'B4:6 G4:2 B4:4 D5:4',
      'A4:8 -:8',
      'C5:6 A4:2 C5:4 F5:4',
      'G5:6 E5:2 D5:2 E5:2 C5:4',
      'D5:3 B4:1 G4:2 B4:2 -:2 C5:2 D5:4',
      'E5:8 -:8',
    ],
    tok: [6],
  },
  {
    name: 'Bridge',
    still: true,
    chords: ['Dm', 'Am', 'G', 'A'],
    lute: [
      'D4:2 -:2 E4:2 -:2 F4:2 -:2 G#4*:2 -:2',
      'A4:4 -:12',
      'G4:2 -:2 A4:2 -:2 B4:2 -:2 D5:2 -:2',
      'A4:3 E4:1 C#4*:2 E4:2 -:2 G#4*:2 A4:4',
    ],
    whistle: ['-:16', '-:10 D#5*:2 E5:4', '-:16', '-:10 B4:2 C#5*:4'],
    tok: [1, 3],
  },
  {
    name: "A''",
    chords: ['Dm', 'G', 'F C', 'Dm Am', 'Dm Am', 'C', 'F Am', 'Am Dm'],
    lute: [
      HOOK[0],
      'B4:3 G4:1 D4:2 G4:2 -:2 A4:1 B4:1 G4:4',
      'A4:3 F4:1 C4:2 F4:2 E4:1 F4:1 G4:2 E4:2 C4:2',
      HOOK[3],
      CLIMB[0],
      'E5:2 F5:1 E5:1 C5:2 G4:2 -:2 D5:2 E5:4',
      CLIMB[2],
      'A4:2 G4:2 E4:2 C4:2 D4:4 A4:2 C5:2',
    ],
    whistle: [
      'F5:4 D5:4 -:2 D5:2 F5:4',
      'D5:4 B4:4 -:2 C5:2 B4:4',
      'C5:4 A4:4 C5:4 G4:4',
      '-:4 F5:2 D5:2 -:2 B4:2 C5:4',
      'F5:4 D5:4 -:2 D5:2 E5:4',
      'G5:4 E5:4 -:2 F5:2 G5:4',
      'A5:6 F5:2 E5:2 C5:2 G5:2 E5:2',
      'C5:2 B4:2 G4:2 E4:2 F4:4 -:4',
    ],
    tok: [0, 1, 4, 5],
  },
];

/** The short endings: the figure lands in a major key, or falls down the stairs. */
export const ENDINGS = {
  win: {
    bpm: 112,
    chords: ['G A', 'D'],
    lute: ['D5:3 B4:1 G4:2 B4:2 -:2 C#5*:2 E5:4', 'D5:3 A4:1 F#4*:2 A4:2 D5:8'],
    whistle: ['G5:3 D5:1 B4:2 D5:2 -:2 E5:2 G5:4', 'F#5*:16'],
    tok: [0],
  },
  loss: {
    bpm: 88,
    still: true,
    chords: ['Dm', 'A Dm'],
    lute: ['D5:3 A4:1 F4:2 D4:2 -:8', '-:16'],
    whistle: ['-:8 F4:4 E4:4', 'D#4*:4 D4>:12'],
    tok: [],
  },
};

/** Bass root, bass fifth and the notes of the strum. */
export const CHORDS = {
  Dm: ['D3', 'A2', 'A3 D4 F4'],
  G: ['G2', 'D3', 'G3 B3 D4'],
  F: ['F2', 'C3', 'A3 C4 F4'],
  C: ['C3', 'G2', 'G3 C4 E4'],
  Am: ['A2', 'E3', 'A3 C4 E4'],
  A: ['A2', 'E3', 'A3 C#4 E4'],
  D: ['D3', 'A2', 'A3 D4 F#4'],
};

/** The same tune four ways: menu, match, and two steps up as the match heats up.
    Bass: R root, 5 fifth. Strum: s. Drum: D deep, t light. `last` closes a section. */
export const LEVELS = [
  {
    bpm: 104,
    bass: 'R.......5.......',
    strum: '....s.......s...',
    drum: 'D.....t.....t...',
    last: 'D.....t...t.t.t.',
    shake: '................',
  },
  {
    bpm: 118,
    bass: 'R.....R.5.....R.',
    strum: '..s...s...s...s.',
    drum: 'D..t..t.D..t..t.',
    last: 'D..t..t.D.ttD.tt',
    shake: '................',
  },
  {
    bpm: 118,
    bass: 'R...R.R.5...5.R.',
    strum: '..s...s...s...s.',
    drum: 'D..tt.t.D..tt.t.',
    last: 'D..tt.t.D.ttD.tt',
    shake: 's.s.s.s.s.s.s.s.',
  },
  {
    bpm: 118,
    bass: 'R.R.5.R.R.R.5.R.',
    strum: '..s.s.s...s.s.s.',
    drum: 'D..tD.t.D.ttD.tt',
    last: 'D..tD.ttDtttDttt',
    shake: 'ssssssssssssssss',
    octave: true,
  },
];
/** Still sections: alone in the menu, with a heartbeat in a match. */
const TIPTOE = [
  { bass: 'R...............', strum: '................', drum: 't...t...t...t...' },
  { bass: 'R.....R.........', strum: '................', drum: 'D..tt...t...t.t.' },
];

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** Note name to MIDI number: A4 is 69. */
export const midi = name => NAMES.indexOf(name.slice(0, -1)) + 12 * (+name.slice(-1) + 1);

/** One bar of text to notes: { at, len, m, name, passing, sag }. */
export function read(bar) {
  let at = 0;
  return bar.split(' ').flatMap(word => {
    const [, name, passing, sag, n] = word.match(/^([A-G]#?\d|-)(\*?)(>?):(\d+)$/) || [];
    if (!n) throw Error(`Cannot read ${word} in ${bar}`);
    const len = +n,
      note = { at, len, name, m: name === '-' ? 0 : midi(name), passing: !!passing, sag: !!sag };
    at += len;
    return name === '-' ? [] : [note];
  });
}

const compile = part =>
  part.chords.map((names, i) => {
    const pair = names.split(' ').map(k => CHORDS[k]);
    return {
      lute: read(part.lute[i]),
      whistle: read(part.whistle[i]),
      // The second chord of a bar starts on the third beat
      chord: step => pair[step < 8 ? 0 : pair.length - 1],
      changes: pair.length > 1,
      tok: part.tok.includes(i),
      still: !!part.still,
      led: part.lead === 'whistle',
      last: i === part.chords.length - 1,
      first: i === 0,
    };
  });
const BARS = SONG.flatMap(compile);
const FINALS = Object.fromEntries(Object.entries(ENDINGS).map(([k, part]) => [k, compile(part)]));
export const LENGTH = BARS.length;

/* ---------- Instruments, drawn once into buffers ---------- */
const hz = m => 440 * 2 ** ((m - 69) / 12);

function dice(seed) {
  let s = seed | 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 2 ** 31 - 1;
  };
}

/** Same loudness for every note, whatever its pitch. */
function level(d, rate, target) {
  const n = Math.min(d.length, Math.round(rate * 0.25));
  let sum = 0;
  for (let i = 0; i < n; i++) sum += d[i] * d[i];
  const k = target / Math.sqrt(sum / n || 1),
    fade = Math.round(rate * 0.03);
  for (let i = 0; i < d.length; i++) d[i] *= k * Math.min(1, (d.length - i - 1) / fade);
  return d;
}

/** A plucked string: a loop as long as the wave, a little darker at every pass (Karplus-Strong). */
function string(d, rate, f, { seconds, dark, noise, seed, detune = 0, late = 0, force = 1 }) {
  const period = rate / (f * 2 ** (detune / 1200)),
    n = Math.floor(period - dark - 0.3),
    rest = period - dark - n,
    c = (1 - rest) / (1 + rest),
    keep = 10 ** (-3 / (f * seconds)),
    rnd = dice(seed),
    loop = new Float32Array(n);
  // The shape of a string pulled near its end, from its middle so that it starts in silence, and a little nail
  let nail = 0;
  for (let i = 0; i < n; i++) {
    const x = (i / n + 0.085) % 1;
    nail += 0.4 * (rnd() - nail);
    loop[i] = (x < 0.17 ? x / 0.17 : (1 - x) / 0.83) - 0.5 + nail * noise * Math.min(1, i / 12);
  }
  let last = 0,
    in1 = 0,
    out1 = 0;
  for (let i = late, k = 0; i < d.length; i++) {
    const v = loop[k],
      soft = keep * ((1 - dark) * v + dark * last),
      out = c * soft + in1 - c * out1;
    last = v;
    in1 = soft;
    out1 = out;
    loop[k] = out;
    d[i] += v * force;
    if (++k === n) k = 0;
  }
}

function lute(rate, m) {
  const d = new Float32Array(Math.round(rate * 1.3)),
    f = hz(m),
    voice = { seconds: 2.6 - (m - 57) * 0.035, dark: 0.22 - (m - 55) * 0.005, noise: 0.14 };
  // Lutes have strings in pairs, never perfectly in tune
  string(d, rate, f, { ...voice, seed: m * 77 + 1, detune: -1 });
  string(d, rate, f, { ...voice, seed: m * 91 + 5, detune: 3, late: Math.round(rate * 0.004), force: 0.5 });
  const edge = Math.round(rate * 0.0015);
  for (let i = 0; i < edge; i++) d[i] *= i / edge;
  return level(d, rate, 0.2);
}

function bass(rate, m) {
  const d = new Float32Array(Math.round(rate * 1.1));
  string(d, rate, hz(m), { seconds: 1.5, dark: 0.25, noise: 0.08, seed: m * 53 + 3 });
  const edge = Math.round(rate * 0.003);
  for (let i = 0; i < edge; i++) d[i] *= i / edge;
  return level(d, rate, 0.2);
}

let wave = null;
/** A wooden whistle with a bit of reed: one drawn wave, breath, a late vibrato. */
function whistle(rate, m) {
  if (!wave) {
    wave = new Float32Array(2049);
    [1, 0.34, 0.3, 0.1, 0.09, 0.03, 0.02].forEach((a, h) => {
      for (let i = 0; i < 2049; i++) wave[i] += a * Math.sin((2 * Math.PI * (h + 1) * i) / 2048);
    });
  }
  const d = new Float32Array(Math.round(rate * 2.2)),
    f = hz(m),
    rnd = dice(m * 31 + 7),
    pull = 1 - Math.exp((-2 * Math.PI * f * 2) / rate);
  let x = 0,
    go = 0,
    breath = 0,
    air = 0,
    slow = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    // Pitch and breath move slowly, so they are worked out once in a while
    if (i % 32 === 0) {
      const scoop = -0.018 * Math.exp(-t / 0.018),
        vibrato = 0.006 * Math.min(1, Math.max(0, t - 0.22) / 0.3) * Math.sin(2 * Math.PI * 5.3 * t);
      go = (f * (1 + scoop + vibrato) * 2048) / rate;
      breath = 0.1 + 0.5 * Math.exp(-t / 0.025);
    }
    x += go;
    if (x >= 2048) x -= 2048;
    const k = x | 0,
      tone = wave[k] + (wave[k + 1] - wave[k]) * (x - k);
    air += pull * (rnd() - air);
    slow += pull * 0.3 * (air - slow);
    d[i] = Math.min(1, t / 0.028) * tone + (air - slow) * breath * Math.min(1, t / 0.004);
  }
  return level(d, rate, 0.2);
}

/** Hand drum (D deep, t light), shaker (s) and wood block (k). */
function drum(rate, k) {
  const [seconds, target] = { D: [0.34, 0.1], t: [0.12, 0.1], s: [0.07, 0.05], k: [0.11, 0.08] }[k],
    d = new Float32Array(Math.round(rate * seconds)),
    rnd = dice(k.charCodeAt(0) * 991),
    // How much of the noise passes: dull skin, clear nail, thin seeds
    pull = 1 - Math.exp((-2 * Math.PI * { D: 500, t: 2600, s: 6500, k: 1500 }[k]) / rate);
  let x = 0,
    low = 0,
    lower = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    low += pull * (rnd() - low);
    lower += pull * 0.4 * (low - lower);
    const hiss = low - lower;
    if (k === 'D') {
      x += (92 + 70 * Math.exp(-t / 0.03)) / rate;
      d[i] = Math.sin(2 * Math.PI * x) * Math.exp(-t / 0.085) + hiss * 1.2 * Math.exp(-t / 0.012);
    } else if (k === 't')
      d[i] = hiss * Math.exp(-t / 0.018) + 0.25 * Math.sin(2 * Math.PI * 370 * t) * Math.exp(-t / 0.025);
    else if (k === 's') d[i] = hiss * Math.min(1, t / 0.012) * Math.exp(-t / 0.018);
    else
      d[i] =
        (Math.sin(2 * Math.PI * 830 * t) + 0.6 * Math.sin(2 * Math.PI * 1270 * t)) * Math.exp(-t / 0.016) + hiss * 0.1;
    d[i] *= Math.min(1, t / 0.002);
  }
  let top = 0;
  for (const v of d) top = Math.max(top, Math.abs(v));
  const fade = Math.round(rate * 0.01);
  for (let i = 0; i < d.length; i++) d[i] *= ((target * 4) / top) * Math.min(1, (d.length - i - 1) / fade);
  return d;
}

/** The sound of a small tavern room. */
function room(ctx) {
  const n = Math.round(ctx.sampleRate * 0.9),
    b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch),
      rnd = dice(1234 + ch * 777);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const t = i / ctx.sampleRate;
      low += (0.5 - 0.35 * Math.min(1, t / 0.5)) * (rnd() - low);
      d[i] = t < 0.008 ? 0 : low * Math.exp(-t / 0.16) * Math.min(1, (n - i) / 2000);
    }
  }
  return b;
}

/* ---------- The player ---------- */
const AHEAD = 0.2;
const MOST = 48;
/** Loudness, place from left to right, and share sent to the room. */
const MIX = {
  lute: [0.34, -0.18, 0.22],
  whistle: [0.2, 0.22, 0.3],
  strum: [0.2, 0.35, 0.2],
  bass: [0.27, 0, 0.05],
  drum: [0.42, -0.05, 0.12],
};
const VOLUME = 0.1;
export const DRAW = { lute, whistle, strum: lute, bass };

const clamp = v => Math.max(0, Math.min(1, v));

/** Everything the player may need, so that no note is drawn in the middle of a match. */
function wanted() {
  const all = new Set(['drum D', 'drum t', 'drum s', 'drum k']);
  for (const b of [...BARS, ...FINALS.win, ...FINALS.loss]) {
    for (const n of b.lute) all.add('lute ' + n.m).add('lute ' + (n.m + 12));
    for (const n of b.whistle) all.add('whistle ' + n.m);
  }
  for (const [root, fifth, notes] of Object.values(CHORDS)) {
    all.add('bass ' + midi(root)).add('bass ' + midi(fifth));
    for (const n of notes.split(' ')) all.add('lute ' + midi(n));
  }
  return [...all];
}

/** Plays the tune into a context. `pump` is called often, and plans a moment ahead with the audio clock. */
export function createPlayer(ctx, out = ctx.destination) {
  const buffers = new Map(),
    todo = wanted(),
    live = new Set(),
    master = ctx.createGain(),
    echo = ctx.createConvolver(),
    voices = {};
  echo.buffer = room(ctx);
  echo.connect(master);
  master.gain.value = VOLUME;
  for (const [k, [gain, pan, wet]] of Object.entries(MIX)) {
    const input = (voices[k] = ctx.createGain()),
      send = ctx.createGain();
    input.gain.value = gain;
    send.gain.value = wet;
    if (ctx.createStereoPanner) {
      const place = ctx.createStereoPanner();
      place.pan.value = pan;
      input.connect(place).connect(master);
    } else input.connect(master);
    input.connect(send).connect(echo);
  }

  let on = false,
    joined = false,
    quiet = 0,
    clock = 0, // when the next step sounds
    step = 0,
    bar = 0,
    heat = 0,
    screen = 'menu',
    ending = null, // name of the ending that plays instead of the tune
    seen = null; // the ending already answered
  let now = null; // what plays in this bar

  function buffer(key) {
    let b = buffers.get(key);
    if (!b) {
      const [kind, what] = key.split(' '),
        d = kind === 'drum' ? drum(ctx.sampleRate, what) : DRAW[kind](ctx.sampleRate, +what);
      b = ctx.createBuffer(1, d.length, ctx.sampleRate);
      b.getChannelData(0).set(d);
      buffers.set(key, b);
    }
    return b;
  }

  function sound(voice, key, at, gain, hold = 0, sag = false) {
    if (live.size >= MOST) return;
    const s = ctx.createBufferSource(),
      g = ctx.createGain();
    s.buffer = buffer(key);
    g.gain.setValueAtTime(gain, at);
    let end = at + s.buffer.duration;
    if (hold && at + hold < end) {
      // Lets go of the note softly
      const tail = voice === 'whistle' ? 0.05 : 0.12;
      g.gain.setValueAtTime(gain, at + hold);
      g.gain.linearRampToValueAtTime(0, at + hold + tail);
      end = at + hold + tail;
    }
    if (sag) {
      s.playbackRate.setValueAtTime(1, at + 0.25);
      s.playbackRate.exponentialRampToValueAtTime(0.7, at + hold);
    }
    s.connect(g).connect(voices[voice]);
    const item = { s, g };
    live.add(item);
    s.onended = () => {
      s.disconnect();
      g.disconnect();
      live.delete(item);
    };
    s.start(at);
    s.stop(end + 0.01);
  }

  /** The mood changes only here, on the first step of a bar. */
  function newBar(state) {
    if (ending && (state.end !== seen || bar >= FINALS[ending].length)) {
      ending = null;
      bar = 0;
    }
    if (state.screen !== screen) {
      screen = state.screen;
      // A match begins with the hook
      if (screen === 'match') bar = 0;
    }
    const h = state.heat || 0;
    if (screen !== 'match' || state.end) heat = 0;
    else {
      // Once up, a little drop is not enough to go down again
      const was = heat;
      heat = 1 + (h > (was > 1 ? 0.25 : 0.35)) + (h > (was > 2 ? 0.6 : 0.7));
    }
    const at = LEVELS[heat],
      b = ending ? FINALS[ending][bar] : BARS[(bar %= LENGTH)];
    now = {
      ...b,
      heat,
      bass: at.bass,
      strum: at.strum,
      drum: b.last ? at.last : at.drum,
      shake: at.shake,
      octave: at.octave,
      long: 15 / (ending ? ENDINGS[ending].bpm : at.bpm),
      ...(b.still && TIPTOE[heat ? 1 : 0]),
      ...(ending === 'win' && LEVELS[1]),
    };
  }

  function playStep(at) {
    const { long } = now,
      // The hand of a person: off steps a little late, no two notes the same
      wobble = (((bar * 16 + step) * 7919) % 13) / 13,
      t = at + (step % 2 ? long * 0.12 : 0) + wobble * 0.005,
      weight = (step % 8 ? (step % 4 ? 0.8 : 0.9) : 1) * (0.92 + 0.12 * wobble);
    const under = now.led && now.whistle.some(n => n.at <= step && step < n.at + n.len);
    for (const n of now.lute)
      if (n.at === step) {
        sound('lute', 'lute ' + n.m, t, weight * (under ? 0.5 : 1), n.len * long * (now.still ? 0.7 : 1.6));
        if (now.octave) sound('lute', 'lute ' + (n.m + 12), t + 0.008, weight * 0.3, n.len * long);
      }
    for (const n of now.whistle)
      if (n.at === step)
        sound('whistle', 'whistle ' + n.m, t, weight * (now.led ? 1.2 : 1), n.len * long * 0.86, n.sag);
    const [root, fifth, notes] = now.chord(step);
    if (now.bass[step] !== '.') {
      const up = now.bass[step] === '5' && !(now.changes && step === 8);
      sound('bass', 'bass ' + midi(up ? fifth : root), t, weight, long * (now.heat ? 3 : 7));
    }
    if (now.strum[step] === 's')
      notes
        .split(' ')
        .forEach((n, i) => sound('strum', 'lute ' + midi(n), t + i * 0.011, weight * (1 - i * 0.1), long * 1.5));
    if (now.drum[step] !== '.') sound('drum', 'drum ' + now.drum[step], t, weight * (now.heat ? 1 : 0.6));
    if (now.shake[step] === 's') sound('drum', 'drum s', t, step % 4 === 2 ? 1 : 0.55);
    if (now.tok && step === 8) sound('drum', 'drum k', t, 0.8);
  }

  /** Fades out in a blink, and leaves nothing running. */
  function hush() {
    const t = ctx.currentTime;
    if (on) {
      on = false;
      quiet = t + 0.12;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(VOLUME, t);
      master.gain.linearRampToValueAtTime(0, t + 0.04);
      for (const { s } of live) s.stop(t + 0.05);
      // Next time from the start of this part
      while (bar > 0 && !BARS[bar % LENGTH].first) bar--;
      if (ending) bar = 0;
      ending = null;
    } else if (joined && t > quiet) {
      joined = false;
      master.disconnect();
    }
  }

  function pump(state) {
    if (state.muted || state.hidden) return hush();
    if (todo.length) return void buffer(todo.pop());
    const t = ctx.currentTime;
    if (!on) {
      if (t < quiet) return;
      on = true;
      if (!joined) master.connect(out);
      joined = true;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(VOLUME, t);
      clock = t + 0.06;
      step = 0;
      seen = state.end || null;
    }
    if ((state.end || null) !== seen && step % 4 === 0) {
      seen = state.end || null;
      if (seen) {
        // An ending does not wait for the bar, only for the beat
        ending = seen;
        bar = step = 0;
      }
    }
    while (clock < t + AHEAD) {
      if (!step) newBar(state);
      // After a long frame the steps that are gone stay silent, and the beat goes on
      if (clock >= t) playStep(clock);
      clock += now.long;
      if (++step === STEPS) {
        step = 0;
        bar++;
      }
      if ((state.end || null) !== seen) break;
    }
  }

  return {
    pump,
    hush,
    get live() {
      return live.size;
    },
    get state() {
      return { on, bar, step, heat, ending, clock, ready: !todo.length };
    },
  };
}

/* ---------- The game ---------- */
let player = null;

/** Call it at every frame with { screen: 'menu' | 'match', heat: 0..1, end: null | 'win' | 'loss', muted, hidden }. */
export function music(state) {
  const ctx = context();
  if (!ctx || ctx.state !== 'running') return;
  if (!player) {
    if (state.muted) return;
    player = createPlayer(ctx);
    // Frames stop with the page, so the last word comes from here
    document.addEventListener('visibilitychange', () => document.hidden && player.hush());
  }
  player.pump(state);
}

/** What the tune should feel: calm outside a match and after your part in it, hot in a small storm or a near end. */
export function moodOf(w, me, mode) {
  if (mode !== 'match' || !me || !w || w.practice || w.booth) return { screen: 'menu', heat: 0, end: null };
  const gone = w.mages.filter(m => !m.alive).length / w.mages.length,
    storm = 1 - w.ring / ARENA[w.map].r0;
  return {
    screen: 'match',
    heat: Math.max(clamp((storm - 0.35) / 0.5), clamp((gone - 0.5) / 0.45)),
    end: !me.alive ? 'loss' : w.over ? 'win' : null,
  };
}
