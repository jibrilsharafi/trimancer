// How many pixels to draw: as many as the screen has, fewer while the device cannot keep up.
export const STEP = Math.sqrt(2 / 3); // each step down draws a third fewer pixels
const SLOW = 22, // milliseconds a frame: under 45 a second
  LOOK = 1000, // frames are judged a second at a time
  FIRST = 5000, // how long it must run well before trying a step up
  AGAIN = 30000, // the same after a step up failed, and twice as long at each failure
  LONGEST = 300000;

/** Pixels to draw for each CSS pixel: the most worth drawing on this screen, and how many to start with. */
export function limits(width, height, dpr, touch) {
  const fit = pixels => Math.sqrt(pixels / (width * height)),
    old = Math.min(dpr, 2);
  if (touch) return { top: Math.max(old, Math.min(dpr, fit(3.2e6))), start: old };
  // Computer screens have few pixels, so the picture is drawn larger and made smaller
  const top = Math.max(old, Math.min(dpr, fit(8.3e6)), Math.min(2, fit(4.5e6)));
  return { top, start: top };
}

/** Pixels for each CSS pixel of the names and bars. They are light to draw. */
export const sharpness = (width, height, dpr) => Math.max(Math.min(dpr, 2), Math.min(dpr, Math.sqrt(4e6 / (width * height))));

export function createPace() {
  let top = 1,
    level = -1, // steps under the top
    times = [],
    sum = 0,
    skip = 0,
    slow = 0, // slow seconds in a row
    good = 0, // milliseconds that ran well since the last change
    wait = FIRST,
    trial = null, // the change being judged: where it came from and how slow that was
    stuck = 0; // fewer pixels do not help while frames take this long
  const last = () => Math.max(0, Math.ceil(Math.log(top) / -Math.log(STEP) - 1e-9)),
    clear = () => {
      times = [];
      sum = 0;
    };
  const go = to => {
    level = to;
    skip = 8; // the first frames at a new size are slower
    slow = good = 0;
  };
  function judge(ms) {
    const t = trial;
    trial = null;
    if (ms < SLOW) stuck = 0;
    if (t?.up) {
      if (ms > t.ms * 1.12) {
        wait = Math.min(LONGEST, Math.max(AGAIN, wait * 2));
        return go(t.from);
      }
      wait = FIRST;
    } else if (t && ms > t.ms * 0.9) {
      // Not better with fewer pixels: a battery saver, or a slow processor. Try the fewest, then give the pixels back
      if (level < last()) {
        trial = t;
        return go(last());
      }
      stuck = t.ms;
      return go(t.from);
    } else if (t) wait = Math.max(AGAIN, wait);
    if (ms >= SLOW) {
      good = 0;
      slow++;
      if (level < last() && ms > stuck * 1.3 && (t || slow > 1)) {
        trial = { from: level, ms };
        go(level + 1);
      }
      return;
    }
    slow = 0;
    good += LOOK;
    if (level > 0 && good >= wait) {
      trial = { from: level, ms, up: true };
      go(level - 1);
    }
  }
  return {
    /** Pixels for each CSS pixel, now. */
    get ratio() {
      return Math.max(Math.min(1, top), top * STEP ** level);
    },
    /** The window has a new size. It keeps the steps already taken. */
    fit(to) {
      top = to.top;
      if (level < 0) for (level = 0; this.ratio > to.start + 0.05; ) level++;
      level = Math.min(level, last());
      trial = null;
      clear();
    },
    /** Forget the frames so far, for example after a pause. */
    rest() {
      clear();
      skip = 8;
    },
    /** One more frame, in milliseconds. True when the ratio changed. */
    frame(ms) {
      if (skip > 0) {
        skip--;
        return false;
      }
      times.push(ms);
      sum += ms;
      if (sum < LOOK) return false;
      // Without the slowest eighth, so that a hiccup does not count
      const kept = times.sort((a, b) => a - b).slice(0, Math.ceil(times.length * 0.875)),
        before = this.ratio;
      clear();
      judge(kept.reduce((a, b) => a + b) / kept.length);
      return this.ratio !== before;
    },
  };
}
