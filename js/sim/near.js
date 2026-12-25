// Short lists of what stands around each mage, so a tick does not go through the whole map 70 times.
const STRIDE = 4, // a list lasts until its mage has moved this far
  MARGIN = STRIDE + 3; // room for the largest reach asked for, plus one tick of movement

const listOf = () => new WeakMap();
const ROCKS = listOf(),
  AREAS = listOf();

function near(cache, all, m) {
  const c = cache.get(m);
  if (c && c.all === all && c.n === all.length && Math.abs(m.x - c.x) < STRIDE && Math.abs(m.z - c.z) < STRIDE)
    return c.list;
  const list = all.filter(o => Math.abs(o.x - m.x) < o.r + MARGIN && Math.abs(o.z - m.z) < o.r + MARGIN);
  cache.set(m, { all, n: all.length, x: m.x, z: m.z, list });
  return list;
}

/** In map order, like the full lists. Reach: up to 2 m beyond the edge of a rock or area. */
export const rocksNear = (w, m) => near(ROCKS, w.rocks, m);
export const areasNear = (w, m) => near(AREAS, w.areas, m);

/** filter() that keeps the same array when nothing has to go. */
export const keep = (list, ok) => (list.every(ok) ? list : list.filter(ok));
