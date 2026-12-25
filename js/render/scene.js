// Renderer, camera, lights, ground and the reusable meshes, all kept in R3.
import * as SIM from '../sim/index.js';
import { HEX } from '../core/content.js';
import { $ } from '../core/dom.js';

export let R3 = null;

export function initScene() {
  const T = THREE,
    ren = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const sc = new T.Scene();
  sc.background = new T.Color(0x0f353c);
  sc.fog = new T.Fog(0x0f353c, 48, 105);
  const cam = new T.PerspectiveCamera(46, 1, 4, 260);
  sc.add(new T.HemisphereLight(0xfff0d0, 0x2a5c62, 0.8));
  const sun = new T.DirectionalLight(0xffe2b0, 0.75);
  sun.position.set(-12, 22, 8);
  sc.add(sun);
  // Ground: painted once on a canvas
  const c = document.createElement('canvas');
  c.width = c.height = 2048;
  const g = c.getContext('2d');
  let q = 7;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647,
    U = 1024 / 106;
  g.lineCap = 'round';
  const BC = {
    M: ['#4a8f6c', '#549b76', '#418262'],
    F: ['#54403f', '#624a46', '#483637'],
    W: ['#7f9fae', '#8aabb9', '#7494a3'],
    E: ['#8d6a46', '#987450', '#80603f'],
  };
  const el = (x, y, a, b, t) => {
    g.beginPath();
    g.ellipse(x, y, a, b, t, 0, 7);
    g.fill();
  };
  const paint = map => {
    q = 7 + map;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#54403f';
    g.fillRect(0, 0, 2048, 2048);
    g.translate(1024, 1024);
    for (let y = -1024; y < 1024; y += 16)
      for (let x = -1024; x < 1024; x += 16) {
        g.fillStyle = BC[SIM.biome((x + 8) / U, (y + 8) / U, map)][0];
        g.fillRect(x, y, 17, 17);
      }
    if (map === 0)
      ['F', 'W', 'E'].forEach((b, i) => {
        g.fillStyle = BC[b][0];
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, 1500, -Math.PI + i * 2.0944, -Math.PI + (i + 1) * 2.0944);
        g.fill();
      });
    if (map === 0) {
      g.fillStyle = BC.M[0];
    } else g.fillStyle = '#0000';
    g.beginPath();
    g.arc(0, 0, 20 * U, 0, 7);
    g.fill();
    for (let i = 0; i < 3400; i++) {
      const x = (r() - 0.5) * 2048,
        y = (r() - 0.5) * 2048,
        b = SIM.biome((x + (r() - 0.5) * 60) / U, (y + (r() - 0.5) * 60) / U, map);
      g.fillStyle = BC[b][i % 3];
      el(x, y, 12 + r() * 34, 7 + r() * 16, r() * 3);
    }
    g.lineCap = 'round';
    for (let i = 0; i < 150; i++) {
      const a = r() * 6.283,
        d = 300 + r() * 650;
      let x = Math.cos(a) * d,
        y = Math.sin(a) * d;
      const b = SIM.biome(x / U, y / U, map);
      if (b === 'M') continue;
      g.strokeStyle = { F: '#e0552e', W: '#a3c4d0', E: '#6e5236' }[b];
      g.lineWidth = b === 'F' ? 3 : 4;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (r() - 0.5) * 46;
        y += (r() - 0.5) * 46;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    if (map === 1)
      for (let i = 0; i < 900; i++) {
        const c = () => (-70 + 14 * ((r() * 11) | 0) + (r() - 0.5) * 3) * U,
          l = (r() - 0.5) * 150 * U,
          v = r() < 0.5;
        g.fillStyle = ['#8f8a70', '#7f8a72', '#9a9478'][i % 3];
        el(v ? c() : l, v ? l : c(), 7 + r() * 6, 6 + r() * 4, r());
      }
    if (map === 0)
      for (let k = 0; k < 3; k++) {
        g.save();
        g.rotate(-Math.PI + (k + 0.5) * 2.0944 - Math.PI / 2);
        g.fillStyle = '#8f8a70';
        for (let y = 80; y < 530; y += 22) el((r() - 0.5) * 16, y, 15 + r() * 6, 8, r() * 0.6 - 0.3);
        g.restore();
      }
  };
  paint(0);
  const tex = new T.CanvasTexture(c);
  tex.anisotropy = 4;
  const top = new T.Mesh(new T.BufferGeometry(), new T.MeshLambertMaterial({ map: tex }));
  top.rotation.x = -Math.PI / 2;
  sc.add(top);
  const cliff = new T.Mesh(top.geometry, new T.MeshPhongMaterial({ color: 0x6d5a48, flatShading: true, shininess: 0 }));
  sc.add(cliff);
  const ground = map => {
    const a = SIM.ARENA[map],
      g = a.r ? new T.CircleGeometry(a.hx + 4, 90) : new T.PlaneGeometry(a.hx * 2 + 8, a.hz * 2 + 8),
      p = g.attributes.position,
      u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) / 212, 0.5 + p.getY(i) / 212);
    top.geometry.dispose();
    cliff.geometry.dispose();
    top.geometry = g;
    cliff.geometry = a.r
      ? new T.CylinderGeometry(a.hx + 4, a.hx - 16, 18, 48, 2, true)
      : new T.BoxGeometry(a.hx * 2 + 8, 18, a.hz * 2 + 8);
    cliff.position.y = -9.05;
  };
  ground(0);
  const P = (col, o = {}) => new T.MeshPhongMaterial({ color: col, flatShading: true, shininess: 0, ...o }),
    B = (col, o = {}) => new T.MeshBasicMaterial({ color: col, ...o });
  const G = {
    unit: new T.CircleGeometry(1, 30).rotateX(-Math.PI / 2),
    rim: new T.RingGeometry(0.93, 1, 36).rotateX(-Math.PI / 2),
    swirl: new T.RingGeometry(0.72, 1, 24, 1, 0, 4.4).rotateX(-Math.PI / 2),
    box: new T.BoxGeometry(1, 1, 1),
    pad: new T.CylinderGeometry(1.5, 1.7, 0.3, 14),
    arrow: new T.ConeGeometry(0.55, 0.7, 3).rotateZ(-Math.PI / 2).scale(1, 0.25, 1),
    gem: new T.OctahedronGeometry(0.42, 0),
    cone: new T.ConeGeometry(0.5, 1, 5).translate(0, 0.5, 0),
    robe: new T.CylinderGeometry(0.28, 0.72, 1.25, 8),
    head: new T.IcosahedronGeometry(0.4, 1),
    brim: new T.CylinderGeometry(0.68, 0.72, 0.1, 10),
    hat: new T.ConeGeometry(0.45, 1.1, 8),
    tip: new T.ConeGeometry(0.2, 0.5, 6),
    nose: new T.ConeGeometry(0.24, 0.6, 5),
    staff: new T.CylinderGeometry(0.06, 0.06, 1.9, 5),
    orb: new T.IcosahedronGeometry(0.24, 0),
    mini: new T.IcosahedronGeometry(0.17, 0),
    disc: new T.CircleGeometry(0.8, 18).rotateX(-Math.PI / 2),
    F: new T.IcosahedronGeometry(1, 1),
    W: new T.TorusGeometry(1.15, 0.32, 5, 12, 2.5)
      .rotateZ(-1.25)
      .rotateX(Math.PI / 2)
      .scale(1, 1.7, 1)
      .translate(-0.75, 0, 0),
    E: new T.DodecahedronGeometry(1, 0),
  };
  const M = {
    lava: B(0xff6a26),
    hotlava: B(0xffc45a),
    crust: B(0x2a1a1c),
    ice: B(0x8fd9f2),
    iceRim: B(0xdff4fa),
    streak: B(0xd8f5ff),
    gold: B(0xffe08a),
    block: P(0xa9ecff, { transparent: true, opacity: 0.6 }),
    iceSpike: P(0xb9ecff, { emissive: 0x1f5f7a }),
    rockSpike: P(0x9a6b40),
    hot: B(0xfff0b0),
    foam: B(0xeafaff),
    F: B(0xff7a30),
    W: B(0x38b2f5, { transparent: true, opacity: 0.88 }),
    E: P(0xa8763f, { emissive: 0x3a2208 }),
    skin: P(0xf3c9a0),
    beard: P(0xf4efe2),
    wood: P(0x7a5230),
    sh: B(0x0b2a25, { transparent: true, opacity: 0.35, depthWrite: false }),
    o: { F: B(HEX.F), W: B(HEX.W), E: B(HEX.E) },
  };
  const COL = [0xf5efdf, 0xe85d8a, 0x7f63d8, 0x2b8f86, 0x6fc9d8, 0x3c5bd0, 0x9c3d54, 0x88b13c, 0xe9893b, 0x6b7a86];
  // Pools
  const N = 1100,
    parts = [],
    pm = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), B(0xffffff), N);
  pm.frustumCulled = false;
  for (let i = 0; i < N; i++) {
    parts.push({ l: 0 });
    pm.setColorAt(i, new T.Color(1, 1, 1));
  }
  sc.add(pm);
  const gm = new T.InstancedMesh(new T.OctahedronGeometry(0.3, 0), P(0xffe08a, { emissive: 0x8a6414 }), 400);
  gm.frustumCulled = false;
  sc.add(gm);
  // Darker ground outside the circle that every player sees, with a soft edge
  const dark = new T.Group();
  for (const [from, opacity] of [[1, 0.16], [1.03, 0.16], [1.06, 0.2]]) {
    const o = new T.Mesh(
      new T.RingGeometry(from, 14, 72, 1).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: 0x07191d, transparent: true, opacity, depthTest: false, depthWrite: false, fog: false }),
    );
    o.renderOrder = 50;
    o.frustumCulled = false;
    dark.add(o);
  }
  sc.add(dark);
  const gc = document.createElement('canvas');
  gc.width = gc.height = 64;
  const gg = gc.getContext('2d'),
    gr = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, '#fff');
  gr.addColorStop(0.25, '#ffffffb0');
  gr.addColorStop(0.6, '#ffffff30');
  gr.addColorStop(1, '#fff0');
  gg.fillStyle = gr;
  gg.fillRect(0, 0, 64, 64);
  const glowT = new T.CanvasTexture(gc),
    glow = hex =>
      new T.SpriteMaterial({
        map: glowT,
        color: hex,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
        fog: false,
      });
  const flashes = [...Array(40)].map(() => {
    const s = new T.Sprite(glow(0xffffff));
    s.visible = false;
    s.l = 0;
    sc.add(s);
    return s;
  });
  const marks = [...Array(26)].map(() => {
    const m = new T.Mesh(G.disc, B(0x0b1f1c, { transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false;
    m.l = 0;
    sc.add(m);
    return m;
  });
  const spikes = [...Array(110)].map(() => {
    const m = new T.Mesh(G.cone, M.rockSpike);
    m.visible = false;
    sc.add(m);
    return m;
  });
  const hs = new T.Shape();
  hs.moveTo(0, -0.62);
  hs.bezierCurveTo(-0.25, -0.35, -0.72, -0.05, -0.72, 0.3);
  hs.bezierCurveTo(-0.72, 0.78, -0.15, 0.78, 0, 0.38);
  hs.bezierCurveTo(0.15, 0.78, 0.72, 0.78, 0.72, 0.3);
  hs.bezierCurveTo(0.72, -0.05, 0.25, -0.35, 0, -0.62);
  const hg = new T.ExtrudeGeometry(hs, {
      depth: 0.28,
      bevelEnabled: true,
      bevelSize: 0.07,
      bevelThickness: 0.07,
      bevelSegments: 1,
      curveSegments: 6,
    })
      .translate(0, 0, -0.14)
      .rotateX(-0.75),
    hearts = [...Array(48)].map(() => {
      const m = new T.Mesh(hg, P(0xff3f74, { emissive: 0x7a0c30 }));
      m.visible = false;
      const s = new T.Sprite(glow(0xff5c8a));
      s.scale.setScalar(3);
      m.add(s);
      sc.add(m);
      return m;
    });
  const rings = [...Array(26)].map(() => {
    const m = new T.Mesh(
      new T.RingGeometry(0.78, 1, 28).rotateX(-Math.PI / 2),
      B(0xffffff, { transparent: true, depthWrite: false }),
    );
    m.visible = false;
    m.l = 0;
    sc.add(m);
    return m;
  });
  const storm = new T.Mesh(
    new T.RingGeometry(1, 170, 80, 1).rotateX(-Math.PI / 2),
    B(0x4a1838, { transparent: true, opacity: 0.6, depthWrite: false }),
  );
  storm.position.y = 0.17;
  sc.add(storm);
  const wall = new T.Mesh(
    new T.CylinderGeometry(1, 1, 3.4, 72, 1, true),
    B(0xff7ab0, { transparent: true, opacity: 0.26, side: T.DoubleSide, depthWrite: false }),
  );
  wall.position.y = 1.7;
  sc.add(wall);
  // Under your mage: a ring with an arrow on its edge, pointing where the spell will go
  const gold = B(0xffe08a, { transparent: true, opacity: 0.95, depthWrite: false, side: T.DoubleSide }),
    mine = new T.Group();
  mine.add(new T.Mesh(new T.RingGeometry(1.08, 1.24, 32).rotateX(-Math.PI / 2), gold)); // its arrow is in overlay.js, over the names
  sc.add(mine);
  const world = new T.Group();
  sc.add(world);
  R3 = {
    map: 0,
    paint: m => {
      paint(m);
      ground(m);
      tex.needsUpdate = true;
    },
    T,
    ren,
    sc,
    cam,
    G,
    M,
    P,
    COL,
    parts,
    pm,
    gm,
    rings,
    storm,
    wall,
    hearts,
    spikes,
    si: 0,
    zp: { disc: [], rim: [], met: [], swirl: [] },
    rk: new Map(),
    sh: [],
    glow,
    flashes,
    marks,
    fi: 0,
    ki: 0,
    ax: 0,
    az: 0,
    mine,
    world,
    mages: [],
    shots: { F: [], W: [], E: [] },
    cx: 0,
    cz: 0,
    zoom: 1,
    sight: Infinity,
    dark,
    shake: 0,
    pi: 0,
    ri: 0,
    obj: new T.Object3D(),
    col: new T.Color(),
    v: new T.Vector3(),
  };
}

/** Inside the circle every player sees. room: the radius of the thing. */
export const inSight = (o, room = 0) => Math.hypot(o.x - R3.cx, o.z - R3.cz) < R3.sight + room;
