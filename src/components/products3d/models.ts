// One parametric 3D definition per Bold Design product. Units: millimetres, Y up, object stands on y = 0.
// These are CONCEPT models: sizes not given in the product name are first estimates (see `assumed`).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type ProductModel = {
  id: string;
  build: () => THREE.Group;
  size: string;      // shown under the viewer
  assumed?: string;  // what is guessed
};

// ---------- materials ----------
const mats = () => ({
  steel: new THREE.MeshPhysicalMaterial({ color: 0xd9d9d9, metalness: 1, roughness: 0.22 }),
  brushed: new THREE.MeshPhysicalMaterial({ color: 0xcfcfcf, metalness: 1, roughness: 0.38 }),
  brass: new THREE.MeshPhysicalMaterial({ color: 0xc9a256, metalness: 1, roughness: 0.28 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, transmission: 1, thickness: 3, ior: 1.5, transparent: true, side: THREE.DoubleSide }),
  walnut: new THREE.MeshPhysicalMaterial({ color: 0x5b3a25, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
  ceramic: new THREE.MeshPhysicalMaterial({ color: 0x2b2b2d, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
  ceramicWhite: new THREE.MeshPhysicalMaterial({ color: 0xf1ede4, roughness: 0.3, clearcoat: 0.7 }),
  black: new THREE.MeshPhysicalMaterial({ color: 0x161616, roughness: 0.45 }),
  rubber: new THREE.MeshPhysicalMaterial({ color: 0x202020, roughness: 0.9 }),
  paper: new THREE.MeshPhysicalMaterial({ color: 0xf4f1ea, roughness: 0.9, side: THREE.DoubleSide }),
  wax: new THREE.MeshPhysicalMaterial({ color: 0xf3e8d2, roughness: 0.7, sheen: 0.4 }),
  flame: new THREE.MeshBasicMaterial({ color: 0xffc46b }),
  beer: new THREE.MeshPhysicalMaterial({ color: 0xc27410, emissive: 0x2a1200, roughness: 0.12, clearcoat: 1 }), // opaque: transmissive glass does not show transparent objects behind it
  foam: new THREE.MeshPhysicalMaterial({ color: 0xfaf6ec, roughness: 0.95 }),
  coffee: new THREE.MeshPhysicalMaterial({ color: 0x3a1f0f, roughness: 0.15 }),
  olive: new THREE.MeshPhysicalMaterial({ color: 0x6d7a2a, roughness: 0.35, clearcoat: 0.6 }),
  sugarW: new THREE.MeshPhysicalMaterial({ color: 0xf7f5f0, roughness: 0.8 }),
  sugarB: new THREE.MeshPhysicalMaterial({ color: 0xa0683a, roughness: 0.8 }),
  sugarP: new THREE.MeshPhysicalMaterial({ color: 0xe9b7b0, roughness: 0.8 }),
});
type M = ReturnType<typeof mats>;

// ---------- helpers ----------
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o;
};
const box = (w: number, h: number, d: number, r: number, m: THREE.Material, x = 0, y = 0, z = 0) =>
  mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01)), m, x, y + h / 2, z);
// profile: [radius, height] from the outside bottom, round the rim, down the inside
const lathe = (p: [number, number][], m: THREE.Material, seg = 72) =>
  mesh(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg), m);
const rrect = (w: number, d: number, r: number) => {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
};
// flat shape extruded upwards (shape in X/Z plan)
const slab = (s: THREE.Shape, h: number, m: THREE.Material, y = 0, bevel = 0.6) => {
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 16 });
  g.rotateX(-Math.PI / 2); return mesh(g, m, 0, y, 0);
};
// open rectangular tray: base plate and walls of thickness t
const tray = (w: number, d: number, h: number, r: number, t: number, m: THREE.Material) => {
  const g = new THREE.Group();
  g.add(slab(rrect(w, d, r), t, m, 0, 0.4));
  const wall = rrect(w, d, r); wall.holes.push(rrect(w - 2 * t, d - 2 * t, Math.max(r - t, 1)) as unknown as THREE.Path);
  g.add(slab(wall, h, m, 0, 0.5));
  return g;
};
// glass vessel by wall profile: outer [r,y] bottom to top, wall t, base b
const vessel = (outer: [number, number][], t: number, b: number, m: THREE.Material) => {
  const top = outer[outer.length - 1];
  const inner = [...outer].reverse().map(([r, y]) => [Math.max(r - t, 0.5), Math.max(y, b)] as [number, number]);
  const p: [number, number][] = [[0, 0], ...outer, [top[0] - t / 2, top[1] + t / 3], ...inner, [0, b]];
  return lathe(p, m);
};
const fill = (outer: [number, number][], t: number, b: number, level: number, m: THREE.Material) => {
  const pts = outer.filter(([, y]) => y >= b && y <= level).map(([r, y]) => [r - t - 0.3, y] as [number, number]);
  const rAt = (y: number) => { for (let i = 1; i < outer.length; i++) { const [r0, y0] = outer[i - 1], [r1, y1] = outer[i]; if (y <= y1) return r0 + (r1 - r0) * (y - y0) / ((y1 - y0) || 1); } return outer[outer.length - 1][0]; };
  const p: [number, number][] = [[0, b + 0.2], [rAt(b) - t - 0.3, b + 0.2], ...pts, [rAt(level) - t - 0.3, level], [0, level]];
  return lathe(p, m);
};
const castor = (m: M, x: number, z: number, h: number) => {
  const g = new THREE.Group();
  const wheel = mesh(new THREE.CylinderGeometry(h * 0.38, h * 0.38, h * 0.28, 32), m.rubber); wheel.rotation.z = Math.PI / 2; wheel.position.y = h * 0.38; g.add(wheel);
  g.add(box(h * 0.42, h * 0.5, h * 0.12, 2, m.steel, 0, h * 0.38, -h * 0.2));
  g.add(box(h * 0.42, h * 0.5, h * 0.12, 2, m.steel, 0, h * 0.38, h * 0.2));
  g.add(box(h * 0.6, h * 0.12, h * 0.6, 2, m.steel, 0, h * 0.82, 0));
  g.position.set(x, 0, z); return g;
};

// ---------- the products ----------
const coinTray = (): THREE.Group => {
  const m = mats(), g = new THREE.Group(), W = 190, D = 120, H = 16, T = 1.2;
  g.add(tray(W, D, H, 14, T, m.brushed));
  // spring clip over the short west end: hinge barrel on the wall top, flat leaf lying into the tray
  const bar = mesh(new THREE.CylinderGeometry(3, 3, 46, 24), m.steel, -W / 2 + 2, H + 3, 0); bar.rotation.x = Math.PI / 2; g.add(bar);
  const leaf = box(56, 1.4, 44, 0.6, m.steel, 0, 0, 0); leaf.position.set(-W / 2 + 30, H - 1, 0); leaf.rotation.z = -0.28; g.add(leaf);
  // the bill held by the clip
  const bill = mesh(new THREE.PlaneGeometry(105, 72), m.paper); bill.rotation.x = -Math.PI / 2; bill.rotation.z = 0.08; bill.position.set(-30, T + 1.5, 0); g.add(bill);
  // a few coins
  [[30, 10, 23], [52, -22, 25], [62, 18, 21]].forEach(([x, z, d], i) => g.add(mesh(new THREE.CylinderGeometry(d / 2, d / 2, 2, 40), i % 2 ? m.brass : m.steel, x, T + 1 + i * 0.5, z)));
  return g;
};

const billHolder = (): THREE.Group => {
  const m = mats(), g = new THREE.Group();
  g.add(box(110, 30, 46, 8, m.walnut));
  // two brass leaves in a slot along the block, the bill standing between them
  g.add(box(74, 26, 2, 0.8, m.brass, 0, 26, -1.8));
  g.add(box(74, 26, 2, 0.8, m.brass, 0, 26, 1.8));
  const bill = mesh(new THREE.PlaneGeometry(80, 150), m.paper, 6, 30 + 70, 0); bill.rotation.z = 0.05; g.add(bill);
  g.add(box(40, 1.2, 1, 0.3, m.brass, 0, 4, 23.2)); // inlaid brass line, the Bold mark
  return g;
};

const ashtray = (): THREE.Group => {
  const m = mats(), g = new THREE.Group(), R = 55, H = 34;
  const geo = new THREE.LatheGeometry([[0, 0], [R - 6, 0], [R, 6], [R, H], [R - 9, H], [R - 13, H - 4], [R - 17, 10], [0, 10]].map(([r, y]) => new THREE.Vector2(r, y)), 120);
  // three cigarette rests: dips in the rim, 120 degrees apart
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (y > H - 5) {
      const a = Math.atan2(z, x); let best = 9;
      for (let k = 0; k < 3; k++) { let d = a - (k * 2 * Math.PI) / 3; d = Math.atan2(Math.sin(d), Math.cos(d)); best = Math.min(best, Math.abs(d)); }
      const w = 0.09; if (best < w * 2) pos.setY(i, y - 7 * Math.exp(-(best * best) / (w * w)));
    }
  }
  geo.computeVertexNormals(); g.add(mesh(geo, m.ceramic));
  return g;
};

const oliveBowl = (): THREE.Group => {
  const m = mats(), g = new THREE.Group();
  g.add(lathe([[0, 0], [56, 0], [60, 3], [60, 9], [57, 10], [40, 6], [33, 5.5], [0, 5.5]], m.ceramicWhite)); // saucer 120 mm
  const bowl = lathe([[0, 0], [18, 0], [20, 2], [27, 22], [30, 35], [28, 35], [25, 22], [17, 6], [0, 6]], m.ceramicWhite); bowl.position.y = 5.5; g.add(bowl); // bowl 60 mm
  const oliveGeo = new THREE.SphereGeometry(1, 20, 14); oliveGeo.scale(7, 9, 7);
  [[0, 22, 0], [9, 25, 4], [-8, 26, -5], [3, 30, -9], [-5, 31, 8], [8, 33, -6]].forEach(([x, y, z], i) => { const o = mesh(oliveGeo, m.olive, x, y + 5.5, z); o.rotation.set(i, i * 0.7, 0.4); g.add(o); });
  const pit = new THREE.SphereGeometry(1, 12, 8); pit.scale(3.5, 5, 3.5);
  [[44, 0.8], [40, 2.1]].forEach(([r, a]) => g.add(mesh(pit, m.wax, r * Math.cos(a), 9, r * Math.sin(a))));
  return g;
};

const candleGlass = (): THREE.Group => {
  const m = mats(), g = new THREE.Group();
  g.add(vessel([[40, 0], [40, 110]], 3, 10, m.glass));
  // inner wax catcher: a removable steel cup that holds the candle and keeps wax off the glass
  g.add(vessel([[29, 10], [30, 36]], 1, 11.5, m.brushed));
  const wax = mesh(new THREE.CylinderGeometry(24, 24, 46, 48), m.wax, 0, 11.5 + 23, 0); g.add(wax);
  g.add(mesh(new THREE.CylinderGeometry(0.6, 0.6, 7, 8), m.black, 0, 11.5 + 49, 0));
  const fl = new THREE.SphereGeometry(1, 16, 12); fl.scale(3.2, 8, 3.2); g.add(mesh(fl, m.flame, 0, 11.5 + 58, 0));
  return g;
};

const sugarGlass = (): THREE.Group => {
  const m = mats(), g = new THREE.Group(), R = 45, H = 80, B = 6;
  g.add(vessel([[R, 0], [R, H]], 2.5, B, m.glass));
  // dividers: one across (50/50), one radial in one half (25/25)
  g.add(box(2 * R - 5, H - B - 6, 2, 0.6, m.glass, 0, B, 0));
  g.add(box(2, H - B - 6, R - 3, 0.6, m.glass, 0, B, (R - 3) / 2));
  // sachets standing in each part: white 50 %, brown and sweetener 25 % each
  const sachet = (mat: THREE.Material, x: number, z: number, ry: number) => { const s = box(28, 60, 4, 0.8, mat, x, B, z); s.rotation.y = ry; return s; };
  [-18, -10, -2].forEach((x, i) => g.add(sachet(m.sugarW, x * 0.4 + i * 9 - 9, -20 + i * 2.5, 0.1)));
  [0, 1].forEach(i => g.add(sachet(m.sugarB, -20, 12 + i * 6, Math.PI / 2 - 0.2)));
  [0, 1].forEach(i => g.add(sachet(m.sugarP, 20, 12 + i * 6, Math.PI / 2 + 0.2)));
  return g;
};

const glassCup = (): THREE.Group => {
  const m = mats(), g = new THREE.Group();
  // double wall: an outer and an inner glass skin with an air gap that keeps the outside cool
  const outer: [number, number][] = [[34, 0], [40, 20], [42, 95]];
  g.add(lathe([[0, 0], ...outer, [41, 96], [36, 95], [36, 30], [30, 14], [0, 14]], m.glass));
  g.add(fill([[36, 14], [36, 95]], 0.8, 14, 78, m.coffee));
  const handle = mesh(new THREE.TorusGeometry(19, 4, 16, 40, Math.PI * 1.15), m.glass, 44, 52, 0); handle.rotation.z = -Math.PI * 0.575; g.add(handle);
  return g;
};

const beerGlasses = (): THREE.Group => {
  const m = mats(), g = new THREE.Group();
  const small: [number, number][] = [[29, 0], [31, 40], [34, 125]];
  const big: [number, number][] = [[33, 0], [36, 50], [40, 140], [39, 175]];
  const a = new THREE.Group(); a.add(vessel(small, 2.2, 9, m.glass)); a.add(fill(small, 2.2, 9, 100, m.beer)); a.add(fill(small, 2.2, 100, 114, m.foam)); a.position.x = -45; g.add(a);
  const b = new THREE.Group(); b.add(vessel(big, 2.4, 10, m.glass)); b.add(fill(big, 2.4, 10, 148, m.beer)); b.add(fill(big, 2.4, 148, 162, m.foam)); b.position.x = 45; g.add(b);
  return g;
};

const dripTray = (): THREE.Group => {
  const m = mats(), g = new THREE.Group(), W = 360, D = 140, H = 24;
  g.add(tray(W, D, H, 10, 1.5, m.brushed));
  // removable grid: bars across, glasses stand on it, drips fall through to the tray and its drain
  for (let x = -W / 2 + 14; x <= W / 2 - 14; x += 9) g.add(box(3, 3, D - 14, 0.8, m.steel, x, H - 4, 0));
  g.add(box(W - 14, 3, 4, 0.8, m.steel, 0, H - 7, -D / 2 + 12)); g.add(box(W - 14, 3, 4, 0.8, m.steel, 0, H - 7, D / 2 - 12));
  const drain = mesh(new THREE.CylinderGeometry(9, 9, 20, 24), m.steel, W / 2 - 30, -16, 0); g.add(drain);
  // context: the tap above, shown faint
  const ghost = new THREE.MeshPhysicalMaterial({ color: 0xbbbbbb, metalness: 1, roughness: 0.25, transparent: true, opacity: 0.45 });
  g.add(mesh(new THREE.CylinderGeometry(14, 14, 320, 32), ghost, 0, 160, -95));          // font column, standing on the bar behind the tray
  const arm = mesh(new THREE.CylinderGeometry(7, 7, 88, 20), ghost, 0, 290, -52); arm.rotation.x = Math.PI / 2; g.add(arm);
  g.add(mesh(new THREE.CylinderGeometry(6, 4, 30, 20), ghost, 0, 272, -8));              // spout over the grid
  g.add(box(10, 60, 10, 4, m.black, 0, 300, -8));                                         // handle
  return g;
};

const receptionDesk = (): THREE.Group => {
  const m = mats(), g = new THREE.Group(), W = 1800, D = 700;
  g.add(box(W, 1060, 60, 8, m.walnut, 0, 40, D / 2 - 30));          // front panel to the guest
  g.add(box(W - 20, 40, 60, 4, m.black, 0, 0, D / 2 - 40));          // recessed plinth
  g.add(box(W + 40, 30, 340, 6, m.walnut, 0, 1100, D / 2 - 150));    // guest counter at 1100
  g.add(box(W, 25, D - 60, 4, m.black, 0, 735, -10));                // work top at 760
  g.add(box(40, 735, D - 60, 4, m.walnut, -W / 2 + 20, 0, -10));
  g.add(box(40, 735, D - 60, 4, m.walnut, W / 2 - 20, 0, -10));
  g.add(box(W - 40, 8, 4, 1, m.brass, 0, 820, D / 2 + 1));          // brass line on the front
  return g;
};

const cart = (L: number, W: number, H: number) => (): THREE.Group => {
  const m = mats(), g = new THREE.Group(), C = 110;
  g.add(box(L, H - C - 30, W, 10, m.walnut, 0, C, 0));
  g.add(box(L + 10, 30, W + 10, 8, m.brushed, 0, H - 30, 0));      // steel top
  g.add(box(4, H - C - 70, 2, 0.6, m.black, 0, C + 20, W / 2 + 0.5)); // door gap
  g.add(box(L - 40, 6, 2, 1, m.black, 0, C + (H - C) / 2, W / 2 + 0.5)); // shelf line
  const bar = mesh(new THREE.CylinderGeometry(12, 12, W - 80, 24), m.brass, L / 2 + 45, H - 70, 0); bar.rotation.x = Math.PI / 2; g.add(bar);
  [-1, 1].forEach(s => g.add(box(40, 20, 20, 4, m.brass, L / 2 + 20, H - 80, s * (W / 2 - 50))));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => g.add(castor(m, sx * (L / 2 - 60), sz * (W / 2 - 60), C)));
  return g;
};

// KAHN Street Food truck: a step van whose roof is a ger crown (toono) with felt walls, a painted
// Mongolian door at the back and a wide serving hatch on the kerb side.
const kahnTruck = (): THREE.Group => {
  const m = mats(), g = new THREE.Group(), L = 5800, W = 2200, H = 2300, CL = 500;
  const felt = new THREE.MeshPhysicalMaterial({ color: 0xf1ebdf, roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color(0xffffff) });
  const red = new THREE.MeshPhysicalMaterial({ color: 0xb3261e, roughness: 0.4, clearcoat: 0.6 });
  const blue = new THREE.MeshPhysicalMaterial({ color: 0x1f4e8c, roughness: 0.5 });
  const glassDark = new THREE.MeshPhysicalMaterial({ color: 0x223038, roughness: 0.1, metalness: 0.2 });
  g.add(box(L - 1400, H, W, 60, felt, -700 + 0, CL, 0));                    // box body
  g.add(box(1400, H * 0.62, W, 160, m.ceramicWhite, (L - 1400) / 2 + 0, CL, 0)); // cab
  g.add(box(30, H * 0.3, W - 300, 10, glassDark, L / 2 - 20 + 0, CL + H * 0.3, 0)); // windscreen
  g.add(box(L - 1400 + 10, 120, W + 10, 20, blue, -700, CL + 240, 0));     // blue band with the knot pattern
  for (let x = -L / 2 + 300; x < L / 2 - 1500; x += 260) g.add(box(120, 40, 4, 6, m.brass, x, CL + 280, W / 2 + 6)); // gold ulzii marks
  // roof: shallow ger dome with radial ribs and the toono ring
  const R = W / 2 - 40, dome = mesh(new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), felt);
  dome.scale.set((L - 1400) / 2 - 40, 420, R); dome.position.set(-700, CL + H, 0); g.add(dome);
  // red roof poles (uni) drawn as meridians of the same ellipsoid, so they sit on the felt
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 16; k++) { const t = (k / 16) * (Math.PI / 2) * 0.86; pts.push(new THREE.Vector3(Math.cos(a) * Math.cos(t) * ((L - 1400) / 2 - 40) * 1.003, Math.sin(t) * 420 * 1.003, Math.sin(a) * Math.cos(t) * R * 1.003)); }
    const rib = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 14, 6), red); rib.position.set(-700, CL + H, 0); g.add(rib); }
  const toono = mesh(new THREE.TorusGeometry(260, 40, 12, 40), red); toono.rotation.x = Math.PI / 2; toono.position.set(-700, CL + H + 420, 0); g.add(toono);
  // kerb side: serving hatch with an awning and a counter
  g.add(box(2600, 900, 20, 10, m.black, -900, CL + 1050, W / 2 + 2));
  const aw = box(2700, 30, 900, 10, red, -900, 0, 0); aw.position.set(-900, CL + 2010, W / 2 + 420); aw.rotation.x = 0.18; g.add(aw);
  g.add(box(2700, 40, 380, 8, m.walnut, -900, CL + 1020, W / 2 + 190));
  // back: the painted ger door, red with gold frame
  g.add(box(20, 1800, 900, 20, red, -L / 2 + 0, CL + 100, 0));
  g.add(box(24, 1840, 40, 6, m.brass, -L / 2 - 2, CL + 80, 470)); g.add(box(24, 1840, 40, 6, m.brass, -L / 2 - 2, CL + 80, -470));
  g.add(box(24, 40, 980, 6, m.brass, -L / 2 - 2, CL + 1900, 0));
  // chassis and wheels
  g.add(box(L - 200, 200, W - 300, 10, m.black, 0, CL - 200, 0));
  [[-L / 2 + 1100, 1], [-L / 2 + 1100, -1], [L / 2 - 900, 1], [L / 2 - 900, -1]].forEach(([x, s]) => {
    const w = mesh(new THREE.CylinderGeometry(390, 390, 260, 40), m.rubber, x, 390, s * (W / 2 - 160)); w.rotation.x = Math.PI / 2; g.add(w);
    const hub = mesh(new THREE.CylinderGeometry(180, 180, 270, 32), m.steel, x, 390, s * (W / 2 - 160)); hub.rotation.x = Math.PI / 2; g.add(hub);
  });
  return g;
};

// keyed by the product name used on the page
export const MODELS: Record<string, ProductModel> = {
  'Ramasse-monnaie inox rectangulaire avec clip': { id: 'coin-tray', build: coinTray, size: '190 × 120 × 16 mm', assumed: 'taille estimée d’après la référence' },
  'Porte-addition design': { id: 'bill-holder', build: billHolder, size: '110 × 46 × 30 mm', assumed: 'taille et matériaux proposés' },
  'Cendrier design': { id: 'ashtray', build: ashtray, size: 'Ø 110 × 34 mm', assumed: 'taille proposée' },
  'Bol olives / cacahouètes 60mm avec sous-tasse': { id: 'olive-bowl', build: oliveBowl, size: 'bol Ø 60 mm, sous-tasse Ø 120 mm', assumed: 'sous-tasse proposée' },
  'Verre à bougie avec réceptoire de cire intérieur': { id: 'candle-glass', build: candleGlass, size: 'Ø 80 × 110 mm', assumed: 'taille proposée' },
  'Verre à sucre — Coupé 50/25/25': { id: 'sugar-glass', build: sugarGlass, size: 'Ø 90 × 80 mm, parts 50 / 25 / 25', assumed: 'taille proposée' },
  'Tasse thé et café en verre': { id: 'glass-cup', build: glassCup, size: 'Ø 84 × 96 mm, double paroi', assumed: 'taille proposée' },
  'Verre bière 25cl et 50cl': { id: 'beer-glasses', build: beerGlasses, size: '25 cl : Ø 68 × 125 mm · 50 cl : Ø 80 × 175 mm', assumed: 'formes proposées' },
  'Système réceptoire sous bouche bière à pression': { id: 'drip-tray', build: dripTray, size: '360 × 140 × 24 mm', assumed: 'taille proposée, robinet en contexte' },
  'Meuble accueil design': { id: 'reception-desk', build: receptionDesk, size: '1800 × 700 × 1130 mm', assumed: 'taille proposée' },
  'Meubles sur roulettes 446×1232mm': { id: 'cart-446', build: cart(1232, 446, 900), size: '1232 × 446 mm, h 900 mm', assumed: 'hauteur supposée 900 mm' },
  'KAHN Street Food': { id: 'kahn-truck', build: kahnTruck, size: '5,8 × 2,2 × 3,3 m', assumed: 'véhicule et mesures proposés' },
  'Meubles sur roulettes 504×1562mm': { id: 'cart-504', build: cart(1562, 504, 900), size: '1562 × 504 mm, h 900 mm', assumed: 'hauteur supposée 900 mm' },
};
