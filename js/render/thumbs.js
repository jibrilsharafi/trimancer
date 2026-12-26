// Small pictures of hats, beards and pets, taken once from the real 3D parts.
import { style } from './gear.js';
import { makePet } from './pet.js';
import { R3 } from './scene.js';

const SIZE = 192; // the page shows them smaller, which also smooths the edges
const taken = new Map();
let studio = null;

function setUp() {
  const { T } = R3,
    scene = new T.Scene(),
    sun = new T.DirectionalLight(0xffe2b0, 0.7),
    canvas = document.createElement('canvas');
  sun.position.set(-6, 10, 14);
  scene.add(new T.HemisphereLight(0xfff0d0, 0x4a7c82, 0.9), sun);
  canvas.width = canvas.height = SIZE;
  return { scene, canvas, cam: new T.PerspectiveCamera(20, 1, 1, 60), target: new T.WebGLRenderTarget(SIZE, SIZE) };
}

/** Takes a picture of a group, as large as it fits. focus: the part that decides how close. */
function shoot(group, focus = group) {
  const { T, ren } = R3,
    { scene, canvas, cam, target } = (studio ??= setUp());
  group.rotation.y = 0.35;
  scene.add(group);
  scene.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(focus),
    middle = box.getCenter(new T.Vector3()),
    size = box.getSize(new T.Vector3()),
    far = Math.max(size.x, size.y) * 0.45 / Math.tan(Math.PI / 18) + size.z / 2;
  cam.position.set(middle.x, middle.y + far * 0.2, middle.z + far * 0.98);
  cam.lookAt(middle);
  ren.setClearColor(0, 0);
  ren.setRenderTarget(target);
  ren.clear();
  ren.render(scene, cam);
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  ren.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, pixels);
  ren.setRenderTarget(null);
  scene.remove(group);
  const row = SIZE * 4,
    image = new ImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) image.data.set(pixels.subarray(y * row, (y + 1) * row), (SIZE - 1 - y) * row); // it comes upside down
  canvas.getContext('2d').putImageData(image, 0, 0);
  return canvas.toDataURL();
}

const once = (key, take) => {
  if (!taken.has(key)) taken.set(key, take());
  return taken.get(key);
};

/** A hat on a head, in the color of this robe. */
export const hatPicture = (hat, robe) =>
  once(`hat ${hat} ${robe}`, () => {
    const g = new R3.T.Group();
    return shoot(g, style(g, { robe, hat, beard: 0, beardColor: 0 }, 0, false).crest);
  });

/** A beard on a head without a hat. */
export const beardPicture = (beard, beardColor, robe) =>
  once(`beard ${beard} ${beardColor} ${robe}`, () => {
    const g = new R3.T.Group(),
      frame = new R3.T.Mesh(new R3.T.BoxGeometry(1.5, 1.75, 0.8));
    g.remove(style(g, { robe, hat: 0, beard, beardColor }, 0, false).crest);
    frame.position.y = 1.1;
    return shoot(g, frame);
  });

export const petPicture = kind =>
  once(`pet ${kind}`, () => {
    const g = new R3.T.Group();
    makePet(kind, g, { x: 0, z: 0, fx: 0, fz: 1 });
    const pet = g.children.at(-1); // the golem's shield comes before it
    for (const o of [...pet.children]) if (o.isSprite) pet.remove(o);
    pet.position.set(0, 0, 0);
    return shoot(pet);
  });
