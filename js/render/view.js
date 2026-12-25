// How far the camera is. Every screen shows the same square metres of ground, only in its own shape:
// a phone upright sees farther ahead, one on its side sees farther to the sides.
export const GROUND = 1600; // square metres on screen, before the Range upgrades
export const TILT = { up: 0.86, back: 0.51 }; // where the camera is, for each metre of distance

/** The ground on screen from this distance, in metres from the point the camera looks at. th: tangent of half its angle. */
export function ground(distance, th, aspect) {
  const long = Math.hypot(TILT.up, TILT.back),
    sin = TILT.up / long,
    cos = TILT.back / long,
    edge = y => {
      const north = (y * th * distance * long) / (sin - y * th * cos); // y: 1 is the top of the screen, -1 the bottom
      return { north, half: (distance * long + north * cos) * th * aspect };
    },
    top = edge(1),
    bottom = edge(-1);
  return { ahead: top.north, behind: -bottom.north, side: top.half, area: (top.half + bottom.half) * (top.north - bottom.north) };
}

/** The distance that shows the same area on a screen of this shape. */
export const viewDistance = (th, aspect) => Math.sqrt(GROUND / ground(1, th, aspect).area);
