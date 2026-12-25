// What a player can see: the same circle of ground on every screen, so no device has an advantage.
// The camera goes as close as it can with the whole circle on screen. Outside it only the bare ground shows.
export const SIGHT = 14; // metres from the point the camera looks at, before the range upgrades
export const TILT = { up: 0.86, back: 0.51 }; // where the camera is, for each metre of distance
const EDGE = 0.97; // part of the screen the circle may fill

/** Where a point on the ground falls on screen, from -1 to 1. The camera looks at 0, 0. th: tangent of half its angle. */
export function project(x, z, distance, th, aspect) {
  const long = Math.hypot(TILT.up, TILT.back),
    sin = TILT.up / long,
    cos = TILT.back / long,
    depth = distance * long - z * cos; // points toward the camera are nearer
  return [x / (depth * th * aspect), (-z * sin) / (depth * th)];
}

const cache = new Map();
/** Camera for a circle of 1 metre: its distance, and how far north of the center it looks (negative is south). */
export function frame(th, aspect) {
  const key = `${th} ${aspect}`;
  if (cache.has(key)) return cache.get(key);
  // The best shift leaves the same room above and below the circle
  const center = distance => {
    let low = -1,
      high = 1;
    for (let i = 0; i < 40; i++) {
      const shift = (low + high) / 2, // the circle sits this much south of the point the camera looks at
        top = project(0, shift - 1, distance, th, aspect)[1],
        bottom = project(0, shift + 1, distance, th, aspect)[1];
      if (top + bottom > 0) low = shift;
      else high = shift;
    }
    return low;
  };
  const fits = distance => {
    const shift = center(distance);
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * 2 * Math.PI,
        [x, y] = project(Math.cos(a), shift + Math.sin(a), distance, th, aspect);
      if (Math.abs(x) > EDGE || Math.abs(y) > EDGE) return false;
    }
    return true;
  };
  let near = 1.2,
    away = 400;
  for (let i = 0; i < 40; i++) {
    const middle = (near + away) / 2;
    if (fits(middle)) away = middle;
    else near = middle;
  }
  const result = { distance: away, shift: center(away) };
  if (cache.size > 50) cache.clear();
  cache.set(key, result);
  return result;
}
