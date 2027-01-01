import { vp, rect, fit } from './view.js';
import { makeControls } from './controls.js';
import {
  THREE,
  mergeGeometries,
  MAT,
  Build,
  tube,
  loft,
  poly,
  ext,
  box,
  ball,
  lumpy,
  cyl,
  lathe,
  torus,
  clamp,
  lerp,
  PONDS,
} from './kit.js';
import { makeDriver, makePet, makePigeon } from './critters.js';
import { makeSky } from './sky.js';
import { tickHerds, tapHerd, greet, HERDS } from './herd.js';
import { tickDucks, tapDuck, quackAll, FLOCKS } from './ponds.js';
import { Phys } from './phys.js';
import { Smoke } from './water.js';
import { Finish } from './post.js';
import { Breaks, BR_KIND, breakable } from './breaks.js';
import { makeSettings } from './settings.js';
import { started, VERSION } from './update.js';
import { makeBump } from './bump.js';
import { Crowd } from './crowd.js';
import { warm } from './warm.js';
import { lighten, lightenAll, lightenSlowly, liteStat, PHONE } from './lite.js';
import { pack, flush } from './pack.js';
import { Still } from './still.js';
import { Batch, sunOnly, lookFrom } from './batch.js';
import { Bounce, LK } from './look.js';
import { Shade } from './shade.js';
import { Depot, depStat } from './depot.js';
import { far, late, farSlowly, DEP, step as stepFar, freeAll, farStat, REG, MANY } from './far.js';
import { makeTruck, makeBin, LITTER, POSE, J, ik, setArm, GRAB } from './truck.js';
import {
  BR,
  net4,
  bridge,
  vil,
  vmid,
  loop as LP,
  mid as MD,
  buildWorld,
  nearest,
  PATHS,
  DUMP,
  WASH,
  SEA,
  A,
  B,
  S2,
  deckY,
  deckS,
  field,
  along,
  ahead,
} from './world.js';
import { ISLE_SMASH } from './isle.js';
import { sound } from './audio.js';
const step0 = window.__ld || (() => {});
import { KIND, HOME_SMASH, SNOW, dress, buildFarm, buildWinter } from './places.js';
import { GX, GZ, STICKERS, stickerCanvas, stick, buildGarage, thumbs, HUBS, hub } from './garage.js';
import { makePress, PRESS_AT } from './press.js';
import { plant } from './trees.js';
import { neon, neonTick, halo as shine2 } from './fx.js';
import { makeTools, makeProps, Splash, jetMat } from './suds.js';
import { minis } from './mini.js';
import { makeAdventure } from './quest.js';
import { buildSpace, SPACE_LITTER, SPACE_KIND, makePod } from './space.js';
import { RIGS, skin, MAN } from './rigs.js';
import { buildMount, MOUNT_PATHS } from './mount.js';
import { RL, alt, carTilt, lean, setRelief } from './relief.js';
Object.assign(KIND, SPACE_KIND);
const TOUCHY = matchMedia('(pointer:coarse)').matches;
const $ = (id) => document.getElementById(id),
  V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------- renderer, light, sky reflections
// phones draw straight to the screen: no extra pictures in between, colours are finished in the paint itself
const DIRECT = matchMedia('(pointer:coarse)').matches && !/post/.test(location.hash);
const R = new THREE.WebGLRenderer({
  canvas: $('c'),
  antialias: DIRECT || !matchMedia('(pointer:coarse)').matches,
  stencil: false,
  powerPreference: matchMedia('(pointer:coarse)').matches ? 'default' : 'high-performance',
});
const DP = devicePixelRatio || 1,
  PR0 = Math.min(DP, TOUCHY ? 2 : 1.75); // steps of picture quality: sharpness, edges, soft shadows, glow, how often shadows and water are drawn anew, size of the shadow picture
// every frame costs the same: shadows and water are drawn anew each time, otherwise a moving car and its shadow come apart
const GQ = TOUCHY
  ? [
      [2.6, 4, 1, 1, 1, 1, 2048],
      [2.3, 2, 0, 0, 1, 1, 2048],
      [2, 2, 0, 0, 1, 1, 2048],
      [1.7, 2, 0, 0, 1, 1, 1536],
      [1.4, 0, 0, 0, 1, 0, 1024, 0.28],
      [1.1, 0, 0, 0, 1, 0, 1024, 0.28],
    ]
  : [
      [Math.max(PR0, 1.6), 4, 1, 1, 1, 1, 2048, 0.62],
      [PR0, 4, 1, 1, 1, 1, 2048, 0.5],
      [1.4, 4, 1, 1, 1, 1, 2048, 0.36],
      [1.15, 2, 1, 1, 1, 1, 1024, 0.3],
      [1, 0, 0, 1, 1, 0, 1024, 0.28],
      [0.85, 0, 0, 0, 1, 0, 1024, 0.28],
    ];
const QS = (() => {
    try {
      const q = JSON.parse(localStorage.getItem('buhta-q') || 'null');
      if (q && q.v === 22) return q;
    } catch {}
    return { v: 22, q: 'auto', f: 'auto', s: 1, g: TOUCHY ? (DP >= 3 ? 1 : 3) : 0 };
  })(),
  keepQ = () => {
    try {
      localStorage.setItem('buhta-q', JSON.stringify(QS));
    } catch {}
  };
// Old Auto settings could persist a transient quality level across launches.
const mobileAuto = () => (DP >= 2.5 ? 2 : 3);
let gq = clamp(QS.q === 'auto' ? (TOUCHY ? mobileAuto() : QS.g) : QS.q, 0, 5);
let PR = Math.min(DP * 1.6, GQ[gq][0]);
if (TOUCHY) PR = Math.min(DP, PR);
R.setPixelRatio(PR);
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFShadowMap;
R.toneMapping = DIRECT ? THREE.CustomToneMapping : THREE.NeutralToneMapping;
R.toneMappingExposure = 1.04;
const TOUCH = matchMedia('(pointer:coarse)').matches;
let fin = DIRECT ? null : new Finish(R),
  frN = 0;
const bou = new Bounce(R),
  envs = {};
const scene = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(50, 1, 0.3, 900);
scene.fog = new THREE.Fog('#bfe6f7', 95, 430);
{
  const e = new THREE.Scene();
  e.background = new THREE.Color('#a6dbff');
  const top = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  top.position.y = 18;
  top.rotation.x = Math.PI / 2;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ color: '#93b46c' }));
  fl.position.y = -6;
  fl.rotation.x = -Math.PI / 2;
  e.add(top, fl);
  scene.environment = new THREE.PMREMGenerator(R).fromScene(e, 0.04).texture;
  scene.environmentIntensity = 0.5;
}
const SUNV = new THREE.Vector3(30, 44, 26),
  SZ = SUNV.clone().normalize(),
  SX = new THREE.Vector3(0, 1, 0).cross(SZ).normalize(),
  SY = SZ.clone().cross(SX),
  sunP = new THREE.Vector3();
function sunAt(x, y, z) {
  const g = 60 / sun.shadow.mapSize.x;
  sunP.set(x, y, z);
  const a = Math.round(sunP.dot(SX) / g) * g,
    b = Math.round(sunP.dot(SY) / g) * g,
    c = Math.round(sunP.dot(SZ) * 2) / 2;
  sun.target.position.set(0, 0, 0).addScaledVector(SX, a).addScaledVector(SY, b).addScaledVector(SZ, c);
  sun.position.copy(sun.target.position).add(SUNV);
} // the shadow picture moves by whole dots, seen from the sun: edges stay still
const sun = new THREE.DirectionalLight('#fff0d0', 2.7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 130 });
sun.shadow.normalBias = 0.05;
sun.shadow.radius = 2.4;
sun.shadow.bias = -0.0004;
const hemi = new THREE.HemisphereLight('#dff3ff', '#cfc08f', 0.75);
scene.add(sun, sun.target, hemi);

// six vehicles: number 0 is the ordinary truck, the rest are built the first time they are needed. T is always the one in use.
await step0(0.45);
const W = buildWorld(scene),
  truck = new THREE.Group(),
  stdT = makeTruck(),
  RG = [];
let T = stdT.userData;
truck.add(stdT);
scene.add(truck);
setArm(T, POSE.stow);
T.updateHyd();
{
  const Q = T;
  Object.assign(Q, {
    root: stdT,
    car: 0,
    hop: [0, 2.75, 0.14],
    exit: [2.1, 0, 2.7],
    seat: [0.5, 0.97, 2.18],
    ms: MAN / 0.82,
    out: [1.45, -2.75],
    tz: 0.3,
    tail: 3.2,
    cam: [1.2, 2.1, 0.9],
    c0: ['#ffb703', '#0c7f6b'],
    std: 1,
    stT: [Q.body.children[0], Q.door, Q.gate, Q.bodies[0], Q.faceO[0]],
    doorK: (k) => (Q.door.rotation.y = 1.15 * k),
  });
  RG[0] = Q;
}
let man = makeDriver(),
  H = man.userData;
const men = { d: man };
const seat = () => {
  man.visible = !!T.seat;
  T.body.add(man);
  if (!T.seat) return;
  man.position.set(...T.seat);
  man.rotation.set(0, 0, 0);
  man.scale.setScalar(T.ms);
  H.sit();
  if (RL.on) lean(man, true, ALLM);
};
seat();
const phys = new Phys(W, SEA),
  smoke = new Smoke(scene),
  garageG = buildGarage(scene),
  shoot = thumbs(R, scene, truck, T);
dress();
// the truck, driver and animals keep their own paint so that snow stays on the town
const own = {};
for (const k of ['paint', 'matte', 'leaf']) {
  const o = MAT[k],
    c = o.clone();
  c.onBeforeCompile =
    k === 'leaf'
      ? (s) => {
          s.fragmentShader = s.fragmentShader.replace(
            '#include <normal_fragment_begin>',
            THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - ?1\.0/, '1.0'),
          );
        }
      : () => {};
  c.customProgramCacheKey = () => 'own' + k;
  own[k] = c;
}
const dry = (o) => {
  o.traverse((m) => {
    for (const k in own) if (m.material === MAT[k]) m.material = own[k];
  });
  return o;
};
dry(truck);
dry(man);
dry(garageG);
W.brush.forEach(dry);
dry(W.machine);

// ---------- saved progress (this device only)
const UP0 = {
  engine: 0,
  arm: 0,
  magnet: 0,
  jump: 0,
  wheels: 0,
  horn: 0,
  beacon: 0,
  roof: 0,
  cab: 0,
  body: 0,
  front: 0,
  truck: 0,
  hero: 0,
};
let save = { level: 1, cols: {}, stk: null, coins: 0, up: {}, own: null, place: 'town', built: 0, aid: false };
try {
  save = { ...save, ...JSON.parse(localStorage.getItem('buhta') || '{}') };
} catch {}
if (window.claude?.hot?.data?.level) save = { ...save, ...window.claude.hot.data };
const keep = () => {
  try {
    localStorage.setItem('buhta', JSON.stringify(save));
  } catch {}
};
window.claude?.hot?.snapshot?.(() => save);
if (!save.v21) {
  save.v21 = 1;
  save.aid = false;
  delete save.nav;
}
save.up = { ...UP0, ...save.up };
['eg', 'q', 'fly', 'm', 'md'].forEach((k) => delete save[k]);
save.coins ||= 0;
if (!save.own) {
  save.own = {};
  for (const k in save.up) save.own[k] = Array.from({ length: save.up[k] + 1 }, (_, i) => i);
}
for (const k in UP0) save.own[k] ||= [0]; // parts that are gone from the garage are paid back
if (!save.v5) {
  const OLD = {
    truck: [0, 150, 250, 400],
    cab: [0, 60, 90, 120, 150],
    body: [0, 70, 100, 180, 140, 130, 200],
    front: [0, 80, 110],
    roof: [0, 35, 70, 120],
    beacon: [0, 30, 60],
    arm: [0, 30, 80, 160, 120, 200],
  };
  for (const k in OLD) {
    save.own[k].forEach((i) => (save.coins += OLD[k][i] || 0));
    save.own[k] = [0];
    save.up[k] = 0;
  }
  if (save.own.wheels.includes(4)) {
    save.coins += 160;
    save.own.wheels = save.own.wheels.filter((i) => i !== 4);
    if (save.up.wheels === 4) save.up.wheels = 0;
  }
  save.cols = { 0: [save.color || '#ffb703', save.bcol || '#0c7f6b'] };
  save.v5 = 1;
}
save.cols ||= {};
save.stk ||= { 0: save.st || [] };
delete save.st;
const stk = () => (save.stk[T.car] ||= []),
  cols = () => (save.cols[T.car] ||= [...T.c0]);
T.cabMat.color.set(cols()[0]);
T.hubMats.forEach((m, i) => (m.map = hub(HUBS[i])));
const gateCol = () => {
  if (!T.car) T.gateMat.color.copy(T.bodyMat.color).lerp(new THREE.Color('#ffffff'), 0.42);
};
T.bodyMat.color.set(cols()[1]);
gateCol();
for (const k in save.up) T.setUp(k, k === 'wheels' ? save.up[k] % 20 : 0);

save.own.hero = [0, 1];
// ---------- state
const S = {
  bins: Math.floor(Math.random() * 3),
  x: -5,
  z: 28,
  h: -Math.PI / 2,
  v: 0,
  st: 0,
  mode: 'title',
  gas: 0,
  brake: 0,
  steer: 0,
  beacon: false,
  lights: true,
  camMode: 0,
  orbit: 0,
  idle: 0,
  stage: 'collect',
  y: 0,
  vy: 0,
  tilt: 0,
  boost: 0,
  cool: 0,
  hatch: 0,
  gate: 0,
  combo: 0,
  ct: 0,
  load: 0,
  shake: 0,
  nitro: 1,
  lo: 0,
  cu: 0,
  val: 0,
  cubes: 0,
  fs: 0,
  d0: 6,
  cl: 50,
  base: 0,
  shine: 0,
};
const SP = { p: 0, pv: 0, r: 0, rv: 0, y: 0, yv: 0 };
const live = [],
  TY = [
    { v: 13.6, a: 8, s: 1.35 },
    { v: 13.2, a: 7.8, s: 1.32 },
    { v: 12, a: 7.4, s: 1.22 },
    { v: 13, a: 8, s: 1.35 },
    { v: 20.4, a: 12.5, s: 1.42 },
    { v: 15.9, a: 9.6, s: 1.45 },
    { v: 14, a: 8.4, s: 1.38 },
    { v: 13, a: 7.8, s: 1.32 },
    { v: 13.6, a: 8, s: 1.35 },
    { v: 11.4, a: 8.6, s: 1.5 },
    { v: 11.8, a: 8.0, s: 1.35 },
    { v: 14.2, a: 8.8, s: 1.45 },
    { v: 12.4, a: 8.2, s: 1.35 },
    { v: 15.2, a: 10.2, s: 1.5 },
    { v: 12.8, a: 7.8, s: 1.25 },
    { v: 14, a: 8.4, s: 1.35 },
    { v: 12.8, a: 7.8, s: 1.25 },
    { v: 15.2, a: 9.6, s: 1.45 },
    { v: 14.6, a: 9.2, s: 1.4 },
    { v: 17.5, a: 11, s: 1.55 },
  ],
  ARM = 1.5;
// how much fits into each vehicle and how tightly it packs what it swallows (ice-cream balls, the bulldozer's own press)
const CAP = [22, 12, 11, 12, 10, 11, 11, 13, 13, 16, 17, 13, 18, 12, 24, 18, 21, 15, 18, 20],
  VF = [1, 1, 1, 1, 1, 1, 1, 0.55, 1, 0.5, 1, 0.8, 1, 1, 1, 1, 0.6, 1, 1, 0.8];
const tasks = [],
  fly = [],
  tw = [];
let near = null,
  time = 0,
  busyCam = null,
  washLeft = 0;
const wait = (s) => tween(s, () => {}),
  ease = (t) => t * t * (3 - 2 * t);
function tween(d, f, e = ease) {
  return new Promise((r) => tw.push({ t: 0, d, f, e, r }));
}
const local = (x, y, z) => T.root.localToWorld(V3(x, y, z));

// ---------- particles: one instanced mesh
await step0(0.5);
const PN = 320,
  pm = new THREE.InstancedMesh(lumpy(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.5 }), PN),
  ps = [];
pm.frustumCulled = false;
scene.add(pm);
{
  const c = new THREE.Color('#fff');
  for (let i = 0; i < PN; i++) {
    ps.push({ l: 0, p: V3(), v: V3(), color: c.clone() });
    pm.setColorAt(i, c);
  }
}
let pi = 0;
const _c = new THREE.Color(),
  _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _s = V3();
function puff(p, c, o = {}) {
  const i = (pi = (pi + 1) % PN),
    q = ps[i];
  q.p.copy(p);
  q.v.set((Math.random() - 0.5) * (o.sp ?? 3), (o.up ?? 3) * (0.5 + Math.random() * 0.6), (Math.random() - 0.5) * (o.sp ?? 3));
  if (o.v) q.v.add(o.v);
  q.l = q.L = (o.life ?? 0.9) * (0.7 + Math.random() * 0.6);
  q.s = (o.size ?? 0.12) * (0.6 + Math.random() * 0.8);
  q.g = o.g ?? 9;
  q.grow = o.grow ?? 0;
  q.color.set(c);
}
const confetti = (p, n = 40) => {
  const C = ['#ff5f9e', '#ffc21f', '#37a7f0', '#5cc36a', '#ff7a1a', '#ffffff'];
  for (let i = 0; i < n * 1.4; i++) flake(p, C[i % 6], { up: 9, sp: 9, life: 2.6, w: 0.13, h: 0.2 });
};

// ---------- markers
const mark = new THREE.Group(),
  arrow = new Build()
    .add(
      ext(
        poly(
          [
            [-0.75, 0.55],
            [0, -0.35],
            [0.75, 0.55],
            [0.75, 1.0],
            [0, 0.15],
            [-0.75, 1.0],
          ],
          0.12,
        ),
        0.34,
        0.1,
        3,
      ),
      '#ffc21f',
    )
    .mesh(false);
arrow.children.forEach(
  (m) => (m.material = Object.assign(MAT.paint.clone(), { emissive: new THREE.Color('#ff9d00'), emissiveIntensity: 0.35 })),
);
const halo = new THREE.Mesh(
  new THREE.RingGeometry(1.25, 1.6, 40).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.8, depthWrite: false }),
);
halo.position.y = 0.09;
mark.add(arrow, halo);
scene.add(mark);
const gQt = new THREE.Quaternion(),
  gv = new THREE.Vector3(),
  guide = new Build()
    .add(
      ext(
        poly(
          [
            [-0.55, -0.45],
            [0, -0.2],
            [0.55, -0.45],
            [0, 0.75],
          ],
          0.1,
        ),
        0.16,
        0.05,
        3,
      ).rotateX(Math.PI / 2),
      '#ffc21f',
    )
    .mesh(false);
guide.children.forEach((m) => (m.material = arrow.children[0].material));
scene.add(guide);

// ---------- places and seasons
const LIT = () => (W.name === 'space' ? SPACE_LITTER : LITTER);
// every planted tree is tied to the post that stops a car, so that it can fall
function linkTrees(P, k) {
  if (P.linked) return;
  P.linked = 1;
  if (k === 'winter') {
    P.breaks = P.breaks.filter((b) => b.pk !== 'p');
    P.firs.forEach((l, i) => {
      const also = P.firOff(i),
        c = P.circles.find((c) => Math.hypot(c.x - l[0], c.z - l[1]) < 0.3);
      if (!c) {
        const q = { x: l[0], z: l[1], r: 0.5 };
        P.circles.push(q);
        breakable(P.breaks, 'tree', l, q, { also });
      } else breakable(P.breaks, 'tree', l, c, { also });
    });
    return;
  }
  const grid = {};
  for (const c of P.circles) (grid[Math.round(c.x) + ',' + Math.round(c.z)] ||= []).push(c);
  for (const e of plant.log.splice(0)) {
    let c = null;
    for (let i = -1; i < 2 && !c; i++)
      for (let j = -1; j < 2 && !c; j++)
        c = (grid[Math.round(e.x) + i + ',' + (Math.round(e.z) + j)] || []).find((q) => Math.hypot(q.x - e.x, q.z - e.z) < 0.15);
    if (c) breakable(P.breaks, 'tree', e.l, c, { pk: e.kind });
  }
}
linkTrees(W.home, 'town');
// a hydrant on the pavement in front of almost every house
function hydrants(smash, circles) {
  const O = [];
  for (const h of W.homes) {
    const q = nearest(h[0], h[1]).q,
      dx = h[0] - q.x,
      dz = h[1] - q.z,
      sd = Math.sign(dx * -q.tz + dz * q.tx) || 1;
    for (const [u, off] of [
      [2.6, 5.7],
      [-2.6, 5.7],
      [3.8, 6.2],
      [-3.8, 6.2],
      [0, 6.0],
    ]) {
      const x = q.x + q.tx * u - q.tz * sd * off,
        z = q.z + q.tz * u + q.tx * sd * off;
      if (
        nearest(x, z).dist < 5.3 ||
        wet(z, 1.5) ||
        O.some((o) => Math.hypot(o[1] - x, o[2] - z) < 8.5) ||
        smash.some((o) => Math.hypot(o[1] - x, o[2] - z) < 3) ||
        circles.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 0.7) ||
        W.home.boxes.some((b) => Math.abs(b.x - x) < b.hx + 0.6 && Math.abs(b.z - z) < b.hz + 0.6) ||
        W.home.ramps.some((r) => {
          const a = (x - r.x) * Math.sin(r.h) + (z - r.z) * Math.cos(r.h),
            l = (x - r.x) * Math.cos(r.h) - (z - r.z) * Math.sin(r.h);
          return a > -1.5 && a < r.L + r.P + r.D + 1.5 && Math.abs(l) < r.w / 2 + 1;
        }) ||
        [...W.home.bins, ...W.home.litter].some((o) => Math.hypot(o.x - x, o.z - z) < 2.2) ||
        (Math.abs(x - DUMP.x) < 14 && z < -31) ||
        (Math.abs(z - WASH.z) < 9 && x < -44 && x > -76)
      )
        continue;
      O.push(['hydrant', x, z, Math.atan2(-dx, -dz)]);
      break;
    }
  }
  return O;
}
const PL = { town: W.home },
  BASEP = [...PATHS];
let place = null;
W.home.smash = [...HOME_SMASH, ...ISLE_SMASH];
const big = () => !!W.paths.bridge,
  hill = (x, z) => (big() ? deckY(x, z) : 0),
  wet = (z, m) => z > SEA - m && (!big() || z < S2 + m);
W.upd = [];
W.home.smash.push(...hydrants(W.home.smash, W.home.circles));
function season(night, snow, cos) {
  W.water.cosmo.value = cos ? 1 : 0;
  W.night = night;
  SNOW.value = snow;
  W.water.nite.value = night;
  sun.intensity = night ? 1.15 : 3.5;
  sun.color.set(night ? '#a9bcff' : '#ffdfb0');
  hemi.intensity = night ? 1.3 : 0.62;
  hemi.color.set(night ? '#8ea4f0' : '#dcebff');
  hemi.groundColor.set(night ? '#6c6f9c' : '#cfc08f');
  scene.environmentIntensity = night ? 0.3 : 0.6;
  scene.fog.color.set(night ? '#4b5486' : '#bfe6f7');
  scene.fog.near = night ? 55 : 95;
  scene.fog.far = night ? 330 : 430;
  R.toneMappingExposure = night ? 1.12 : 1.04;
  MAT.window.emissive.set(night ? '#ff9d3a' : '#000000');
  MAT.window.emissiveIntensity = night ? 0.85 : 0;
  W.cloudM.forEach((m) => {
    m.color.setScalar(night ? 0.3 : 1.22);
    m.visible = !cos;
  });
  if (cos) {
    sun.intensity = 2.25;
    sun.color.set('#ffe3d6');
    hemi.intensity = 1.05;
    hemi.color.set('#d9c4ff');
    hemi.groundColor.set('#d98fb4');
    scene.environmentIntensity = 0.42;
    scene.fog.color.set('#e99ab4');
    scene.fog.near = 80;
    scene.fog.far = 420;
    R.toneMappingExposure = 1.05;
  }
}
// ---------- the day goes by: evening comes softly, lamps and windows light up, then it is morning again
const DAY = 600,
  dayN = (t) => {
    const u = t % DAY,
      s = (a, b) => {
        const k = clamp((u - a) / (b - a), 0, 1);
        return k * k * (3 - 2 * k);
      };
    return 0.92 * (s(300, 370) - s(500, 570));
  },
  SKYC = { a: new THREE.Color(), b: new THREE.Color(), d: new THREE.Color() },
  mix3 = (o, a, b, k, d, q) => o.copy(SKYC.a.set(a)).lerp(SKYC.b.set(b), k).lerp(SKYC.d.set(d), q);
function daylight(n) {
  const q = Math.pow(Math.max(0, Math.sin(clamp(n / 0.92, 0, 1) * Math.PI)), 1.4) * 0.75;
  S.nite = n;
  W.night = n > 0.42 ? 1 : 0;
  W.water.nite.value = n;
  sun.intensity = lerp(3.5, 1.15, n) * (1 - q * 0.12);
  mix3(sun.color, '#ffdfb0', '#a9bcff', n, '#ff9550', q);
  hemi.intensity = lerp(0.62, 1.25, n);
  mix3(hemi.color, '#dcebff', '#8ea4f0', n, '#ffc0a8', q * 0.6);
  mix3(hemi.groundColor, '#cfc08f', '#6c6f9c', n, '#d99a78', q * 0.5);
  scene.environmentIntensity = lerp(0.6, 0.32, n);
  mix3(scene.fog.color, '#bfe6f7', '#4b5486', n, '#ffb48c', q * 0.8);
  scene.fog.near = lerp(95, 62, n);
  scene.fog.far = lerp(430, 350, n);
  R.toneMappingExposure = lerp(1.04, 1.12, n);
  MAT.window.emissive.set('#ff9d3a');
  MAT.window.emissiveIntensity = Math.max(0, n - 0.15) * 1.1;
  W.cloudM.forEach((m) => mix3(m.color, '#ffffff', '#4d4d66', n, '#ff9f86', q * 0.7).multiplyScalar(lerp(1.22, 1, n)));
  glow.k = Math.max(0, n - 0.22) / 0.7;
}
const glow = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.16, 'rgba(255,240,200,.75)');
  g.addColorStop(0.45, 'rgba(255,215,140,.22)');
  g.addColorStop(1, 'rgba(255,200,120,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const o = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: t, color: '#ffc870', fog: false },
    h = new THREE.Points(
      new THREE.BufferGeometry(),
      new THREE.PointsMaterial({ ...o, size: 3.6, sizeAttenuation: true, toneMapped: false }),
    ),
    d = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ ...o, toneMapped: false }),
      90,
    );
  for (const m of [h, d]) {
    m.frustumCulled = false;
    m.userData.noAO = true;
    m.visible = false;
    m.renderOrder = 4;
    scene.add(m);
  }
  return { h, d, k: 0, for: null, t: 0 };
})();
function lampGlow() {
  const on = glow.k > 0.01 && W.name !== 'garage' && W.lamps?.length > 0;
  glow.h.visible = glow.d.visible = on;
  if (!on) return;
  glow.h.material.opacity = Math.min(1, glow.k) * 0.95;
  glow.d.material.opacity = Math.min(1, glow.k) * 0.34;
  if (glow.for === W.lamps && time - glow.t < 0.5) return;
  glow.for = W.lamps;
  glow.t = time;
  const P = [],
    M = new THREE.Matrix4();
  let n = 0;
  for (const l of W.lamps) {
    const off = W.breaks.some((b) => b.l === l && b.st);
    if (off) continue;
    const x = l[0] + Math.cos(l[2] || 0) * 0.8,
      z = l[1] - Math.sin(l[2] || 0) * 0.8;
    P.push(x, 3.66, z);
    if (n < 90) glow.d.setMatrixAt(n++, M.makeTranslation(x, 0.16, z));
  }
  glow.d.count = n;
  glow.d.instanceMatrix.needsUpdate = true;
  glow.h.geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
}
const HASDAY = ['town', 'farm', 'mount'];
function dayTick(dt) {
  if (S.mode === 'drive' && HASDAY.includes(W.name)) {
    S.tod = (S.tod || 0) + dt;
    const n = dayN(S.tod);
    if (Math.abs(n - (S.nite ?? -1)) > 0.002 || (n === 0 && S.nite)) daylight(n);
  }
  lampGlow();
}
const bake = (parts) => {
  const G = {};
  for (const [m, x, y, z, , , v] of parts) {
    m.position.set(x, y, z);
    m.updateMatrixWorld(true);
    m.traverse((o) => {
      if (o.isMesh) {
        const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
        if (!g.index) {
          const n = g.attributes.position.count;
          const ids = n > 65535 ? new Uint32Array(n) : new Uint16Array(n);
          for (let i = 0; i < n; ++i) ids[i] = i;
          g.setIndex(new THREE.BufferAttribute(ids, 1));
        }
        const k = Object.keys(MAT).find((q) => MAT[q] === o.material) || 'paint';
        (G[k] ||= []).push(g);
      }
    });
  }
  const r = new THREE.Group();
  for (const k in G) {
    const m = new THREE.Mesh(mergeGeometries(G[k]), MAT[k]);
    m.castShadow = m.receiveShadow = true;
    r.add(m);
  }
  return r;
};
const RADI = {
  gems: 1.0,
  rocks: 1.35,
  slime: 1.05,
  eggs: 1.0,
  stars: 0.6,
  stall: 1.7,
  crates: 1.3,
  pumpkins: 1.5,
  gifts: 1.1,
  bales: 1.3,
  snowman: 0.7,
  hydrant: 0.35,
  leaves: 1.15,
  hay: 1.25,
  balloons: 0.5,
};
let ADV = null;
let slow = 0;
function setPlace(k) {
  cowHome();
  brk.reset();
  BR.H = k === 'farm' ? 3.4 : 6;
  if (k === 'farm' && !PL.farm) PATHS.splice(0, 9, ...net4({ loop: LP, mid: MD, bridge, vil, vmid }));
  if (k === 'space' && !PL.space) {
    const { loop, mid, far, bridge, isle, imid } = W.home.paths;
    PATHS.splice(0, 9, ...net4({ loop, mid, far, bridge, isle, imid }));
  }
  if (k === 'mount' && !PL.mount) PATHS.splice(0, 9, ...net4(MOUNT_PATHS));
  setRelief(null);
  S.gh = null;
  const cosmic = k === 'space',
    own2 = k !== 'farm' && k !== 'mount' && !cosmic;
  const P = (PL[k] ||=
    k === 'farm'
      ? buildFarm(W, scene)
      : cosmic
        ? buildSpace(W, scene)
        : k === 'mount'
          ? buildMount(W, scene)
          : buildWinter(W, scene));
  if (k === 'winter' && !P.hyd) {
    P.hyd = 1;
    P.smash.push(...hydrants(P.smash, P.circles));
  }
  place = P;
  W.name = k;
  garageG.visible = false;
  for (const q of Object.values(PL)) {
    q.root.visible = false;
    if (q.extra) q.extra.visible = false;
  }
  P.root.visible = true;
  if (P.extra) P.extra.visible = true;
  W.home.palms.visible = k !== 'winter';
  W.bloom?.forEach((q) => (q.visible = k !== 'winter'));
  W.home.crowd && (W.home.crowd.visible = true);
  for (const q of ['boxes', 'circles', 'ramps', 'puddles', 'bins', 'litter', 'paths', 'kerb', 'lamps']) W[q] = P[q];
  linkTrees(P, k);
  W.breaks = P.breaks || [];
  W.breaks.forEach((b) => {
    if (b.col) b.col.brk = b;
  });
  W.upd = P.update;
  W.puddleM?.forEach((m) => (m.visible = k === 'town'));
  PATHS.splice(0, 9, ...net4(P.paths));
  W.wood = !!P.wood;
  season(k === 'winter' ? 1 : 0, k === 'winter' ? 1 : 0, cosmic);
  glow.k = 0;
  S.ga1 = S.hb = S.fh = null;
  SKYJ?.set(k);
  S.nite = k === 'winter' ? 1 : 0;
  if (HASDAY.includes(k) && S.tod) daylight(dayN(S.tod));
  W.hills.visible = !cosmic;
  W.boats?.forEach((m) => (m.visible = !cosmic));
  W.sea = !cosmic;
  placePress(k);
  W.grav = cosmic ? 0.55 : 1;
  pets.forEach((p) => {
    if (cosmic && !p.helm) {
      p.helm = new THREE.Mesh(ball(0.155, 4), MAT.glass);
      p.helm.position.set(0, 0.015, 0.02);
      p.g.userData.head.add(p.helm);
    }
    if (p.helm) p.helm.visible = cosmic;
  });
  cone.visible = false;
  W.water.isle.value = P.paths.bridge ? 1 : 0;
  PONDS.set();
  [...phys.o].forEach(phys.remove, phys);
  loose.length = spilled.length = eaters.length = 0;
  phys.place(W, SEA);
  W.home.toys.forEach((t) => {
    t.h ||= [t.m.position.clone(), t.m.quaternion.clone()];
    t.m.position.copy(t.h[0]);
    t.m.quaternion.copy(t.h[1]);
    t.m.visible = own2;
    if (own2) phys.add(t.m, { ...t.o, sleep: true });
  });
  if (!P.things)
    P.things = P.smash.map(([q, x, z, r = 0], v) => {
      const g = bake(KIND[q](v));
      g.position.set(x, 0.03, z);
      g.rotation.y = r;
      (P.extra || P.root).add(g);
      return { k: q, x, z, r: RADI[q], h: r, v, g, st: 0, parts: [] };
    });
  P.things.forEach(mend);
  for (const q of Object.values(PL))
    if (q !== P)
      q.things?.forEach((t) => {
        mend(t);
        t.g.visible = false;
      });
  W.things = P.things;
  for (const q in MG) if (MG[q].k) MG[q].g.visible = MG[q].place.includes(k);
  pets.forEach((p) => (p.d.path = Object.values(P.paths).includes(p.base) ? p.base : W.paths.loop));
  pigeons.forEach((b) => (b.off = cosmic || k === 'mount' || (k === 'farm' && (b.hx > 50 || b.hz > 60))));
  decorate(k);
  if (ADV) ADV.enter(k);
  petB?.forEach((b) => b.drop());
  petB = null;
  if (!slow) donePlace(k);
}
function donePlace(k) {
  const P = place;
  lightUp(k);
  if (P.H) {
    setRelief(P.H);
    leanAll();
    if (!P.root.userData.packed) {
      pack(
        P.root,
        P.things.map((t) => t.g),
      );
      shade.reset();
    }
  }
}
// the vehicle and whoever sits in it tilt together with the slope
const SH = new Set([...Object.values(MAT), ...Object.values(own)]),
  ALLM = { has: () => true };
RL.truck = truck;
function leanAll() {
  if (!RL.on) return;
  const w = man.parent === T.body;
  if (w) T.body.remove(man);
  lean(truck, true, SH);
  if (w) {
    T.body.add(man);
    lean(man, true, ALLM);
  }
}
// ---------- driving into things
const FN = 420,
  fgeo = new THREE.PlaneGeometry(1, 1),
  flk = new THREE.InstancedMesh(fgeo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), FN),
  fk = Array.from({ length: FN }, () => ({ l: 0, p: V3(), v: V3() }));
flk.frustumCulled = false;
flk.castShadow = !TOUCHY;
flk.setColorAt(0, new THREE.Color('#fff'));
for (let i = 0; i < FN; i++) flk.setMatrixAt(i, _m.makeScale(0, 0, 0));
scene.add(flk);
let fi = 0;
const fe = new THREE.Euler();
function flake(p, c, o = {}) {
  const i = (fi = (fi + 1) % FN),
    q = fk[i],
    sp = o.sp ?? 5;
  q.p.copy(p);
  q.v.set((Math.random() - 0.5) * sp, (o.up ?? 5) * (0.4 + Math.random() * 0.7), (Math.random() - 0.5) * sp);
  if (o.v) q.v.add(o.v);
  q.l = q.L = (o.life ?? 3) * (0.7 + Math.random() * 0.6);
  q.w = (o.w ?? 0.16) * (0.7 + Math.random() * 0.6);
  q.h = (o.h ?? 0.16) * (0.7 + Math.random() * 0.6);
  q.a = Math.random() * 9;
  q.s = 3 + Math.random() * 7;
  flk.setColorAt(i, _c.set(c));
  flk.instanceColor.needsUpdate = true;
}
function tickFlakes(dt) {
  let on = 0;
  for (let i = 0; i < FN; i++) {
    const q = fk[i];
    if (!(q.l > 0)) continue;
    if (q.l > 0) {
      q.l -= dt;
      const d = Math.pow(0.18, dt);
      q.v.x *= d;
      q.v.z *= d;
      q.v.y = Math.max(q.v.y - 9 * dt, -1.5);
      if (q.p.y > 0.09) {
        q.p.addScaledVector(q.v, dt);
        q.p.x += Math.sin(time * q.s * 0.5 + q.a) * 0.5 * dt;
        q.a += q.s * dt;
      } else q.p.y = 0.085;
    }
    const k = q.l > 0 ? Math.min(1, q.l * 2) : 0;
    if (!k) {
      flk.setMatrixAt(i, _m.makeScale(0, 0, 0));
      continue;
    }
    on++;
    if (q.p.y > 0.1) fe.set(q.a, q.a * 0.7, q.a * 0.4);
    else fe.set(-1.57, 0, q.s);
    flk.setMatrixAt(i, _m.compose(q.p, cQ.setFromEuler(fe), _s.set(q.w * k, q.h * k, k)));
  }
  flk.visible = on > 0;
  if (on) flk.instanceMatrix.needsUpdate = true;
}
const loose = [],
  floats = [],
  founts = [];
const mend = (s) => {
  s.parts.forEach((q) => {
    phys.remove(q.e);
    scene.remove(q.m);
  });
  s.parts.length = 0;
  for (let i = loose.length - 1; i >= 0; i--) if (loose[i].s === s) loose.splice(i, 1);
  if (s.st) {
    s.g.scale.setScalar(0.01);
    tween(0.5, (u) => s.g.scale.setScalar(Math.max(0.01, u)));
  }
  s.st = 0;
  s.g.visible = true;
  for (const q of founts) if (q.s === s) q.G?.removeFromParent();
};
function hitThing(s) {
  ADV.count('smash');
  s.st = 1;
  s.told = 0;
  s.t = time;
  s.g.visible = false;
  s.left = 0;
  s.sum = 0;
  const ca = Math.cos(s.h),
    sa = Math.sin(s.h),
    w = (x, y, z) => V3(s.x + x * ca + z * sa, y + 0.05, s.z - x * sa + z * ca),
    pk = false ? 1.3 : 1,
    vx = Math.sin(S.h) * S.v * pk,
    vz = Math.cos(S.h) * S.v * pk,
    sp = Math.abs(S.v) * pk,
    c = V3(s.x, 0.6, s.z);
  S.shake = Math.min(0.3, sp * 0.03);
  SP.pv += 0.5;
  if (s.k !== 'balloons' && s.k !== 'stars') sound.boof(clamp(0.35 + sp * 0.035, 0.35, 0.95), 1);
  if (S.v > 0 && !S.strong) S.v *= 0.9;
  if (s.k === 'leaves' || s.k === 'hay') {
    const C = s.k === 'hay' ? ['#f7d97c', '#e6b94c', '#cf9a34'] : ['#ffb53a', '#f07f22', '#e0502a', '#ffd35c', '#c8651f'];
    for (let i = 0; i < (TOUCHY ? 115 : 230); i++)
      flake(w((Math.random() - 0.5) * 2, Math.random() * (s.k === 'hay' ? 2 : 0.7), (Math.random() - 0.5) * 2), C[i % C.length], {
        v: V3(vx * 0.7, 0, vz * 0.7),
        sp: 7,
        up: 6.5,
        w: s.k === 'hay' ? 0.05 : 0.19,
        h: s.k === 'hay' ? 0.42 : 0.17,
        life: 4,
      });
    sound.rustle();
    earn(3);
    pop(s.k === 'hay' ? 'Hay! +3' : 'Leaves! +3');
    return;
  }
  for (const [m, x, y, z, o, col, solo] of KIND[s.k](s.v)) {
    const p = w(x, y, z);
    if (o === 'fly') {
      m.position.copy(p);
      scene.add(m);
      floats.push({
        m,
        t: 0,
        a: Math.random() * 6,
        v: V3(vx * 0.25 + (Math.random() - 0.5) * 2, 2.4 + Math.random() * 1.6, vz * 0.25 + (Math.random() - 0.5) * 2),
      });
      continue;
    }
    if (col === 'break') {
      for (let i = 0; i < 5; i++) {
        const q = plankM.clone(),
          b = p.clone().add(V3((Math.random() - 0.5) * 0.6, Math.random() * 0.7, (Math.random() - 0.5) * 0.6));
        q.position.copy(b);
        q.rotation.set(Math.random() * 3, Math.random() * 3, 0);
        scene.add(q);
        s.parts.push({
          m: q,
          e: phys.add(q, {
            half: [0.43, 0.035, 0.1],
            mass: 0.25,
            v: [
              vx * (0.6 + Math.random() * 0.5) + (Math.random() - 0.5) * 5,
              3 + Math.random() * 4,
              vz * (0.6 + Math.random() * 0.5) + (Math.random() - 0.5) * 5,
            ],
            w: [Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6],
            tag: 'part',
          }),
        });
        loose.push({ e: s.parts.at(-1).e, m: q, val: i ? 0 : 1, s });
        s.left++;
      }
      s.sum += 1;
      continue;
    }
    m.position.copy(p);
    m.rotation.y = s.h;
    scene.add(m);
    const k = o.mass > 2 ? 0.55 : 0.75 + Math.random() * 0.5,
      e = phys.add(m, {
        ...o,
        v: [
          vx * k + (Math.random() - 0.5) * (1.5 + sp * 0.35),
          1.6 + Math.random() * (1.2 + sp * 0.32),
          vz * k + (Math.random() - 0.5) * (1.5 + sp * 0.35),
        ],
        w: [Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3],
        tag: 'part',
      });
    s.parts.push({ m, e });
    if (typeof col === 'number' && col) {
      loose.push({ e, m, val: col, s });
      s.left++;
    }
  }
  if (s.k === 'hydrant') {
    founts.push({ s, t: 0 });
    sound.splash();
    pop('Fountain!');
  } else if (s.k === 'stars') {
    sound.magic(0.6);
    sound.sparkle();
    earn(3);
    pop('Stars! +3');
  } else if (s.k === 'slime') {
    sound.splat();
    sound.blub();
    if (s.sum) earn(s.sum);
    for (let i = 0; i < 50; i++)
      puff(
        c.clone().add(V3((Math.random() - 0.5) * 1.4, Math.random(), (Math.random() - 0.5) * 1.4)),
        ['#7dff9a', '#ff9be0', '#9beeff'][s.v % 3],
        { up: 6, sp: 6, size: 0.14, life: 1.1 },
      );
    say('Splat! Sweep up the slime', 2.4);
    hud();
  } else if (s.k === 'balloons') {
    sound.boing();
    earn(3);
    pop('Up they go! +3');
  } else if (s.k === 'snowman') {
    for (let i = 0; i < 90; i++) flake(c, '#ffffff', { v: V3(vx * 0.5, 0, vz * 0.5), w: 0.1, h: 0.1, up: 6, sp: 7, life: 2 });
    sound.splat();
    earn(3);
    pop('Boom! +3');
  } else {
    sound.crash();
    if (s.sum) earn(s.sum);
    if (s.left) {
      say('Oops! Tap the broom to tidy up', 2.6);
      hud();
    }
  }
}
// a burst hydrant: a sheet of water that rises and curls over, stretched drops and a puddle
const waterMat = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { t: { value: 0 }, k: { value: 1 }, n: { value: 0 } },
    vertexShader:
      'varying vec2 u;varying float r;uniform float t,k;void main(){u=uv;vec3 p=position;float w=sin(uv.x*31.4+t*7.)*.5+sin(uv.x*56.5-t*9.+uv.y*14.)*.5;p.xz*=1.+w*.10*uv.y;p.y=p.y*k+sin(uv.x*18.8+t*11.)*.05*uv.y;p.xz*=mix(.55,1.,k);vec4 v=modelViewMatrix*vec4(p,1.);vec3 n=normalize(normalMatrix*normal);r=abs(dot(n,normalize(-v.xyz)));gl_Position=projectionMatrix*v;}',
    fragmentShader:
      'varying vec2 u;varying float r;uniform float t,n;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float N(vec2 p,float m){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);float a=mod(i.x,m),b=mod(i.x+1.,m);return mix(mix(h(vec2(a,i.y)),h(vec2(b,i.y)),q.x),mix(h(vec2(a,i.y+1.)),h(vec2(b,i.y+1.)),q.x),q.y);}void main(){float s=N(vec2(u.x*26.,u.y*4.5-t*3.4),26.)*.55+N(vec2(u.x*64.,u.y*11.-t*6.2),64.)*.45;float edge=pow(clamp(1.-r,0.,1.),2.2);float holes=smoothstep(.30+.36*u.y,.62+.30*u.y,s);float a=mix(.80,holes*.82,smoothstep(.12,.55,u.y))*(1.-smoothstep(.90,1.,u.y));vec3 c=mix(vec3(.36,.74,.93),vec3(.93,.985,1.),clamp(smoothstep(.50,.80,s)+edge*.8,0.,1.));c*=mix(1.,.55,n);gl_FragColor=vec4(c,a*(.62+.38*edge));}',
  });
const fountG = (() => {
    const p = [
        [0.1, 0.55],
        [0.105, 1.2],
        [0.12, 2.0],
        [0.16, 2.7],
        [0.26, 3.12],
        [0.46, 3.3],
        [0.72, 3.2],
        [0.98, 2.82],
        [1.2, 2.2],
        [1.38, 1.4],
        [1.52, 0.6],
        [1.6, 0.06],
      ],
      c = new THREE.CatmullRomCurve3(p.map((q) => V3(q[0], q[1], 0))).getPoints(56).map((q) => new THREE.Vector2(q.x, q.y));
    return new THREE.LatheGeometry(c, 72);
  })(),
  dropG = new THREE.SphereGeometry(1, 24, 16);
function fountain(q, k, dt) {
  if (!q.G) {
    const G = (q.G = new THREE.Group());
    G.position.set(q.s.x, 0.03, q.s.z);
    q.m = waterMat();
    const a = new THREE.Mesh(fountG, q.m),
      b = new THREE.Mesh(fountG, q.m);
    b.scale.set(0.62, 0.86, 0.62);
    b.rotation.y = 1;
    a.renderOrder = 5;
    b.renderOrder = 4;
    a.userData.noAO = b.userData.noAO = true;
    q.d = new THREE.InstancedMesh(
      dropG,
      new THREE.MeshLambertMaterial({
        color: '#e6f8ff',
        emissive: '#7cc4e6',
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      }),
      90,
    );
    q.d.userData.noAO = true;
    q.d.frustumCulled = false;
    q.L = Array.from({ length: 90 }, () => ({ p: V3(), v: V3(), l: 0, s: 1 }));
    q.pud = new THREE.Mesh(
      new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: q.m.uniforms,
        vertexShader: 'varying vec2 u;void main(){u=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 u;uniform float t,n;void main(){float a=atan(u.y,u.x),r=length(u)*(1.+.05*sin(a*3.+1.)+.035*sin(a*7.+t*.6));float w=sin(r*34.-t*9.)*.5+.5,s=smoothstep(.72,1.,w)*(1.-r)*.55+smoothstep(.93,1.,sin(a*9.+r*22.+t*2.)*sin(a*5.-r*17.-t*3.))*.35;vec3 c=mix(vec3(.50,.78,.92),vec3(.97,1.,1.),s)*mix(1.,.5,n);gl_FragColor=vec4(c,(.42+.5*s)*(1.-smoothstep(.86,.95,r)));}',
      }),
    );
    q.pud.position.y = 0.045;
    G.add(a, b, q.d, q.pud);
    scene.add(G);
  }
  for (let i = 0; i < 3; i++) q.G.children[i].visible = k > 0;
  if (k > 0) q.m.uniforms.t.value = time;
  else q.m.uniforms.t.value += dt * 0.12;
  q.m.uniforms.k.value = Math.max(0.02, k * Math.min(1, q.t * 2.5) * (1 + Math.sin(time * 9) * 0.02));
  q.m.uniforms.n.value = W.night ? 1 : 0;
  q.pud.scale.setScalar(Math.min(2.3, 0.2 + q.t * 0.9) * Math.max(0.02, Math.min(1, (39 - q.t) / 9)));
  const up = V3(0, 1, 0),
    dq = new THREE.Quaternion(),
    dv = V3();
  q.L.forEach((o, i) => {
    if (o.l <= 0 && k > 0.3) {
      const a = Math.random() * 6.283,
        s = 0.6 + Math.random() * 1.6;
      o.p.set(0, 3.0 * k, 0);
      o.v.set(Math.cos(a) * s, 1.4 + Math.random() * 2.4, Math.sin(a) * s);
      o.l = 1.4;
      o.s = 0.018 + Math.random() * 0.03;
      if (q.t < 0.4) o.l = Math.random() * 1.4;
    }
    o.l -= dt;
    o.v.y -= 10 * dt;
    o.p.addScaledVector(o.v, dt);
    if (o.p.y < 0.05) o.l = 0;
    const sp = o.v.length(),
      z = o.l > 0 ? o.s : 0;
    dq.setFromUnitVectors(up, dv.copy(o.v).normalize());
    q.d.setMatrixAt(i, _m.compose(o.p, dq, _s.set(z, z * (1 + sp * 0.32), z)));
  });
  q.d.instanceMatrix.needsUpdate = true;
}
const plankM = KIND.plank(),
  lidFor = (t) => {
    if (!S.hatch) setLid(1, 0);
    S.lidT = time + t;
  };
function suck(q, delay) {
  const i = loose.indexOf(q);
  if (i < 0) return;
  loose.splice(i, 1);
  q.s.left--;
  phys.remove(q.e);
  lidFor(1.2 + delay);
  const o = q.m,
    a = o.position.clone(),
    a0 = Math.random() * 6;
  wait(delay)
    .then(() =>
      tween(
        0.62,
        (u) => {
          const h = hopper(),
            w = (1 - u) * 1.1 * Math.sin(u * Math.PI);
          o.position.set(
            lerp(a.x, h.x, u) + Math.cos(a0 + u * 9) * w,
            lerp(a.y, h.y, u) + Math.sin(u * Math.PI) * 2.1,
            lerp(a.z, h.z, u) + Math.sin(a0 + u * 9) * w,
          );
          o.rotation.x += 0.22;
          o.rotation.z += 0.17;
          o.scale.setScalar(1 - Math.max(0, u - 0.6) * 1.4);
        },
        (u) => u,
      ),
    )
    .then(() => {
      scene.remove(o);
      o.scale.setScalar(1);
      S.combo = S.ct > 0 ? S.combo + 1 : 0;
      S.ct = 1.5;
      sound.coin(S.combo);
      earn(q.val);
      if (!q.s.left && !q.s.told) {
        q.s.told = 1;
        wait(0.25).then(() => {
          earn(5);
          pop('All clean! +5');
          sound.sparkle();
          confetti(local(0, 3.2, 0), 24);
          hud();
        });
      }
    });
}
// the clean-up button: everything from that heap flies into the hopper
const flyIn = (o, w, rm = 1) => {
  const a = o.position.clone(),
    s = o.scale.x;
  return wait(w)
    .then(() =>
      tween(0.7, (u) => {
        o.position.lerpVectors(a, hopper(), u);
        o.position.y += Math.sin(u * Math.PI) * 1.8;
        o.rotation.y += 0.15;
        o.scale.setScalar(s * (1 - u * 0.85));
      }),
    )
    .then(() => {
      if (rm) scene.remove(o);
      o.scale.setScalar(s);
    });
};
// whatever was knocked over is not rubbish to be paid for: it dissolves into sparkles and the place gets cleaner
const melt = (o, w) => {
  const s = o.scale.x,
    y = o.position.y;
  return wait(w)
    .then(() => {
      for (let i = 0; i < 4; i++)
        flake(o.position.clone().add(V3(0, 0.3, 0)), ['#ffffff', '#ffe27a', '#9ff0d8'][i % 3], {
          up: 3,
          sp: 3,
          w: 0.09,
          h: 0.09,
          life: 0.8,
        });
      return tween(0.4, (u) => {
        o.scale.setScalar(s * Math.max(0.01, 1 - u));
        o.position.y = y + u * 0.7;
        o.rotation.y += 0.2;
      });
    })
    .then(() => {
      scene.remove(o);
      o.scale.setScalar(s);
    });
};
function cleanThing(s) {
  for (let i = loose.length - 1; i >= 0; i--) if (loose[i].s === s) loose.splice(i, 1);
  s.left = 0;
  s.told = 1;
  s.parts.forEach((q, i) => {
    phys.remove(q.e);
    melt(q.m, i * 0.03);
  });
  s.parts.length = 0;
  tidy();
}
function cleanBrk(b) {
  const L = brk.take(b, T.car === 8);
  L.forEach((o, i) => melt(o, i * 0.04));
  tidy();
  if (T.car === 8) {
    sound.servo(0.5);
    b.g = 0.001;
    confetti(V3(b.x, 1.4, b.z), 14);
  }
}
function tidy() {
  sound.sparkle();
  if (time - (S.td || -9) > 0.6) {
    S.td = time;
    pop('Clean!');
  }
  wait(0.5).then(hud);
}
function doClean(t) {
  sound.hydra(0.5);
  t.b ? cleanBrk(t.b) : cleanThing(t.s);
  if (T.car === 2) {
    messy()
      .filter((s) => s !== t.s && Math.hypot(s.x - S.x, s.z - S.z) < 17)
      .forEach(cleanThing);
    (W.breaks || []).filter((b) => brk.lying(b) && Math.hypot(b.x - S.x, b.z - S.z) < 17).forEach(cleanBrk);
  }
  hud();
}
// some machines tidy up without stopping: the vacuum sucks, the dinosaur munches, the saucer zaps
const AUTO = { 1: 5.2, 3: 4.7, 5: 6.4, 9: 4.2 };
function autoPick(dt) {
  if (T.car === 1 && S.apT && time > S.apT) {
    S.apT = 0;
    T.pow = 0;
    T.nt.copy(T.rest);
  }
  if (T.car === 3 && S.apT && time > S.apT) {
    S.apT = 0;
    T.mt = 0.12;
  }
  const R0 = AUTO[T.car];
  if (!R0 || S.mode !== 'drive' || S.fill > 0.995 || time < (S.ap || 0)) return;
  let q = null,
    d = R0,
    k = 0;
  for (const l of loose)
    if (l.e.t > 0.7) {
      const r = Math.hypot(l.m.position.x - S.x, l.m.position.z - S.z);
      if (r < d) {
        d = r;
        q = l;
        k = 1;
      }
    }
  {
    const n = brk.near(S, d);
    if (n) {
      q = n.b;
      k = 2;
    }
  }
  for (const e of spilled)
    if (e.t > 2.4 && !S.gate) {
      const r = Math.hypot(e.m.position.x - S.x, e.m.position.z - S.z);
      if (r < d) {
        d = r;
        q = e;
        k = 3;
      }
    }
  if (!q) return;
  S.ap = time + (k === 2 ? 0.5 : 0.13);
  const m = k === 2 ? q.parts[0][0] : q.m;
  if (T.car === 1) {
    S.apT = time + 0.7;
    T.pow = 1;
    T.nt.copy(
      inn(
        m.position
          .clone()
          .setY(1.1)
          .lerp(V3(S.x, 1.6, S.z), 0.25),
      ),
    );
    if (time - (S.apS || 0) > 0.9) {
      S.apS = time;
      sound.suck(0.9);
    }
    T.gulp();
  } else if (T.car === 3) {
    S.apT = time + 0.5;
    T.mt = 0.55;
    wait(0.35).then(() => {
      T.mt = 0.04;
    });
    sound.chomp();
    T.gulp();
  } else if (T.car === 5) {
    zap(m.position);
  } else sound.crush(0.35);
  if (k === 1) {
    cleanThing(q.s);
    S.ap = time + 0.5;
  } else if (k === 2) cleanBrk(q);
  else pick2(q);
}
function zap(b) {
  const a = T.root.localToWorld(V3(0, 2.6, 0.2));
  sound.pew();
  bolt.visible = true;
  tween(
    0.12,
    (u) => {
      bolt.position.lerpVectors(a, b, u);
      bolt.lookAt(b);
    },
    (u) => u,
  ).then(() => {
    bolt.visible = false;
  });
  for (let i = 0; i < 6; i++) flake(b, ['#9dffe6', '#ffffff', '#ff9be8'][i % 3], { up: 3, sp: 4, w: 0.09, h: 0.09, life: 0.7 });
}
function pick2(e) {
  const i = spilled.indexOf(e);
  if (i < 0) return;
  spilled.splice(i, 1);
  phys.remove(e);
  setLid(1, 0);
  toss(e.m, e.m.position.clone(), hopper(), 0.5, 1.6).then(() => {
    scene.remove(e.m);
    if (e.cube) {
      S.cu += e.u;
      S.cubes++;
    } else S.lo += e.u;
    S.val += e.v;
    refill();
    sound.pop(4);
    if (!spilled.length || S.mode === 'drive') setLid(0, 0);
  });
}
const messy = () => (W.things || []).filter((s) => s.st && s.left > 0);
function cleanNear() {
  let b = null,
    d = 9.5;
  for (const s of messy())
    for (const q of loose)
      if (q.s === s) {
        const r = Math.hypot(q.m.position.x - S.x, q.m.position.z - S.z);
        if (r < d) {
          d = r;
          b = s;
        }
      }
  const k = brk.near(S, d);
  if (k) return { t: { type: 'clean', b: k.b, R: 99 }, d: k.d };
  return b && { t: { type: 'clean', s: b, R: 99 }, d };
}
function tickThings(dt) {
  for (const s of W.things || []) if (s.st && !s.left && time - s.t > 9 && Math.hypot(s.x - S.x, s.z - S.z) > 26) mend(s);
  if (S.mode === 'drive' && false) {
    const s = Math.sin(S.h),
      c = Math.cos(S.h),
      inz = (p) => {
        const dx = p.x - S.x,
          dz = p.z - S.z,
          f = dx * s + dz * c;
        return Math.abs(dx * c - dz * s) < 1.75 && f > 2.6 && f < 5.4 && p.y < 1.4;
      };
    for (let i = loose.length - 1; i >= 0; i--) if (inz(loose[i].m.position)) suck(loose[i], 0);
    for (const t of tasks)
      if (t.type === 'litter' && !t.done) {
        for (const e of t.items)
          if (!e.gone && inz(e.m.position)) {
            e.gone = 1;
            phys.remove(e);
            lidFor(1);
            e.m.removeFromParent();
            toss(e.m, e.m.position.clone(), hopper(), 0.5, 2.2, 9).then(() => {
              scene.remove(e.m);
            });
            sound.pop(4);
            earn(1);
          }
        if (t.items.every((e) => e.gone)) {
          addFill(1);
          bloom(t);
          pop('Swept! +3');
          earn(3);
          finish(t);
        }
      }
  }
  if (S.lidT && time > S.lidT && S.mode === 'drive') {
    S.lidT = 0;
    setLid(0, 0);
  }
  for (let i = floats.length - 1; i >= 0; i--) {
    const q = floats[i];
    q.t += dt;
    q.v.x *= 0.99;
    q.v.z *= 0.99;
    q.v.y = Math.min(q.v.y + dt * 0.8, 4.5);
    q.m.position.addScaledVector(q.v, dt);
    q.m.position.x += Math.sin(q.t * 1.6 + q.a) * dt * 0.6;
    q.m.rotation.z = Math.sin(q.t * 2 + q.a) * 0.16;
    if (q.t > 11) {
      scene.remove(q.m);
      floats.splice(i, 1);
    }
  }
  for (let i = founts.length - 1; i >= 0; i--) {
    const q = founts[i],
      k = clamp((8 - (q.t += dt)) * 1.2, 0, 1),
      p = V3(q.s.x, 0.3, q.s.z);
    if (q.t > 40) {
      q.G?.removeFromParent();
      founts.splice(i, 1);
      continue;
    }
    fountain(q, k, dt);
    if (k <= 0) continue;
    if (time - (q.w || 0) > 0.12) {
      q.w = time;
      sound.water();
    }
    if (Math.hypot(S.x - q.s.x, S.z - q.s.z) < 5 && q.t > 0.5)
      T.spots.forEach((z) => {
        if (z.t > 0) z.t = Math.max(0, z.t - dt * 0.8);
      });
  }
  if ((S.vt = (S.vt || 0) - dt) < 0) {
    S.vt = 0.25;
    for (const s of W.things || [])
      if (!s.st && s.k === 'hydrant') s.g.visible = !HIDE.brk && Math.hypot(s.x - cam.position.x, s.z - cam.position.z) < 85;
  }
  tickFlakes(dt);
}

// ---------- levels
const BC = [
  ['#39b54a', '#1f8a36'],
  ['#3a9cf0', '#1f6fc4'],
  ['#ff6b57', '#d13f35'],
  ['#a77be0', '#7a4fc0'],
  ['#ff9d2e', '#dd7414'],
];
const LV = [
  [1, 1],
  [2, 1],
  [2, 2],
  [3, 2],
  [3, 3],
  [4, 3],
  [4, 4],
];
const start = () => {
  const n = nearest(S.x, S.z);
  return n.i;
};
// ---------- coins: rows on the road, an arc over every ramp
const coinG = (() => {
  const b = new Build().add(
      lathe(
        [
          [0, -0.045],
          [0.3, -0.045],
          [0.32, -0.07],
          [0.4, -0.07],
          [0.42, -0.045],
          [0.42, 0.045],
          [0.4, 0.07],
          [0.32, 0.07],
          [0.3, 0.045],
          [0, 0.045],
        ],
        22,
      ),
      '#ffc62b',
      [0, 0, 0],
      [Math.PI / 2, 0, 0],
      1,
      'metal',
    ),
    st = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.2832 + Math.PI / 2,
      r = i % 2 ? 0.11 : 0.24;
    i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  b.add(ext(st, 0.14, 0, 1), '#fff0a8', 0, 0, 1, 'metal');
  return b.geos().metal;
})();
const CN = 430,
  coinMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.55,
    roughness: 0.25,
    emissive: '#ff9d00',
    emissiveIntensity: 0.32,
  }),
  coinM = new THREE.InstancedMesh((lighten(coinG, 0.02, 0.05), coinG), coinMat, CN);
coinM.castShadow = !TOUCHY;
coinM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
coinM.userData.lod = 1;
coinM.frustumCulled = false;
scene.add(coinM);
let coins = [];
// switches in Settings: what is put away for a test of speed
const HIDE = { coin: 0, lit: 0, brk: 0, ...(save.hide || {}) };
function hideNow() {
  save.hide = { ...HIDE };
  coinM.visible = !HIDE.coin;
  for (const t of W.things || []) if (!t.st) t.g.visible = !HIDE.brk;
  for (const t of tasks) if (t.type === 'litter' && !t.done) for (const e of t.items) if (!e.gone) e.m.visible = !HIDE.lit;
}
function layCoins() {
  coins = [];
  for (const [cx, cz, y, r, n] of [
    [-20, 95, 11, 7, 12],
    [36, 78, 15, 6, 10],
    [60, 6, 17, 6, 10],
    [-46, 196, 16, 7, 10],
  ])
    for (let i = 0; i < n; i++)
      coins.push({ x: cx + Math.cos((i / n) * 6.2832) * r, z: cz + Math.sin((i / n) * 6.2832) * r, y, k: 1, on: true, sky: 1 });
  const put = (x, z, y = 1.0) => coins.length < CN && coins.push({ x, z, y, k: 1, on: true });
  const L = save.level;
  W.ramps.forEach((r) => {
    for (let i = 0; i < 6; i++) {
      const u = r.L + 0.8 + i * 1.7,
        y = 2.5 + 1.2 * Math.sin(((i + 0.5) / 6) * Math.PI) - i * 0.16;
      put(r.x + Math.sin(r.h) * u, r.z + Math.cos(r.h) * u, y);
    }
  });
  [
    [W.paths.loop, 0, 10],
    [W.paths.far, 34, 7],
    [W.paths.mid, 6, 2],
    [W.paths.east, 14, 5],
    [W.paths.bridge, 6, 6],
    [W.paths.isle, 0, 9],
    [W.paths.imid, 4, 2],
    [W.paths.vil, 0, 11],
    [W.paths.vmid, 4, 2],
  ].forEach(([P, i0, n], j) => {
    if (!P) return;
    const span = Math.floor((P.length - i0 - 8) / n);
    for (let g = 0; g < n; g++) {
      const i1 = i0 + 6 + g * span + ((L * 7 + g * 5) % Math.max(1, span - 16)),
        sd = (g + L + j) % 2 ? 1 : -1;
      for (let k = 0; k < 7; k++) {
        const q = P[(i1 + k * 2) % P.length],
          o = sd * 2.1 * ((g + L) % 3 === 0 ? Math.cos((k / 6) * Math.PI) : 1);
        put(q.x - q.tz * o, q.z + q.tx * o, 1.0 + hill(0, q.z) * (P === W.paths.bridge ? 1 : 0));
      }
    }
  });
}
const cM = new THREE.Matrix4(),
  cQ = new THREE.Quaternion(),
  cE = new THREE.Euler(),
  cP = V3(),
  cS = V3();
function tickCoins(dt) {
  if (HIDE.coin) return;
  const R0 = 1.75 + save.up.magnet * 2.1 + (T.car === 5 ? 2.6 : 0) + (T.hover ? 0.9 : 0),
    live = S.mode === 'drive';
  let cn = 0;
  const sn = Math.sin(S.h),
    cs = Math.cos(S.h);
  for (let i = 0; i < coins.length; i++) {
    const c = coins[i];
    if (
      !c ||
      !c.on ||
      (c.sky && !T.hover) ||
      (c.x - S.x) ** 2 + (c.z - S.z) ** 2 > 95 * 95 ||
      (!live && Math.hypot(c.x - S.x, c.z - S.z) < 9)
    )
      continue;
    if (c.on && live) {
      const dx = c.x - S.x,
        dz = c.z - S.z,
        f = clamp(dx * sn + dz * cs, -2.6, 2.6),
        d = Math.hypot(dx - sn * f, dz - cs * f),
        dy = c.y - S.y - (S.hl || 0);
      if (c.fly || (d < R0 && dy < 3.3 && dy > -0.8)) {
        c.fly = (c.fly || 0) + dt * 4.2;
        const u = Math.min(1, c.fly);
        c.x = lerp(c.x, S.x, u * 0.6);
        c.z = lerp(c.z, S.z, u * 0.6);
        c.y = lerp(c.y, S.y + (S.hl || 0) + 2.2, u * 0.5);
        c.k = 1 - u * 0.6;
        if (c.fly >= 1) {
          c.on = false;
          S.combo = S.ct > 0 ? S.combo + 1 : 0;
          S.ct = 1.5;
          earn(1);
          sound.coin(S.combo);
          if (S.combo && S.combo % 7 === 0) {
            earn(3);
            pop('Combo ×' + S.combo + '  +3');
            sound.sparkle();
            confetti(local(0, 3.2, 0), 14);
          }
        }
      }
    }
    const k = c.on ? c.k * (0.94 + 0.06 * Math.sin(time * 5 + i)) : 0;
    cE.set(0, time * 2.6 + i * 0.35, 0);
    coinM.setMatrixAt(
      cn++,
      cM.compose(cP.set(c.x, c.y + Math.sin(time * 3 + i * 0.5) * 0.07, c.z), cQ.setFromEuler(cE), cS.set(k, k, k)),
    );
  }
  coinM.count = cn;
  const a = coinM.instanceMatrix;
  a.clearUpdateRanges();
  if (cn) {
    a.addUpdateRange(0, cn * 16);
    a.needsUpdate = true;
  }
  if (S.ct > 0) S.ct -= dt;
}
let coinFrame = 0,
  pulse;
function earn(n) {
  save.coins += n;
  S.got = (S.got || 0) + n;
  coinFrame = 1;
}
function flushCoins() {
  if (!coinFrame) return;
  coinFrame = 0;
  const e = $('coins');
  e.querySelector('b').textContent = save.coins;
  pulse?.cancel();
  pulse = e.animate?.([{ scale: '1' }, { scale: '1.14' }, { scale: '1' }], { duration: 185, easing: 'ease-out' });
}
function pop(t) {
  const e = document.createElement('div');
  e.className = 'pop';
  e.textContent = t;
  $('pops').append(e);
  setTimeout(() => e.remove(), 1100);
}

// ---------- animals: they live on the pavements and always get out of the way
await step0(0.53);
const pets = [],
  pigeons = [];
{
  const P = [W.paths.loop, W.paths.far, W.paths.mid, W.paths.isle, W.paths.east];
  const add = (k, c, pi2, i, sd) => {
    const g = makePet(k, c),
      d = g.userData;
    d.path = P[pi2];
    d.i = i;
    d.sd = sd;
    d.off = 6.4;
    d.state = 'sit';
    d.dir = 1;
    d.next = Math.random() * 4;
    g.scale.setScalar(k === 'cat' ? 1.45 : 1.35);
    scene.add(dry(g));
    pets.push({ g, d, id: pets.length, base: d.path });
  };
  [
    [0, 20, 1],
    [1, 62, -1],
    [2, 128, 1],
    [3, 176, -1],
    [4, 236, 1],
  ].forEach(([c, i, sd]) => add('cat', c, 0, i, sd));
  [
    [0, 60, 1],
    [2, 112, 1],
    [1, 170, -1],
  ].forEach(([c, i, sd]) => add('cat', c, 1, i, sd));
  add('cat', 0, 3, 40, 1);
  add('cat', 3, 3, 215, -1);
  add('cat', 2, 4, 60, 1);
  add('dog', 1, 3, 300, 1);
  add('dog', 0, 0, 100, 1);
  add('dog', 0, 1, 190, -1);
  for (const [x, z] of [
    [-6, 36],
    [58, 22.6],
    [18, 24.5],
    [-32, 182],
    [30, 158],
  ])
    for (let i = 0; i < 6; i++) {
      const g = makePigeon();
      g.scale.setScalar(1.25);
      scene.add(dry(g));
      pigeons.push({
        g,
        hx: x + Math.cos(i * 1.7) * 1.3,
        hz: z + Math.sin(i * 1.7) * 0.9,
        a: i * 1.3,
        f: 0,
        s: Math.random() * 9,
      });
    }
}
const CATS = pets.filter((p) => p.d.kind === 'cat').length;
function petPos(d, i, off) {
  const L = d.path.length,
    a = ((i % L) + L) % L,
    q = d.path[Math.floor(a)],
    r = d.path[(Math.floor(a) + 1) % L] || q,
    f = a % 1,
    o = off * d.sd;
  return [lerp(q.x - q.tz * o, r.x - r.tz * o, f), lerp(q.z + q.tx * o, r.z + r.tx * o, f)];
}
function love(p) {
  const d = p.d;
  d.happy = time + 1.6;
  d.hop = time;
  d.state = 'sit';
  d.next = time + 3;
  d.kind === 'dog' ? sound.bark() : sound.meow(p.id);
  hearts(p.g.position);
  if (!p.found && S.mode !== 'title') {
    p.found = true;
    if (d.kind === 'cat') {
      ADV.count('cat');
      const n = pets.filter((q) => q.found && q.d.kind === 'cat').length;
      earn(3);
      pop(n === CATS ? 'All the kitties! +20' : 'Kitty ' + n + ' of ' + CATS + '  +3');
      if (n === CATS) {
        earn(20);
        sound.yay();
        confetti(local(0, 3, 0), 50);
      }
    } else {
      earn(5);
      pop('Puppy! +5');
    }
    hud();
  }
}
function hearts(p) {
  for (let i = 0; i < 5; i++) {
    const e = document.createElement('div');
    e.className = 'heart';
    const v = V3(p.x, p.y + 1.1, p.z).project(cam);
    if (v.z > 1) return;
    e.style.left = ((v.x + 1) / 2) * vp.w + (i - 2) * 16 + 'px';
    e.style.top = ((1 - v.y) / 2) * vp.h + 'px';
    e.style.animationDelay = i * 0.09 + 's';
    $('pops').append(e);
    setTimeout(() => e.remove(), 1700);
  }
}
const quack = (w, d, i) =>
  wait(w).then(() => {
    if (!i) ADV.count('quack');
    d.q = time;
    d.hop = time + 0.34;
    d.big = !i;
    d.P.goose
      ? sound.honk(i ? 1 : 3, i ? 0.22 : 0.32)
      : sound.quack(
          d.P.baby ? 2.1 + (d.i % 3) * 0.16 : 0.92 + (d.i % 3) * 0.1,
          d.P.baby ? 2 : i ? 1 + (d.i % 2) : 3,
          d.P.baby ? 0.13 : i ? 0.22 : 0.34,
        );
  });
function tapPet(x, y) {
  let b = null,
    m = 62;
  for (const p of pets) {
    if (!p.g.visible) continue;
    const v = V3(p.g.position.x, 0.45, p.g.position.z).project(cam);
    if (v.z > 1) continue;
    const d = Math.hypot(((v.x + 1) / 2) * vp.w - x, ((1 - v.y) / 2) * vp.h - y);
    if (d < m) {
      m = d;
      b = p;
    }
  }
  if (b) love(b);
  return b;
}
// Nobody can be run over: an animal looks along the way the truck is going, leaves it in good time, and is never allowed inside it.
const busyAt = (x, z) =>
  (z > 38.6 && z < 151) ||
  W.boxes.some((b) => Math.abs(x - b.x) < b.hx + 0.35 && Math.abs(z - b.z) < b.hz + 0.35) ||
  W.circles.some((q) => Math.hypot(x - q.x, z - q.z) < q.r + 0.2);
const farmVoice = (a, w) =>
  wait(w).then(() => {
    if (!w) ADV.count('beast');
    const k = a.P.kind;
    k === 'cow' || k === 'calf'
      ? sound.moo(a.id, k === 'calf')
      : k === 'dino'
        ? sound.roar(a.P.sp, a.id, a.P.baby)
        : k === 'hen'
          ? sound.cluck(a.id)
          : sound.baa(a.id, k === 'lamb');
  });
function tapGull(x, y) {
  let b = null,
    m = 70;
  for (const q of W.name === 'space' ? place.ptero : W.gulls) {
    if (!q.g.visible) continue;
    const v = q.g.position.clone();
    if (v.distanceTo(cam.position) > 75) continue;
    v.project(cam);
    if (v.z > 1) continue;
    const d = Math.hypot(((v.x + 1) / 2) * vp.w - x, ((1 - v.y) / 2) * vp.h - y);
    if (d < m) {
      m = d;
      b = q;
    }
  }
  if (b) {
    ADV.count('beast');
    b.cry = time;
    b.ptero ? sound.ptero(b.i) : sound.gull(b.i);
  }
  return b;
}
function tickPets(dt) {
  tickHerds(dt, time, cam, S, TOUCH ? 70 : 95, { toot: (H, a) => wait(0.35).then(() => greet(H, a, time, farmVoice)) });
  tickDucks(dt, time, cam, TOUCH ? 52 : 80, {});
  if (S.toot > time - 0.1 && time > (S.qk || 0))
    for (const f of FLOCKS)
      if (f.on && Math.hypot(f.x - S.x, f.z - S.z) < 24) {
        S.qk = time + 3;
        wait(0.4).then(() => quackAll(f, f.D[Math.floor(Math.random() * f.D.length)], quack));
      }
  const hs = Math.sin(S.h),
    hc = Math.cos(S.h),
    sp = Math.abs(S.v),
    vd = S.v < 0 ? -1 : 1,
    FL = 4.7,
    HW2 = 2.15;
  for (const p of pets) {
    const d = p.d,
      g = p.g;
    d.ex ??= 0;
    d.ez ??= 0;
    let [bx, bz] = petPos(d, d.i, d.off),
      x = bx + d.ex,
      z = bz + d.ez,
      dx = x - S.x,
      dz = z - S.z;
    const far2 = Math.hypot(dx, dz);
    g.visible = Math.hypot(x - cam.position.x, z - cam.position.z) < (TOUCH ? 38 : 62);
    let v = 0;
    const a = (dx * hs + dz * hc) * vd,
      b = dx * hc - dz * hs,
      reach = FL + sp * 1.5,
      wide = 3.1 + clamp(a - FL, 0, 20) * 0.16 + Math.min(1, sp * 0.1),
      hot = a > -FL - 0.4 && a < reach && Math.abs(b) < wide && (sp > 0.5 || (Math.abs(b) < 2.7 && a < FL + 0.6));
    if (hot) {
      if (d.state !== 'run') {
        let q = b >= 0 ? 1 : -1;
        if (Math.abs(b) < 1.7 && busyAt(x + hc * q * 3, z - hs * q * 3)) q = -q;
        d.side = q;
      }
      d.state = 'run';
      const left = Math.max(0.12, (a - FL) / Math.max(1, sp)),
        need = wide + 0.25 - b * d.side,
        u = clamp((need / left) * 1.5, 5.4, 19),
        k = u * dt;
      d.ex += hc * d.side * k;
      d.ez -= hs * d.side * k;
      d.next = time + 1.1;
      d.run = u;
      if (time > (d.cry || 0) && far2 < 16) {
        d.cry = time + 5 + Math.random() * 4;
        if (Math.random() < 0.5) d.kind === 'dog' ? sound.bark() : sound.meow(p.id);
      }
    } else if (d.state === 'run' && time < d.next) d.run = lerp(d.run || 0, 0, Math.min(1, dt * 5));
    if (time > d.next) {
      const r = Math.random();
      d.run = 0;
      d.state = r < 0.5 ? 'walk' : r < 0.78 ? 'sit' : d.kind === 'cat' ? 'groom' : 'sit';
      d.dir = Math.random() < 0.5 ? 1 : -1;
      d.next = time + 2.5 + Math.random() * 5;
    }
    if (S.toot > time - 0.15 && far2 < 17 && d.state !== 'run' && time > (d.call || 0)) {
      d.state = 'sit';
      d.next = time + 2.5;
      d.call = time + 2;
      wait(0.25 + Math.random() * 0.4).then(() => love(p));
    }
    if (d.state === 'walk') v = 0.85;
    d.spd = lerp(d.spd, d.state === 'run' ? 0 : v, Math.min(1, dt * 6));
    const i2 = d.i + d.spd * dt * d.dir;
    if (
      d.path !== W.paths.loop &&
      ((i2 < 38 && d.path === W.paths.far) || i2 < 3 || i2 > d.path.length - (d.path === W.paths.far ? 24 : 3))
    )
      d.dir *= -1;
    else d.i = i2;
    {
      const e = Math.hypot(d.ex, d.ez);
      if (e && !hot && d.state !== 'run') {
        const k = Math.min(e, 1.1 * dt),
          nx = d.ex * (1 - k / e),
          nz = d.ez * (1 - k / e),
          qx = bx + nx - S.x,
          qz = bz + nz - S.z;
        if (Math.abs(qx * hc - qz * hs) > 3.4 || Math.abs(qx * hs + qz * hc) > FL + 1.2) {
          d.ex = nx;
          d.ez = nz;
          if (e > 0.05) d.back = 1;
        }
      } else d.back = 0;
    }
    [bx, bz] = petPos(d, d.i, d.off);
    x = bx + d.ex;
    z = bz + d.ez;
    {
      const qx = x - S.x,
        qz = z - S.z,
        f = qx * hs + qz * hc,
        r = qx * hc - qz * hs;
      if (Math.abs(f) < FL && Math.abs(r) < HW2) {
        const q = (d.state === 'run' && d.side) || (r >= 0 ? 1 : -1),
          k = HW2 * q - r;
        d.ex += hc * k;
        d.ez -= hs * k;
        x += hc * k;
        z -= hs * k;
        d.state = 'run';
        d.side = q;
        d.run = 9;
        d.next = time + 1;
      }
    }
    const mx = x - g.position.x,
      mz = z - g.position.z,
      mv = Math.hypot(mx, mz);
    if (mv > 0.004) {
      const q = Math.atan2(mx, mz);
      g.rotation.y +=
        Math.atan2(Math.sin(q - g.rotation.y), Math.cos(q - g.rotation.y)) * Math.min(1, dt * (d.state === 'run' ? 20 : 9));
    }
    if (d.state === 'sit' && far2 < 14) {
      const q = Math.atan2(-dx, -dz) - g.rotation.y;
      d.look = clamp(Math.atan2(Math.sin(q), Math.cos(q)), -1, 1);
    } else d.look = 0;
    const s0 = d.spd;
    if (mv > 0.004 && dt > 0 && mv < 5) d.spd = clamp(mv / dt, 0, 7);
    const st = d.state;
    if (d.back && st !== 'walk') d.state = 'walk';
    g.position.set(x, 0.03, z);
    if (g.visible) d.anim(dt, time);
    d.spd = s0;
    d.state = st;
  }
  for (const b of pigeons) {
    if (b.off) {
      b.g.visible = false;
      continue;
    }
    const g = b.g,
      P = g.userData,
      d = Math.hypot(b.hx - S.x, b.hz - S.z);
    if (d < 7 + Math.abs(S.v) * 0.55 && !b.f && Math.abs(S.v) > 0.3) {
      b.f = 0.001;
      b.a = Math.atan2(b.hx - S.x, b.hz - S.z) + (Math.random() - 0.5);
      if (Math.random() < 0.4) sound.wings();
    }
    if (b.f) {
      b.f += dt;
      const u = b.f,
        back = u > 9 && d > 16;
      g.position.set(b.hx + Math.sin(b.a) * u * 5.5, 0.03 + Math.min(13, u * u * 1.6 + u * 2.4), b.hz + Math.cos(b.a) * u * 5.5);
      g.rotation.y = b.a;
      const w = Math.sin(time * 26 + b.s) * 1.0;
      P.w[0].rotation.z = w;
      P.w[1].rotation.z = -w;
      g.visible = u < 7;
      if (back) {
        b.f = 0;
        g.visible = true;
      }
    } else {
      const h = Math.floor(time * 0.7 + b.s) % 5;
      g.position.set(
        b.hx + Math.sin(time * 0.3 + b.s) * 0.5,
        0.03 + (h === 2 ? Math.abs(Math.sin(time * 9)) * 0.02 : 0),
        b.hz + Math.cos(time * 0.23 + b.s) * 0.4,
      );
      g.rotation.set(h === 1 || h === 3 ? 0.5 + Math.sin(time * 11) * 0.22 : 0, b.a + Math.sin(time * 0.3 + b.s), 0);
      P.w[0].rotation.z = -1.25;
      P.w[1].rotation.z = 1.25;
    }
  }
}
function newLevel() {
  tasks.forEach((t) => {
    if (t.g) t.g.removeFromParent();
    if (t.items && !t.done)
      t.items.forEach((e) => {
        phys.remove(e);
        scene.remove(e.m);
      });
  });
  tasks.length = 0;
  S.stage = 'collect';
  S.clean = 0;
  if (T.trail) T.ex = 0;
  S.got = 0;
  pets.forEach((p) => (p.found = false));
  layCoins();
  for (const c of W.circles)
    if (c.push && Math.hypot(c.x - S.x, c.z - S.z) > 30) {
      const q = c.push;
      c.x = q.x0;
      c.z = q.z0;
      q.h = 0.4;
      q.m.position.set(c.x, 0.02, c.z);
      q.m.rotation.y = q.h;
    }
  (W.things || []).forEach((t) => {
    if (t.st) mend(t);
  });
  for (const k in MG) MG[k].done = false;
  T.spots.forEach((s) => (s.t = 0));
  const [nb, nl] = LV[Math.min(save.level - 1, LV.length - 1)],
    F0 = field(S.x, S.z),
    rank = (a) =>
      a
        .map((s, i) => ({ s, i, far: s.x > 58, d: along(F0, s.x, s.z) }))
        .filter(
          (q) =>
            q.d > 18 &&
            (!q.far || save.level > 1) &&
            ((q.s.x < 130 && q.s.z < 100) || save.level > 2) &&
            !Object.values(MG).some(
              (m) =>
                m?.k && m.place.includes(W.name) && Math.abs(m.x - q.s.x) < 7 && Math.abs(m.z + Math.sign(m.z) * 2 - q.s.z) < 5,
            ) &&
            !W.ramps.some(
              (r) => Math.hypot(r.x + Math.sin(r.h) * r.L * 0.5 - q.s.x, r.z + Math.cos(r.h) * r.L * 0.5 - q.s.z) < 15,
            ) &&
            !(W.things || []).some((t) => Math.hypot(t.x - q.s.x, t.z - q.s.z) < 5.5) &&
            !W.circles.some((c) => Math.hypot(c.x - q.s.x, c.z - q.s.z) < c.r + 0.55),
        )
        .sort((a, b) => a.d - b.d);
  const step = (a, n, o) => {
    const r = rank(a),
      out = [];
    const k = Math.max(1, Math.floor(r.length / n));
    for (let i = 0; i < n; i++) out.push(r[Math.min(r.length - 1, save.level < 2 ? i * 2 : i * k + ((o + save.level) % k))]);
    return [...new Set(out)];
  };
  step(W.bins, nb, 0).forEach((q, i) => {
    const c = BC[(i + save.level) % BC.length],
      g = dry((W.name === 'space' ? makePod : makeBin)(...c)),
      n = nearest(q.s.x, q.s.z).q;
    g.position.set(q.s.x, 0.03, q.s.z);
    g.rotation.y = Math.atan2(n.z - q.s.z, -(n.x - q.s.x));
    scene.add(g);
    tasks.push({ type: 'bin', x: q.s.x, z: q.s.z, r: g.rotation.y, g, R: 13.5 });
  });
  step(W.litter, nl, 1).forEach((q, i) => {
    const items = [];
    for (let k = 0; k < 3; k++) {
      const o = LIT()[(i * 3 + k + save.level) % LIT().length](),
        a = k * 2.1 + i;
      o.position.set(q.s.x + Math.cos(a) * 0.5, 0.08, q.s.z + Math.sin(a) * 0.5);
      o.rotation.y = a * 2;
      o.scale.setScalar(1.35);
      scene.add(o);
      items.push(phys.add(o, { half: [0.17, 0.2, 0.17], mass: 0.8, damp: 0.88, sleep: true, tag: 'litter' }));
    }
    tasks.push({ type: 'litter', x: q.s.x, z: q.s.z, items, R: 13 });
  });
  ADV.big(save.level < 5 ? 1 : 2).forEach((t) => tasks.push(t));
  ADV.relay();
  if (HIDE.lit)
    for (const t of tasks.filter((t) => t.type === 'litter')) {
      for (const e of t.items) {
        phys.remove(e);
        scene.remove(e.m);
      }
      tasks.splice(tasks.indexOf(t), 1);
    }
  hideNow();
  S.maxB = nb;
  S.d0 = Math.max(
    4,
    tasks.reduce((a, t) => a + (W8[t.type] || 0), 0),
  );
  tasks.push({ type: 'dump', x: DUMP.x, z: -42.5, R: 18 }, { type: 'wash', x: WASH.x + 5, z: WASH.z, R: 15 });
  hud();
}
const job = (t) => t.type === 'bin' || t.type === 'litter' || t.type === 'big',
  open = (t) => !t.done && (S.stage === 'collect' ? job(t) : t.type === S.stage);
// the nearest job is the one that is nearest by road, not across the water
const emptyAt = () => {
  let b = null;
  for (const t of [...(S.lo > 1 ? W.press || [] : []), FDUMP]) {
    t.f ||= field(t.x, t.z);
    const d = Math.hypot(t.x - S.x, t.z - S.z),
      r = Math.max(d, along(t.f, S.x, S.z));
    if (!b || r < b.r) b = { t, d, r };
  }
  return b;
};
function next() {
  let b = null,
    d = 1e9,
    e = 0;
  for (const t of tasks)
    if (open(t)) {
      const h = Math.hypot(t.x - S.x, t.z - S.z);
      if (h > 15 && !t.f) t.f = field(t.x, t.z);
      const q = h < 15 ? h : Math.max(h, along(t.f, S.x, S.z));
      if (q < d) {
        d = q;
        b = t;
        e = h;
      }
    }
  return b && { t: b, d: e, r: d };
}

// ---------- HUD
const COWI =
  '<path d="M9 13C3 12 2 7 5 5c1 4 4 5 7 5zM31 13c6-1 7-6 4-8-1 4-4 5-7 5z" fill="#ffd9a0" stroke="#7a5a3a" stroke-width="1.500"/><path d="M9 14q11-8 22 0l-2 14q-9 9-18 0z" fill="#fffaf0" stroke="#4a3a34" stroke-width="2"/><path d="M9 14q6-5 9-4l-2 10-6 2z" fill="#4a3a34"/><ellipse cx="20" cy="29" rx="9.500" ry="6" fill="#ffb3b8" stroke="#4a3a34" stroke-width="2"/><circle cx="16.500" cy="29" r="1.500" fill="#8a4a50"/><circle cx="23.500" cy="29" r="1.500" fill="#8a4a50"/><circle cx="15" cy="19" r="2" fill="#fff"/><circle cx="25.500" cy="19" r="2.200" fill="#22252c"/>';
const I = {
  cow:
    COWI +
    '<path d="M20 0l6 6H14z" fill="#19b7d8"/><path d="M4 38h32" stroke="#19b7d8" stroke-width="4" stroke-linecap="round"/>',
  moo: COWI + '<path d="M20 43l7-6H13z" fill="#19b7d8"/>',
  press:
    '<rect x="5" y="3" width="30" height="7" rx="3" fill="#8a5cf0"/><path d="M17 10h6v7h-6z" fill="#8a93a6"/><rect x="9" y="16" width="22" height="5" rx="2" fill="#ffc21f" stroke="#c98a00" stroke-width="1.500"/><rect x="12" y="24" width="16" height="13" rx="3" fill="#5cc36a"/><path d="M12 30h16M20 24v13" stroke="#fff" stroke-width="2"/><path d="M4 40h32" stroke="#8a5cf0" stroke-width="4" stroke-linecap="round"/>',
  big: '<path d="M4 40V8h6v32zM30 40V8h6v32z" fill="#ffc21f"/><rect x="3" y="3" width="34" height="8" rx="3" fill="#ffc21f" stroke="#c98a00" stroke-width="1.500"/><path d="M18 11h4v8h-4z" fill="#8a93a6"/><rect x="10" y="18" width="20" height="5" rx="2" fill="#ff5f5a"/><rect x="11" y="26" width="18" height="13" rx="4" fill="#5a9fe0"/><path d="M14 31h12" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>',
  friend:
    '<path d="M20 38C6 28 3 20 3 13 3 7 7 3 12 3c4 0 7 2 8 6 1-4 4-6 8-6 5 0 9 4 9 10 0 7-3 15-17 25z" fill="#ff5f7a" stroke="#c9334f" stroke-width="2"/><path d="M10 11q1-3 4-3" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
  fly: '<path d="M14 26L6 37q0-10 7-17zM26 26l8 11q0-10-7-17z" fill="#e5342b"/><path d="M13 28Q9 12 20 2q11 10 7 26z" fill="#fff" stroke="#173d3a" stroke-width="2"/><circle cx="20" cy="15" r="4" fill="#37a7f0" stroke="#ffc21f" stroke-width="2"/><path d="M16 30h8l-4 11z" fill="#ff8a1f"/>',
  clean:
    '<path d="M30 4L19 21" stroke="#a8652f" stroke-width="5" stroke-linecap="round"/><path d="M13 18l13 8-6 14q-9 1-17-8 6-6 10-14z" fill="#ffc21f" stroke="#c98a00" stroke-width="2" stroke-linejoin="round"/><path d="M14 24l-5 9M19 27l-5 10" stroke="#c98a00" stroke-width="2" stroke-linecap="round"/><circle cx="33" cy="34" r="4" fill="#e5342b"/><circle cx="27" cy="39" r="2.500" fill="#4cc04a"/>',
  mini: '<path d="M6 13h28v20q0 5-5 5H11q-5 0-5-5z" fill="#8a5cf0"/><path d="M16 20v12l11-6z" fill="#fff"/><path d="M12 13l3-7M28 13l-3-7" stroke="#8a5cf0" stroke-width="4" stroke-linecap="round"/>',
  cat: '<path d="M6 6l8 6h12l8-6v18a14 13 0 0 1-28 0z" fill="#f39a3d"/><path d="M9 11l4 3-4 4zM31 11l-4 3 4 4z" fill="#f6a9a4"/><circle cx="14.5" cy="22" r="2.6" fill="#22252c"/><circle cx="25.5" cy="22" r="2.6" fill="#22252c"/><path d="M20 27l-2-2h4zM20 27v2M20 29q-3 3-5 0M20 29q3 3 5 0" stroke="#7a3f1c" stroke-width="1.6" fill="#e8837c" stroke-linecap="round"/>',
  bin: '<path d="M9 16h22l-2.4 22a3 3 0 0 1-3 2.6H14.4a3 3 0 0 1-3-2.6z" fill="#39b54a"/><rect x="6" y="9" width="28" height="8" rx="3.5" fill="#ffc21f"/><circle cx="15" cy="24" r="3.4" fill="#fff"/><circle cx="25" cy="24" r="3.4" fill="#fff"/><circle cx="15.6" cy="24.6" r="1.7" fill="#22252c"/><circle cx="24.4" cy="24.6" r="1.7" fill="#22252c"/><path d="M15.5 31q4.500 4 9 0" stroke="#17611f" stroke-width="2.200" fill="none" stroke-linecap="round"/>',
  litter:
    '<path d="M13 14h13l-1.6 24a2.500 2.500 0 0 1-2.500 2.300h-4.800a2.500 2.500 0 0 1-2.500-2.300z" fill="#7b61e8"/><rect x="11" y="10" width="17" height="6" rx="3" fill="#fff" stroke="#5c43c9" stroke-width="1.500"/><path d="M20 10l3-7 7-1" stroke="#ff5f9e" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M14 23h11l-.5 7h-10z" fill="#fff" opacity=".9"/>',
  dump: '<path d="M4 40V17l16-10 16 10v23z" fill="#36b0a0"/><path d="M12 40V28a8 8 0 0 1 16 0v12z" fill="#173d3a"/><circle cx="15" cy="15" r="4" fill="#fff"/><circle cx="25" cy="15" r="4" fill="#fff"/><circle cx="16" cy="16" r="2" fill="#22252c"/><circle cx="24" cy="16" r="2" fill="#22252c"/>',
  wash: '<path d="M20 3c7 9 12 15 12 22a12 12 0 0 1-24 0C8 18 13 12 20 3z" fill="#2aa7f2"/><path d="M14 25a6 6 0 0 0 5 6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
  star: '<path d="M20 4l5 10.500 11.500 1.500-8.500 8 2.200 11.500L20 30l-10.200 5.500L12 24l-8.500-8L15 14.500z" fill="#ffc21f" stroke="#e89a00" stroke-width="1.500" stroke-linejoin="round"/>',
  hand: '<path d="M15 22V8a3 3 0 0 1 6 0v11l9 2.500a4 4 0 0 1 3 4.600L31.500 34a7 7 0 0 1-7 6H20a7 7 0 0 1-5.500-2.700L7 28a3 3 0 0 1 4.500-4z" fill="#fff" stroke="#22252c" stroke-width="2" stroke-linejoin="round"/>',
};
const svg = (k) => `<svg viewBox="0 0 40 43" aria-hidden="true">${I[k]}</svg>`;
function hud() {
  const f = (t) => {
    const a = tasks.filter((q) => q.type === t);
    return `<span class="chip">${svg(t)}<b>${a.filter((q) => q.done).length}/${a.length}</b></span>`;
  };
  $('goal').innerHTML =
    S.stage === 'collect'
      ? f('bin') + f('litter') + f('big')
      : `<span class="chip big">${svg(S.stage)}<b>${S.stage === 'dump' ? 'Time to unload!' : 'To the car wash!'}</b></span>`;
  const ms = messy().length + (W.breaks || []).filter((b) => brk.lying(b)).length;
  if (ms) $('goal').innerHTML += `<span class="chip mess">${svg('clean')}<b>${ms}</b></span>`;
  $('coins').querySelector('b').textContent = save.coins;
}
const W8 = { bin: 3, litter: 1, big: 2 };
function dirt() {
  let d = 0;
  for (const t of tasks) if (!t.done) d += W8[t.type] || 0;
  for (const s of W.things || []) if (s.st && s.left > 0) d += 1.2;
  d += brk.dirt() * (W.name === 'space' ? 0.45 : 1);
  for (const e of spilled) d += e.v || 0.3;
  return d;
}
function meters(dt) {
  if (S.mode === 'garage' || W.name === 'garage') return;
  const D = dirt(),
    c = 100 * (1 - D / (D + S.d0 * 0.75));
  S.cl += (c - S.cl) * Math.min(1, dt * 3);
  if (Math.abs(c - S.cl) < 0.3) S.cl = c;
  const f = Math.round(S.fs * 100),
    q = Math.round(S.cl);
  if (f !== S.mf) {
    S.mf = f;
    $('mt1').style.setProperty('--k', f + '%');
    $('mt1').classList.toggle('full', f > 98);
    $('mt1').querySelector('b').textContent = f + '%';
  }
  if (q !== S.mq) {
    S.mq = q;
    const e = $('mt2');
    e.style.setProperty('--k', q + '%');
    e.style.setProperty('--h', Math.round(q * 1.25));
    e.querySelector('b').textContent = q + '%';
  }
  if (c >= 80 && !S.clean && S.mode === 'drive' && tasks.length) {
    if (S.stage === 'collect') {
      S.stage = 'dump';
      hud();
      wait(2.2).then(() => S.mode === 'drive' && say('The town is clean! Take the trash away', 3));
    }
    S.clean = 1;
    earn(10);
    pop('The town is clean! +10');
    sound.yay();
    for (let i = 0; i < 6; i++)
      wait(i * 0.32).then(() => {
        const p = local((Math.random() - 0.5) * 14, 6 + Math.random() * 4, 6 + Math.random() * 8);
        confetti(p, 34);
        sound.pop(6 + i);
      });
  }
}
function say(t, s = 2.4) {
  const e = $('say');
  e.textContent = t;
  e.classList.add('on');
  clearTimeout(say.t);
  say.t = setTimeout(() => e.classList.remove('on'), s * 1000);
}

// ---------- actions
async function armTo(k, d, snd = true) {
  const a = [...T.pose],
    b = POSE[k];
  d /= ARM;
  if (snd) sound.hydra(d);
  await tween(d, (t) =>
    setArm(
      T,
      a.map((v, i) => lerp(v, b[i], t)),
    ),
  );
}
function toss(o, a, b, d, h, spin = 6) {
  scene.add(o);
  o.position.copy(a);
  return new Promise((r) => fly.push({ o, a: a.clone(), b: b.clone(), d, h, t: 0, spin, r }));
}
const hopper = () => local(T.hop[0] + (Math.random() - 0.5) * 0.5, T.hop[1], T.hop[2] + (Math.random() - 0.5) * 0.5);
const vol = () => S.lo + S.cu,
  cap = () => CAP[T.car] || 12,
  refill = () => {
    S.fill = clamp(vol() / cap(), 0, 1);
    T.cubeK?.(S.cubes, makeCube);
    if (RL.on) leanAll();
  };
function put(n) {
  if (!(S.lo >= 0 && S.cu >= 0 && S.val >= 0)) S.lo = S.cu = S.val = S.cubes = 0;
  if (!(S.fs >= 0)) S.fs = 0;
  const u = n * (VF[T.car] || 1),
    k = clamp((cap() - vol()) / u, 0, 1);
  S.lo += u * k;
  S.val += n * k;
  refill();
  if (S.fill > 0.995 && time - (S.fullT || -99) > 14) {
    S.fullT = time;
    wait(1.1).then(() => {
      if (S.mode === 'drive') {
        if (T.car === 12) {
          sound.burp();
          T.burp = 1;
          for (let i = 0; i < 9; i++) wait(i * 0.05).then(() => bubble(local((Math.random() - 0.5) * 0.8, 1.7, 3.1)));
        } else sound.no();
        say('The tank is full! Go to a press or the recycler', 3.4);
      }
    });
  }
}
// n: 3 for a bin, 1 for a heap; shown at once, so that nothing pops when the pieces land
function addFill(n) {
  if (S.binning) {
    S.binning = 0;
    soil();
  }
  put(n);
}
function dropAll() {
  S.lo = S.cu = S.val = S.cubes = 0;
  refill();
}
function setLid(o, snd = 1) {
  if (S.hatch === o) return;
  S.hatch = o;
  if (snd) sound.hydra(0.5);
  const a = S.hk || 0;
  $('lid').classList.toggle('sel', !!o);
  return tween(0.5, (u) => T.setHatch((S.hk = lerp(a, o, u))));
}
function setGate(o) {
  if (S.gate === o) return;
  S.gate = o;
  S.gt0 = time;
  sound.hydra(0.7);
  const a = T.gate.rotation.x;
  $('tail').classList.toggle('sel', !!o);
  return tween(0.7, (u) => {
    const k = lerp(a, 1.25 * o, u);
    T.gate.rotation.x = k;
    T.gateK?.(k / 1.25);
  });
}
// falls with real physics and is swallowed by the hopper
function pour(o, a, v) {
  scene.add(o);
  o.position.copy(a);
  const e = phys.add(o, { half: [0.13, 0.14, 0.13], mass: 0.3, v, w: [Math.random() * 8, Math.random() * 8, Math.random() * 8] });
  return new Promise((r) => {
    e.eat = () => {
      const l = T.root.worldToLocal(o.position.clone());
      if ((l.y < 3.0 && Math.abs(l.x) < 0.72 && Math.abs(l.z - 0.14) < 0.72) || e.t > 1.7) {
        phys.remove(e);
        toss(o, o.position.clone(), local((Math.random() - 0.5) * 0.6, 2.62, 0.14 + (Math.random() - 0.5) * 0.6), 0.14, 0).then(
          () => {
            scene.remove(o);
            r();
          },
        );
        return true;
      }
    };
    eaters.push(e);
  });
}
const eaters = [];
async function roll(g, pts, speed, r1) {
  for (const p of pts) {
    const a = g.position.clone(),
      d = Math.hypot(p.x - a.x, p.z - a.z);
    if (d < 0.05) continue;
    const r0 = g.rotation.y,
      want = Math.atan2(p.z - a.z, -(p.x - a.x)) * 1;
    let dr = Math.atan2(Math.sin(want - r0), Math.cos(want - r0));
    await tween(
      d / speed,
      (t) => {
        g.position.set(lerp(a.x, p.x, t), 0.03 + Math.abs(Math.sin(t * d * 2.6)) * 0.09, lerp(a.z, p.z, t));
        g.rotation.y = r0 + dr * Math.min(1, t * 3);
        g.rotation.x = Math.sin(t * d * 2.6) * 0.05;
      },
      (t) => t,
    );
  }
  const r0 = g.rotation.y,
    dr = Math.atan2(Math.sin(r1 - r0), Math.cos(r1 - r0));
  await tween(0.3, (t) => {
    g.rotation.y = r0 + dr * t;
    g.rotation.x *= 0.8;
    g.position.y = 0.03;
  });
}
const around = (from, side2) => {
  const l = T.root.worldToLocal(from.clone());
  if (l.x > 1.4) return [];
  const e = l.z < 0 ? -4.7 : 4.9;
  return [local(-2.4, 0, e), local(2.5, 0, e)];
};
async function doBin(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'arm';
  const g = t.g,
    home = g.position.clone(),
    eye = g.userData.lid;
  sound.boing();
  await tween(
    0.5,
    (u) => {
      eye.rotation.z = -Math.abs(Math.sin(u * 9)) * 0.25;
      g.position.y = 0.03 + Math.abs(Math.sin(u * 9)) * 0.16;
    },
    (x) => x,
  );
  eye.rotation.z = 0;
  const go = local(GRAB.x, 0, GRAB.z),
    h = S.h;
  await Promise.all([
    roll(g, findPath(home, go), 7, h),
    (async () => {
      await armTo('out', 0.6);
      await armTo('wait', 0.6);
    })(),
    setLid(1, 0),
  ]);
  g.position.set(go.x, 0.03, go.z);
  g.rotation.set(0, h, 0);
  await byHand(0, g);
  await armTo('hold', 0.3);
  sound.thud(0.6);
  T.arm.ro.attach(g);
  await byHand(1, g);
  await armTo('over', 0.25, false);
  await armTo('dump', 0.8);
  tween(0.35, (u) => (eye.rotation.z = -2.05 * u));
  sound.clatter();
  const P = [],
    D0 = [...POSE.dump];
  await wait(0.2);
  await shakeOut(
    () => g.getWorldPosition(V3()),
    (q) => {
      const p = [...D0];
      p[1] += q * 0.085;
      p[4] += q * 0.05;
      setArm(T, p);
    },
    (i) => {
      const o = anyLitter(),
        m = inBin(g),
        to = hopper().sub(m);
      P.push(pour(o, m, [to.x * 2.1, -1, to.z * 2.1]));
      if (i % 3 === 2) addFill(1);
    },
  );
  setArm(T, D0);
  await Promise.all(P);
  earn(5);
  await tween(
    0.35,
    (u) => {
      T.arm.ro.rotation.y = Math.PI + Math.sin(u * 25) * 0.06;
    },
    (x) => x,
  );
  tween(0.4, (u) => (eye.rotation.z = -2.05 * (1 - u)));
  await armTo('over', 0.7);
  await armTo('high', 0.8);
  await armTo('lift', 0.7);
  await armTo('hold', 0.6);
  scene.attach(g);
  g.position.y = 0.03;
  g.rotation.set(0, h, 0);
  sound.thud();
  await armTo('open', 0.35);
  (async () => {
    await armTo('pre', 0.5);
    await armTo('out', 0.7);
    await armTo('stow', 0.7);
  })();
  await roll(g, findPath(go, home), 7, t.r);
  bloom(t);
  setLid(0, 0);
  await finish(t);
}
// ---------- every vehicle collects in its own way
const inn = (p) => T.inner.worldToLocal(p.clone());
// a big lever: one press and the machine works. After a pause it goes by itself.
function lever(text) {
  S.mode = 'lever';
  say(text, 3);
  const e = $('lev');
  e.className = 'on';
  sound.pop(5);
  return new Promise((r) => {
    let done = false;
    S.lev = () => {
      if (done) return;
      done = true;
      e.className = 'on dn';
      sound.clack();
      S.mode = 'busy';
      wait(0.45).then(() => (e.className = ''));
      r();
    };
    wait(7).then(() => S.mode === 'lever' && !done && S.lev());
  });
}
const hop1 = (g) => {
  sound.boing();
  const e = g.userData.lid;
  return tween(
    0.45,
    (u) => {
      e.rotation.z = -Math.abs(Math.sin(u * 9)) * 0.25;
      g.position.y = 0.03 + Math.abs(Math.sin(u * 9)) * 0.16;
    },
    (x) => x,
  ).then(() => (e.rotation.z = 0));
};
const lidTo = (g, k, d = 0.3) => {
  const e = g.userData.lid,
    a = e.rotation.z;
  return tween(d, (u) => (e.rotation.z = lerp(a, -2.05 * k, u)));
};
const inBin = (g) => {
  g.updateWorldMatrix(true, false);
  return g.localToWorld(V3((Math.random() - 0.5) * 0.3, 0.95, (Math.random() - 0.5) * 0.3));
};
const anyLitter = () => {
  const o = LIT()[Math.floor(Math.random() * LIT().length)]();
  o.scale.setScalar(1.05);
  return o;
};
// flies along f(u) and shrinks as it is swallowed
const swallow = (o, to, d) => {
  const a = o.position.clone(),
    s = o.scale.x,
    w = Math.random() * 6;
  return tween(
    d,
    (u) => {
      const b = to(),
        k = Math.sin(u * Math.PI) * 0.16;
      o.position.lerpVectors(a, b, u);
      o.position.x += Math.cos(w + u * 14) * k;
      o.position.z += Math.sin(w + u * 14) * k;
      o.rotation.x += 0.25;
      o.rotation.z += 0.2;
      o.scale.setScalar(s * (1 - 0.75 * u * u));
    },
    (u) => u * u,
  ).then(() => scene.remove(o));
};
// vacuum cleaner
const mouth = () => T.nz.localToWorld(V3(0, -0.36, 0));
async function vacLit(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'man';
  S.fp = V3(t.x, 0, t.z);
  await rollNear(t.x, t.z);
  t.items = t.items.filter((e) => !e.gone);
  sound.hydra(0.7);
  T.nt.copy(inn(V3(t.x, 1.15, t.z)));
  await wait(0.8);
  await lever('Pull the lever to start the vacuum!');
  T.pow = 1;
  sound.suck(1.0 + t.items.length * 0.5);
  await wait(0.35);
  for (const [i, e] of t.items.entries()) {
    const o = e.m;
    phys.remove(e);
    T.nt.copy(inn(o.position.clone().setY(0.72)));
    await wait(0.24);
    await swallow(o, mouth, 0.24);
    T.gulp();
    sound.pop(3 + i);
    earn(1);
  }
  await wait(0.5);
  addFill(1);
  T.pow = 0;
  T.nt.copy(T.rest);
  sound.hydra(0.6);
  bloom(t);
  await wait(0.5);
  await finish(t);
}
async function vacBin(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'arm';
  const g = t.g,
    home = g.position.clone(),
    h = S.h,
    go = local(...T.grab);
  await hop1(g);
  T.nt.copy(inn(local(T.grab[0] - 0.15, 0, T.grab[2]).setY(2.35)));
  await roll(g, findPath(home, go), 7, h);
  g.position.set(go.x, 0.03, go.z);
  g.rotation.set(0, h, 0);
  await lidTo(g, 1);
  sound.clatter();
  T.nt.copy(inn(local(T.grab[0] - 0.15, 0, T.grab[2]).setY(1.62)));
  await wait(0.35);
  await lever('Pull the lever to start the vacuum!');
  T.pow = 1;
  sound.suck(2.6);
  let on = 1;
  const sh = () =>
    tween(
      0.2,
      (u) => {
        g.rotation.z = Math.sin(u * 12.57) * 0.05;
        g.position.y = 0.03 + Math.abs(Math.sin(u * 12.57)) * 0.06;
      },
      (x) => x,
    ).then(() => on && sh());
  sh();
  await wait(0.3);
  for (let i = 0; i < 9; i++) {
    const o = anyLitter();
    scene.add(o);
    o.position.copy(inBin(g));
    swallow(o, mouth, 0.3).then(() => {
      T.gulp();
      if (i % 2) sound.pop(2 + i);
    });
    if (i % 3 === 2) addFill(1);
    await wait(0.17);
  }
  await wait(0.45);
  on = 0;
  earn(5);
  T.pow = 0;
  T.nt.copy(T.rest);
  await wait(0.25);
  g.rotation.z = 0;
  g.position.y = 0.03;
  await lidTo(g, 0);
  sound.thud(0.5);
  await roll(g, findPath(go, home), 7, t.r);
  bloom(t);
  await finish(t);
}
// dinosaur
const look = (p, dir) => {
    T.ht.copy(inn(p));
    T.hvt.copy(dir).applyQuaternion(T.root.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
  },
  relax = () => {
    T.ht.copy(T.rest);
    T.hvt.set(0, -0.12, 1);
    T.mt = 0.12;
    T.fast = 6;
  };
const chew = async (n) => {
  for (let i = 0; i < n; i++) {
    T.mt = 0.42;
    await wait(0.11);
    T.mt = 0.02;
    sound.chomp();
    await wait(0.11);
  }
};
const jaws = () => T.hd.localToWorld(V3(0, -0.12, 0.42));
async function dinoLit(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'man';
  S.fp = V3(t.x, 0, t.z);
  await rollNear(t.x, t.z);
  t.items = t.items.filter((e) => !e.gone);
  T.fast = 8;
  const sd = local(0, 0, 0.9),
    dir = V3(t.x - sd.x, 0, t.z - sd.z)
      .normalize()
      .multiplyScalar(0.45)
      .setY(-1);
  say('Yum-yum!', 1.6);
  look(V3(t.x, 1.6, t.z), dir);
  await wait(0.5);
  for (const e of t.items) {
    const o = e.m,
      p = o.position.clone();
    phys.remove(e);
    T.mt = 0.75;
    look(p.clone().addScaledVector(dir, -0.95).setY(1.15), dir);
    await wait(0.26);
    look(p.clone().addScaledVector(dir, -0.4).setY(0.66), dir);
    await wait(0.24);
    swallow(o, jaws, 0.12);
    T.mt = 0.02;
    sound.chomp();
    earn(1);
    await wait(0.12);
    look(p.clone().addScaledVector(dir, -0.8).setY(1.5), dir);
    await chew(1);
    T.gulp();
    sound.gulp();
  }
  addFill(1);
  look(
    local(0.9, 3.5, 3.2),
    V3(cam.position.x - S.x, 0, cam.position.z - S.z)
      .normalize()
      .setY(-0.1),
  );
  await wait(0.45);
  T.mt = 0.55;
  sound.burp();
  await wait(0.55);
  relax();
  bloom(t);
  await wait(0.35);
  await finish(t);
}
async function dinoBin(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'arm';
  const g = t.g,
    home = g.position.clone(),
    h = S.h,
    go = local(...T.grab),
    dn = V3(Math.cos(h) * 0.16, -1, -Math.sin(h) * 0.16);
  await hop1(g);
  T.fast = 8;
  look(local(T.grab[0] - 0.1, 0, T.grab[2]).setY(2.7), V3(Math.cos(h), -0.7, -Math.sin(h)));
  await roll(g, findPath(home, go), 7, h);
  g.position.set(go.x, 0.03, go.z);
  g.rotation.set(0, h, 0);
  await lidTo(g, 1);
  sound.clatter();
  say('Yum-yum!', 1.8);
  const top = local(T.grab[0] - 0.12, 0, T.grab[2]);
  for (let k = 0; k < 3; k++) {
    T.mt = 0.7;
    look(top.clone().setY(2.35), dn);
    await wait(0.26);
    look(top.clone().setY(1.52), dn);
    await wait(0.22);
    T.mt = 0.05;
    sound.chomp();
    tween(
      0.25,
      (u) => {
        g.rotation.z = Math.sin(u * 12.6) * 0.07 * (1 - u);
      },
      (x) => x,
    );
    const L = [0, 1, 2].map(() => {
      const o = anyLitter();
      scene.add(o);
      o.position.copy(inBin(g));
      return o;
    });
    look(top.clone().setY(2.55), dn.clone().setY(-0.45));
    L.forEach((o, i) =>
      i
        ? toss(o, o.position.clone(), jaws().setY(2.5), 0.34 + i * 0.08, 0.5, 9).then(() => scene.remove(o))
        : swallow(o, jaws, 0.2),
    );
    await wait(0.3);
    await chew(2);
    T.gulp();
    sound.gulp();
    addFill(1);
  }
  earn(5);
  await lidTo(g, 0, 0.2);
  sound.thud(0.5);
  look(
    local(1.0, 3.6, 3.0),
    V3(cam.position.x - S.x, 0, cam.position.z - S.z)
      .normalize()
      .setY(-0.1),
  );
  await wait(0.4);
  T.mt = 0.55;
  sound.burp();
  await wait(0.5);
  relax();
  await roll(g, findPath(go, home), 7.5, t.r);
  bloom(t);
  await finish(t);
}
// flying saucer: the beam lifts the bin, takes the rubbish and lets the empty bin fall
async function ufoBin(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'arm';
  const g = t.g,
    home = g.position.clone(),
    h = S.h,
    go = local(...T.grab);
  await hop1(g);
  T.yt = 0;
  sound.hydra(0.7);
  await roll(g, findPath(home, go), 7, h);
  g.position.set(go.x, 0.03, go.z);
  g.rotation.set(0, h, 0);
  T.ray.visible = true;
  sound.ray(3.2);
  let fl = 1,
    uy = 0;
  const eye = g.userData.lid;
  live.push((dt) => {
    if (!fl) return true;
    g.rotation.x = Math.sin(time * 2.3) * 0.1;
    g.rotation.z = Math.sin(time * 1.9 + 1) * 0.12;
    g.rotation.y = h + Math.sin(time * 1.2) * 0.5;
  });
  await hoist(
    'Swipe up to lift the bin!',
    () => g.getWorldPosition(V3()).add(V3(0, 0.5, 0)),
    (u) => {
      uy = u;
      g.position.y = 0.03 + 1.0 * u;
    },
    { snd: () => sound.ray(0.4) },
  );
  await lidTo(g, 1);
  const dish = () => T.ray.localToWorld(V3(0, 0.06, 0));
  await shakeOut(
    () => g.getWorldPosition(V3()).add(V3(0, 0.5, 0)),
    (q) => {
      g.position.y = 1.03 + q * 0.24;
    },
    (i) => {
      const o = anyLitter();
      scene.add(o);
      o.position.copy(inBin(g));
      swallow(o, dish, 0.55).then(() => sound.pop(2 + i));
      if (i % 3 === 2) addFill(1);
    },
  );
  await wait(0.55);
  earn(5);
  await lidTo(g, 0, 0.2);
  fl = 0;
  T.ray.visible = false;
  const y0 = g.position.y,
    rx = g.rotation.x,
    rz = g.rotation.z,
    ry = g.rotation.y;
  await tween(
    0.42,
    (u) => {
      g.position.y = lerp(y0, 0.03, u);
      g.rotation.set(rx * (1 - u), lerp(ry, h, u), rz * (1 - u));
    },
    (u) => u * u,
  );
  sound.boing();
  sound.thud(0.8);
  T.yt = Math.PI / 2;
  await tween(
    0.5,
    (u) => {
      const q = Math.sin(u * 9.42) * (1 - u);
      g.scale.set(1 + q * 0.16, 1 - q * 0.22, 1 + q * 0.16);
      g.position.y = 0.03 + Math.abs(Math.sin(u * 6.28)) * 0.22 * (1 - u);
      eye.rotation.z = -Math.abs(Math.sin(u * 6.28)) * 0.4 * (1 - u);
    },
    (x) => x,
  );
  g.scale.setScalar(1);
  eye.rotation.z = 0;
  await roll(g, findPath(go, home), 10.5, t.r);
  bloom(t);
  await finish(t);
}
// the alien never touches rubbish: he shoots it and it turns up in the slime. Tap a thing to aim, or he picks by himself.
const blaster = new Build()
  .add(cyl(0.05, 0.062, 0.26, 28, 0.012), '#6a3fd6', [0, 0, 0.1], [Math.PI / 2, 0, 0])
  .add(torus(0.066, 0.014, 6.2832, 28, 10), '#23d6c0', [0, 0, 0.06])
  .add(torus(0.06, 0.014, 6.2832, 28, 10), '#23d6c0', [0, 0, 0.13])
  .add(
    lathe(
      [
        [0.03, 0],
        [0.05, 0.02],
        [0.085, 0.09],
        [0.075, 0.1],
        [0.03, 0.05],
        [0, 0.05],
      ],
      32,
    ),
    '#ffd23d',
    [0, 0, 0.22],
    [Math.PI / 2, 0, 0],
  )
  .add(box(0.055, 0.14, 0.07, 0.022, 3), '#45289a', [0, -0.09, -0.01], [0.3, 0, 0])
  .add(ball(0.052, 3), '#ff5fd0', [0, 0.045, -0.02])
  .mesh();
blaster.visible = false;
const bolt = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.055, 0.42, 8, 20).rotateX(Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: new THREE.Color('#8dffda').multiplyScalar(1.5), toneMapped: false }),
);
bolt.visible = false;
scene.add(bolt);
const pops3 = [0, 1, 2].map(() => {
  const m = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.06, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#9dffe6', transparent: true, depthWrite: false, toneMapped: false }),
  );
  m.visible = false;
  scene.add(m);
  return m;
});
async function ufoLit(t) {
  const M = await manOut(t),
    c0 = V3(t.x, 0, t.z),
    inv = T.root;
  let best = null,
    bd = 1e9;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.2832,
      p = V3(c0.x + Math.cos(a) * 2.15, 0, c0.z + Math.sin(a) * 2.15),
      l = inv.worldToLocal(p.clone()),
      w = p.distanceTo(man.position);
    if (Math.abs(l.x) * 0.82 < 1.45 && l.z * 0.82 < 4 && l.z * 0.82 > -4) continue;
    if (w < bd) {
      bd = w;
      best = p;
    }
  }
  if (best && bd > 0.25) await M.goTo(best);
  let pitch = 0;
  H.handR.add(blaster);
  blaster.position.set(0, -0.07, 0.02);
  blaster.rotation.set(Math.PI / 2, 0, 0);
  blaster.visible = true;
  const left = [...t.items],
    face = async (o) => {
      const r = Math.atan2(o.x - man.position.x, o.z - man.position.z),
        r0 = man.rotation.y,
        dr = Math.atan2(Math.sin(r - r0), Math.cos(r - r0));
      const p0 = pitch,
        p1 = Math.atan2(1.15, Math.hypot(o.x - man.position.x, o.z - man.position.z));
      await tween(0.18, (u) => {
        man.rotation.y = r0 + dr * u;
        pitch = lerp(p0, p1, u);
        hold(1);
      });
    },
    hold = (u) => {
      H.armR.rotation.set((-1.46 + pitch) * u, 0, -0.13 * (1 - u) + 0.05 * u);
      H.foreR.rotation.set(-0.22 * (1 - u) - 0.06 * u, 0, 0);
      H.armL.rotation.set(-0.5 * u, 0, 0.13);
    };
  await face(left[0].m.position);
  say(TOUCH ? 'Tap the trash — pew!' : 'Click the trash — pew!', 2.6);
  let n = 0;
  while (left.length) {
    S.pick = null;
    S.mode = 'shoot';
    const t0 = time;
    await new Promise((r) =>
      live.push(() => {
        if (S.pick || time - t0 > (n ? 1.7 : 2.8)) {
          r();
          return true;
        }
      }),
    );
    S.mode = 'busy';
    let e = left[0];
    if (S.pick) {
      const at = (q) => {
        const [x, y] = scr(q.m.position);
        return Math.hypot(x - S.pick[0], y - S.pick[1]);
      };
      e = left.reduce((a, b) => (at(b) < at(a) ? b : a));
    }
    left.splice(left.indexOf(e), 1);
    const o = e.m;
    await face(o.position);
    const a = blaster.localToWorld(V3(0, 0, 0.34)),
      b = o.position.clone().setY(o.position.y + 0.1);
    sound.pew();
    bolt.visible = true;
    bolt.lookAt(b.clone().sub(a).add(bolt.position));
    live.push(
      (
        (k0 = time) =>
        () => {
          const u = (time - k0) / 0.16,
            r = Math.max(0, 1 - u);
          H.armR.rotation.x = -1.46 + pitch - 0.28 * r;
          return u > 1;
        }
      )(),
    );
    await tween(
      0.16,
      (u) => {
        bolt.position.lerpVectors(a, b, u);
        bolt.lookAt(b);
      },
      (u) => u,
    );
    bolt.visible = false;
    phys.remove(e);
    sound.zap();
    const s0 = o.scale.x,
      y0 = o.position.y,
      R3 = pops3[n % 3];
    R3.visible = true;
    for (let i = 0; i < 14; i++)
      flake(b, ['#9dffe6', '#ffffff', '#ff9be8'][i % 3], { up: 3.5, sp: 4.5, w: 0.1, h: 0.1, life: 0.8 });
    tween(
      0.42,
      (u) => {
        R3.position.copy(b);
        R3.quaternion.copy(cam.quaternion);
        R3.scale.setScalar(0.15 + u * 0.75);
        R3.material.opacity = 1 - u;
      },
      (u) => u,
    ).then(() => (R3.visible = false));
    await tween(0.26, (u) => {
      o.scale.set(s0 * (1 - u * 0.9), s0 * (1 + u * 1.6), s0 * (1 - u * 0.9));
      o.position.y = y0 + u * u * 1.2;
      o.rotation.y += 0.5;
    });
    scene.remove(o);
    o.scale.setScalar(s0);
    earn(1);
    n++;
    const p = local(0, 2.55, -1.3 + n * 0.12);
    T.liq.kick = 0.1;
    T.liq.vz += (Math.random() - 0.5) * 1.4;
    T.liq.vx += (Math.random() - 0.5) * 1.0;
    for (let i = 0; i < 8; i++) puff(p, '#b9ff6a', { up: 1.6, sp: 1.4, size: 0.05, life: 0.45, g: 7 });
    sound.blub();
    addFill(1 / 3);
  }
  await tween(0.2, (u) => hold(1 - u));
  H.rest();
  blaster.visible = false;
  {
    const r0 = man.rotation.y,
      r1 = Math.atan2(cam.position.x - man.position.x, cam.position.z - man.position.z),
      dr = Math.atan2(Math.sin(r1 - r0), Math.cos(r1 - r0));
    await tween(0.16, (u) => (man.rotation.y = r0 + dr * u));
  }
  await tween(
    0.6,
    (u) => {
      const w = Math.min(1, u * 5, (1 - u) * 6);
      H.armL.rotation.set(0, 0, 0.13 + 2.45 * w);
      H.foreL.rotation.set(0, 0, (0.35 + Math.sin(u * 18) * 0.42) * w);
    },
    (x) => x,
  );
  H.rest();
  await manIn(M);
  bloom(t);
  await finish(t);
}
// unicorn: the horn throws a rainbow, a bubble lifts things up
const bubTo = (p, r) => {
  T.bub.position.copy(inn(p));
  T.br = r;
  T.bt = 1;
};
async function uniLit(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'man';
  S.fp = V3(t.x, 0, t.z);
  await rollNear(t.x, t.z);
  t.items = t.items.filter((e) => !e.gone);
  await lever('Pull the lever for magic!');
  setLid(1, 0);
  sound.magic(1.6);
  bubTo(V3(t.x, 0.55, t.z), 1.0);
  await wait(0.55);
  t.items.forEach((e) => phys.remove(e));
  const L = t.items.map((e) => ({ o: e.m, a: e.m.position.clone(), w: Math.random() * 6 })),
    c = V3(t.x, 0.55, t.z);
  let on = 1;
  const y = { v: 0 };
  live.push(() => {
    if (!on) return true;
    T.bub.position.copy(inn(c.clone().setY(0.55 + y.v)));
    L.forEach((q, i) => {
      if (q.gone) return;
      const a = time * 1.6 + i * 2.1;
      q.o.position.lerp(
        V3(c.x + Math.cos(a) * 0.42, 0.5 + y.v + Math.sin(time * 2.3 + i) * 0.18, c.z + Math.sin(a) * 0.42),
        0.12,
      );
      q.o.rotation.y += 0.03;
      q.o.rotation.x += 0.02;
    });
  });
  await tween(0.9, (u) => (y.v = 1.3 * u));
  for (const [i, q] of L.entries()) {
    q.gone = 1;
    toss(q.o, q.o.position.clone(), hopper(), 0.55, 1.5, 9).then(() => {
      scene.remove(q.o);
      sound.coin(4 + i * 2);
      for (let k = 0; k < 10; k++)
        flake(hopper(), ['#ffe27a', '#ffa8d8', '#ffffff'][k % 3], { up: 3, sp: 3, w: 0.1, h: 0.1, life: 0.8 });
    });
    earn(1);
    await wait(0.17);
  }
  await wait(0.45);
  on = 0;
  T.bt = 0;
  sound.plop();
  for (let k = 0; k < 24; k++)
    flake(c.clone().setY(1.8), ['#ffd3f0', '#ffffff', '#b9d8ff', '#ffe27a'][k % 4], { up: 3, sp: 6, w: 0.11, h: 0.11, life: 1 });
  addFill(1);
  setLid(0, 0);
  bloom(t);
  await wait(0.4);
  await finish(t);
}
async function uniBin(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'arm';
  const g = t.g,
    home = g.position.clone(),
    h = S.h,
    go = local(...T.grab),
    eye = g.userData.lid;
  await hop1(g);
  await roll(g, findPath(home, go), 7, h);
  g.position.set(go.x, 0.03, go.z);
  g.rotation.set(0, h, 0);
  setLid(1, 0);
  sound.magic(2.6);
  const y = { v: 0 };
  let on = 1;
  bubTo(go.clone().setY(0.62), 0.95);
  live.push(() => {
    if (!on) return true;
    T.bub.position.copy(inn(go.clone().setY(0.62 + y.v)));
    g.position.y = 0.03 + y.v;
    g.rotation.set(Math.sin(time * 2.1) * 0.1 * y.v, h + Math.sin(time * 1.1) * 0.4 * y.v, Math.sin(time * 1.7) * 0.12 * y.v);
  });
  await wait(0.4);
  await hoist(
    'Swipe up to lift the bin!',
    () => g.getWorldPosition(V3()).add(V3(0, 0.5, 0)),
    (u) => (y.v = 1.25 * u),
    { snd: () => sound.magic(0.3) },
  );
  await lidTo(g, 1);
  const P = [];
  await shakeOut(
    () => g.getWorldPosition(V3()).add(V3(0, 0.5, 0)),
    (q) => (y.v = 1.25 + q * 0.24),
    (i) => {
      const o = anyLitter();
      scene.add(o);
      P.push(
        toss(o, inBin(g), hopper(), 0.6, 1.25, 8).then(() => {
          scene.remove(o);
          sound.coin(i);
          for (let k = 0; k < 5; k++)
            flake(hopper(), ['#ffe27a', '#ffa8d8', '#b9d8ff'][k % 3], { up: 3, sp: 3, w: 0.1, h: 0.1, life: 0.7 });
        }),
      );
      if (i % 3 === 2) addFill(1);
    },
  );
  await Promise.all(P);
  earn(5);
  await lidTo(g, 0, 0.2);
  await tween(0.9, (u) => (y.v = 1.25 * (1 - u)));
  on = 0;
  g.position.y = 0.03;
  g.rotation.set(0, h, 0);
  T.bt = 0;
  sound.plop();
  for (let k = 0; k < 20; k++)
    flake(go.clone().setY(1), ['#ffd3f0', '#ffffff', '#b9d8ff'][k % 3], { up: 3, sp: 5, w: 0.11, h: 0.11, life: 1 });
  eye.rotation.z = 0;
  setLid(0, 0);
  await roll(g, findPath(go, home), 7.5, t.r);
  bloom(t);
  await finish(t);
}
// ice-cream van: a big spoon scoops and drops everything into the waffle bowl
const spoonTo = (p, d = 0.5) => {
    T.spt.copy(inn(p));
    return wait(d);
  },
  cupAt = () => T.cup.getWorldPosition(V3()).add(V3(0, -0.1, 0)),
  bowl = () => T.root.localToWorld(V3(T.hop[0], 3.05, T.hop[2]));
async function pourCup(L) {
  await spoonTo(local(0, 0, 0).setY(5.4), 0.01);
  T.spt.y = 3.35;
  await wait(0.3);
  {
    const q = bowl();
    T.spt.copy(inn(q.setY(q.y + 0.9)));
  }
  await wait(0.55);
  T.prt = 2.5;
  sound.clatter();
  await wait(0.14);
  const P = L.map((o, i) => {
    scene.attach(o);
    return toss(
      o,
      o.position.clone(),
      bowl().add(V3((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4)),
      0.28 + i * 0.05,
      0.1,
      7,
    ).then(() => scene.remove(o));
  });
  await Promise.all(P);
  T.prt = 0;
}
const inCup = (o, i) => {
  const w = o.position.clone();
  T.cup.attach(o);
  const a = o.position.clone(),
    b = V3((i % 2 ? 0.1 : -0.1) * (i ? 1 : 0), -0.1 + i * 0.07, (i - 1) * 0.09),
    s = o.scale.x;
  return tween(0.16, (u) => {
    o.position.lerpVectors(a, b, u);
    o.scale.setScalar(s * (1 - 0.3 * u));
  });
};
async function iceLit(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'man';
  S.fp = V3(t.x, 0, t.z);
  await rollNear(t.x, t.z);
  t.items = t.items.filter((e) => !e.gone);
  say('Scoop time!', 1.6);
  T.spt.y = 3.1;
  sound.servo(0.4);
  await wait(0.2);
  const got = [];
  for (const [i, e] of t.items.entries()) {
    const p = e.m.position;
    await spoonTo(p.clone().setY(1.25), i ? 0.3 : 0.62);
    await spoonTo(p.clone().setY(0.52), 0.24);
    phys.remove(e);
    sound.scoop();
    await inCup(e.m, i);
    got.push(e.m);
    earn(1);
    await spoonTo(p.clone().setY(1.35), 0.16);
  }
  sound.servo(0.7);
  await pourCup(got);
  addFill(1);
  await wait(0.12);
  sound.plop();
  sound.coin(9);
  T.spt.copy(T.rest);
  bloom(t);
  await wait(0.5);
  await finish(t);
}
async function iceBin(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'arm';
  const g = t.g,
    home = g.position.clone(),
    h = S.h,
    go = local(...T.grab);
  await hop1(g);
  spoonTo(go.clone().setY(2.6), 0.01);
  await roll(g, findPath(home, go), 7, h);
  g.position.set(go.x, 0.03, go.z);
  g.rotation.set(0, h, 0);
  await lidTo(g, 1);
  for (let k = 0; k < 3; k++) {
    if (!k) await lever('Pull the lever to scoop!');
    await spoonTo(go.clone().setY(2.3), 0.34);
    await spoonTo(go.clone().setY(1.16), 0.28);
    sound.scoop();
    tween(
      0.22,
      (u) => (g.rotation.z = Math.sin(u * 12.6) * 0.05 * (1 - u)),
      (x) => x,
    );
    const L = [];
    for (let i = 0; i < 3; i++) {
      const o = anyLitter();
      scene.add(o);
      o.position.copy(inBin(g));
      await inCup(o, i);
      L.push(o);
    }
    await spoonTo(go.clone().setY(2.5), 0.24);
    sound.servo(0.5);
    await pourCup(L);
    addFill(1);
    await wait(0.08);
    sound.plop();
    sound.coin(5 + k * 2);
  }
  T.spt.copy(T.rest);
  earn(5);
  await lidTo(g, 0, 0.2);
  sound.thud(0.5);
  await roll(g, findPath(go, home), 7, t.r);
  bloom(t);
  await finish(t);
}
// bulldozer: scoops from the ground, swings the bucket over the cab and squeezes the load with its own press
const inBk = () => T.bucket.localToWorld(V3((Math.random() - 0.5) * 1.4, -0.18, 0.34)),
  squeeze = () => {
    T.press();
    wait(0.45).then(() => {
      sound.crush(1);
      S.shake = 0.18;
    });
    sound.hydra(0.8);
  };
async function dozTip(L) {
  sound.hydra(1);
  T.bpt = -0.75;
  T.but = 0.55;
  await wait(0.42);
  T.but = 1;
  T.bpt = -1.5;
  await wait(0.4);
  T.bpt = -2.75;
  await wait(0.3);
  sound.clatter();
  await Promise.all(
    L.map((o, i) => {
      scene.attach(o);
      return wait(i * 0.03)
        .then(() => toss(o, o.position.clone(), hopper(), 0.32, 0.05, 7))
        .then(() => {
          scene.remove(o);
          sound.thud(0.3);
        });
    }),
  );
}
const dozDown = () => {
  sound.hydra(0.8);
  T.bpt = -0.9;
  T.but = 0.05;
  wait(0.55).then(() => (T.bpt = -0.3));
};
const toBk = (o, i) => {
  const w = o.position.clone();
  T.bucket.attach(o);
  const a = o.position.clone(),
    b = V3(((i % 5) - 2) * 0.3, -0.24 + Math.floor(i / 5) * 0.16, 0.3 + (i % 3) * 0.1);
  return tween(0.22, (u) => {
    o.position.lerpVectors(a, b, u);
    o.position.y += Math.sin(u * 3.14) * 0.25;
  });
};
async function dozLit(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'man';
  S.fp = V3(t.x, 0, t.z);
  t.items = t.items.filter((e) => !e.gone);
  await rollNear(t.x, t.z);
  T.but = 0;
  T.bpt = 0;
  await wait(0.3);
  {
    const h = S.h,
      m = Math.max(0, (t.x - S.x) * Math.sin(h) + (t.z - S.z) * Math.cos(h) - 3.5);
    if (m > 0.2) await drivePose(S.x + Math.sin(h) * m, S.z + Math.cos(h) * m, h, 0.45);
  }
  const L = [];
  sound.scoop();
  await Promise.all(
    t.items.map((e, i) =>
      wait(i * 0.12).then(() => {
        phys.remove(e);
        L.push(e.m);
        sound.pop(3 + i);
        earn(1);
        return toBk(e.m, i);
      }),
    ),
  );
  await dozTip(L);
  addFill(1);
  dozDown();
  squeeze();
  await wait(1.0);
  bloom(t);
  await finish(t);
}
async function dozBin(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'arm';
  const g = t.g,
    home = g.position.clone(),
    h = S.h;
  await hop1(g);
  T.but = 0;
  T.bpt = 0.02;
  const go = local(0, 0, 4.7);
  await roll(g, findPath(home, go), 7, h + Math.PI / 2);
  const c = T.bucket.localToWorld(V3(0, -0.33, 0.42));
  await roll(g, [V3(c.x, 0.03, c.z)], 5, h + Math.PI / 2);
  sound.clack();
  T.bucket.attach(g);
  {
    const p0 = g.position.clone(),
      q0 = g.quaternion.clone(),
      q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)),
      p1 = V3(0, -0.33, 0.4);
    await tween(0.18, (u) => {
      g.position.lerpVectors(p0, p1, u);
      g.quaternion.slerpQuaternions(q0, q1, u);
    });
  }
  sound.hydra(1.1);
  await hoist(
    'Swipe up to lift the bin!',
    () => g.getWorldPosition(V3()).add(V3(0, 0.5, 0)),
    (u) => {
      T.but = u;
      T.bpt = u < 0.55 ? lerp(0, -0.6, u / 0.55) : lerp(-0.6, -1.3, (u - 0.55) / 0.45);
    },
    { v: 0.95 },
  );
  await wait(0.25);
  lidTo(g, 1, 0.3);
  T.bpt = -2.55;
  await wait(0.45);
  sound.clatter();
  const P = [];
  await shakeOut(
    () => g.getWorldPosition(V3()),
    (q) => {
      T.bpt = -2.5 + q * 0.16;
      T.bp += (T.bpt - T.bp) * 0.5;
      T.but = 1 - Math.max(0, q) * 0.05;
    },
    (i) => {
      const o = anyLitter();
      scene.add(o);
      P.push(
        toss(o, inBin(g), hopper(), 0.32, 0.05, 8).then(() => {
          scene.remove(o);
          if (i % 3 === 0) sound.thud(0.3);
        }),
      );
    },
  );
  T.but = 1;
  T.bpt = -2.55;
  await Promise.all(P);
  addFill(3);
  earn(5);
  lidTo(g, 0, 0.3);
  squeeze();
  T.bpt = -0.6;
  T.but = 0.45;
  await wait(0.55);
  T.but = 0;
  T.bpt = 0;
  await wait(0.75);
  scene.attach(g);
  g.position.y = 0.03;
  g.rotation.set(0, h + Math.PI / 2, 0);
  sound.thud(0.6);
  await roll(g, findPath(go, home), 7.5, t.r);
  T.but = 0.05;
  T.bpt = -0.3;
  bloom(t);
  await finish(t);
}
// robot: stands up, takes the bin in both hands and empties it over his head
const RH = (i, p) => T.hands[i].copy(inn(p)),
  yawTo = (p) => {
    const q = inn(p);
    return Math.atan2(q.x, q.z - T.TZ);
  };
async function robLit(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'man';
  S.fp = V3(t.x, 0, t.z);
  await rollNear(t.x, t.z);
  t.items = t.items.filter((e) => !e.gone);
  setLid(1, 0);
  sound.servo(0.7);
  T.ut = 1;
  T.yt = clamp(yawTo(V3(t.x, 0, t.z)), -1.7, 1.7);
  T.hands[0].set(1.0, 1.7, 2.0);
  T.hands[1].set(-1.0, 1.7, 2.0);
  await wait(0.55);
  let k = 0;
  for (const e of t.items) {
    const i = k++ % 2,
      o = e.m,
      p = o.position.clone(),
      rest = T.hands[i].clone();
    RH(i, p.clone().setY(1.0));
    sound.servo(0.25);
    await wait(0.24);
    RH(i, p.clone().setY(p.y + 0.34));
    await wait(0.22);
    phys.remove(e);
    sound.pop(3 + k);
    earn(1);
    const s = o.scale.x;
    T.arm2 = 0;
    const ha = T.hnd[i];
    ha.attach(o);
    const a = o.position.clone(),
      b = V3(0, 0, 0.26);
    await tween(0.1, (u) => o.position.lerpVectors(a, b, u));
    T.hands[i].set(T.hands[i].x * 0.35 + (i ? -0.3 : 0.3), 3.25, 0.85);
    await wait(0.3);
    scene.attach(o);
    toss(o, o.position.clone(), hopper(), 0.34, 0.35, 8).then(() => {
      scene.remove(o);
      sound.thud(0.3);
    });
    T.hands[i].copy(rest);
  }
  await wait(0.42);
  addFill(1);
  RH(0, local(1.0, 3.6, 2.4));
  T.yt = 0;
  sound.beepbo();
  await wait(0.45);
  T.relax();
  setLid(0, 0);
  bloom(t);
  await wait(0.4);
  await finish(t);
}
async function robBin(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'arm';
  const g = t.g,
    home = g.position.clone(),
    h = S.h,
    go = local(...T.grab);
  await hop1(g);
  sound.servo(0.8);
  T.ut = 1;
  T.yt = Math.PI / 2;
  const G0 = T.grab.map((q) => q * 0.82);
  T.hands[0].set(1.5, 1.6, G0[2] - 0.8);
  T.hands[1].set(1.5, 1.6, G0[2] + 0.8);
  await roll(g, findPath(home, go), 7, h);
  g.position.set(go.x, 0.03, go.z);
  g.rotation.set(0, h, 0);
  setLid(1, 0);
  const cr = new THREE.Group();
  T.inner.add(cr);
  cr.position.set(G0[0], 0.56, G0[2]);
  const hold = () => {
    const yw = cr.rotation.y,
      c = Math.cos(yw),
      s = Math.sin(yw),
      w = 0.36;
    cr.updateMatrix();
    [0, 1].forEach((i) => {
      const v = V3(0, 0.1, i ? w : -w).applyMatrix4(cr.matrix);
      T.hands[i].copy(v);
    });
  };
  T.hands[0].set(G0[0], 0.72, G0[2] - 0.62);
  T.hands[1].set(G0[0], 0.72, G0[2] + 0.62);
  await wait(0.35);
  hold();
  await wait(0.28);
  sound.clack();
  cr.attach(g);
  T.fast = 16;
  const A = V3(G0[0], 0.56, G0[2]),
    Bq = V3(1.75, 2.35, G0[2]);
  await hoist(
    'Swipe up to lift the bin!',
    () => cr.getWorldPosition(V3()),
    (u) => {
      cr.position.lerpVectors(A, Bq, u);
      hold();
    },
    { snd: () => sound.servo(0.2) },
  );
  // turns to the front with the bin overhead, then tips it back
  sound.servo(0.8);
  await tween(0.75, (u) => {
    const a = (Math.PI / 2) * (1 - u);
    T.yt = a;
    T.yaw = a;
    const r = lerp(1.75, 0.05, clamp(u * 1.5 - 0.5, 0, 1) ** 1.2),
      y = lerp(2.35, 3.55, Math.sin((Math.min(1, u * 2.2) * Math.PI) / 2)) + Math.sin(u * Math.PI) * 0.22;
    cr.position.set(Math.sin(a) * r, y, 1.32 + Math.cos(a) * r - 0.9 * u + (G0[2] - 1.32) * (1 - u));
    cr.rotation.set(0, (-Math.PI / 2) * u, 0, 'YXZ');
    hold();
  });
  lidTo(g, 1, 0.4);
  await tween(0.55, (u) => {
    cr.rotation.set(0, -Math.PI / 2, 2.15 * u, 'YXZ');
    cr.position.z = 0.47 - 0.25 * u;
    hold();
  });
  sound.clatter();
  const P = [];
  T.fast = 30;
  await shakeOut(
    () => cr.getWorldPosition(V3()),
    (q) => {
      cr.position.y = 3.62 + q * 0.26;
      hold();
    },
    (i) => {
      const o = anyLitter();
      scene.add(o);
      P.push(
        toss(o, inBin(g), hopper(), 0.34, 0.08, 9).then(() => {
          scene.remove(o);
          if (i % 3 === 0) sound.thud(0.3);
        }),
      );
      if (i % 3 === 2) addFill(1);
    },
  );
  T.fast = 16;
  await Promise.all(P);
  earn(5);
  lidTo(g, 0, 0.3);
  await tween(0.45, (u) => {
    cr.rotation.set(0, -Math.PI / 2, 2.15 * (1 - u), 'YXZ');
    cr.position.z = 0.22 + 0.25 * u;
    cr.position.y = 3.55;
    hold();
  });
  sound.servo(0.8);
  await tween(0.8, (u0) => {
    const u = 1 - u0,
      a = (Math.PI / 2) * (1 - u);
    T.yt = a;
    T.yaw = a;
    const r = lerp(1.75, 0.05, clamp(u * 1.5 - 0.5, 0, 1) ** 1.2),
      y = lerp(2.35, 3.55, Math.sin((Math.min(1, u * 2.2) * Math.PI) / 2)) + Math.sin(u * Math.PI) * 0.22;
    cr.position.set(Math.sin(a) * r, y, 1.32 + Math.cos(a) * r - 0.9 * u + (G0[2] - 1.32) * (1 - u));
    cr.rotation.set(0, (-Math.PI / 2) * u, 0, 'YXZ');
    hold();
  });
  await tween(0.6, (u) => {
    cr.position.lerpVectors(Bq, A, u);
    hold();
  });
  scene.attach(g);
  g.position.set(go.x, 0.03, go.z);
  g.rotation.set(0, h, 0);
  T.inner.remove(cr);
  sound.thud(0.6);
  T.fast = 7;
  T.hands[0].z -= 0.3;
  T.hands[1].z += 0.3;
  await wait(0.2);
  T.relax();
  setLid(0, 0);
  sound.beepbo();
  await roll(g, findPath(go, home), 7.5, t.r);
  bloom(t);
  await finish(t);
}
// tractor: hoist the bin on the home-made crane, then shake it out over the trailer
function crane(text, ctl) {
  S.mode = 'arm';
  ptr.on = false;
  S.arm = { ctl, at: [-999, 0], at2: [-999, 0], idle: 0, u: 0 };
  $('hand').classList.add('on');
  say(text, 3);
  return new Promise(
    (r) =>
      (S.arm.done = () => {
        S.mode = 'busy';
        $('hand').classList.remove('on');
        r();
      }),
  );
}
const handAt = (x, y, o) => {
  const e = $('hand');
  e.style.transform = `translate(${x}px,${y}px)`;
  e.style.opacity = o;
};
// lifting with a finger: at() is what is held, set(u) puts it at 0..1 of its way
function hoist(text, at, set, o = {}) {
  return crane(text, (dt) => {
    const a = S.arm,
      p = scr(at());
    a.at = p;
    a.at2 = p;
    if (ptr.on) {
      a.used = true;
      a.idle = 0;
    } else {
      a.idle += dt;
      a.p0 = null;
    }
    const auto = a.idle > (a.used ? 3 : 4.5);
    let w = a.u;
    if (auto) w = 1;
    else if (ptr.on) {
      a.p0 ||= [ptr.y, a.u];
      w = clamp(a.p0[1] + (a.p0[0] - ptr.y) / (vp.h * 0.3), 0, 1);
    }
    const v = o.v || 1.2,
      d = clamp(w - a.u, -v * dt, v * dt);
    a.u += d;
    if (Math.abs(d) > 0.001 && time - (a.st || 0) > 0.24) {
      a.st = time;
      (o.snd || (() => sound.hydra(0.25)))();
    }
    set(a.u);
    const k = (time * 0.6) % 1;
    handAt(p[0], p[1] - k * vp.h * 0.24, ptr.on || auto ? 0 : k > 0.8 ? (1 - k) * 5 : 1);
    if (a.u > 0.985) a.done();
  });
}
// shaking with a finger: move(o) follows it with a little spring, o is about -1..1; every good shake throws something out
function shakeOut(at, move, drop, n = 9, o = {}) {
  let q = 0,
    v = 0,
    E = 0,
    left = n,
    sw = 0;
  const side = o.side;
  return crane(side ? 'Shake the bin left and right!' : 'Shake the bin up and down!', (dt) => {
    const a = S.arm,
      p = scr(at());
    a.at = p;
    a.at2 = p;
    let w = 0;
    if (ptr.on) {
      a.used = true;
      a.idle = 0;
      const c = side ? ptr.x : ptr.y;
      a.c0 ??= c;
      const R1 = side ? Math.max(vp.w * 0.1, 60) : vp.h * 0.13;
      w = clamp((a.c0 - c) / R1, -1, 1);
      if (c > a.c0 + R1) a.c0 = c - R1;
      if (c < a.c0 - R1) a.c0 = c + R1;
      if (side) w = -w;
    } else {
      a.c0 = null;
      a.idle += dt;
      if (a.idle > (a.used ? 1.6 : 3.4)) {
        sw += dt;
        w = Math.sin(sw * 13);
      }
    }
    const m = Math.max(1, Math.ceil(dt / 0.012));
    for (let i = 0; i < m; i++) {
      v += (((w - q) * 420 - v * 26) * dt) / m;
      q += (v * dt) / m;
    }
    E += Math.abs(v) * dt;
    move(q);
    if (E > 0.85 && left) {
      E = 0;
      left--;
      drop(n - 1 - left);
      if (time - (a.st || 0) > 0.12) {
        a.st = time;
        sound.clatter();
      }
    }
    const s = Math.sin(time * 6) * Math.min(70, vp.h * 0.1);
    handAt(p[0] + (side ? s : 0), p[1] + (side ? 0 : s), ptr.on || a.idle > 3.4 || a.used ? 0 : 1);
    if (!left) {
      a.w = (a.w || 0) + dt;
      if (a.w > 0.5) a.done();
    }
  });
}
async function tracBin(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'arm';
  const g = t.g,
    home = g.position.clone(),
    h = S.h,
    go = local(...T.grab);
  await hop1(g);
  T.yt = 0;
  T.lt = 0.9;
  sound.hydra(0.6);
  await roll(g, findPath(home, go), 7, h);
  g.position.set(go.x, 0.03, go.z);
  g.rotation.set(0, h, 0);
  T.lt = 1.6;
  await wait(0.55);
  T.sling.visible = true;
  sound.clack();
  T.bh.attach(g);
  const C = 0.5,
    put = (a) => {
      g.position.set(0, -C * Math.cos(a), C * Math.sin(a));
      g.rotation.set(-a, 0, 0);
    };
  {
    const p0 = g.position.clone(),
      q0 = g.quaternion.clone(),
      p1 = V3(0, -C, 0),
      q1 = new THREE.Quaternion();
    await tween(0.15, (u) => {
      g.position.lerpVectors(p0, p1, u);
      g.quaternion.slerpQuaternions(q0, q1, u);
    });
  }
  const L0 = T.lt;
  await crane('Swipe up to lift the bin!', (dt) => {
    const a = S.arm,
      p = scr(g.getWorldPosition(V3()).add(V3(0, 0.5, 0)));
    a.at = p;
    a.at2 = p;
    if (ptr.on) {
      a.used = true;
      a.idle = 0;
    } else {
      a.idle += dt;
      a.p0 = null;
    }
    const auto = a.idle > (a.used ? 3.5 : 5);
    let w = a.u;
    if (auto) w = 1;
    else if (ptr.on) {
      a.p0 ||= [ptr.y, a.u];
      w = clamp(a.p0[1] + (a.p0[0] - ptr.y) / (vp.h * 0.3), 0, 1);
    }
    const d = clamp(w - a.u, -0.9 * dt, 0.9 * dt);
    a.u += d;
    if (Math.abs(d) > 0.001 && time - (a.st || 0) > 0.22) {
      a.st = time;
      sound.creak();
    }
    T.lt = lerp(L0, 0.42, a.u);
    T.lut = 0.95 * clamp(a.u * 1.25 - 0.15, 0, 1);
    const k = (time * 0.6) % 1;
    handAt(p[0], p[1] - k * vp.h * 0.24, ptr.on || auto ? 0 : k > 0.8 ? (1 - k) * 5 : 1);
    if (a.u > 0.985) a.done();
  });
  T.yt = 2.15;
  sound.creak();
  await wait(0.75);
  lidTo(g, 1, 0.4);
  await tween(0.6, (u) => put(2.55 * u));
  let left = 9,
    E = 0,
    sw = 0,
    k0 = 0;
  const sh0 = T.shown;
  const drop = () => {
    if (!left) return;
    left--;
    const o = anyLitter();
    scene.add(o);
    o.position.copy(inBin(g));
    const s = T.slots[Math.min(sh0 + k0++, 29)],
      to = s.getWorldPosition(V3());
    toss(o, o.position.clone(), to, 0.5, 0.12, 7).then(() => {
      scene.remove(o);
      T.ex++;
      sound.thud(0.25);
    });
  };
  await wait(0.1);
  await crane('Shake the bin left and right!', (dt) => {
    const a = S.arm,
      p = scr(T.bh.getWorldPosition(V3()));
    a.at = p;
    a.at2 = p;
    if (ptr.on) {
      a.used = true;
      a.idle = 0;
      if (a.lx != null) {
        const dx = ptr.x - a.lx;
        E += Math.abs(dx) / Math.max(200, vp.w * 0.28);
        S.kick = clamp(-dx * 0.035, -1.6, 1.6);
      }
      a.lx = ptr.x;
    } else {
      a.lx = null;
      a.idle += dt;
      if (a.idle > (a.used ? 2.2 : 4)) {
        sw += dt;
        S.kick = Math.sin(sw * 13) * 26 * dt;
        E += dt * 1.0;
      }
    }
    if (E > 0.17 && left) {
      E = 0;
      drop();
      if (time - (a.st || 0) > 0.12) {
        a.st = time;
        sound.clatter();
      }
    }
    handAt(p[0] + Math.sin(time * 6) * 70, p[1], ptr.on || a.idle > 4 ? 0 : 1);
    if (!left) {
      a.w = (a.w || 0) + dt;
      if (a.w > 0.55) a.done();
    }
  });
  addFill(3);
  S.fs = S.fill;
  T.ex = 0;
  earn(5);
  lidTo(g, 0, 0.3);
  await tween(0.5, (u) => put(2.55 * (1 - u)));
  T.yt = 0;
  await wait(0.6);
  T.lut = 0;
  T.lt = L0;
  sound.creak();
  await wait(0.85);
  scene.attach(g);
  g.position.set(go.x, 0.03, go.z);
  g.rotation.set(0, h, 0);
  sound.thud(0.6);
  T.sling.visible = false;
  T.lt = 0.9;
  await wait(0.2);
  T.yt = Math.PI / 2;
  T.lt = 0.55;
  await roll(g, findPath(go, home), 7, t.r);
  bloom(t);
  await finish(t);
}
// the machines with a gripping tip share one way of working: reach, lift with a finger, tip, shake, put back
async function gripBin(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'arm';
  const g = t.g,
    home = g.position.clone(),
    h = S.h,
    r1 = h + (T.binRot || 0),
    go = local(...T.grab);
  setLid(1);
  const snd = [11, 12, 13, 17, 18].includes(T.car) ? () => sound.creak() : () => sound.hydra(0.25);
  await hop1(g);
  await roll(g, findPath(home, go), 7, r1);
  g.position.set(go.x, 0.03, go.z);
  g.rotation.set(0, r1, 0);
  await tween(0.7, (u) => T.reachK(u));
  await wait(0.28);
  T.reachK(1);
  await wait(0.2);
  sound.clack();
  T.hang.updateWorldMatrix(true, false);
  T.hang.attach(g);
  const p0 = g.position.clone(),
    q0 = g.quaternion.clone();
  await hoist(
    'Swipe up to lift the bin!',
    () => g.getWorldPosition(V3()).add(V3(0, 0.5, 0)),
    (u) => T.pose(u, 0, 0),
    { snd, v: 1.0 },
  );
  snd();
  await tween(0.95, (u) => T.pose(1, u, 0));
  await wait(0.15);
  lidTo(g, 1, 0.3);
  sound.clatter();
  const P = [],
    f0 = T.fast;
  if (T.fast) T.fast = 22;
  await shakeOut(
    () => g.getWorldPosition(V3()),
    (q) => T.pose(1, 1, q),
    (i) => {
      const o = anyLitter();
      scene.add(o);
      P.push(
        toss(o, inBin(g), hopper(), 0.36, 0.1, 9).then(() => {
          scene.remove(o);
          if (i % 3 === 0) sound.thud(0.3);
          if (T.car === 12) sound.chomp();
        }),
      );
      if (i % 3 === 2) addFill(1);
    },
  );
  if (f0) T.fast = f0;
  await Promise.all(P);
  if (T.car !== 12) T.gulp?.();
  earn(5);
  lidTo(g, 0, 0.3);
  snd();
  await tween(0.9, (u) => T.pose(1, 1 - u, 0));
  await tween(0.8, (u) => T.pose(1 - u, 0, 0));
  T.pose(0, 0, 0);
  await wait(0.25);
  scene.attach(g);
  g.position.set(go.x, 0.03, go.z);
  g.rotation.set(0, r1, 0);
  sound.thud(0.6);
  await tween(0.6, (u) => T.reachK(1 - u));
  T.reachK(0);
  if (T.press) {
    T.press();
    sound.hydra(0.8);
    wait(0.6).then(() => sound.crush(0.8));
  }
  if (T.car === 12) {
    await wait(0.35);
    T.gulp();
    sound.chomp();
    wait(0.3).then(() => sound.gulp());
  }
  await roll(g, findPath(go, home), 7.5, t.r);
  setLid(0, 0);
  bloom(t);
  await finish(t);
}
async function tipLit(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'man';
  S.fp = V3(t.x, 0, t.z);
  await rollNear(t.x, t.z);
  t.items = t.items.filter((e) => !e.gone);
  setLid(1, 0);
  say({ 11: 'Peck-peck!', 12: 'Yum-yum!', 13: 'Meow!', 17: 'Bloop-bloop!', 18: 'Slurp!' }[T.car], 1.6);
  sound.horn(1, T.car);
  wait(0.1).then(() => sound.horn(0));
  await wait(0.35);
  for (const e of t.items) {
    const o = e.m,
      p = o.position.clone();
    T.aim(inn(p.clone().setY(p.y + 0.75)));
    await wait(0.34);
    T.aim(inn(p.clone().setY(p.y + 0.12)));
    await wait(0.24);
    phys.remove(e);
    sound.pop(3);
    earn(1);
    T.mt = 0.1;
    T.hang.attach(o);
    const a = o.position.clone(),
      b = T.mouthAt ? T.mouthAt.clone().sub(T.hang.position) : V3();
    if (T.car !== 11) b.set(0, 0, 0.12);
    else b.set(0, 0, 0.06);
    await tween(0.1, (u) => o.position.lerpVectors(a, b, u));
    T.overHop();
    await wait(T.car === 12 ? 0.34 : 0.5);
    scene.attach(o);
    T.mt = 0.4;
    const s = o.scale.x;
    await toss(o, o.position.clone(), hopper(), 0.22, 0.1, 8);
    scene.remove(o);
    o.scale.setScalar(s);
    if (T.car === 12) {
      sound.chomp();
      T.gulp();
      await wait(0.28);
    } else sound.thud(0.35);
  }
  addFill(1);
  T.aim(null);
  if (T.car === 18) T.gulp();
  setLid(0, 0);
  if (T.car === 12 || T.car === 18) sound.gulp();
  bloom(t);
  await wait(0.5);
  await finish(t);
}
// a way round trees, benches, houses, stalls and the truck itself
function findPath(a, b, pad = 0.42) {
  const C = 0.5,
    N = 72,
    ox = (a.x + b.x) / 2 - (N * C) / 2,
    oz = (a.z + b.z) / 2 - (N * C) / 2,
    k = T.k,
    bk = (T.back || 3.45) * k,
    s = Math.sin(S.h),
    c = Math.cos(S.h),
    near2 = (q, r) => Math.abs(q.x - ox - (N * C) / 2) < (N * C) / 2 + r && Math.abs(q.z - oz - (N * C) / 2) < (N * C) / 2 + r,
    cs = [
      ...W.circles.filter((q) => near2(q, q.r)),
      ...(W.things || []).filter((q) => !q.st && near2(q, q.r)).map((q) => ({ x: q.x, z: q.z, r: q.r * 0.8 })),
    ],
    bs = W.boxes.filter((q) => near2(q, Math.max(q.hx, q.hz))),
    rs = W.ramps;
  const bad = (x, z) => {
    const dx = x - S.x,
      dz = z - S.z,
      f = dx * s + dz * c,
      l = dx * c - dz * s;
    if (Math.abs(l) < 1.3 * k + pad * 0.75 && f < 3.4 * k + pad && f > -bk - pad) return true;
    if (wet(z, 0.9)) return true;
    for (const q of cs) if (Math.hypot(q.x - x, q.z - z) < q.r + pad) return true;
    for (const q of bs) if (Math.abs(q.x - x) < q.hx + pad && Math.abs(q.z - z) < q.hz + pad) return true;
    for (const r of rs) {
      const u = (x - r.x) * Math.sin(r.h) + (z - r.z) * Math.cos(r.h),
        w = (x - r.x) * Math.cos(r.h) - (z - r.z) * Math.sin(r.h);
      if (u > 0.2 && u < r.L + r.P + r.D + 0.2 && Math.abs(w) < r.w / 2 + 0.4) return true;
    }
    return false;
  };
  const clr = (p, q) => {
    const L = Math.hypot(q.x - p.x, q.z - p.z),
      n = Math.ceil(L / 0.2);
    for (let i = 1; i < n; i++) if (bad(lerp(p.x, q.x, i / n), lerp(p.z, q.z, i / n))) return false;
    return true;
  };
  if (clr(a, b)) return [b.clone().setY(0)];
  const id = (x, z) => clamp(Math.round((z - oz) / C), 0, N - 1) * N + clamp(Math.round((x - ox) / C), 0, N - 1),
    px = (i) => ox + (i % N) * C,
    pz = (i) => oz + Math.floor(i / N) * C,
    st = id(a.x, a.z),
    en = id(b.x, b.z),
    G = new Float32Array(N * N).fill(1e9),
    F = new Int32Array(N * N).fill(-1),
    B = new Int8Array(N * N),
    open2 = [[0, st]];
  G[st] = 0;
  let it = 0;
  while (open2.length && it++ < 5200) {
    let m = 0;
    for (let i = 1; i < open2.length; i++) if (open2[i][0] < open2[m][0]) m = i;
    const cur = open2.splice(m, 1)[0][1];
    if (cur === en) break;
    const x = cur % N,
      z = Math.floor(cur / N);
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++) {
        if (!i && !j) continue;
        const X = x + i,
          Z = z + j;
        if (X < 0 || Z < 0 || X >= N || Z >= N) continue;
        const q = Z * N + X,
          wx = px(q),
          wz = pz(q);
        if (!B[q]) B[q] = bad(wx, wz) ? 2 : 1;
        const soft = Math.hypot(wx - a.x, wz - a.z) < 0.9 || Math.hypot(wx - b.x, wz - b.z) < 0.9;
        if (B[q] === 2 && !soft) continue;
        const g = G[cur] + Math.hypot(i, j) * (B[q] === 2 ? 4 : 1);
        if (g < G[q]) {
          G[q] = g;
          F[q] = cur;
          open2.push([g + Math.hypot(wx - b.x, wz - b.z) / C, q]);
        }
      }
  }
  if (F[en] < 0) return [b.clone().setY(0)];
  const P = [];
  for (let i = en; i !== st && i >= 0; i = F[i]) P.push(V3(px(i), 0, pz(i)));
  P.reverse();
  P[P.length - 1] = b.clone().setY(0);
  const O = [];
  let p = a,
    i = 0;
  while (i < P.length) {
    let j = P.length - 1;
    while (j > i && !clr(p, P[j])) j--;
    O.push(P[j]);
    p = P[j];
    i = j + 1;
  }
  return O;
}
// the truck rolls up to the heap by itself so nobody walks far
async function rollNear(x, z, D = T.reach || 4.6) {
  const s = Math.sin(S.h),
    c = Math.cos(S.h),
    f = (x - S.x) * s + (z - S.z) * c,
    l = (x - S.x) * c - (z - S.z) * s;
  if (f > D - 0.9 && f < D + 1.4 && Math.abs(l) < 1.5) return;
  const k = T.k,
    bad = (X, Z, h) => {
      const a = Math.sin(h),
        b = Math.cos(h);
      for (const o of [2.9, 1.3, -0.4, -2.4]) {
        const px = X + a * o * k,
          pz = Z + b * o * k,
          r = 1.25 * k;
        if (
          wet(pz, 1.6) ||
          W.circles.some((q) => Math.hypot(q.x - px, q.z - pz) < q.r + r) ||
          W.boxes.some((q) => Math.abs(q.x - px) < q.hx + r && Math.abs(q.z - pz) < q.hz + r) ||
          (W.things || []).some((q) => !q.st && Math.hypot(q.x - px, q.z - pz) < q.r + r * 0.8) ||
          rampAt(px, pz) > 0.02
        )
          return true;
      }
      return false;
    };
  let best = null;
  for (const da of [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35, 1.8, -1.8, 2.4, -2.4, 3.14])
    for (const d of [D, D + 0.8]) {
      const h = S.h + da,
        X = x - Math.sin(h) * d,
        Z = z - Math.cos(h) * d;
      if (bad(X, Z, h)) continue;
      const L = Math.hypot(X - S.x, Z - S.z),
        w = L + Math.abs(da) * 3.4;
      if (!best || w < best.w) best = { X, Z, h, w, L, da };
    }
  if (!best) {
    const mv = clamp(f - D, -7, 9),
      X = S.x + s * mv,
      Z = S.z + c * mv;
    if (Math.abs(mv) > 0.8 && !bad(X, Z, S.h)) await drivePose(X, Z, S.h, clamp(Math.abs(mv) / 6, 0.4, 1.6), mv < 0);
    return;
  }
  const bk = (best.X - S.x) * s + (best.Z - S.z) * c < -0.3;
  S.pose0 = { x: best.X, z: best.Z, h: best.h };
  S.shotId = time + 0.001;
  await drivePose(best.X, best.Z, best.h, clamp(best.L / 6.5 + Math.abs(best.da) * 0.45, 0.45, 2.8), bk);
  S.pose0 = null;
}
// somebody climbs out of the cab and back in again
async function manOut(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  busyCam = 'man';
  S.focus = t;
  await rollNear(t.x, t.z);
  if (T.doorK) sound.door();
  await tween(T.car ? 0.4 : 0.22, (u) => T.doorK?.(u));
  t.items = t.items.filter((e) => !e.gone);
  setLid(1, 0);
  scene.attach(man);
  if (RL.on) lean(man, false);
  const a = man.position.clone(),
    b = local(...T.exit),
    SC = MAN,
    S0 = man.scale.x;
  man.rotation.set(0, S.h + Math.PI / 2, 0);
  await tween(T.jump ? 0.55 : 0.34, (u) => {
    man.position.lerpVectors(a, b, u);
    man.position.y += Math.sin(u * Math.PI) * (T.jump || 0.45);
    man.scale.setScalar(lerp(S0, SC, u));
    H.legL.rotation.x = H.legR.rotation.x = -1.42 * (1 - u);
    H.shinL.rotation.x = H.shinR.rotation.x = 1.2 * (1 - u) + 0.25 * u;
  });
  sound.step();
  T.doorK?.(1);
  const seg = async (p, v = 7.4) => {
      const s = man.position.clone(),
        d = Math.hypot(p.x - s.x, p.z - s.z);
      if (d < 0.08) return;
      const r = Math.atan2(p.x - s.x, p.z - s.z),
        r0 = man.rotation.y,
        dr = Math.atan2(Math.sin(r - r0), Math.cos(r - r0));
      let q = 0;
      await tween(
        d / v,
        (u) => {
          man.position.set(lerp(s.x, p.x, u), 0.03, lerp(s.z, p.z, u));
          man.rotation.y = r0 + dr * Math.min(1, u * d * 1.8);
          H.walk(time * 1.35, 1);
          if (time - q > 0.2) {
            q = time;
            sound.step();
          }
        },
        (x) => x,
      );
      H.walk(0, 0);
    },
    goTo = async (p) => {
      for (const q of findPath(man.position, p)) await seg(q);
    };
  return { goTo, SC, S0 };
}
async function manIn({ goTo, SC, S0 }) {
  await goTo(local(...T.exit));
  man.rotation.y = S.h - Math.PI / 2;
  const s = man.position.clone(),
    e = local(...T.seat);
  await tween(T.jump ? 0.55 : 0.4, (u) => {
    man.position.lerpVectors(s, e, u);
    man.position.y += Math.sin(u * Math.PI) * (T.jump || 0.35);
    man.scale.setScalar(lerp(SC, S0, u));
    H.legL.rotation.x = -1.3 * Math.sin(u * Math.PI);
  });
  seat();
  await tween(T.car ? 0.35 : 0.2, (u) => T.doorK?.(1 - u));
  if (T.doorK) sound.door();
  setLid(0, 0);
}
async function doBig(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  await rollNear(t.x, t.z);
  await ADV.doBig(t);
  addFill(2);
  earn(8);
  pop('Done! +8');
  bloom(t);
  await wait(0.5);
  await finish(t);
}
async function doLitter(t) {
  const M = await manOut(t),
    { goTo } = M;
  H.hold.children.length = 0;
  let k = 0;
  const left = [...t.items];
  while (left.length) {
    left.sort((p, q) => p.m.position.distanceToSquared(man.position) - q.m.position.distanceToSquared(man.position));
    const en = left.shift(),
      o = en.m;
    phys.remove(en);
    const d = o.position.clone().sub(man.position).setY(0).normalize();
    await goTo(o.position.clone().setY(0).addScaledVector(d, -0.52));
    man.rotation.y = Math.atan2(d.x, d.z);
    await tween(0.15, (u) => H.bend(u));
    sound.pop(k);
    const w = o.getWorldPosition(V3());
    H.carry = true;
    H.hold.add(o);
    o.scale.setScalar(1.05);
    o.position.copy(H.hold.worldToLocal(w));
    const s0 = o.position.clone(),
      s1 = V3((k - 1) * 0.11, k * 0.17, 0),
      q0 = o.quaternion.clone();
    await tween(0.19, (u) => {
      o.position.lerpVectors(s0, s1, u);
      o.quaternion.slerpQuaternions(q0, new THREE.Quaternion(), u);
      H.bend(1 - u);
      H.arms();
    });
    H.rest();
    H.arms();
    k++;
    earn(1);
  }
  const side1 = T.root.worldToLocal(man.position.clone()).x < 0 ? -1 : 1;
  const TA = T.throwAt;
  if (TA) {
    S.fp = local(side1 * 0.5, 0, TA[1] + 1);
    S.shotId = time;
  }
  await goTo(TA ? local(side1 * 0.75, 0, TA[1]) : local(side1 * 2.6, 0, T.tz));
  {
    const l = TA ? local(0, 0, TA[1] + 3) : local(0, 0, T.tz);
    man.rotation.y = Math.atan2(l.x - man.position.x, l.z - man.position.z);
  }
  await tween(0.16, (u) => {
    H.torso.rotation.x = 0.22 * u;
    H.armL.rotation.x = H.armR.rotation.x = -0.75 + 0.5 * u;
  });
  H.carry = false;
  const P = t.items.map((en, i) => {
    const o = en.m,
      p = o.getWorldPosition(V3());
    scene.attach(o);
    return toss(o, p, hopper(), 0.62 + i * 0.1, T.throwH ?? 2.1, 9).then(() => {
      scene.remove(o);
      sound.pop(3 + i);
    });
  });
  await tween(0.16, (u) => {
    H.torso.rotation.x = 0.22 - 0.34 * u;
    H.armL.rotation.x = H.armR.rotation.x = -0.25 - 2.6 * u;
    H.foreL.rotation.x = H.foreR.rotation.x = -0.1;
  });
  await Promise.all(P);
  addFill(1);
  H.rest();
  // turns to the player and waves
  {
    const r0 = man.rotation.y,
      r1 = Math.atan2(cam.position.x - man.position.x, cam.position.z - man.position.z),
      dr = Math.atan2(Math.sin(r1 - r0), Math.cos(r1 - r0));
    await tween(0.18, (u) => (man.rotation.y = r0 + dr * u));
  }
  await tween(
    0.75,
    (u) => {
      const w = Math.min(1, u * 5, (1 - u) * 6);
      H.armL.rotation.set(0, 0, 0.13 + 2.45 * w);
      H.foreL.rotation.set(0, 0, (0.35 + Math.sin(u * 22) * 0.42) * w);
      H.head.rotation.z = -0.1 * w;
    },
    (x) => x,
  );
  H.rest();
  await manIn(M);
  bloom(t);
  await finish(t);
}
// ---------- the child moves the grab: drag to the bin, then drag the bin up to the hopper. After a pause the truck helps.
const HP = V3();
const flatRay = (r) => {
  if (RL.on) r.ray.applyMatrix4(RL.U.rlM.value.clone().invert());
};
function aimAt(x, y) {
  const n = new THREE.Vector2((x / vp.w) * 2 - 1, 1 - (y / vp.h) * 2),
    r = new THREE.Raycaster();
  r.setFromCamera(n, cam);
  flatRay(r);
  const f = V3(Math.sin(S.h), 0, Math.cos(S.h)),
    pl2 = new THREE.Plane().setFromNormalAndCoplanarPoint(f, local(0, 0, 1.36)),
    h = r.ray.intersectPlane(pl2, HP);
  return h && T.root.worldToLocal(h.clone());
}
const scr = (p) => {
  const v = p.clone();
  if (RL.on && S.mode !== 'drive' && Math.hypot(p.x - S.x, p.z - S.z) < 6) {
    v.applyMatrix4(RL.U.rlM.value);
    v.y -= alt(v.x, v.z);
  }
  v.project(cam);
  return [((v.x + 1) / 2) * vp.w, ((1 - v.y) / 2) * vp.h];
};
function byHand(ph, g, L) {
  S.mode = 'arm';
  ptr.on = false;
  S.arm = { ph, g, L, r: 0.62, y: 1.5, u: 0, idle: 0, used: false };
  $('hand').classList.add('on');
  say(ph ? 'Lift the bin to the truck!' : 'Drag the claw to the bin!', 3);
  return new Promise(
    (r) =>
      (S.arm.done = () => {
        S.mode = 'busy';
        $('hand').classList.remove('on');
        r();
      }),
  );
}
const PT = ['hold', 'lift', 'high', 'over'];
function armCtl(dt) {
  if (S.arm.ctl) return S.arm.ctl(dt);
  const a = S.arm,
    hand = $('hand');
  a.at = scr(a.ph ? a.g.getWorldPosition(V3()).add(V3(0, 0.5, 0)) : local(1.47 + a.r, a.y, 1.36));
  a.at2 = scr(local(GRAB.x, 0.62, 1.36));
  if (ptr.on) {
    a.used = true;
    a.idle = 0;
  } else a.idle += dt;
  const auto = a.idle > (a.used ? 4 : 5);
  let from, to;
  if (a.ph === 0) {
    let r = a.r,
      y = a.y;
    if (auto) {
      r = 1.15;
      y = 0.62;
    } else if (ptr.on) {
      const l = aimAt(ptr.x, ptr.y);
      if (l) {
        r = clamp(l.x - 0.97 - 0.5, 0.5, 1.22);
        y = clamp(l.y, 0.6, 2.35);
        if (Math.hypot(r - 1.15, (y - 0.62) * 0.7) < 0.42) {
          r = 1.15;
          y = 0.62;
        }
      }
    }
    const k = Math.min(1, dt * (auto ? 3 : 9));
    const mv = Math.hypot(r - a.r, y - a.y);
    a.r = lerp(a.r, r, k);
    a.y = lerp(a.y, y, k);
    if (mv > 0.06 && time - (a.st || 0) > 0.25) {
      a.st = time;
      sound.hydra(0.25);
    }
    setArm(T, J(0, ik(a.r, a.y, 90), 0, 37));
    from = scr(local(0.97 + a.r + 0.5, a.y, 1.36));
    to = scr(local(GRAB.x, 0.62, 1.36));
    if (Math.hypot(a.r - 1.15, a.y - 0.62) < 0.035) a.done();
  } else {
    const A = scr(local(GRAB.x, 0.62, 1.36)),
      B = scr(local(0.35, 4.3, 0.4)),
      A2 = A,
      dx = B[0] - A2[0],
      dy = B[1] - A2[1];
    let w = a.u;
    if (auto) w = 1;
    else if (ptr.on) {
      if (!a.p0) a.p0 = [ptr.x, ptr.y, a.u];
      w = clamp(a.p0[2] + (((ptr.x - a.p0[0]) * dx + (ptr.y - a.p0[1]) * dy) / (dx * dx + dy * dy)) * 1.15, 0, 1);
    } else a.p0 = null;
    const sp = 0.6 * ARM * dt,
      d = clamp(w - a.u, -sp, sp);
    a.u += d;
    if (Math.abs(d) > 0.002 && time - (a.st || 0) > 0.25) {
      a.st = time;
      sound.hydra(0.25);
    }
    {
      const f = a.u * 3,
        i = Math.min(2, Math.floor(f)),
        q = f - i,
        P = POSE[PT[i]],
        Q2 = POSE[PT[i + 1]];
      setArm(
        T,
        P.map((v, j) => lerp(v, Q2[j], q)),
      );
    }
    from = scr(a.g.getWorldPosition(V3()).add(V3(0, 0.5, 0)));
    to = B;
    if (a.u > 0.985) a.done();
  }
  const k = (time * 0.55) % 1,
    e = ease(Math.min(1, k * 1.4));
  hand.style.transform = `translate(${lerp(from[0], to[0], e)}px,${lerp(from[1], to[1], e)}px)`;
  hand.style.opacity = ptr.on || auto ? 0 : k > 0.85 ? (1 - k) * 6 : 1;
}
function bloom(t) {
  const p = V3(t.x, 0.4, t.z);
  confetti(p, 26);
  sound.sparkle();
  const n = nearest(t.x, t.z).q,
    dx = t.x - n.x,
    dz = t.z - n.z,
    l = Math.hypot(dx, dz) || 1;
  for (let i = 0; i < 5; i++) {
    const f = W.flower(i);
    const u = (i - 2) * 1.5;
    f.position.set(n.x + (dx / l) * 8.3 - (dz / l) * u, 0, n.z + (dz / l) * 8.3 + (dx / l) * u);
    if (wet(f.position.z, 2)) f.position.z = f.position.z < 95 ? SEA - 2.2 : S2 + 2.2;
    f.rotation.y = i * 2;
    f.scale.setScalar(0.01);
    scene.add(f);
    wait(i * 0.1).then(() =>
      tween(
        0.6,
        (q) => f.scale.setScalar(Math.max(0.01, 1.05 * (1 + Math.sin(q * 9) * 0.25 * (1 - q)) * q)),
        (x) => x,
      ),
    );
  }
}
async function finish(t) {
  S.fp = null;
  S.binG = null;
  t.done = true;
  hud();
  if (S.stage === 'collect' && tasks.every((q) => q.done || q.type === 'dump' || q.type === 'wash')) {
    S.stage = 'dump';
    hud();
    sound.yay();
    say('All collected! Off to the recycler');
  }
  busyCam = null;
  S.mode = 'drive';
}
async function stopTruck() {
  S.gas = S.brake = S.boost = 0;
  if (S.gate) setGate(0);
  if (Math.abs(S.v) > 3) sound.hiss();
  const v = S.v;
  if (T.hover) {
    S.alt = 0;
    await new Promise((r) => {
      const t0 = time;
      live.push(() => {
        if (S.y < 0.35 || time - t0 > 3) {
          r();
          return true;
        }
      });
    });
  } else if (S.y > 0.3) {
    S.vy = Math.min(S.vy, 0);
    await new Promise((r) =>
      live.push(() => {
        if (S.y < (S.gy || 0) + 0.08) {
          r();
          return true;
        }
      }),
    );
  }
  await tween(Math.min(0.5, Math.abs(v) * 0.05), (u) => {
    S.v = v * (1 - u);
    const n = Math.max(1, Math.ceil((Math.abs(S.v) * S.dt) / 0.5));
    for (let i = 0; i < n; i++) {
      S.x += (Math.sin(S.h) * S.v * S.dt) / n;
      S.z += (Math.cos(S.h) * S.v * S.dt) / n;
      collide();
    }
  });
  S.v = 0;
}
async function drivePose(x, z, h, d, rev) {
  const a = { x: S.x, z: S.z, h: S.h },
    dh = Math.atan2(Math.sin(h - a.h), Math.cos(h - a.h)),
    L = Math.hypot(x - a.x, z - a.z);
  let bt = 0;
  await tween(d, (u) => {
    S.x = lerp(a.x, x, u);
    S.z = lerp(a.z, z, u);
    S.h = a.h + dh * u;
    S.roll = (((rev ? -1 : 1) * L) / d) * 0.5;
    if (rev && time - bt > 0.5) {
      bt = time;
      sound.beep();
    }
  });
  S.roll = 0;
}
const cubeM = {};
function makeCube() {
  const k = Math.floor(Math.random() * 3),
    m = (cubeM[k] ||= (() => {
      const b = new Build(),
        C = ['#4aa8e0', '#ffcf3f', '#ef5b4c', '#5cc36a', '#a77be0', '#ff8fb0', '#f4ead5'],
        n = 3;
      b.add(box(0.58, 0.58, 0.58, 0.05, 3), ['#6d7a92', '#8fa0b8', '#7f8a6a'][k], [0, 0.3, 0]);
      for (let f = 0; f < 6; f++)
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            const q = (i * 5 + j * 3 + f * 2 + k) % 7,
              u = (i - 1) * 0.185,
              v = (j - 1) * 0.185,
              s = 0.165 + ((i + j * 2 + f) % 3) * 0.012,
              d = 0.285 + ((i * 7 + j + f) % 3) * 0.008,
              ax = f >> 1,
              sg = f % 2 ? 1 : -1,
              P = [
                [sg * d, 0.3 + u, v],
                [u, 0.3 + sg * d, v],
                [u, 0.3 + v, sg * d],
              ][ax],
              D = [
                [0.05, s, s],
                [s, 0.05, s],
                [s, s, 0.05],
              ][ax];
            b.add(box(...D, 0.022, 2), C[q], P);
          }
      for (const x of [-0.12, 0.12]) b.add(box(0.035, 0.625, 0.625, 0.012, 1), '#dfe5ec', [x, 0.3, 0]);
      return b.mesh();
    })());
  return m.clone();
}
const FDUMP = { type: 'dump', free: 1, x: DUMP.x, z: -42.5, R: 15 };
async function doDump(t) {
  S.mode = 'busy';
  S.dumping = 1;
  const val0 = S.val,
    lo0 = S.lo,
    cu0 = S.cu,
    cubes = S.cubes;
  await stopTruck();
  busyCam = 'dump';
  await drivePose(DUMP.x, -42.5, Math.PI, clamp(Math.hypot(S.x - DUMP.x, S.z + 42.5) / 7, 1.2, 3));
  sound.hydra(1.4);
  const th = W.table.rotation.y;
  await tween(1.6, (u) => {
    S.h = Math.PI * (1 - u);
    W.table.rotation.y = th - Math.PI * u;
  });
  T.rev.emissiveIntensity = 1.6;
  await drivePose(DUMP.x, -52.2 + T.tail * T.k, 0, 1.4, true);
  T.rev.emissiveIntensity = 0;
  setGate(1);
  await wait(0.6);
  if (T.trail) T.ex = 0;
  if (T.tipK) {
    sound.hydra(1);
    tween(1.6, (u) => T.tipK(u));
    await wait(0.7);
  }
  say('Tap the trash for coins!', 3.2);
  W.belt = 4.4;
  S.mode = 'dump';
  const n = clamp(Math.round(6 + val0 * 1.3), 8, 34),
    P = [];
  const gulp = () => {
    sound.gulp();
    const m = W.machine;
    tween(0.22, (u) => {
      const k = Math.sin(u * Math.PI);
      m.scale.set(1 + k * 0.07, 1 - k * 0.09, 1 + k * 0.07);
    });
  };
  const pay = (k, p) => {
    const c = coin1.clone();
    scene.add(c);
    c.scale.setScalar(0.8);
    toss(c, p, local(Math.random() - 0.5, 2.4, 1.8), 0.55, 2.2, 14).then(() => {
      scene.remove(c);
      earn(1);
      sound.coin(k % 15);
    });
  };
  for (let i = 0; i < n; i++) {
    const cb = i < cubes,
      o = cb ? makeCube() : LIT()[i % LIT().length]();
    o.scale.setScalar(cb ? 1 : 1.35);
    o.position.copy(local((Math.random() - 0.5) * 1.4, T.out[0] + Math.random() * 0.4, T.out[1]));
    scene.add(o);
    const en = phys.add(o, {
      half: cb ? [0.3, 0.3, 0.3] : [0.16, 0.17, 0.16],
      mass: 0.4,
      v: [(Math.random() - 0.5) * 1.4, 0.8, -2.0 - Math.random()],
      w: [Math.random() * 7, Math.random() * 7, Math.random() * 7],
      tag: 'junk',
    });
    P.push(
      new Promise((done) => {
        en.eat = () => {
          if (!((o.position.y < 0.95 && o.position.z < -52.7) || en.t > 1.1)) return false;
          phys.remove(en);
          const r = { o, k: i, done, y: 0.58, z: -53.6 + (Math.random() - 0.5) * 0.9, t: 0 };
          r.end = (tap) => {
            rides.splice(rides.indexOf(r), 1);
            scene.remove(o);
            if (tap) {
              pay(i, o.position.clone());
              pay(i + 3, o.position.clone());
              for (let q = 0; q < 8; q++)
                puff(o.position, ['#ffe066', '#ffffff'][q % 2], { up: 3, sp: 4, size: 0.08, life: 0.5, g: 6 });
            } else {
              gulp();
              pay(i, V3(DUMP.x + 9.9, 1.0, -51.8));
            }
            done();
          };
          rides.push(r);
          return true;
        };
        eaters.push(en);
      }),
    );
    if (i % 3 === 0) sound.noise(0.07, 600 + Math.random() * 1800, 0.12, 0, 3);
    if (i === 12) splash();
    const f = 1 - (i + 1) / n;
    S.lo = lo0 * f;
    S.cu = cu0 * f;
    refill();
    await wait(0.13);
  }
  await Promise.all(P);
  W.belt = 0;
  S.mode = 'busy';
  sound.boing();
  const m = W.machine;
  const fresh = ADV.made(W.name) < 4;
  await tween(0.7, (u) => {
    m.position.y = Math.abs(Math.sin(u * 9.42)) * 0.35 * (1 - u);
    m.rotation.z = Math.sin(u * 20) * 0.06 * (1 - u);
  });
  m.position.y = m.rotation.z = 0;
  dropAll();
  const won = Math.round(val0 * 3),
    b = t.free ? '' : fresh ? 'The trash became something new!' : build(),
    bx = giftBox;
  bx.visible = true;
  bx.position.set(DUMP.x + 9.9, 0.8, -51.7);
  await tween(0.6, (u) => {
    bx.position.z = -51.7 + 2.2 * u;
    bx.position.y = 0.8 + Math.sin(u * 3.1416) * 1.3 - 0.75 * u;
    bx.scale.setScalar(0.5 + u);
    bx.rotation.y = u * 6.28;
  });
  sound.yay();
  confetti(bx.position.clone().setY(1), 50);
  earn(won);
  pop(won ? `Recycled! +${won}` : b);
  if (b && won) wait(0.9).then(() => pop(b));
  await wait(0.75);
  bx.visible = false;
  if (fresh && !t.free) {
    S.mode = 'busy';
    await ADV.make();
  }
  if (T.tipK) await tween(0.8, (u) => T.tipK(1 - u));
  await setGate(0);
  sound.thud();
  if (T.car === 11) layEgg();
  if (!t.free) {
    earn(5);
    t.done = true;
    S.stage = 'wash';
    hud();
    say('Oh, the truck got dirty!', 3);
  }
  await drivePose(DUMP.x, -39, 0, 1.4);
  S.dumping = 0;
  S.dumped = 1;
  busyCam = null;
  S.mode = 'drive';
}
// the hen says thank you: a golden egg rolls out, and coins hatch from it
const eggM = (() => {
  const b = new Build().add(
    lathe(
      [
        [0, -0.42],
        [0.16, -0.4],
        [0.3, -0.28],
        [0.36, -0.08],
        [0.33, 0.14],
        [0.22, 0.36],
        [0.09, 0.48],
        [0, 0.5],
      ],
      40,
    ),
    ['#ffb52e', '#ffe58a'],
    0,
    0,
    1,
    'metal',
  );
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      y = -0.22 + i * 0.06,
      r = 0.355 * Math.sqrt(Math.max(0.1, 1 - y * y * 3.6));
    b.add(ball(0.045, 3), '#fff6d0', [Math.cos(a) * r, y, Math.sin(a) * r], 0, [1, 1, 1], 'gloss');
  }
  return b.mesh();
})();
async function layEgg() {
  const o = eggM.clone();
  sound.cluck?.(1);
  sound.pop(2);
  scene.add(o);
  o.position.copy(local(0, 0.9, -3.2));
  o.rotation.set(0.6, 0, 0.3);
  const s = Math.sin(S.h),
    c = Math.cos(S.h),
    e = phys.add(o, { r: 0.38, mass: 0.6, bounce: 0.55, damp: 0.3, v: [-s * 2.6, 3.2, -c * 2.6], w: [-3, 1, 2], tag: 'junk' });
  wait(0.3).then(() => sound.boing());
  await wait(2.6);
  const p = o.position.clone();
  for (let i = 0; i < 3; i++) {
    sound.wood(0.5);
    await tween(0.16, (u) => {
      o.scale.setScalar(1 + Math.sin(u * 6.28) * 0.14);
    });
    await wait(0.12);
  }
  phys.remove(e);
  scene.remove(o);
  sound.crack();
  sound.yay();
  confetti(p, 36);
  earn(20);
  pop('A golden egg! +20');
  sound.coin(9);
}
const rides = [],
  coin1 = new THREE.Mesh(coinG, coinMat),
  giftBox = KIND.gifts()[1][0].clone();
giftBox.visible = false;
scene.add(giftBox);
function tickRides(dt) {
  for (let i = rides.length - 1; i >= 0; i--) {
    const r = rides[i],
      o = r.o;
    r.t += dt;
    o.position.x += 4.4 * dt;
    o.position.y = lerp(o.position.y, r.y, Math.min(1, dt * 14));
    o.position.z = lerp(o.position.z, r.z, Math.min(1, dt * 10));
    o.rotation.x = lerp(o.rotation.x, 0, dt * 4);
    o.rotation.z = Math.sin(r.t * 13 + r.k) * 0.12;
    if (o.position.x > DUMP.x + 8.3) r.end();
  }
}
function tapRide(x, y) {
  let b = null,
    m = 95;
  for (const r of rides) {
    const [a, c] = scr(r.o.position.clone().setY(r.o.position.y + 0.2)),
      d = Math.hypot(a - x, c - y);
    if (d < m) {
      m = d;
      b = r;
    }
  }
  if (b) {
    sound.pop(6);
    b.end(1);
  }
}
// recycled things appear along the road and stay there
const DECO = [
  [
    'A heart of flowers!',
    (b) => {
      for (let i = 0; i < 60; i++) {
        const t = (i / 60) * 6.2832,
          k = Math.sqrt((((i * 7) % 11) + 1) / 11.5),
          x = 16 * Math.sin(t) ** 3 * 0.085 * k,
          z = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.085 * k;
        b.blade([x, 0, z], [0.1, 1, 0.1], 0.3, 0.05, '#4aa53a').flower(
          [x, 0.34 + (i % 3) * 0.05, z],
          [0, 1, 0.5],
          0.16,
          i % 5 ? '#ff4d7a' : '#ffffff',
          '#ffd23d',
          6,
          0.3,
        );
      }
    },
  ],
  [
    'Pinwheels!',
    (b) => {
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 0.72,
          h = 1.2 + (i % 2) * 0.5;
        b.add(cyl(0.03, 0.03, h, 8), '#ffffff', [x, h / 2, 0]);
        for (let k = 0; k < 6; k++)
          b.add(
            ext(
              poly(
                [
                  [0, 0],
                  [0.34, 0.1],
                  [0.2, 0.26],
                ],
                0.02,
              ),
              0.02,
              0.005,
              1,
            ),
            ['#ff5f6d', '#ffc21f', '#37a7f0', '#4cd07d', '#a77be0', '#ff8ac0'][(k + i) % 6],
            [x, h, 0.06],
            [0, 0, k * 1.047],
          );
        b.add(ball(0.06, 2), '#ffc21f', [x, h, 0.1]);
      }
    },
  ],
  [
    'A leafy kitty!',
    (b) => {
      b.foliage(
        [
          [0, 0.75, 0, 0.72],
          [0, 1.72, 0.12, 0.52],
        ],
        420,
        ['#2b7a3a', '#3fa046', '#a8e055'],
        0.2,
        0,
      );
      for (const q of [1, -1])
        b.add(new THREE.ConeGeometry(0.2, 0.42, 24), '#4fb24a', [q * 0.3, 2.28, 0.1], [0, 0, -q * 0.25])
          .add(ball(0.09, 2), '#ffffff', [q * 0.18, 1.82, 0.62])
          .add(ball(0.05, 2), '#22252c', [q * 0.18, 1.82, 0.69]);
      b.add(ball(0.07, 2), '#ff7da6', [0, 1.66, 0.68]).add(
        tube(
          [
            [0, 0.4, -0.6],
            [0.2, 0.5, -1.1],
            [0.5, 1.2, -1.2],
            [0.4, 1.7, -1.0],
          ],
          0.12,
          8,
          16,
        ),
        '#4fb24a',
      );
    },
  ],
  [
    'A rainbow arch!',
    (b) => {
      ['#ff5f6d', '#ff9f43', '#ffd93d', '#4cd07d', '#37a7f0', '#a77be0'].forEach((c, i) =>
        b.add(torus(2.1 - i * 0.17, 0.09, Math.PI, 36, 8), c, [0, 0, 0]),
      );
      for (const q of [1, -1])
        b.add(ball(0.42, 3), '#ffffff', [q * 1.7, 0.2, 0])
          .add(ball(0.3, 3), '#ffffff', [q * 2.15, 0.15, 0.1])
          .add(ball(0.32, 3), '#ffffff', [q * 1.25, 0.15, 0.1]);
    },
  ],
  [
    'A giant duck!',
    (b) => {
      b.add(
        loft(
          [
            [0, 0.1, -1.0, 0.1, 0.1],
            [0, 0.55, -0.8, 0.45, 0.35],
            [0, 0.6, -0.1, 0.72, 0.58],
            [0, 0.6, 0.5, 0.6, 0.52],
            [0, 0.6, 0.85, 0.2, 0.2],
          ],
          24,
        ),
        '#ffd21f',
      )
        .add(ball(0.52, 3), '#ffd21f', [0, 1.55, 0.42])
        .add(
          loft(
            [
              [0, 1.5, 0.85, 0.2, 0.07],
              [0, 1.47, 1.1, 0.2, 0.06],
              [0, 1.46, 1.25, 0.08, 0.03],
            ],
            14,
          ),
          '#ff8a1f',
        )
        .both(ball(0.08, 2), '#22252c', [0.2, 1.7, 0.85])
        .both(
          loft(
            [
              [0.6, 0.7, 0.3, 0.06, 0.2],
              [0.78, 0.75, -0.1, 0.08, 0.28],
              [0.68, 0.85, -0.6, 0.03, 0.06],
            ],
            12,
          ),
          '#f7c20e',
        );
    },
  ],
  [
    'A slide!',
    (b) => {
      for (const x of [-0.4, 0.4])
        b.add(cyl(0.05, 0.05, 2.0, 8), '#37a7f0', [x, 1, -1.3]).add(cyl(0.05, 0.05, 2.7, 8), '#37a7f0', [x, 1.35, -0.75]);
      for (let i = 0; i < 5; i++) b.add(cyl(0.035, 0.035, 0.8, 8), '#ffc21f', [0, 0.3 + i * 0.36, -1.3], [0, 0, 1.571]);
      b.add(box(0.95, 0.1, 0.75, 0.03), '#ffc21f', [0, 2.0, -1.0]).add(
        tube(
          [
            [0, 2.0, -0.7],
            [0, 1.6, 0],
            [0, 0.7, 0.9],
            [0, 0.28, 1.5],
            [0, 0.25, 1.9],
          ],
          0.4,
          14,
          26,
        ),
        '#ff5f6d',
      );
    },
  ],
];
const DPOS = [
    [14, -21.4],
    [35, -21.4],
    [-15, -21.4],
    [-35.5, -21.4],
    [-18.8, 21.6],
    [11, 21.8],
  ],
  decoG = new THREE.Group();
scene.add(decoG);
const decoM = (i) => {
  const b = new Build();
  DECO[i][1](b);
  const g = b.mesh();
  g.position.set(DPOS[i][0], 0.03, DPOS[i][1]);
  g.rotation.y = DPOS[i][1] < 0 ? Math.PI : 0;
  g.scale.setScalar(1.15);
  return g;
};
function decorate(k) {
  if (k) decoG.visible = k !== 'farm' && k !== 'space' && k !== 'mount';
  while (decoG.children.length < Math.min(DECO.length, save.built)) decoG.add(decoM(decoG.children.length));
}
function build() {
  const i = save.built;
  if (i >= DECO.length) {
    earn(10);
    return 'A gift! +10';
  }
  save.built++;
  keep();
  decorate();
  return 'New in town: ' + DECO[i][0].toLowerCase();
}
function splash() {
  sound.splat();
  const p = local(0, 1, -3.2);
  for (let i = 0; i < 26; i++) puff(p, i % 2 ? '#7a5a34' : '#8c9a3a', { up: 6, sp: 7, size: 0.16, life: 0.8 });
}
// the wash is open at any time: the round's last stop, or just a visit with whatever dirt there is
const WFREE = { type: 'wash', free: 1, x: WASH.x + 4, z: WASH.z, R: 12.5 };
// rubbish from a lifted bin is the only thing that makes the truck dirty: splashes stay until somebody washes them off
function soil() {
  const L = T.spots,
    f = L.filter((k) => !k.t).sort((a, b) => b.p.z * 0.5 - a.p.z * 0.5 + Math.random() * 3 - 1.5),
    n = Math.min(f.length, Math.ceil(L.length * 0.27));
  if (!n) return;
  S.shine = Math.max(0, S.shine - 0.4);
  sound.splat();
  for (let i = 0; i < n; i++) {
    const k = f.splice(Math.floor(Math.random() * f.length), 1)[0];
    wait(i * 0.035).then(() => {
      k.t = 0.6 + Math.random() * 0.4;
      if (i % 3 === 0)
        puff(k.p.clone().applyMatrix4(T.body.matrixWorld), i % 2 ? '#7a5a34' : '#8c9a3a', {
          up: 3,
          sp: 3,
          size: 0.09,
          life: 0.6,
        });
    });
  }
  if (L.filter((k) => k.t).length + n > L.length * 0.6 && !S.dirtSaid) {
    S.dirtSaid = 1;
    wait(2.2).then(() => S.mode === 'drive' && S.stage === 'collect' && say('The truck is dirty! Try the car wash', 3));
  }
}
// the press: rubbish goes in, a neat cube comes back and takes four times less room
const PRESS = {};
function placePress(k) {
  const P = (PRESS[k] ||= (PRESS_AT[k === 'winter' ? 'town' : k] || []).map(([x, z, r]) => {
    const g = makePress(k === 'space');
    g.position.set(x, 0.02, z);
    g.rotation.y = r;
    scene.add(g);
    return {
      type: 'press',
      x: x + Math.sin(r) * 4.4,
      z: z + Math.cos(r) * 4.4,
      px: x,
      pz: z,
      r,
      g,
      R: 8.5,
      U: g.userData,
      at: g.position,
    };
  }));
  for (const q in PRESS) PRESS[q].forEach((p) => (p.g.visible = q === k));
  W.press = P;
  for (const p of P)
    if (!W.boxes.some((b) => b.press === p)) {
      const s = Math.abs(Math.sin(p.r)) > 0.7;
      const c = { x: p.px, z: p.pz, hx: s ? 1.45 : 1.95, hz: s ? 1.95 : 1.45, press: p };
      W.boxes.push(c);
      p.b = breakable(W.breaks, 'thing', [p.px, p.pz, p.r, 1], c, {
        also: (k) => {
          p.g.visible = k > 0;
          p.g.scale.setScalar(Math.max(0.01, k));
        },
        dress: (g) => {
          const q = p.g.clone();
          q.visible = true;
          q.position.set(0, 0, 0);
          q.rotation.set(0, 0, 0);
          q.scale.setScalar(1);
          g.add(q);
        },
      });
    }
}
const nearPress = (R0) => {
  let b = null,
    d = R0;
  for (const p of W.press || []) {
    if (p.b?.st) continue;
    const r = Math.hypot(p.px - S.x, p.pz - S.z);
    if (r < d) {
      d = r;
      b = p;
    }
  }
  return b && { t: b, d };
};
async function doPress(t) {
  S.shotId = time;
  S.mode = 'busy';
  await stopTruck();
  const U = t.U,
    W3 = (x, y, z) => t.g.localToWorld(V3(x, y, z));
  busyCam = 'man';
  S.fp = V3((t.px * 1.3 + S.x * 0.7) / 2, 0, (t.pz * 1.3 + S.z * 0.7) / 2);
  setLid(1);
  sound.hydra(0.6);
  await wait(0.55);
  const lo0 = S.lo,
    n = clamp(Math.round(5 + lo0 * 1.1), 6, 16),
    P = [];
  for (let i = 0; i < n; i++) {
    const o = anyLitter();
    P.push(
      toss(o, hopper(), W3((Math.random() - 0.5) * 0.7, 2.35, (Math.random() - 0.5) * 0.5), 0.75, 2.2, 8).then(() => {
        scene.remove(o);
        sound.thud(0.35);
        U.pile.scale.y = (i + 1) / n;
      }),
    );
    S.lo = lo0 * (1 - (i + 1) / n);
    refill();
    if (i % 3 === 0) sound.clatter();
    await wait(0.09);
  }
  await Promise.all(P);
  S.lo = 0;
  refill();
  await lever('Pull the lever to press!');
  for (let k = 0; k < 3; k++) {
    const a = [1, 0.55, 0.34][k],
      b = [0.55, 0.34, 0.24][k];
    sound.hydra(0.4);
    await tween(
      0.34,
      (u) => {
        U.set(-(2.06 - U.H * b) * u);
        U.pile.scale.y = lerp(a, b, clamp(u * 2.4 - 1.4, 0, 1));
      },
      (u) => u * u,
    );
    sound.crush(0.8 + k * 0.2);
    S.shake = 0.22;
    t.g.scale.set(1.03, 0.96, 1.03);
    tween(0.25, (u) => t.g.scale.set(lerp(1.03, 1, u), lerp(0.96, 1, u), lerp(1.03, 1, u)));
    for (let i = 0; i < 6; i++)
      flake(W3(Math.random() - 0.5, 1.2, 0.9), ['#ffcf3f', '#4aa8e0', '#ef5b4c'][i % 3], {
        up: 3,
        sp: 4,
        w: 0.08,
        h: 0.08,
        life: 0.8,
      });
    await tween(0.22, (u) => U.set(-(2.06 - U.H * b) * (1 - u)));
  }
  const c = makeCube();
  scene.add(c);
  U.pile.scale.y = 0.001;
  c.position.copy(W3(0, 0.72, 0.2));
  c.rotation.y = t.r;
  sound.boing();
  await tween(0.4, (u) => (U.door.rotation.x = -1.5 * u));
  await tween(0.45, (u) => c.position.copy(W3(0, 0.72 + Math.sin(u * 3.14) * 0.12, 0.2 + 1.35 * u)));
  sound.sparkle();
  confetti(c.position.clone().setY(1.6), 26);
  await tween(0.35, (u) => c.scale.setScalar(1 + Math.sin(u * 9.42) * 0.18 * (1 - u)));
  await toss(c, c.position.clone(), hopper(), 0.85, 2.4, 5);
  scene.remove(c);
  sound.thud(0.8);
  S.cu += lo0 * 0.22;
  S.cubes++;
  refill();
  earn(4);
  pop('A cube! +4');
  tween(0.4, (u) => (U.door.rotation.x = -1.5 * (1 - u)));
  setLid(0);
  await wait(0.35);
  S.pressed = t;
  S.fp = null;
  busyCam = null;
  S.mode = 'drive';
}
async function doWash(t) {
  S.wfree = !!t.free;
  S.mode = 'busy';
  await stopTruck();
  S.wd = T.spots.filter((s) => s.t).length;
  await drivePose(WASH.x, WASH.z, -Math.PI / 2, clamp(Math.hypot(S.x - WASH.x, S.z - WASH.z) / 7, 1.4, 3));
  busyCam = 'wash';
  S.mode = 'wash';
  $('hud').classList.add('hide');
  $('wash').classList.add('on');
  if (!t.free) t.done = true;
  foam.forEach((f) => {
    f.t = f.k = f.r = f.y = 0;
  });
  S.ws = -1;
  washStage();
}
const WS = [
  ['Cover it in foam!', 'foam'],
  ['Scrub with the sponge!', 'sponge'],
  ['Rinse with water!', 'water'],
];
function washStage() {
  S.ws++;
  S.wp = 0;
  S.wi = 0;
  if (S.ws > 2) return washDone();
  [...$('ws').children].forEach((e, i) => {
    e.classList.toggle('on', i === S.ws);
    e.classList.toggle('ok', i < S.ws);
  });
  $('bar').style.width = '0%';
  say(WS[S.ws][0], 2.6);
  sound.pop(3 + S.ws * 2);
  gunOn(S.ws);
}
async function washDone() {
  S.mode = 'busy';
  $('wash').classList.remove('on');
  gunOn(-1);
  jet.visible = false;
  T.spots.forEach((s) => (s.t = 0));
  const h0 = S.h % (2 * Math.PI),
    dh = Math.atan2(Math.sin(Math.PI / 2 - 0.25 - h0), Math.cos(Math.PI / 2 - 0.25 - h0));
  await tween(0.8, (u) => (S.h = h0 + dh * u));
  // two soft brushes run along the truck and polish it
  const [b0, b1] = W.brush,
    at = [b0, b1].map((b) => b.position.clone()),
    to = [
      [3.9, -1.9],
      [3.9, 1.9],
    ].map((q) => V3(WASH.x + q[0], 0.06, WASH.z + q[1]));
  S.spinB = 1;
  sound.brush(2.6);
  await tween(0.6, (u) => [b0, b1].forEach((b, i) => b.position.lerpVectors(at[i], to[i], u)));
  await tween(
    1.7,
    (u) => {
      [b0, b1].forEach((b, i) => {
        b.position.x = WASH.x + 3.9 - 7.8 * u;
        if (Math.random() < 0.8)
          puff(b.position.clone().setY(0.6 + Math.random() * 2.4), '#e2f7ff', { up: 2, sp: 5, size: 0.05, life: 0.5, g: 8 });
      });
      S.shine = u;
    },
    (x) => x,
  );
  const a2 = [b0, b1].map((b) => b.position.clone());
  tween(0.8, (u) =>
    [b0, b1].forEach((b, i) => b.position.lerpVectors(a2[i], V3(b.userData.home[0], 0.06, b.userData.home[1]), u)),
  ).then(() => (S.spinB = 0));
  S.shine = 1;
  sound.yay();
  sound.sparkle();
  confetti(local(0, 3.2, 0), 60);
  for (let i = 0; i < 12; i++) twinkle();
  S.dirtSaid = 0;
  if (S.wfree) {
    const b = 2 + Math.round(S.wd / 5);
    earn(b);
    pop('Shiny truck! +' + b);
    await wait(1.2);
    busyCam = null;
    $('hud').classList.remove('hide');
    S.washed = 1;
    S.mode = 'drive';
    return;
  }
  const bonus = 8 + tasks.length * 2;
  earn(bonus);
  pop('Sparkling! +' + bonus);
  await wait(1.5);
  save.level++;
  save.done = (save.done || 0) + 1;
  keep();
  await toGarage(1);
}
function twinkle() {
  const f = foam[Math.floor(Math.random() * foam.length)],
    v = f.p.clone().applyMatrix4(T.body.matrixWorld).project(cam);
  if (v.z > 1) return;
  const e = document.createElement('div');
  e.className = 'twk';
  e.style.left = ((v.x + 1) / 2) * vp.w + 'px';
  e.style.top = ((1 - v.y) / 2) * vp.h + 'px';
  e.style.animationDelay = Math.random() * 0.8 + 's';
  $('pops').append(e);
  setTimeout(() => e.remove(), 1700);
}

// ---------- garage: tabs at the side, big picture cards below; anything bought can be put on or taken off
const IC = {
  jump: '<path d="M12 40h16M13 36l14-4M13 30l14-4M13 24l14-4" stroke="#8a5cf0" stroke-width="4.500" stroke-linecap="round"/><path d="M20 2l11 13h-7v5h-8v-5H9z" fill="#4fce5d" stroke="#23882a" stroke-width="2" stroke-linejoin="round"/>',
  hero: '<path d="M6 40q0-13 14-13t14 13z" fill="#ff5f9e"/><circle cx="20" cy="17" r="11" fill="#fbcba6"/><path d="M8 16q0-13 12-13t12 13q-12-5-24 0z" fill="#ff7417"/><path d="M10 15q10-4 20 0l5 1q-1-3-6-4H11z" fill="#e25d08"/><circle cx="16" cy="19" r="1.900" fill="#22252c"/><circle cx="24" cy="19" r="1.900" fill="#22252c"/><path d="M16 23q4 3 8 0" stroke="#8e2f28" stroke-width="1.800" fill="none" stroke-linecap="round"/>',
  truck:
    '<path d="M2 11h22v18H2z" fill="#12a594"/><path d="M25 15h8l5 7v7H25z" fill="#ffb703"/><path d="M28 17h4l3 5h-7z" fill="#a9e6f5"/><circle cx="9" cy="31" r="5" fill="#23252b"/><circle cx="19" cy="31" r="5" fill="#23252b"/><circle cx="32" cy="31" r="5" fill="#23252b"/>',
  engine: '<path d="M22 3L8 23h9l-3 17 18-23H21z" fill="#ffc21f" stroke="#e07b00" stroke-width="2" stroke-linejoin="round"/>',
  arm: '<path d="M20 4v10M9 38c-6-9-4-20 11-22 15 2 17 13 11 22l-5-3c3-7 2-12-6-13-8 1-9 6-6 13z" fill="#ff6b1a" stroke="#ff6b1a" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="17" r="4" fill="#fff"/>',
  magnet:
    '<path d="M6 6h9v15a5 5 0 0 0 10 0V6h9v15a14 14 0 0 1-28 0z" fill="#e5342b"/><path d="M6 6h9v6H6zM25 6h9v6h-9z" fill="#dfe5ec"/><path d="M12 40v-3M20 42v-3M28 40v-3" stroke="#ffc21f" stroke-width="3" stroke-linecap="round"/>',
  wheels:
    '<circle cx="20" cy="21" r="17" fill="#23252b"/><circle cx="20" cy="21" r="11" fill="#ffcf3f"/><path d="M20 11v20M11 16l18 10M29 16L11 26" stroke="#7a5310" stroke-width="3"/><circle cx="20" cy="21" r="4" fill="#fff"/>',
  horn: '<path d="M4 17h9L30 7v28L13 25H4z" fill="#37a7f0" stroke="#1b6fb5" stroke-width="2" stroke-linejoin="round"/><path d="M34 15q4 6 0 12" stroke="#1b6fb5" stroke-width="3" fill="none" stroke-linecap="round"/>',
  beacon:
    '<path d="M9 31V19a11 11 0 0 1 22 0v12z" fill="#8a5cf0"/><rect x="5" y="31" width="30" height="7" rx="3" fill="#2b3040"/><path d="M20 1v4M4 9l3 3M36 9l-3 3" stroke="#ffc21f" stroke-width="3" stroke-linecap="round"/>',
  roof: '<path d="M5 33V14l8 7 7-13 7 13 8-7v19z" fill="#ffc21f" stroke="#e09a00" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="27" r="3.500" fill="#ff4d6d"/>',
  cab: '<path d="M7 36V14q0-6 6-6h11l9 14v14z" fill="#ffb703" stroke="#d98e00" stroke-width="2" stroke-linejoin="round"/><path d="M14 13h9l5 9H14z" fill="#a9e6f5"/><circle cx="14" cy="36" r="5" fill="#23252b"/><circle cx="28" cy="36" r="5" fill="#23252b"/>',
  body: '<path d="M4 34V12q0-3 3-3h26q3 0 3 3v22z" fill="#12a594" stroke="#0b6d63" stroke-width="2"/><path d="M12 15v13M20 15v13M28 15v13" stroke="#0b6d63" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="36" r="4.500" fill="#23252b"/><circle cx="28" cy="36" r="4.500" fill="#23252b"/>',
  front:
    '<path d="M30 5q-14 14 0 33h-7Q8 22 23 5z" fill="#ffc21f" stroke="#c98a00" stroke-width="2"/><path d="M34 22h-9" stroke="#37415a" stroke-width="5"/>',
  color:
    '<path d="M8 12h24v24a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="#dfe5ec"/><path d="M8 12h24v8q-3 7-6 0-3 9-6 1-3 6-6-1-3 5-6 0z" fill="#ff5f9e"/><ellipse cx="20" cy="12" rx="12" ry="4" fill="#ff8fbc"/>',
  st: '<path d="M6 6h28v20L24 38H6z" fill="#fff" stroke="#c9ced0" stroke-width="2" stroke-linejoin="round"/><path d="M34 26H24v12z" fill="#dfe5ec"/><path d="M19 11l3 6 6 .8-4.500 4.200 1.200 6L19 25l-5.700 3 1.200-6L10 17.800l6-.8z" fill="#ffc21f"/>',
};
const V1 = [[6.2, 3.7, 9.0], [0.1, 2.05, 1.9], 27],
  V2 = [[8.6, 3.6, 5.2], [0, 1.8, -0.7], 26],
  CO = [
    '#ffb703',
    '#ff6fae',
    '#ffb3d9',
    '#c79bf2',
    '#37a7f0',
    '#e5342b',
    '#8a5cf0',
    '#4cc04a',
    '#ff7a1a',
    '#fff3dc',
    '#12b5a5',
    '#2b3040',
  ],
  CB = [
    '#0c7f6b',
    '#ff6fae',
    '#ffb3d9',
    '#c79bf2',
    '#37a7f0',
    '#8a5cf0',
    '#e5342b',
    '#ffb703',
    '#4cc04a',
    '#fff3dc',
    '#ff7a1a',
    '#37415a',
  ];
const PARTS = {
  truck: {
    n: 'Vehicle',
    o: [
      ['Garbage Truck', 0],
      ['Vacuum', 150],
      ['Tractor', 200],
      ['Dinosaur', 250],
      ['Rocket', 300],
      ['UFO', 350],
      ['Unicorn', 300],
      ['Ice Cream', 250],
      ['Robot', 350],
      ['Bulldozer', 400],
      ['Tower Crane', 450],
      ['Hen', 350],
      ['Hippo', 400],
      ['Kitty', 400],
      ['Front Loader', 380],
      ['Side Loader', 380],
      ['Rear Loader', 360],
      ['Jellyfish', 450],
      ['Caterpillar', 500],
      ['Flying Saucer', 3500],
    ],
  },
  hero: {
    n: 'Who drives?',
    o: [
      ['Boy', 0],
      ['Girl', 0],
    ],
  },
  st: { n: 'Stickers' },
  color: { n: 'Color' },
  wheels: {
    n: 'Wheels',
    v: [[7.4, 1.5, 5.6], [0.8, 0.5, 1.6], 13],
    o: [
      ...((L) => [...L, ...Array(20 - L.length).fill(null), ...L.map((q) => q && ['Neon ' + q[0], q[1] * 2 + 160])])([
        ['Classic', 0],
        ['Steel', 35],
        ['Gold', 70],
        ['Rainbow', 100],
        null,
        ['Kitty', 90],
        ['Puppy', 90],
        ['Dino', 90],
        ['Donut', 110],
        ['Melon', 110],
        ['Flower', 70],
      ]),
    ],
  },
  jump: {
    n: 'Jump',
    c: ['#dfe5ec', '#ffd84a', '#ff9be0'],
    o: [
      ['None', 0],
      ['Springs', 900],
      ['Super Springs', 2500],
    ],
  },
  engine: {
    n: 'Engine',
    c: ['#dfe5ec', '#8fd14f', '#ffb52e', '#ff6b4a'],
    o: [
      ['Standard', 0],
      ['Fast', 40],
      ['Turbo', 90],
      ['Super', 160],
    ],
  },
  magnet: {
    n: 'Coin magnet',
    c: ['#dfe5ec', '#8fd3ff', '#c9a7ff'],
    o: [
      ['None', 0],
      ['Magnet', 30],
      ['Big', 70],
    ],
  },
};
// put the chosen vehicle on the road: built once, then only swapped
function wear(k, i) {
  if (k === 'hero') {
    save.up.hero = i;
    keep();
    setCar(T.car);
    showHero();
  } else if (k === 'truck') setCar(i);
  else if (k === 'wheels') wheelsOn(i);
}
// polished metal needs something to mirror: a small studio with soft white panels, a dark floor and a strip of colour
let STU = null;
const studio = () =>
  (STU ||= (() => {
    const s = new THREE.Scene(),
      C = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }),
      sky = new THREE.Mesh(
        new THREE.SphereGeometry(50, 48, 32),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          vertexShader:
            'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:
            'varying vec3 p;void main(){float h=p.y;vec3 c=mix(vec3(.62,.72,.86),vec3(.30,.42,.66),smoothstep(.0,.9,h));c=mix(c,vec3(.95,.97,1.),smoothstep(.10,.0,abs(h-.05)));c=mix(c,vec3(.10,.10,.16),smoothstep(.0,-.10,h));c=mix(c,vec3(.34,.30,.36),smoothstep(-.3,-1.,h));gl_FragColor=vec4(c,1.);}',
        }),
      );
    s.add(sky);
    for (const [a, y, w, h, k] of [
      [0.4, 26, 26, 12, 5],
      [2.3, 30, 18, 10, 4],
      [4.2, 22, 30, 9, 4.5],
      [5.4, 34, 14, 14, 5],
    ]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), C('#ffffff', k));
      m.position.set(Math.cos(a) * 32, y, Math.sin(a) * 32);
      m.lookAt(0, 0, 0);
      s.add(m);
    }
    const pm2 = new THREE.PMREMGenerator(R),
      on = RL.on,
      k0 = RL.U.rlK.value;
    RL.on = false;
    RL.U.rlK.value = 0;
    const t = pm2.fromScene(s, 0.012).texture;
    RL.on = on;
    RL.U.rlK.value = k0;
    return t;
  })());
function setCar(i) {
  cowHome();
  if (!RG[i]) {
    const P = RIGS[i](stdT.userData.rims[0]);
    P.car = i;
    dry(P.root);
    P.root.traverse((o) => {
      if (o.isMesh) o.frustumCulled = false;
    });
    RG[i] = P;
  }
  truck.remove(T.root);
  T = RG[i];
  truck.add(T.root);
  if (T.metal && !T.cabMat.envMap) {
    T.cabMat.envMap = studio();
    T.cabMat.needsUpdate = true;
  }
  const w = T.who || 'd';
  if (T.seat) {
    man.removeFromParent();
    const w2 = w + (save.up.hero ? 'g' : '');
    if (!men[w2]) {
      men[w2] = makeDriver(w === 'd' ? undefined : w, save.up.hero);
      dry(men[w2]);
    }
    man = men[w2];
    H = man.userData;
  }
  seat();
  T.cabMat.color.set(cols()[0]);
  T.bodyMat.color.set(cols()[1]);
  gateCol();
  wheelsOn(save.up.wheels);
  foam.length = 0;
  if (i) {
    T.fl ||= skin(T)
      .slice(0, 300)
      .map((q) => ({
        p: q.p,
        n: q.n,
        t: 0,
        k: 0,
        r: 0,
        y: 0,
        s: 0.75 + Math.random() * 0.7,
        o: [0, 1, 2].map(() =>
          new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)),
        ),
        d: [0, 1, 2].map((j) => V3(...[0, 1, 2].map(() => (Math.random() - 0.5) * (j ? 0.5 : 0.1)))),
        a: Math.random() * 6,
      }));
    foam.push(...T.fl);
  } else foam.push(...foam0);
  T.body.add(foamM);
  linkMud();
  S.fill = S.fill || 0;
  document.body.dataset.car = i;
  document.body.classList.toggle('jump', !!canJump());
  document.body.classList.toggle('hov', !!T.hover);
  S.alt = 0;
  S.lev2 = null;
  S.hop = 0;
  S.y = 0;
  refill();
  S.fs = S.fill;
  $('lid').style.display = T.noLid ? 'none' : '';
  S.hatch = 0;
  S.hk = 0;
  T.setHatch(0);
  if (T.trail) T.trail.a = 0;
  restick();
  leanAll();
}
const COIN =
    '<svg viewBox="0 0 40 40" class="cn" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#ffc62b" stroke="#e09a00" stroke-width="3"/><path d="M20 10l3 6.500 7 .9-5.200 4.900 1.300 7L20 25.900l-6.100 3.400 1.300-7L10 17.400l7-.9z" fill="#fff3b8"/></svg>',
  LOCK =
    '<svg viewBox="0 0 40 40" class="cn" aria-hidden="true"><path d="M12 18v-5a8 8 0 0 1 16 0v5" stroke="#5d6a68" stroke-width="5" fill="none"/><rect x="7" y="17" width="26" height="19" rx="5" fill="#5d6a68"/></svg>';
const nSt = () => Math.min(STICKERS.length, 6 + (save.done || 0) * 2);
let tab = 'truck',
  stSel = null,
  tryP = null;
const stM = [],
  stT = () => T.stT;
$('tabs').innerHTML = Object.keys(PARTS)
  .map(
    (k) => `<button data-k="${k}" aria-label="${PARTS[k].n}"><svg viewBox="0 0 40 43" aria-hidden="true">${IC[k]}</svg></button>`,
  )
  .join('');
function untry() {
  if (tryP) {
    const k = tryP.k;
    tryP = null;
    wear(k, save.up[k]);
  }
  $('buy').classList.remove('on');
}
function buyBtn() {
  const b = $('buy');
  if (!tryP) {
    b.classList.remove('on');
    return;
  }
  const [n, pr] = PARTS[tryP.k].o[tryP.i],
    ok = save.coins >= pr;
  b.className = 'on ' + (ok ? 'ok' : '');
  b.innerHTML = ok ? `Buy ${COIN}${pr}` : `You need ${COIN}${pr - save.coins}`;
}
// the chosen driver stands beside the truck while the child is choosing
await step0(0.55);
const heroes = [];
function showHero() {
  const on = tab === 'hero' && W.name === 'garage';
  for (const g of [0, 1]) {
    if (on && !heroes[g]) {
      heroes[g] = makeDriver(undefined, g);
      heroes[g].scale.setScalar(MAN * 1.12);
      heroes[g].position.set(GX + 4.35, 0.115, GZ + 2.2);
      heroes[g].rotation.y = 0.62;
      scene.add(heroes[g]);
    }
    if (heroes[g]) heroes[g].visible = on && save.up.hero === g;
  }
  if (on) S.heroT = time;
}
function heroTick() {
  if (tab !== 'hero' || W.name !== 'garage') {
    if (heroes.some((h) => h?.visible)) heroes.forEach((h) => h && (h.visible = false));
    return;
  }
  const h = heroes[save.up.hero]?.userData;
  if (!h) return;
  h.life(time);
  const u = time - S.heroT,
    a = u < 2 ? Math.min(1, u * 5, (2 - u) * 4) : 0;
  h.armL.rotation.set(-2.7 * a, 0, 0.13 + 0.25 * a + Math.sin(time * 13) * 0.3 * a);
  h.head.rotation.set(0, Math.sin(time * 0.8) * 0.15, Math.sin(time * 1.1) * 0.05);
  h.hip.position.y = 0.7 + Math.sin(time * 2.2) * 0.006;
}
const GROUPS = [
  ['Every day', [0, 1, 14, 15, 16]],
  ['Farm', [2, 9, 10]],
  ['Toys', [3, 11, 12, 13, 6, 7, 8]],
  ['Space', [4, 5, 17, 18, 19]],
];
function garage(k = tab) {
  if (k !== tab) untry();
  tab = k;
  showHero();
  $('gc').innerHTML = COIN + `<i>${save.coins}</i>`;
  buyBtn();
  [...$('tabs').children].forEach((b) => {
    b.classList.toggle('sel', b.dataset.k === k);
    b.hidden = (b.dataset.k === 'wheels' && !!(T.noRims || T.hover)) || (b.dataset.k === 'jump' && (T.car === 6 || !!T.hover));
  });
  const P = PARTS[k];
  $('gn').textContent = P.n;
  const sh = $('shop');
  sh.dataset.t = k;
  if (k === 'st')
    sh.innerHTML = STICKERS.map((q, i) =>
      i < nSt()
        ? `<button data-s="${q}" class="${stSel === q ? 'on' : ''}" aria-label="Sticker ${i + 1}"><img alt="" src="${stickerCanvas(q).toDataURL()}"></button>`
        : `<button class="lk" aria-label="Opens later">${LOCK}</button>`,
    ).join('');
  else if (k === 'color') {
    const row = (n, d, L, q) =>
      `<div class="cr"><b>${n}</b>${[...new Set([T.c0[q], ...L])]
        .slice(0, 12)
        .map(
          (c) => `<button data-${d}="${c}" style="--c:${c}" class="${c === cols()[q] ? 'sel' : ''}" aria-label="${n}"></button>`,
        )
        .join('')}</div>`;
    sh.innerHTML = row(T.car ? 'Color 1' : 'Cab', 'c', CO, 0) + row(T.car ? 'Color 2' : 'Body', 'b', CB, 1);
  } else
    sh.innerHTML = (k === 'truck' ? GROUPS.flatMap(([n, L]) => [[n], ...L.map((i) => [P.o[i], i])]) : P.o.map((q, i) => [q, i]))
      .map(([q, i]) => {
        if (i === undefined) return `<i class="gh"><span>${q}</span></i>`;
        if (!q) return '';
        const [n, pr] = q;
        const has = save.own[k].includes(i),
          on = save.up[k] === i;
        let pic;
        if (k === 'truck' || k === 'hero') pic = `<img alt="" src="./${k === 'hero' ? 'hero' : 'car'}_${i}.jpg">`;
        else if (P.v)
          pic = `<img alt="" src="${shoot(
            k + i + '_' + T.car + cols(),
            () => wear(k, i),
            () => wear(k, tryP?.k === k ? tryP.i : save.up[k]),
            P.v,
          )}">`;
        else pic = `<span class="pi" style="--c:${P.c[i]}"><svg viewBox="0 0 40 43" aria-hidden="true">${IC[k]}</svg></span>`;
        return `<button data-i="${i}" class="${on && !tryP ? 'on' : has ? 'has' : save.coins >= pr ? 'ok' : ''}${tryP?.k === k && tryP.i === i ? ' try' : ''}">${pic}<span>${n}</span><b>${on ? '✓' : has ? 'Mine' : COIN + pr}</b></button>`;
      })
      .join('');
}
$('tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  sound.pop(2);
  stSel = null;
  $('say').classList.remove('on');
  garage(b.dataset.k);
  $('shop').scrollLeft = 0;
  if (tab === 'st') say(TOUCH ? 'Drag a sticker onto the truck!' : 'Drag a sticker with the mouse!', 2.6);
  const h = { truck: -0.3, wheels: -0.35, st: -0.6 }[tab] ?? 0.1;
  edit(null);
  const a = S.h,
    d = Math.atan2(Math.sin(h - a), Math.cos(h - a));
  tween(0.5, (u) => {
    if (S.mode === 'garage') S.h = a + d * u;
  });
});
const spray = (c) => {
  sound.noise(0.5, 3000, 0.08);
  sound.pop(2);
  for (let i = 0; i < 26; i++)
    puff(local((Math.random() - 0.5) * 2.6, 1.3 + Math.random() * 1.6, Math.random() * 5 - 2), c, {
      up: 2,
      sp: 3,
      size: 0.09,
      g: 2,
    });
};
$('shop').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || S.mode !== 'garage') return;
  const d = b.dataset;
  if (d.c || d.b) {
    const m = d.c ? T.cabMat : T.bodyMat;
    cols()[d.c ? 0 : 1] = d.c || d.b;
    keep();
    const a = m.color.clone(),
      q = new THREE.Color(d.c || d.b);
    tween(0.5, (u) => m.color.lerpColors(a, q, u));
    if (d.b) wait(0.5).then(gateCol);
    else 0;
    spray(d.c || d.b);
    garage();
    return;
  }
  if (tab === 'st') {
    if (b.classList.contains('lk')) {
      sound.no();
      say('Finish a trip for new stickers!', 2);
    }
    return;
  }
  const k = tab,
    i = +d.i,
    own2 = save.own[k].includes(i);
  wear(k, i);
  if (own2) {
    tryP = null;
    save.up[k] = i;
    keep();
    document.body.classList.toggle('jump', !!canJump());
    sound.clack();
  } else {
    tryP = { k, i };
    sound.pop(4);
  }
  if (k === 'truck') {
    const n = (S.hornN = (S.hornN || 0) + 1);
    sound.horn(0);
    wait(0.35).then(() => {
      if (n !== S.hornN) return;
      sound.horn(1, i);
      wait(0.55).then(() => {
        if (n === S.hornN) sound.horn(0);
      });
    });
  }
  const x = $('shop').scrollLeft;
  garage();
  $('shop').scrollLeft = x;
});
$('buy').onclick = () => {
  if (!tryP || S.mode !== 'garage') return;
  const { k, i } = tryP,
    pr = PARTS[k].o[i][1];
  if (save.coins < pr) {
    sound.no();
    const b = $('buy');
    b.classList.remove('no');
    void b.offsetWidth;
    b.classList.add('no');
    return;
  }
  save.coins -= pr;
  save.own[k].push(i);
  save.up[k] = i;
  document.body.classList.toggle('jump', !!canJump());
  tryP = null;
  keep();
  sound.buy();
  confetti(local(0, 3, 0.8), 50);
  const h = S.h;
  tween(1.2, (u) => {
    if (S.mode === 'garage') S.h = h + Math.PI * 2 * u;
  }).then(() => {
    if (S.mode === 'garage') S.h = h;
  });
  const x = $('shop').scrollLeft;
  garage();
  $('shop').scrollLeft = x;
  $('coins').querySelector('b').textContent = save.coins;
};
// the strip of cards can be pulled with a mouse just like with a finger
{
  const sh = $('shop');
  let d = null,
    moved = -1e9,
    raf = 0;
  sh.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || d) return;
    cancelAnimationFrame(raf);
    d = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      s: sh.scrollLeft,
      m: 0,
      v: 0,
      t: performance.now(),
      l: e.clientX,
      st: tab === 'st' && !!e.target.closest('button:not(.lk)'),
    };
  });
  addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    if (!d.m) {
      if (d.st && dy < -12 && Math.abs(dy) > Math.abs(dx) * 0.8) {
        d = null;
        return;
      }
      if (Math.abs(dx) > 7) {
        d.m = 1;
        sh.classList.add('pull');
        if (d.st) shopPull = 1;
      }
    }
    if (d.m) {
      sh.scrollLeft = d.s - dx;
      const n = performance.now();
      d.v = lerp(d.v, ((d.l - e.clientX) / Math.max(1, n - d.t)) * 16, 0.5);
      d.l = e.clientX;
      d.t = n;
    }
  });
  const up = (e) => {
    if (!d || e.pointerId !== d.id) return;
    const q = d;
    d = null;
    if (!q.m) return;
    shopPull = 0;
    moved = performance.now();
    let v = performance.now() - q.t > 90 ? 0 : q.v;
    const go = () => {
      if (d || Math.abs(v) < 0.4) return;
      sh.scrollLeft += v;
      v *= 0.95;
      raf = requestAnimationFrame(go);
    };
    go();
    setTimeout(() => sh.classList.remove('pull'), 0);
  };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  sh.addEventListener(
    'click',
    (e) => {
      if (performance.now() - moved < 380) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
  sh.addEventListener('dragstart', (e) => e.preventDefault());
  sh.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        sh.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    },
    { passive: false },
  );
}
$('plus').onclick = () => {
  save.coins += 500;
  keep();
  sound.coin(8);
  garage();
  $('coins').querySelector('b').textContent = save.coins;
};
// stickers: drag one from the tray onto the truck; tap a stuck one to peel it off
const restick = () => {
  stM.splice(0).forEach((m) => {
    m.parent?.remove(m);
    m.geometry.dispose();
  });
  stk().forEach((q) => stM.push(stuck(stick(T, stT(), q), q)));
};
// on the tractor a sticker behind the hook belongs to the trailer
function stuck(m, q) {
  if (m && T.trail && q.p[2] < T.trail.z) {
    T.trail.g.updateWorldMatrix(true, false);
    T.trail.g.attach(m);
  }
  return m;
}
const sray = new THREE.Raycaster();
function truckHit(x, y, list) {
  sray.setFromCamera(new THREE.Vector2((x / vp.w) * 2 - 1, 1 - (y / vp.h) * 2), cam);
  flatRay(sray);
  return sray.intersectObjects(list, true).find((h) => h.object.visible);
}
function dropSticker(k, x, y) {
  const h = truckHit(x, y, stT());
  if (!h) {
    sound.no();
    return;
  }
  if (stk().length >= 30) {
    say('That’s a lot of stickers! Tap one to remove it', 2.4);
    return;
  }
  const inv = T.body.matrixWorld.clone().invert(),
    p = h.point.clone().applyMatrix4(inv),
    n = h.face.normal.clone().transformDirection(h.object.matrixWorld).transformDirection(inv);
  if (Math.abs(n.x) > 0.75) n.set(Math.sign(n.x), 0, 0);
  const s = { k, p: p.toArray().map((q) => +q.toFixed(3)), n: n.toArray().map((q) => +q.toFixed(3)), r: 0, w: 0.82 },
    m = stick(T, stT(), { ...s, test: 1 });
  if (!m) {
    sound.no();
    say('It won’t stick here, try nearby', 1.8);
    return;
  }
  stuck(m, s);
  m.userData.s = s;
  stk().push(s);
  keep();
  stM.push(m);
  sound.slap();
  edit(stM.length - 1);
  for (let i = 0; i < 10; i++)
    puff(h.point, ['#ffe066', '#ffffff', '#ff8ac0'][i % 3], { up: 2.5, sp: 3, size: 0.06, life: 0.5, g: 5 });
}
let shopPull = 0;
{
  let id = null,
    k = null;
  const g = $('drag'),
    mv = (e) => (g.style.transform = `translate(${e.clientX}px,${e.clientY}px)`);
  let sx = 0,
    sy = 0,
    on = false;
  $('shop').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-s]');
    if (!b) return;
    id = e.pointerId;
    k = b.dataset.s;
    sx = e.clientX;
    sy = e.clientY;
    on = false;
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    if (shopPull) {
      if (!on) id = null;
      return;
    }
    if (!on && (sy - e.clientY > 14 || (Math.hypot(e.clientX - sx, e.clientY - sy) > 60 && sy - e.clientY > 6))) {
      on = true;
      g.innerHTML = `<img alt="" src="${stickerCanvas(k).toDataURL()}">`;
      g.classList.add('on');
      sound.pop(5);
    }
    if (on) mv(e);
  });
  const up = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    g.classList.remove('on');
    if (on) dropSticker(k, e.clientX, e.clientY);
    else if (e.type === 'pointerup') {
      stSel = stSel === k ? null : k;
      garage();
      if (stSel) say('Now tap the truck!', 2);
    }
  };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
}
// a stuck sticker can be picked up again: frame with bin, turn and size
let edI = null;
function edit(i) {
  edI = i == null || !stk()[i] ? null : i;
  $('sed').classList.toggle('on', edI != null);
  placeEd();
}
function placeEd() {
  if (edI == null || S.mode !== 'garage') {
    $('sed').classList.remove('on');
    return;
  }
  const q = stk()[edI],
    c = V3(...q.p).applyMatrix4(T.body.matrixWorld),
    n = V3(...q.n).transformDirection(T.body.matrixWorld),
    vis = n.dot(cam.position.clone().sub(c).normalize()) > 0.12,
    [x, y] = scr(c),
    [x2, y2] = scr(c.clone().add(V3(0, q.w * 0.62, 0).applyQuaternion(cam.quaternion))),
    r = Math.max(56, Math.hypot(x2 - x, y2 - y));
  const e = $('sed');
  e.classList.toggle('on', vis);
  e.style.setProperty('--s', r * 2 + 'px');
  e.style.transform = `translate(${x}px,${y}px)`;
}
function redo(i, ch, test) {
  const q = { ...stk()[i], ...ch },
    m = stick(T, stT(), test ? { ...q, test: 1 } : q);
  if (!m) return false;
  stuck(m, q);
  const o = stM[i];
  o.parent.remove(o);
  o.geometry.dispose();
  stM[i] = m;
  m.userData.s = q;
  stk()[i] = q;
  return true;
}
$('sdel').onclick = () => {
  if (edI == null) return;
  const m = stM[edI],
    c = V3(...stk()[edI].p).applyMatrix4(T.body.matrixWorld);
  stM.splice(edI, 1);
  stk().splice(edI, 1);
  m.parent.remove(m);
  keep();
  sound.peel();
  for (let q = 0; q < 8; q++) flake(c, '#ffffff', { up: 2, sp: 2, life: 1 });
  edit(null);
};
$('sok').onclick = () => {
  sound.pop(5);
  edit(null);
};
$('sbig').onclick = () => {
  if (edI != null) {
    redo(edI, { w: Math.min(1.5, stk()[edI].w * 1.18) });
    keep();
    sound.pop(6);
  }
};
$('ssml').onclick = () => {
  if (edI != null) {
    redo(edI, { w: Math.max(0.36, stk()[edI].w / 1.18) });
    keep();
    sound.pop(2);
  }
};
$('srot').onclick = () => {
  if (edI != null) {
    redo(edI, { r: stk()[edI].r - Math.PI / 8 });
    keep();
    sound.pop(4);
  }
};
function grabSticker(x, y) {
  if (tab !== 'st' || S.mode !== 'garage' || stSel) return -1;
  const h = truckHit(x, y, [...stM, ...stT()]);
  return h ? stM.indexOf(h.object) : -1;
}
let mvT = 0;
function moveSticker(i, x, y) {
  if (performance.now() - mvT < 45) return;
  mvT = performance.now();
  const h = truckHit(x, y, stT());
  if (!h) return;
  const inv = T.body.matrixWorld.clone().invert(),
    p = h.point.clone().applyMatrix4(inv),
    n = h.face.normal.clone().transformDirection(h.object.matrixWorld).transformDirection(inv);
  if (Math.abs(n.x) > 0.75) n.set(Math.sign(n.x), 0, 0);
  redo(i, { p: p.toArray().map((q) => +q.toFixed(3)), n: n.toArray().map((q) => +q.toFixed(3)) }, 1);
}
function tapGarage(x, y) {
  if (tab !== 'st' || S.mode !== 'garage') return;
  if (stSel) {
    const k = stSel;
    stSel = null;
    dropSticker(k, x, y);
    garage();
    return;
  }
  const i = grabSticker(x, y);
  if (i >= 0) {
    sound.pop(3);
    edit(i);
  } else edit(null);
}
// ---------- going from place to place through a closing circle
const bump = makeBump({
  S,
  W,
  sound,
  flake,
  place: () => place,
  alt,
  active: () => T.hover && S.mode === 'drive' && W.name !== 'garage',
});
// the bar runs by itself while the place is being built; a quick change never shows it
const LT = (() => {
    try {
      return JSON.parse(localStorage.getItem('buhta-lt') || '{}');
    } catch {
      return {};
    }
  })(),
  ld = $('ld'),
  twoFrames = () =>
    window.__test
      ? Promise.resolve()
      : new Promise((r) => {
          const q = setTimeout(r, 120);
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              clearTimeout(q);
              r();
            }),
          );
        });
const step1 = async (p) => {
  ld.style.setProperty('--p', p.toFixed(3));
  ld.firstChild.textContent = 'Loading ' + Math.round(p * 100) + '%';
  await twoFrames();
};
async function withBar(key, est, f) {
  const n = key !== 'any';
  ld.className = '';
  ld.firstChild.textContent = n ? 'Loading 0%' : 'Loading';
  ld.style.setProperty('--p', 0);
  void ld.offsetWidth;
  ld.className = n ? 'on' : 'on late';
  await twoFrames();
  try {
    await f();
    draw();
  } finally {
    if (n) await step1(1);
    setTimeout(() => (ld.className = ''), 160);
  }
}
async function iris(f, key = 'any') {
  const e = $('iris');
  e.classList.add('on');
  sound.whoosh();
  await tween(0.5, (u) => e.style.setProperty('--r', (1 - u) * 75 + 'vmax'));
  await withBar(key, key === 'any' ? 0.6 : 3, f);
  await wait(0.12);
  sound.whoosh();
  await tween(0.55, (u) => e.style.setProperty('--r', u * 75 + 'vmax'));
  e.classList.remove('on');
}
const snap = () => {
  S.px = S.x;
  S.pz = S.z;
  camera(1e-4);
  cp.copy(P1);
  ct.copy(P2);
  camera(1e-4);
};
async function toGarage(win) {
  brk.reset();
  S.mode = 'busy';
  if (MG.on) leaveMini(1);
  await iris(async () => {
    for (const q of Object.values(PL)) {
      q.root.visible = false;
      if (q.extra) q.extra.visible = false;
    }
    decoG.visible = false;
    for (const q in MG) if (MG[q].k) MG[q].g.visible = false;
    garageG.visible = true;
    season(0, 0);
    scene.environmentIntensity = 0.7;
    hemi.intensity = 1.0;
    cone.visible = false;
    Object.assign(S, { x: GX, z: GZ, h: win ? -0.6 : 0.1, v: 0, y: 0, vy: 0, tilt: 0, boost: 0 });
    busyCam = 'garage';
    ADV.leave();
    W.upd = [];
    W.circles = [];
    W.boxes = [];
    W.name = 'garage';
    dropAll();
    S.fs = 0;
    spilled.splice(0).forEach((e) => {
      phys.remove(e);
      scene.remove(e.m);
    });
    S.got ||= 0;
    $('hud').classList.add('hide');
    $('say').classList.remove('on');
    $('win').classList.toggle('on', !!win);
    if (win) {
      const n = nSt(),
        nw = n > 6 + (save.done - 1) * 2 ? STICKERS.slice(n - 2, n) : [];
      $('win').innerHTML =
        `<div><h2>Trip complete!</h2><p>${COIN} +${S.got || 0}</p>${nw.length ? `<p class="nw">${nw.map((q) => `<img alt="" src="${stickerCanvas(q).toDataURL()}">`).join('')}</p><small>New stickers!</small>` : ''}</div>`;
    }
    garage(win ? 'st' : tab);
    snap();
  });
  if (T.arm) setArm(T, POSE.stow);
  S.mode = 'garage';
  $('paint').classList.add('on');
  if (win) {
    sound.yay();
    confetti(V3(GX, 4, GZ + 1), 80);
    setTimeout(() => $('win').classList.remove('on'), 3600);
  }
}
$('win').onclick = () => $('win').classList.remove('on');
const MAPS = [
  ['town', 'Seaside Town'],
  ['farm', 'Farm', 'town'],
  ['winter', 'Winter Town', 'farm'],
  ['mount', 'Mountain Pass'],
  ['space', 'Dinosaur Planet'],
];
function openMap() {
  if (S.mode !== 'garage') return;
  untry();
  edit(null);
  garage();
  sound.pop(4);
  $('map').innerHTML =
    '<h2>Where to?</h2><div>' +
    MAPS.map(([k, n]) => {
      const lk = false;
      return `<button data-k="${k}" class="${lk ? 'lk' : ''}"><img alt="" src="./map_${k}.jpg"><b>${n}</b><em>${[0, 1, 2, 3].map((q) => `<i class="${q < ADV.made(k) ? 'ok' : ''}"></i>`).join('')}</em></button>`;
    }).join('') +
    '</div><button id="mx" aria-label="Back">✕</button>';
  $('map').classList.add('on');
  S.mode = 'map';
}
$('ok').addEventListener('click', openMap);
$('map').addEventListener('click', (e) => {
  if (e.target.id === 'mx') {
    $('map').classList.remove('on');
    S.mode = 'garage';
    sound.pop();
    return;
  }
  const b = e.target.closest('button');
  if (!b || S.mode !== 'map') return;
  if (b.classList.contains('lk')) {
    sound.no();
    b.classList.remove('no');
    void b.offsetWidth;
    b.classList.add('no');
    return;
  }
  save.place = b.dataset.k;
  keep();
  $('map').classList.remove('on');
  $('paint').classList.remove('on');
  toPlace(b.dataset.k);
});
// a place is built piece by piece, so that the number on the bar keeps moving
async function placeSlowly(k, a = 0, z = 1) {
  if (DEP.d) DEP.d.force = 0;
  const at = (u) => step1(a + (z - a) * u);
  await at(0.04);
  slow = 1;
  try {
    setPlace(k);
  } finally {
    slow = 0;
  }
  await at(0.3);
  await lightenSlowly(scene, !!place.H, (u) => at(0.3 + 0.25 * u));
  lightUpdateTruck();
  donePlace(k);
  scene.updateMatrixWorld(true);
  await farSlowly(scene, [truck, man, garageG, ...fauna()], (u) => at(0.55 + 0.07 * u));
  await at(0.62);
  if (!window.__test || window.__warm) await warmUp((u) => at(0.62 + 0.38 * u));
}
const lightUpdateTruck = () => lightenAll(truck);
async function warmUp(tick) {
  if (DEP.d) {
    DEP.d.force = 6;
    for (let i = 0; i < 14; i++) {
      draw();
      await tick(0.01 * i);
    }
  }
  const X = [],
    seen = new Set();
  for (const [q, , ,] of place.smash || []) {
    if (seen.has(q)) continue;
    seen.add(q);
    for (let v = 0; v < 3; v++)
      try {
        for (const p of KIND[q](v))
          if (p[0]?.isObject3D) {
            const c = p[0].parent ? p[0].clone() : p[0];
            X.push(c);
          }
      } catch {}
  }
  {
    const q = { s: { x: 0, z: 0 } };
    fountain(q, 1, 0.01);
    q.G.removeFromParent();
    warmUp.f ||= q;
    X.push(warmUp.f.G);
  }
  X.push(plankM.clone());
  for (const b of W.breaks || []) {
    const id = b.k + (b.l.refs || []).map((r) => r[0].geometry.id);
    if (seen.has(id)) continue;
    seen.add(id);
    for (const [m] of b.l.refs || []) {
      const q = new THREE.Mesh(m.geometry, m.material);
      q.castShadow = q.receiveShadow = true;
      X.push(q);
    }
  }
  for (const f of LIT())
    try {
      X.push(f());
    } catch {}
  X.forEach((o) => {
    lightenAll(o);
    o.position.set(0, 0, 0);
  });
  still.update(S.x, S.z);
  const back1 = DEP.d ? DEP.d.sample() : 0;
  petB ||= herds();
  for (const b of petB)
    if (b.live() && !b.tex) {
      b.build();
      b.wait = 1.5;
    }
  if (T.hover) roofs();
  const p = pm.visible,
    f = flk.visible;
  pm.visible = flk.visible = true;
  R.setPixelRatio(0.12);
  size();
  try {
    await warm({ scene, draw, extra: X, tick });
  } finally {
    R.setPixelRatio(PR);
    size();
    back1 && back1();
  }
  pm.visible = p;
  flk.visible = f;
}
async function toPlace(k, f) {
  S.mode = 'busy';
  await iris(async () => {
    f?.();
    await placeSlowly(k);
    Object.assign(S, { x: -5, z: 28, h: -Math.PI / 2, v: 0, y: 0, vy: 0, wr: 0, st: 0, got: 0, shine: Math.max(S.shine, 0.6) });
    busyCam = null;
    newLevel();
    $('hud').classList.remove('hide');
    S.mode = 'drive';
    snap();
    S.mode = 'busy';
  }, 'map-' + k);
  S.mode = 'drive';
  say(
    {
      town: 'Off to the seaside!',
      farm: 'Off to the farm!',
      winter: 'Off to see the snowmen!',
      mount: 'Off to the mountains!',
      space: 'Off to the dinosaurs!',
    }[k],
    2.6,
  );
}
const act = () => {
  if (S.mode !== 'drive' || !near) return;
  const t = near;
  near = null;
  S.binning = t.type === 'bin';
  S.binG = t.type === 'bin' ? t.g : null;
  if (t.type === 'clean') {
    $('act').classList.remove('on');
    doClean(t);
    return;
  }
  if (t.type === 'cow') {
    $('act').classList.remove('on');
    takeCow(t).catch((e) => {
      console.error(e);
      S.mode = 'drive';
      busyCam = null;
      S.lev2 = null;
      S.fp = null;
      T.ray.visible = false;
    });
    return;
  }
  if (t.type === 'press' || (t.free && t.type === 'dump')) {
    $('act').classList.remove('on');
    (t.type === 'press' ? doPress(t) : doDump(t)).catch((e) => {
      console.error(e);
      S.mode = 'drive';
      busyCam = null;
      S.fp = null;
      S.dumping = 0;
    });
    return;
  }
  if (t.type === 'mini') {
    $('act').classList.remove('on');
    enterMini(t.g);
    return;
  }
  $('act').classList.remove('on');
  const job = {
    big: doBig,
    bin: [
      doBin,
      vacBin,
      tracBin,
      dinoBin,
      doBin,
      ufoBin,
      uniBin,
      iceBin,
      robBin,
      dozBin,
      gripBin,
      gripBin,
      gripBin,
      gripBin,
      gripBin,
      gripBin,
      gripBin,
      gripBin,
      gripBin,
      beamBin,
    ][T.car],
    litter: [
      doLitter,
      vacLit,
      doLitter,
      dinoLit,
      doLitter,
      ufoLit,
      uniLit,
      iceLit,
      robLit,
      dozLit,
      doLitter,
      tipLit,
      tipLit,
      tipLit,
      doLitter,
      doLitter,
      doLitter,
      tipLit,
      tipLit,
      beamLit,
    ][T.car],
    dump: doDump,
    wash: doWash,
    press: doPress,
  }[t.type];
  (async () => {
    if (t.type === 'bin' && ++S.bins % 3 === 2) {
      S.mode = 'busy';
      await stopTruck();
      await ADV.raccoon(t);
    }
    await job(t);
  })().catch((e) => {
    console.error(e);
    S.mode = 'drive';
    busyCam = null;
    S.fp = null;
    S.lev2 = null;
    if (T.hover) T.ray.visible = false;
  });
};

// ---------- input
const K = {};
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  K[e.code] = 1;
  if (['Space', 'Enter', 'KeyE'].includes(e.code)) {
    e.preventDefault();
    S.mode === 'title'
      ? play()
      : S.mode === 'game'
        ? MG.on?.down?.(vp.w / 2, vp.h / 2)
        : S.mode === 'garage'
          ? $('ok').click()
          : S.mode === 'lever'
            ? S.lev()
            : S.mode === 'shoot'
              ? (S.pick = [vp.w / 2, vp.h / 2])
              : act();
  }
  if (e.code === 'KeyH') horn(1);
  if (e.code === 'KeyJ') {
    S.jp = 1;
    jump();
  }
  if (e.code === 'KeyC') $('cam').click();
  if (e.code === 'KeyB') $('bea').click();
  if (e.code === 'KeyL') $('fara').click();
  if (e.code === 'KeyR') $('lid').click();
  if (e.code === 'KeyT') $('tail').click();
  if (e.code.startsWith('Shift')) nitro(1);
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', (e) => {
  K[e.code] = 0;
  if (e.code === 'KeyJ') S.jp = 0;
  if (e.code === 'KeyH') horn(0);
  if (e.code.startsWith('Shift')) nitro(0);
});
addEventListener('blur', () => {
  for (const k in K) K[k] = 0;
  horn(0);
  S.pg = S.pb = S.jp = S.fu = S.fd = 0;
  nitro(0);
});
const horn = (d) => {
  sound.horn(d, T.car);
  $('horn').classList.toggle('dn', !!d);
  if (d) S.toot = time;
};
const GK = () => Math.sqrt((W.grav || 1) * ((W.grav || 1) < 1 ? 1.25 : 1));
const canJump = () => !T.hover && (T.car === 6 || save.up.jump);
function jump() {
  if (S.mode !== 'drive' || !canJump() || S.y > (S.gy || 0) + 0.05 || S.fl) return;
  S.y = (S.gy || 0) + 0.06;
  {
    const l = save.up.jump || 0;
    S.vy =
      (Math.max(T.car === 6 ? 6.6 : 0, [0, 6.0, 7.3][l]) + (T.car === 6 && l === 2 ? 0.5 : 0)) * GK() + Math.max(0, S.gv || 0);
  }
  S.fl = 0.001;
  S.jb = 1;
  SP.yv = 0.9;
  SP.pv -= 0.5;
  sound.spring();
  const e = $('jmp');
  e.classList.add('dn');
  setTimeout(() => e.classList.remove('dn'), 160);
  if (T.car === 6)
    for (let i = 0; i < 16; i++)
      flake(
        local((Math.random() - 0.5) * 2, 0.4, (Math.random() - 0.5) * 5),
        ['#ff5f8f', '#ffd84a', '#6fd98a', '#55b8f5', '#a884f0'][i % 5],
        { up: 3, sp: 4, w: 0.12, h: 0.12, life: 0.9 },
      );
}
const press = (id, a, b) => {
  const e = $(id);
  e.addEventListener('pointerdown', (q) => {
    q.preventDefault();
    q.stopPropagation();
    try {
      e.setPointerCapture(q.pointerId);
    } catch {}
    e.classList.add('dn');
    a();
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
    e.addEventListener(n, () => {
      e.classList.remove('dn');
      b();
    });
};
press(
  'gas',
  () => (S.pg = 1),
  () => (S.pg = 0),
);
press(
  'brk',
  () => (S.pb = 1),
  () => (S.pb = 0),
);
press(
  'horn',
  () => horn(1),
  () => horn(0),
);
press('act', act, () => {});
press(
  'jmp',
  () => {
    S.jp = 1;
    jump();
  },
  () => (S.jp = 0),
);
press(
  'flu',
  () => (S.fu = 1),
  () => (S.fu = 0),
);
press(
  'fld',
  () => (S.fd = 1),
  () => (S.fd = 0),
);
$('cam').onclick = () => {
  S.camMode = (S.camMode + 1) % 3;
  S.orbit = 0;
  sound.pop();
};
$('bea').onclick = () => {
  S.beacon = !S.beacon;
  $('bea').classList.toggle('sel', S.beacon);
  sound.pop(2);
};
$('fara').onclick = () => {
  S.lights = !S.lights;
  $('fara').classList.toggle('sel', S.lights);
  sound.pop(1);
};
$('fara').classList.add('sel');
$('lid').onclick = () => S.mode === 'drive' && setLid(S.hatch ? 0 : 1);
$('tail').onclick = () => S.mode === 'drive' && setGate(S.gate ? 0 : 1);
$('aid').onclick = () => {
  save.aid = !save.aid;
  keep();
  $('aid').classList.toggle('sel', save.aid);
  sound.pop();
  say(save.aid ? 'Steering help on' : 'You steer yourself', 1.8);
};
$('aid').classList.toggle('sel', !!save.aid);
$('nav').onclick = () => {
  save.nav = save.nav === false;
  keep();
  $('nav').classList.toggle('sel', save.nav);
  sound.pop();
  say(save.nav ? 'Guide arrow on' : 'Guide arrow off', 1.6);
};
$('nav').classList.toggle('sel', save.nav !== false);
// nitro: coins fill it, then its own pedal jumps up. Running dry with the pedal held just keeps the gas on; a fresh charge needs a fresh press.
function nitro(d) {
  S.np = d;
  if (d && S.armed && S.mode === 'drive') {
    S.nOn = true;
    sound.turbo();
  }
  if (!d) S.nOn = false;
}
press(
  'nitro',
  () => nitro(1),
  () => nitro(0),
);
function tickNitro(dt) {
  if (S.mode !== 'drive') {
    S.nOn = false;
    S.boost = 0;
    return;
  }
  if (T.car === 4 || T.hover) S.nitro = 1;
  else if (S.nOn) S.nitro = Math.max(0, S.nitro - dt / 7);
  else S.nitro = Math.min(1, S.nitro + dt / 8);
  if (S.nitro <= 0) {
    S.nOn = false;
    S.armed = false;
  } else if (S.nitro > 0.3) S.armed = true;
  S.boost = S.nOn ? 1 : 0;
  const e = $('nitro');
  e.classList.add('on');
  e.classList.toggle('low', !S.armed && !S.nOn);
  S.keepN = S.np && (S.keepN || S.nOn);
  e.classList.toggle('fire', !!S.nOn);
  e.style.setProperty('--k', S.nitro);
  $('nb').style.setProperty('--k', S.nitro);
}
$('home').onclick = () => {
  if (S.mode !== 'drive') return;
  sound.pop();
  $('ask').classList.add('on');
  S.mode = 'ask';
};
$('ano').onclick = () => {
  $('ask').classList.remove('on');
  S.mode = 'drive';
  sound.pop();
};
$('ayes').onclick = () => {
  $('ask').classList.remove('on');
  S.v = 0;
  toGarage(0);
};
press(
  'lev',
  () => S.mode === 'lever' && S.lev(),
  () => {},
);
$('snd').onclick = () => $('snd').classList.toggle('off', !sound.toggle());
{
  const w = $('wheel');
  let id = null,
    a0 = 0,
    r0 = 0;
  const an = (e) => {
    const b = rect(w);
    return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2);
  };
  w.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#horn')) return;
    e.preventDefault();
    id = e.pointerId;
    w.setPointerCapture(id);
    a0 = an(e);
    r0 = S.wr || 0;
    S.wheel = true;
  });
  w.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const a = an(e),
      d = Math.atan2(Math.sin(a - a0), Math.cos(a - a0));
    a0 = a;
    r0 = clamp(r0 + d, -1.9, 1.9);
    S.wr = r0;
  });
  const up = (e) => {
    if (e.pointerId === id) {
      id = null;
      S.wheel = false;
    }
  };
  w.addEventListener('pointerup', up);
  w.addEventListener('pointercancel', up);
}
const ptr = { on: false, x: 0, y: 0 };
{
  const c = $('c');
  let id = null,
    lx = 0,
    ly = 0,
    dx0 = 0,
    dy0 = 0,
    stI = -1;
  c.addEventListener('pointerdown', (e) => {
    if (S.mode === 'dump') tapRide(e.clientX, e.clientY);
    if (S.mode === 'shoot') S.pick = [e.clientX, e.clientY];
    if (S.mode === 'game') {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      MG.on?.down?.(e.clientX, e.clientY);
    }
    if (S.mode === 'drive' || S.mode === 'busy')
      tapPet(e.clientX, e.clientY) ||
        tapDuck(e.clientX, e.clientY, cam, quack) ||
        tapHerd(e.clientX, e.clientY, cam, time, farmVoice) ||
        tapGull(e.clientX, e.clientY);
    id = e.pointerId;
    dx0 = e.clientX;
    dy0 = e.clientY;
    lx = e.clientX;
    ly = e.clientY;
    stI = edI != null ? ((q) => (q === edI ? q : -1))(grabSticker(e.clientX, e.clientY)) : -1;
    if (S.mode === 'arm') {
      const A = S.arm,
        near3 = (p) => p && Math.hypot(p[0] - e.clientX, p[1] - e.clientY) < Math.max(92, Math.min(vp.w, vp.h) * 0.24);
      if (!near3(A.at) && !near3(A.at2)) {
        ptr.x = e.clientX;
        ptr.y = e.clientY;
        return;
      }
    }
    ptr.held = S.mode === 'arm';
    ptr.on = true;
    ptr.x = e.clientX;
    ptr.y = e.clientY;
  });
  addEventListener('pointermove', (e) => {
    ptr.x = e.pointerId === id || S.mode === 'wash' ? e.clientX : ptr.x;
    ptr.y = e.pointerId === id || S.mode === 'wash' ? e.clientY : ptr.y;
    if (e.pointerId === id && S.mode === 'garage' && stI >= 0) {
      if (Math.hypot(e.clientX - dx0, e.clientY - dy0) > 5) moveSticker(stI, e.clientX, e.clientY);
      lx = e.clientX;
    } else if (e.pointerId === id && S.mode === 'garage') {
      S.h += (e.clientX - lx) * 0.009;
      lx = e.clientX;
      S.idle = 0;
    } else if (
      e.pointerId === id &&
      S.mode !== 'wash' &&
      S.mode !== 'game' &&
      !(ptr.held && ptr.on) &&
      !(S.mode === 'drive' && save.ctl?.s === 'finger')
    ) {
      S.orbit -= (e.clientX - lx) * 0.007;
      S.oy = clamp((S.oy || 0) + (e.clientY - ly) * 0.02, -2.2, S.mode === 'photo' ? 6 : 5);
      S.ut = time;
      lx = e.clientX;
      ly = e.clientY;
      S.idle = 0;
    }
  });
  const u = (e) => {
    if (e.pointerId === id) {
      if (e.type === 'pointerup' && Math.hypot(e.clientX - dx0, e.clientY - dy0) < 9) tapGarage(e.clientX, e.clientY);
      if (stI >= 0) keep();
      stI = -1;
      if (S.mode === 'game') MG.on?.up?.();
      id = null;
      ptr.on = false;
    }
  };
  addEventListener('pointerup', u);
  addEventListener('pointercancel', u);
}
document.addEventListener('visibilitychange', () => sound.hush(document.hidden));
addEventListener('contextmenu', (e) => e.preventDefault());
{
  // the page never zooms: neither two fingers nor two quick taps
  const free = (e) => e.target.closest?.('button,input,a,#sts>div,#cpk,#map,#shop,#pcard img,[data-scroll]'),
    no = (e) => {
      if (e.cancelable) e.preventDefault();
    },
    o = { passive: false };
  let tt = 0;
  for (const n of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(n, no, o);
  document.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length > 1 || !free(e)) no(e);
    },
    o,
  );
  document.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length > 1) no(e);
    },
    o,
  );
  document.addEventListener(
    'touchend',
    (e) => {
      const t = performance.now(),
        b = e.target.closest?.('button');
      if (t - tt < 350 && !e.target.closest?.('input')) {
        no(e);
        if (b && !b.disabled && e.changedTouches.length === 1) b.click();
      }
      tt = t;
    },
    o,
  );
  const vv = window.visualViewport,
    mt = document.querySelector('meta[name=viewport]'),
    was = mt?.content;
  let z = 0;
  vv?.addEventListener('resize', () => {
    if (vv.scale > 1.01 && !z) {
      z = 1;
      mt.content = was + ',minimum-scale=1';
      setTimeout(() => {
        mt.content = was;
        z = 0;
      }, 60);
    }
  });
}
async function play() {
  if (S.mode !== 'title') return;
  sound.start();
  sound.load();
  sound.yay();
  document.body.classList.add('go');
  if (save.done) {
    S.mode = 'busy';
    await toGarage(0);
    return;
  }
  S.mode = 'drive';
  newLevel();
  setTimeout(
    () =>
      say(
        TOUCH ? (S.one ? 'Push the stick and go!' : 'Press the gas and go!') : 'Drive with arrows or WASD, Space for action',
        4,
      ),
    700,
  );
}
$('play').onclick = play;

// ---------- driving
const LW = 15,
  LLEN = 24,
  cone = new THREE.Mesh(
    new THREE.PlaneGeometry(LW, LLEN, 10, 24).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { k: { value: 1 } }, // light on the road: computed for every pixel, so it melts away towards all edges
      vertexShader: `varying vec2 u;void main(){u=vec2(position.x,${(LLEN / 2).toFixed(1)}+position.z);vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;vec4 q=projectionMatrix*vec4(v.xyz*(1.-min(.9,.35*-v.z)/max(length(v.xyz),.01)),1.);gl_Position.z=q.z/q.w*gl_Position.w;}`,
      fragmentShader: `varying vec2 u;uniform float k;float lamp(float x,float y){float w=.42+y*.17;return exp(-pow(abs(x)/w,2.)*1.15)/(1.+y*.085);}void main(){float y=u.y;float a=lamp(u.x-.78-y*.018,y)+lamp(u.x+.78+y*.018,y);float e=y/${LLEN.toFixed(1)};a*=smoothstep(0.,.07,e)*pow(1.-smoothstep(.10,1.,e),1.35);a*=1.-smoothstep(${(LW / 2 - 2.8).toFixed(1)},${(LW / 2).toFixed(1)},abs(u.x));a*=k*.62;float n=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));a+=(n-.5)*.006*step(.003,a);gl_FragColor=vec4(vec3(1.,.86,.58)*max(a,0.),1.);}`,
    }),
  );
cone.frustumCulled = false;
const layLight = () => {
  const P = cone.geometry.attributes.position,
    sn = Math.sin(S.h),
    cs = Math.cos(S.h);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      z = P.getZ(i) + LLEN / 2 + 2.6;
    P.setY(i, S.hl > 0.01 || BR.near ? hill(S.x + sn * z + cs * x, S.z + cs * z - sn * x) : 0);
  }
  P.needsUpdate = true;
};
cone.visible = false;
cone.userData.noAO = true;
scene.add(cone);
// height of whatever is under a wheel: road, kerb stones, ramps, platforms
const padY = (x, z) =>
  W.name === 'garage'
    ? 0.115
    : Math.hypot(x - WASH.x, z - WASH.z) < 4.3
      ? 0.055
      : Math.hypot(x - DUMP.x, z + 42.5) < 4.5
        ? 0.05
        : 0;
function groundY(x, z) {
  const p = padY(x, z);
  if (p) return 0.05 + p;
  const y = hill(x, z);
  if (y > 0 && z > 34.7 && z < 155.4) return y + (!W.wood && Math.abs(x) > 4.62 ? 0.17 : 0.055);
  const r = rampAt(x, z);
  if (r) return r + 0.075;
  const a = Math.round(x),
    b = Math.round(z);
  if (W.kerb)
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++) {
        const l = W.kerb.get(a + i + ',' + (b + j));
        if (l)
          for (const q of l) {
            const dx = x - q[0],
              dz = z - q[1],
              c = Math.cos(q[2]),
              s = Math.sin(q[2]);
            if (Math.abs(dx * c - dz * s) < 0.3 && Math.abs(dx * s + dz * c) < 0.52) return 0.145;
          }
      }
  return 0.05;
}
const rampAt = (x, z) => {
  for (const r of W.ramps) {
    const dx = x - r.x,
      dz = z - r.z,
      u = dx * Math.sin(r.h) + dz * Math.cos(r.h),
      l = dx * Math.cos(r.h) - dz * Math.sin(r.h);
    if (u >= 0 && u <= r.L + r.P + r.D && Math.abs(l) < r.w / 2 + 0.5)
      return u <= r.L ? (r.H * u) / r.L : u <= r.L + r.P ? r.H : r.H * (1 - (u - r.L - r.P) / r.D);
  }
  return 0;
};
const spilled = [];
function drive(dt) {
  W.push = S.mode === 'garage' ? null : S;
  const D = S.mode === 'drive',
    gas = D && (S.pg || S.np || K.KeyW || K.ArrowUp) ? 1 : 0,
    br = D && (S.pb || K.KeyS || K.ArrowDown) ? 1 : 0,
    ks = D ? (K.KeyA || K.ArrowLeft || S.kl ? 1 : 0) - (K.KeyD || K.ArrowRight || S.kr ? 1 : 0) : 0,
    eg = save.up.engine,
    ty = TY[T.car];
  tickNitro(dt);
  const bo = S.boost > 0 && D ? 1 : 0,
    vm = (ty.v + eg * 1.4) * (bo ? (T.hover ? 2.0 : 1.55) : S.pk || 1),
    air = !T.hover && S.y > S.gy + 0.06;
  S.hov = !!T.hover;
  S.gas = gas;
  if (D && !air) {
    if (gas || bo) {
      if (S.v > vm) S.v -= Math.max(0, Math.abs(S.st) - 0.07) * 26 * dt;
      else S.v += (S.v < 0 ? 18 : (ty.a + eg * 1.1) * (bo ? 2.6 : 1)) * dt * (1 - Math.max(0, S.v) / (vm + 0.5));
    }
    if (br) S.v -= (S.v > 0.2 ? 15 : 21 * (1 + Math.min(0, S.v) / 20.5)) * dt;
    if (!gas && !br && !bo) S.v -= Math.sign(S.v) * Math.min(Math.abs(S.v), (S.one ? 7 : 1.7) * dt);
    S.v = clamp(S.v, S.one && !bo ? -11 : -18, 40);
  }
  if (D && air) {
    if (gas || bo) {
      if (S.v < vm) S.v = Math.min(vm, S.v + (S.v < 0 ? 16 : ty.a * 1.15 * (bo ? 2 : 1)) * dt);
    } else if (br) S.v = Math.max(-14, S.v - 13 * dt);
  }
  if (!S.wheel) {
    const w = ks ? -ks * 1.5 : 0;
    S.wr = (S.wr || 0) + (w - (S.wr || 0)) * Math.min(1, dt * (ks ? 4.5 : 9));
    if (!ks && Math.abs(S.wr) < 0.01) S.wr = 0;
  }
  let want = (-(S.wr || 0) / 1.9) * 0.62;
  if (D && save.aid && !air && !S.wheel && !ks && S.v > 0.8) {
    const f = [Math.sin(S.h), Math.cos(S.h)],
      goal = S.goal,
      F = goal && (goal.f ||= field(goal.x, goal.z)),
      look = 6 + S.v * 0.45,
      far1 = ahead(F, S.x, S.z, f, look + 14);
    if (far1.dist < 6.5) {
      let la = look;
      if (far1.turn) {
        la = Math.min(la, far1.at + 4.5);
        if (far1.at < 3 + S.v * 0.9 && S.v > 6) S.v -= 15 * dt;
      }
      const q = ahead(F, S.x, S.z, f, la),
        gx = q.x - q.tz * 2.1,
        gz = q.z + q.tx * 2.1,
        e = Math.atan2(gx - S.x, gz - S.z) - S.h,
        d = Math.atan2(Math.sin(e), Math.cos(e));
      if (Math.abs(d) < 1.7)
        want = clamp(Math.atan((2 * 3.8 * Math.sin(d)) / Math.max(4, Math.min(la, Math.hypot(gx - S.x, gz - S.z)))), -0.62, 0.62);
    }
  }
  S.st += (want - S.st) * Math.min(1, dt * 7);
  const cap2 = 1 - clamp((Math.abs(S.v) - 5) / 14, 0, 0.5),
    h0 = S.h;
  const turn = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  if (D) {
    S.th ??= S.h;
    if (air) {
      const da = (S.st / 0.62) * 2.7 * dt * Math.min(1, (S.fl || 0) * 9);
      S.h += da;
      S.th += da * 0.55;
      S.ay = (S.ay || 0) + Math.abs(da);
    } else {
      S.h += ((S.v * Math.tan(S.st * cap2)) / 3.8) * ty.s * dt;
      const o = turn(S.h, S.th);
      if (Math.abs(o) > 0.5) S.v *= 1 - Math.min(0.9, dt * 1.6);
      S.th = Math.abs(o) < 0.02 || !S.ay ? S.h : S.th + o * Math.min(1, dt * 7);
      if (S.th === S.h) S.ay = 0;
    }
    const k = Math.max(1, Math.ceil((Math.abs(S.v) * dt) / 0.7));
    for (let i = 0; i < k; i++) {
      S.x += (Math.sin(S.th) * S.v * dt) / k;
      S.z += (Math.cos(S.th) * S.v * dt) / k;
      collide();
    }
  } else {
    S.th = S.h;
    S.ay = 0;
  }
  S.lean = lerp(S.lean || 0, D && air ? -S.st * 0.55 : 0, Math.min(1, dt * (air ? 5 : 12)));
  // hills: slopes pull, crests throw the car into the air
  {
    const a = alt(S.x, S.z),
      d = RL.on && D && S.ga0 != null ? a - S.ga0 : 0;
    S.ga0 = a;
    S.dg = Math.abs(d) > 4 ? 0 : d;
    if (RL.on && D && !T.hover) {
      const g1 =
          (S.v *
            (alt(S.x + Math.sin(S.h) * 2.4, S.z + Math.cos(S.h) * 2.4) -
              alt(S.x - Math.sin(S.h) * 2.4, S.z - Math.cos(S.h) * 2.4))) /
          4.8,
        sl = S.gp || 0;
      if (!air) {
        if (gas || br || bo || Math.abs(S.v) > 0.7 || Math.abs(sl) > 0.55) S.v -= clamp(sl, -0.8, 0.8) * 8 * dt;
        if (S.v > vm * 1.3) S.v = Math.max(vm * 1.3, S.v - 9 * dt);
        if ((S.gl || 0) - g1 > 2.7 && S.v > 9 && !S.fl && S.y <= (S.gy || 0) + 0.02) {
          S.vy = (S.gl || 0) * 0.85;
          S.y = (S.gy || 0) + 0.07;
          S.fl = 0.001;
          sound.whoosh();
        }
        S.gl = lerp(S.gl || 0, g1, Math.min(1, dt * 4.5));
        S.gv = g1;
      } else S.gl = g1;
    } else S.gv = S.gl = 0;
  }
  // ramps: the truck really leaves the ground
  const s = Math.sin(S.h),
    c = Math.cos(S.h),
    gf = rampAt(S.x + s * 2.1, S.z + c * 2.1),
    gr = rampAt(S.x - s * 1.6, S.z - c * 1.6),
    g = Math.max((gf * 1.6 + gr * 2.1) / 3.7, D ? 0 : 0),
    pg = S.gy || 0;
  S.gy = T.hover ? 0 : g;
  if (T.hover) hover(dt);
  else if (S.y > g + 0.02 || S.fl > 0 || (S.vy > 1.2 && g < pg - 0.05)) {
    S.vy -= 12 * (W.grav || 1) * (RL.on ? 1 + Math.max(0, S.y - g - 2.5) * 0.45 : 1) * dt;
    S.y += S.vy * dt - (S.dg || 0);
    S.tilt = lerp(S.tilt, clamp(-S.vy * 0.03, -0.2, 0.24), Math.min(1, dt * 2.2));
    S.fl = (S.fl || 0) + dt;
    if (S.vy > 0 && S.y < g) S.y = g;
    else if (S.y <= g) {
      S.y = g;
      if (S.fl > 0.22) {
        sound.boof(clamp(0.62 + -S.vy * 0.07, 0.6, 1.2));
        SP.yv = -Math.min(2.2, -S.vy * 0.32);
        SP.pv += 0.7;
        S.shake = T.car === 12 ? 0.62 : 0.35;
        S.shk = T.car === 12 ? 1.9 : 1;
        if (S.fl > 0.45 && !S.jb) {
          ADV.count('jump');
          earn(3);
          pop('Jump! +3');
        }
      }
      S.jb = 0;
      S.vy = 0;
      S.fl = 0;
      if (S.jp) jump();
    }
  } else {
    S.vy = clamp((g - S.y) / Math.max(dt, 0.008), -9, 9);
    S.y = g;
    S.fl = 0;
    S.tilt = lerp(S.tilt, -Math.atan2(gf - gr, 3.7), Math.min(1, dt * 14));
  }
  if (D && !T.hover && !S.fl && Math.abs(S.v) > 6) {
    const d = Math.sign(S.v);
    for (const r of W.ramps) {
      const rs = Math.sin(r.h),
        rc = Math.cos(r.h),
        at = (X, Z) => (X - r.x) * rs + (Z - r.z) * rc,
        u = at(S.x + s * d * 1.4, S.z + c * d * 1.4),
        l = (S.x - r.x) * rc - (S.z - r.z) * rs,
        k = (s * rs + c * rc) * d,
        e = k > 0.6 ? r.L + 0.1 : k < -0.6 ? r.L + r.P - 0.1 : null,
        pu = r.pu;
      r.pu = u;
      if (e == null || pu == null || Math.abs(l) > r.w / 2 + 0.3 || Math.abs(u - pu) > 3) continue;
      if (k > 0 ? pu < e && u >= e : pu > e && u <= e) {
        S.y = Math.max(S.y, g) + 0.05;
        S.vy = Math.min(7.2, 2.5 + Math.abs(S.v) * 0.185) * (r.H > 1.5 ? 1.1 : 1) * GK() + clamp(S.gv || 0, -2, 4);
        S.fl = 0.001;
        S.tilt = -0.16 * d;
        sound.whoosh();
        break;
      }
    }
  }
  // springs: nose dives under braking, body leans out of turns, kerbs kick
  const ac = (S.v - (S.pv ?? 0)) / Math.max(dt, 0.001),
    al = (S.v * (S.h - h0)) / Math.max(dt, 0.001);
  S.pv = S.v;
  const on = T.hover ? 0 : nearest(S.x + s * 2, S.z + c * 2).dist,
    ed = Math.abs(on - 4.72) < 0.3;
  if (ed && !S.ed && Math.abs(S.v) > 1) {
    SP.yv += 0.16 + Math.abs(S.v) * 0.035;
    SP.rv += (Math.random() - 0.5) * 1.1;
    sound.thud(0.35);
  }
  S.ed = ed;
  const spring = (k, v, t, K2, C2) => {
    SP[v] += ((t - SP[k]) * K2 - SP[v] * C2) * dt;
    SP[k] += SP[v] * dt;
  };
  const n2 = Math.max(1, Math.ceil(dt / 0.012)),
    dt0 = dt;
  {
    const d2 = dt / n2;
    for (let i = 0; i < n2; i++) {
      const f = (k, v, t, K2, C2) => {
        SP[v] += ((t - SP[k]) * K2 - SP[v] * C2) * d2;
        SP[k] += SP[v] * d2;
      };
      f('p', 'pv', clamp(-ac * 0.0062, -0.06, 0.075), 85, 6.5);
      f('r', 'rv', clamp(al * 0.0095, -0.085, 0.085), 62, 5.2);
      f('y', 'yv', 0, 150, 8.5);
    }
  }
  const sp = S.mode === 'busy' ? S.roll || 0 : S.v;
  S.sv =
    air && D && (gas || br)
      ? lerp(S.sv || 0, gas ? Math.max(sp, 17) : Math.min(sp, -13), Math.min(1, dt * 6))
      : lerp(S.sv ?? sp, sp, air ? Math.min(1, dt * 0.8) : 1);
  S.spin = (S.spin || 0) + (S.sv * dt) / 0.5;
  {
    const g0 = D ? 0 : padY(S.x, S.z);
    S.base = lerp(S.base, g0, Math.min(1, dt * 12));
    S.hl = hill(S.x, S.z) - (T.hover ? S.sk || 0 : 0);
    const sl = big() ? deckS(S.x, S.z) * (T.hover ? clamp(1 - S.y / 1.6, 0, 1) : 1) : 0;
    S.tl = S.tilt - Math.atan(sl * c);
    S.rl = Math.atan(-sl * s) + (S.lean || 0);
    const y0 = 0.04 + S.y + S.base + S.hl,
      st = Math.sin(S.tl),
      ct2 = Math.cos(S.tl);
    let av = 0;
    T.wheels.forEach((w) => {
      const K2 = T.k,
        R0 = (w.r || T.wr) + (w.oy || 0),
        lx = w.st.position.x * K2,
        lz = ((w.z0 ??= w.st.position.z) + (w.oz || 0)) * K2,
        X = S.x + lx * c + lz * s,
        Z = S.z - lx * s + lz * c,
        Y = (groundY(X, Z) + R0 * K2 - y0 + lz * st - lx * Math.sin(S.rl)) / ct2 / K2,
        q = clamp(air ? R0 - 0.12 : Y, R0 - 0.16, R0 + (w.tr ?? 0.24));
      w.sp.rotation.x = (S.spin * 0.5) / (R0 - (w.oy || 0)) / K2;
      if (w.front) w.st.rotation.y = S.st;
      w.st.position.y = lerp(w.st.position.y, q, Math.min(1, dt * (q > w.st.position.y ? 40 : 16)));
      if (q > w.st.position.y) w.st.position.y = Math.max(w.st.position.y, q - 0.02);
      av += w.st.position.y - R0;
    });
    S.sus = lerp(S.sus || 0, av / (T.wheels.length || 1), Math.min(1, dt * 9));
  }
  T.swheel.rotation.z = -S.st * 2.6;
  const idle = 1 - clamp(Math.abs(S.v) / 6, 0, 0.75);
  T.body.rotation.x = clamp(SP.p, -0.12, 0.14) + Math.sin(time * 41) * 0.0011 * idle;
  T.body.rotation.z = clamp(SP.r, -0.12, 0.12) + Math.sin(time * 47) * 0.0009 * idle;
  T.body.position.y = (T.lift || 0) + (S.sus || 0) * 0.8 + clamp(SP.y, -0.11, 0.16) + Math.sin(time * 53) * 0.0022 * idle;
  T.heap.rotation.set(SP.p * 1.5, 0, SP.r * 1.5);
  if (T.trail) {
    const q = T.trail,
      a = D ? q.a + (S.v / q.L) * Math.sin(-q.a) * dt - (S.h - h0) : q.a * (1 - Math.min(1, dt * 4));
    q.a = clamp(D && S.v < 0 ? q.a * (1 - Math.min(1, dt * 3)) : a, -0.62, 0.62);
    q.g.rotation.set(-SP.p * 0.5, q.a, T.body.rotation.z * 0.8);
    q.g.position.y = (S.sus || 0) * 0.8 + clamp(SP.y, -0.11, 0.16);
  }
  S.jolt = (S.jolt || 0) * Math.pow(0.001, dt);
  S.fs = Math.abs(S.fill - S.fs) < 0.004 ? S.fill : lerp(S.fs, S.fill, Math.min(1, dt * 5));
  T.heap.visible = S.fs >= 0.015;
  T.heap.scale.setScalar(S.fs < 0.015 ? 0.001 : 0.6 + 0.45 * S.fs);
  T.heap.position.y = 2.46 + 0.2 * S.fs;
  T.inside.scale.set(1, Math.max(0.05, S.fs), 1);
  T.fillK?.(T.cubeAt && S.cubes ? (S.fs * S.lo) / (vol() || 1) : S.fs);
  T.tick?.(dt, time, S);
  truck.rotation.order = 'YXZ';
  truck.position.set(S.x, 0.04 + S.y + S.base + S.hl, S.z);
  truck.rotation.set(S.tl, S.h, S.rl);
  T.hug?.(groundY, dt, S.y > S.gy + 0.12);
  carTilt(S, dt, S.mode !== 'drive', T.hover);
  T.brake.emissiveIntensity = br || S.mode !== 'drive' ? 1.5 : 0;
  if (D) T.rev.emissiveIntensity = S.v < -0.2 ? 1.6 : 0;
  if (D && S.v < -0.3 && time - (S.bt || 0) > 0.55) {
    S.bt = time;
    sound.beep();
  }
  {
    const g = 1 - S.shine * 0.62;
    if (!T.metal) {
      T.cabMat.roughness = 0.42 * g;
      T.cabMat.envMapIntensity = 1 + S.shine * 1.4;
    }
    T.bodyMat.roughness = 0.42 * g;
    T.bodyMat.envMapIntensity = 1 + S.shine * 1.4;
    cone.visible = !!W.night && !T.hover && S.lights && S.mode !== 'garage';
    if (cone.visible) {
      const f0 = LLEN / 2 + 2.6;
      cone.position.set(S.x + s * f0, 0.12, S.z + c * f0);
      cone.rotation.y = S.h;
      cone.material.uniforms.k.value = (1 / (1 + S.y * 0.8)) * clamp(((S.nite ?? 1) - 0.4) * 3, 0.02, 1);
      BR.near = big() && Math.abs(S.x) < 40 && S.z > 5 && S.z < 185;
      layLight();
    }
  }
  T.head.emissiveIntensity = S.lights ? (W.night ? 3 : 1.9) : S.toot > time - 0.3 ? 1.2 : 0.05;
  const BC2 =
    [
      ['#ff7a00', '#ff7a00'],
      ['#ff2030', '#2a6bff'],
    ][save.up.beacon] || null;
  T.beacons.forEach((m, i) => {
    const k = Math.max(0, Math.sin(time * (T.bspd || 9) + i * Math.PI));
    if (BC2) m.emissive.set(BC2[i]);
    else m.emissive.setHSL((time * 0.5 + i * 0.5) % 1, 1, 0.5);
    m.color.set(BC2 && !save.up.beacon ? '#ffffff' : m.emissive);
    m.emissiveIntensity = S.beacon ? k * 3.6 : 0.08;
    (m.userData.hl ||= (() => {
      const L = [];
      T.root.traverse((o) => {
        if (o.isMesh && o.material === m) {
          o.geometry.computeBoundingBox();
          const c = o.geometry.boundingBox.getCenter(new THREE.Vector3());
          L.push(shine2(o, c.x, c.y, c.z, '#ff9a1a', 1.5));
        }
      });
      return L;
    })()).forEach((h) => h.set(S.beacon ? k * 0.9 : 0, m.emissive));
    if (m.userData.spin && S.beacon) m.userData.spin.rotation.y = time * (T.bspd || 9) + i * Math.PI;
  });
  T.flash?.(time, S.beacon, dt);
  spl.tick(dt);
  neonTick(T, time, W.night);
  for (const q of W.puddles) {
    if (!q.m) continue;
    if (q.n && time - q.dry > 45 && Math.hypot(q.x - S.x, q.z - S.z) > 45) {
      q.n = 0;
    }
    const k = [1, 0.82, 0.58, 0.32, 0][q.n || 0];
    q.k = q.k == null ? 1 : lerp(q.k, k, Math.min(1, dt * 1.6));
    q.m.visible = q.k > 0.03;
    q.m.scale.setScalar(Math.max(0.01, q.k));
  }
  for (const q of W.puddles)
    if (!T.hover && (q.n || 0) < 4 && Math.hypot(q.x - S.x - s * 1.8, q.z - S.z - c * 1.8) < q.r + 0.7) {
      if (Math.abs(S.v) > 2.5 && time - (q.t || 0) > 0.7) {
        q.t = time;
        q.n = Math.min(4, (q.n || 0) + 1);
        q.dry = time;
        sound.splash();
        for (let i = 0; i < 30; i++)
          puff(local((i % 2 ? 1 : -1) * 1.2, 0.15, 1.2 + Math.random() * 1.5), i % 3 ? '#bfe9f5' : '#ffffff', {
            up: 5,
            sp: 2,
            v: V3(Math.cos(S.h) * (i % 2 ? 1 : -1) * 3.6, 0, -Math.sin(S.h) * (i % 2 ? 1 : -1) * 3.6),
            size: 0.085,
            life: 0.7,
          });
      }
    }
  // open tailgate spills the load; driving over it picks it up again
  if (S.gate && S.mode === 'drive') {
    const V = vol();
    if (V > 0.02 && spilled.length < 44) {
      if (time - (S.sp0 || 0) > 0.16) {
        S.sp0 = S.gt0 = time;
        const cube = S.lo < 0.03 && S.cubes > 0,
          o = cube ? makeCube() : LIT()[Math.floor(Math.random() * LIT().length)](),
          u = cube ? S.cu / S.cubes : Math.min(0.4, S.lo || V),
          v = (S.val * u) / V;
        if (cube) {
          S.cu -= u;
          S.cubes--;
        } else if (S.lo) S.lo -= u;
        else S.cu = 0;
        S.val -= v;
        if (vol() < 0.02) dropAll();
        refill();
        o.scale.setScalar(cube ? 1 : 1.2);
        o.position.copy(local((Math.random() - 0.5) * 1.4, T.out[0], T.out[1] - 0.3));
        scene.add(o);
        const e = phys.add(o, {
          half: cube ? [0.3, 0.3, 0.3] : [0.16, 0.17, 0.16],
          mass: cube ? 1 : 0.4,
          v: [-s * 2.4 + s * S.v * 0.7, 0.8, -c * 2.4 + c * S.v * 0.7],
          w: [5, 3, 6],
          tag: 'spill',
        });
        Object.assign(e, { u, v, cube });
        spilled.push(e);
        sound.clatter();
      }
    } else if (time - (S.gt0 || 0) > 2.6) setGate(0);
  } else S.gt0 = time;
  if (!S.gate && D && Math.abs(S.v) > 1)
    for (let i = spilled.length - 1; i >= 0; i--) {
      const e = spilled[i];
      if (e.t > 1.6 && S.fill < 0.995 && Math.hypot(e.m.position.x - S.x, e.m.position.z - S.z) < 3.3) pick2(e);
    }
  if (W.wood && S.hl > 0.04 && D && !air && !T.hover) {
    S.pk = (S.pk || 0) + Math.abs(S.v) * dt;
    if (S.pk > 1.2) {
      S.pk = 0;
      sound.plank();
    }
  }
  sound.engine(
    Math.abs(sp),
    gas,
    bo,
    S.z > 95 && big() ? clamp(1 - (S.z - S2 - 6) / 40, 0, 1) : clamp((S.z + 4) / 34, 0, 1),
    T.car,
  );
}
const wheelsOn = (l) => {
  T.setUp('wheels', l % 20);
  neon(T, l);
};
const brk = new Breaks({ scene, phys, sound, W, flake });
// a parked machine that rolls along while it is being pushed
function shove(c, dx, dz) {
  const q = c.push,
    L = Math.hypot(dx, dz);
  if (L < 1e-5) return;
  const X = c.x - dx,
    Z = c.z - dz;
  q.stuck =
    wet(Z, 3) ||
    X < -80 ||
    X > 80 ||
    Z < -60 ||
    W.boxes.some((b) => !b.brk && Math.abs(b.x - X) < b.hx + c.r && Math.abs(b.z - Z) < b.hz + c.r) ||
    W.circles.some((o) => o !== c && (o.brk ? BR_KIND[o.brk.k].hard : 1) && Math.hypot(o.x - X, o.z - Z) < o.r + c.r);
  if (q.stuck) return;
  q.vx = -dx / Math.max(S.dt, 0.004);
  q.vz = -dz / Math.max(S.dt, 0.004);
  rollIt(c, -dx, -dz);
  q.t = time;
  if (time - (q.s || 0) > 0.5) {
    q.s = time;
    sound.creak();
  }
}
function rollIt(c, dx, dz) {
  const q = c.push,
    f = dx * Math.sin(q.h) + dz * Math.cos(q.h),
    a = Math.atan2(dx, dz) + (f < 0 ? Math.PI : 0),
    d = Math.atan2(Math.sin(a - q.h), Math.cos(a - q.h));
  c.x += dx;
  c.z += dz;
  q.h += d * Math.min(1, Math.hypot(dx, dz) * 0.55);
  q.m.position.set(c.x, 0.02, c.z);
  q.m.rotation.y = q.h;
  q.wh.forEach(([w, r]) => (w.rotation.x += f / r));
}
function coast(dt) {
  for (const c of W.circles) {
    const q = c.push;
    if (!q || (!q.vx && !q.vz) || time - q.t < 0.05) continue;
    const k = Math.pow(0.12, dt),
      l = Math.hypot(q.vx, q.vz),
      m = Math.min(l, 6) / (l || 1);
    q.vx *= k * m;
    q.vz *= k * m;
    const X = c.x + q.vx * dt * 3,
      Z = c.z + q.vz * dt * 3;
    if (
      l < 0.15 ||
      wet(Z, 3) ||
      W.boxes.some((b) => !b.brk && Math.abs(b.x - X) < b.hx + c.r && Math.abs(b.z - Z) < b.hz + c.r) ||
      W.circles.some((o) => o !== c && Math.hypot(o.x - X, o.z - Z) < o.r + c.r)
    ) {
      q.vx = q.vz = 0;
      continue;
    }
    rollIt(c, q.vx * dt, q.vz * dt);
  }
}
// ---------- the flying saucer: how high everything on the map stands, so that it can pass over it
const ROOF = {};
function roofs() {
  const k = W.name;
  if (ROOF[k]) return ROOF[k];
  const N = 180,
    M = 172,
    X0 = -112,
    Z0 = -72,
    C = 2,
    G = new Float32Array(N * M),
    bx = new THREE.Box3(),
    M4 = new THREE.Matrix4(),
    I = new THREE.Matrix4(),
    v = [V3(), V3(), V3()],
    mark = (x0, x1, z0, z1, y) => {
      const a = Math.max(0, Math.floor((x0 - X0) / C)),
        b = Math.min(N - 1, Math.floor((x1 - X0) / C)),
        c = Math.max(0, Math.floor((z0 - Z0) / C)),
        d = Math.min(M - 1, Math.floor((z1 - Z0) / C));
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) if (G[j * N + i] < y) G[j * N + i] = y;
    };
  const go = (o) => {
    if (
      (!o.visible && !o.userData.store) ||
      o.userData.pack ||
      o === truck ||
      o === garageG ||
      o.userData.moves ||
      o.isSprite ||
      o === coinM ||
      o === flk ||
      o === pm
    )
      return;
    if (
      o.isMesh &&
      o.geometry?.attributes.position &&
      !W.cloudM.includes(o.material) &&
      o !== W.skyM &&
      !(o.material.transparent && !o.name)
    ) {
      const q = o.geometry;
      q.boundingBox || q.computeBoundingBox();
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, I);
          bx.copy(q.boundingBox).applyMatrix4(M4.multiplyMatrices(o.matrixWorld, I));
          if (bx.max.x - bx.min.x < 14 && bx.max.y > 1.2) mark(bx.min.x, bx.max.x, bx.min.z, bx.max.z, bx.max.y);
        }
      } else {
        bx.copy(q.boundingBox).applyMatrix4(o.matrixWorld);
        if (bx.max.y > 1.2 && bx.min.x < 260 && bx.max.y < 80) {
          const A = q.attributes.position,
            ix = q.index,
            n = ix ? ix.count : A.count;
          if (n < 9e5)
            for (let i = 0; i < n; i += 3) {
              let y = 0,
                x0 = 1e9,
                x1 = -1e9,
                z0 = 1e9,
                z1 = -1e9;
              for (let j = 0; j < 3; j++) {
                const p = v[j].fromBufferAttribute(A, ix ? ix.getX(i + j) : i + j).applyMatrix4(o.matrixWorld);
                y = Math.max(y, p.y);
                x0 = Math.min(x0, p.x);
                x1 = Math.max(x1, p.x);
                z0 = Math.min(z0, p.z);
                z1 = Math.max(z1, p.z);
              }
              if (y > 1.2 && x1 - x0 < 24 && z1 - z0 < 24) mark(x0, x1, z0, z1, y);
            }
        }
      }
    }
    o.children.forEach(go);
  };
  scene.updateMatrixWorld(true);
  (place.root
    ? [place.root, place.extra, W.home.root, ...(W.things || []).map((t) => t.g), ...(W.press || []).map((p) => p.g), W.machine]
    : []
  )
    .filter(Boolean)
    .forEach((o) => {
      if (o.visible) go(o);
    });
  return (ROOF[k] = (x, z, R = 2.4) => {
    let y = 0;
    for (let j = Math.floor((z - R - Z0) / C); j <= Math.floor((z + R - Z0) / C); j++)
      for (let i = Math.floor((x - R - X0) / C); i <= Math.floor((x + R - X0) / C); i++)
        if (i >= 0 && j >= 0 && i < N && j < M) y = Math.max(y, G[j * N + i]);
    return y;
  });
}
// the roadway of the bridge: low flight goes through the gates, high flight goes over them
const lane = (x, z) => big() && Math.abs(x) < 4.6 && z > 33 && z < 157;
let SKYJ = null;
const SKY = 27;
function hover(dt) {
  const D = S.mode === 'drive',
    up = D && (S.fu || K.KeyX) ? 1 : 0,
    dn = D && (S.fd || K.KeyZ) ? 1 : 0;
  S.alt = clamp((S.alt || 0) + (up * 10 - dn * 11) * dt, 0, SKY);
  if (up || dn) S.fup = time;
  let fl = 0;
  S.climb = Math.max(0, (S.climb || 0) - dt);
  S.high = S.y > 2.3 || S.alt > 2.3 || S.climb > 0;
  if (!D) S.hh = hill(S.x, S.z);
  const hh = hill(S.x, S.z);
  {
    const d = hh - (S.hh ?? hh);
    S.hh = hh;
    if (d && Math.abs(d) < 9) {
      const y = S.y - d;
      if (y < 0) S.sk = Math.min(7, (S.sk || 0) - y);
      S.y = Math.max(0, y);
    }
    S.sk = (S.sk || 0) * Math.exp(-dt * 4.5);
    if (S.sk < 0.004) S.sk = 0;
  }
  const v = S.v,
    sp = Math.abs(v),
    s = Math.sin(S.th ?? S.h) * Math.sign(v || 1),
    c = Math.cos(S.th ?? S.h) * Math.sign(v || 1),
    a = alt(S.x, S.z),
    jump = S.ga1 == null || Math.abs(a - S.ga1) > 7;
  let base = a;
  if (S.high && W.name !== 'garage') {
    if (!jump) S.y -= a - S.ga1;
    if (S.hb == null || jump) S.hb = a;
    S.hb += ((a + alt(S.x + s * sp, S.z + c * sp)) / 2 - S.hb) * Math.min(1, dt * lerp(3.2, 0.55, clamp((S.alt - 2) / 5, 0, 1)));
    base = S.hb;
    if (D || S.lev2 != null) {
      const R0 = roofs(),
        rise = 6 / Math.max(sp, 5),
        up1 = (x, z) => {
          let r = R0(x, z);
          const h1 = hill(x, z);
          if (lane(x, z)) r = S.alt >= 13 ? 16.6 : 0;
          else if (h1 > 0 && r < h1 + 2.4) r = 0;
          return alt(x, z) - a - hh + (r ? r + 0.9 : h1 > 0 ? h1 + 0.3 : RL.on ? 1.0 : 0);
        },
        here = lane(S.x, S.z) ? 0 : R0(S.x, S.z) - hh;
      fl = Math.max(0, up1(S.x, S.z));
      for (let q = 2; q < 4 + sp * 2.6; q += 2) fl = Math.max(fl, up1(S.x + s * q, S.z + c * q) - Math.max(0, q - 5) * rise);
      if (D && here && S.y < here - 0.4) S.v *= Math.pow(0.05, dt);
      else if (D && S.y < fl - 2.5 && sp > 6) S.v *= Math.pow(0.45, dt);
      // what has been climbed over is left behind slowly
      S.fh = fl + a > (S.fh ?? -9) ? fl + a : Math.max(fl + a, S.fh - dt * (S.alt < 2 || sp < 3 ? 6 : 1.6));
      fl = Math.max(0, S.fh - a);
    }
  } else {
    S.hb = a;
    S.fh = null;
  }
  S.ga1 = a;
  S.hop = Math.max(0, (S.hop || 0) - dt);
  S.floor = fl;
  const tg =
      S.lev2 ??
      Math.max(
        D ? (lane(S.x, S.z) && S.alt < 13 ? Math.min(S.alt, 8.6) - hh : S.alt - hh) + (S.alt > 2.3 ? base - a : 0) : 0,
        fl,
        S.climb > 0 && D ? 2.8 : 0,
      ) + (S.hop > 0 ? 2.5 : 0),
    w = clamp(
      (tg - S.y) * (up || dn || S.lev2 != null || S.y < 3 ? 2.4 : 1.5),
      dn || S.lev2 != null || !D ? -8 : -2.6,
      up || S.lev2 != null || S.y < 3 ? 9 : 7,
    );
  S.vy += (w - S.vy) * Math.min(1, dt * (up || dn || S.lev2 != null || S.y < 3 ? 4.5 : 3));
  S.y = Math.max(0, S.y + S.vy * dt);
  if (S.y === 0 && S.vy < 0) S.vy = 0;
  S.fl = 0;
  S.tilt = lerp(S.tilt, 0, Math.min(1, dt * 5));
  S.jb = 0;
}
function hoverHit() {
  let hit = 0;
  const ex = S.x,
    ez = S.z;
  const mx = W.paths.east ? 216 : W.paths.far ? 150 : 86;
  if (S.x < -84) S.x = -84;
  if (S.x > mx) S.x = mx;
  if (S.z < -62) S.z = -62;
  const mz = big() ? 257 : 206;
  if (S.z > mz) S.z = mz;
  if ((ex !== S.x || ez !== S.z) && S.mode === 'drive' && Math.abs(S.v) > 2) {
    const w =
      Math.atan2(ex - S.x ? S.x - ex : S.x > 60 ? -0.4 : 0.4, ez - S.z ? S.z - ez : S.z > 0 ? -0.4 : 0.4) -
      S.h +
      (S.v < 0 ? Math.PI : 0);
    S.h += clamp(Math.atan2(Math.sin(w), Math.cos(w)), -1, 1) * S.dt * 1.5;
  }
  if (S.high) return;
  const r = 1.95,
    y = S.y + 0.4;
  for (const c of [...W.circles]) {
    const x = S.x - c.x,
      z = S.z - c.z,
      d = Math.hypot(x, z),
      m = r + c.r;
    if (d >= m || d < 0.001 || y > (c.top ?? 99)) continue;
    if (c.brk && !c.brk.st && S.mode === 'drive' && Math.abs(S.v) > 0.8 && brk.can(c.brk, S)) {
      brk.hit(c.brk, S);
      continue;
    }
    if (c.push) {
      shove(c, (x / d) * (m - d), (z / d) * (m - d));
      if (!c.push.stuck) continue;
    }
    S.x += (x / d) * (m - d);
    S.z += (z / d) * (m - d);
    hit = Math.max(hit, m - d);
  }
  for (const b of [...W.boxes]) {
    if (y > (b.top ?? (b.rail ? 1.45 : b.low ? b.low * 2 + 0.2 : 99))) continue;
    const x = S.x - clamp(S.x, b.x - b.hx, b.x + b.hx),
      z = S.z - clamp(S.z, b.z - b.hz, b.z + b.hz),
      d = Math.hypot(x, z);
    if (d < r && d > 0.001) {
      if (b.brk && !b.brk.st && S.mode === 'drive' && Math.abs(S.v) > 0.8 && brk.can(b.brk, S)) {
        brk.hit(b.brk, S);
        continue;
      }
      S.x += (x / d) * (r - d);
      S.z += (z / d) * (r - d);
      hit = Math.max(hit, r - d);
    }
  }
  for (const t of W.things || [])
    if (!HIDE.brk && !t.st && Math.abs(S.v) > 0.8 && S.y < 1.6 && Math.hypot(S.x - t.x, S.z - t.z) < t.r + 1.4) hitThing(t);
  if (hit) {
    S.blk = (S.blk || 0) + (S.gas || S.brake ? S.dt : 0);
    if (S.blk > 0.35) {
      S.blk = 0;
      S.climb = 2.4;
      sound.ray?.(0.6);
    }
    const v = Math.abs(S.v);
    S.v *= hit > 0.02 ? 0.82 : 0.97;
    if (v > 1.7 && time - (S.ht || 0) > 0.6) {
      S.ht = time;
      S.v *= -0.3;
      sound.bump(clamp(v / 14, 0.25, 1.1));
      SP.pv += 0.8;
      S.shake = 0.2;
    }
  } else S.blk = Math.max(0, (S.blk || 0) - S.dt * 0.3);
}
// the beam: the saucer glides over the thing, lights it up and draws it in
async function beamOver(x, z, y, d0 = 9) {
  S.shotId = time;
  S.mode = 'busy';
  S.gas = S.brake = S.boost = 0;
  if (S.gate) setGate(0);
  S.fp = V3(x, 0, z);
  S.binG = null;
  busyCam = 'beam';
  const v0 = S.v,
    a = [S.x, S.z],
    L = Math.hypot(x - a[0], z - a[1]),
    vx = Math.sin(S.h) * v0,
    vz = Math.cos(S.h) * v0;
  S.v = 0;
  S.lev2 = Math.max(y, L > 6 ? y + 0.6 : y);
  const t = clamp(L / d0, 0.7, 2.6);
  await tween(t, (u) => {
    const k = Math.exp(-u * t * 3);
    S.x = lerp(a[0], x, u) + vx * u * t * k * (1 - u);
    S.z = lerp(a[1], z, u) + vz * u * t * k * (1 - u);
  });
  S.lev2 = y;
  if (Math.abs(S.y - y) > 0.4)
    await new Promise((r) => {
      const t0 = time;
      live.push(() => {
        if (Math.abs(S.y - y) < 0.35 || time - t0 > 3.5) {
          r();
          return true;
        }
      });
    });
  T.ray.visible = true;
  sound.ray?.(1.6);
  await wait(0.25);
}
const rayOff = async () => {
  T.ray.visible = false;
  S.lev2 = null;
  busyCam = null;
  S.fp = null;
};
const spiral = (o, d, sc = 0.1) => {
  const a = o.position.clone(),
    s = o.scale.x,
    a0 = Math.random() * 6,
    r0 = Math.min(0.8, Math.hypot(a.x - S.x, a.z - S.z));
  return tween(
    d,
    (u) => {
      const t = local(0, 0.42, 0),
        r = Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5) * 0.55 * (1 - u) + r0 * (1 - u) * 0.3,
        w = a0 + u * 11;
      o.position.set(
        lerp(a.x, t.x, u) + Math.cos(w) * r * Math.min(1, u * 5),
        lerp(a.y, t.y, u * u * 0.5 + u * 0.5),
        lerp(a.z, t.z, u) + Math.sin(w) * r * Math.min(1, u * 5),
      );
      o.rotation.x += 0.16;
      o.rotation.y += 0.12;
      o.scale.setScalar(s * (1 - (Math.max(0, u - 0.7) / 0.3) * (1 - sc)));
    },
    (u) => u,
  ).then(() => {
    scene.remove(o);
    o.scale.setScalar(s);
  });
};
async function beamLit(t) {
  t.items = t.items.filter((e) => !e.gone);
  await beamOver(t.x, t.z, 3.0);
  await Promise.all(
    t.items.map((e, i) =>
      wait(i * 0.28)
        .then(() => {
          phys.remove(e);
          sound.pop(3 + i);
          return spiral(e.m, 1.05);
        })
        .then(() => {
          earn(1);
          sound.coin(i);
        }),
    ),
  );
  addFill(1);
  bloom(t);
  await wait(0.3);
  await rayOff();
  await finish(t);
}
async function beamBin(t) {
  const g = t.g,
    h = g.rotation.y;
  await beamOver(t.x, t.z, 3.9);
  await hop1(g);
  let on = 1,
    uy = 0;
  live.push((dt) => {
    if (!on) return true;
    g.rotation.x = Math.sin(time * 2.3) * 0.1 * uy;
    g.rotation.z = Math.sin(time * 1.9 + 1) * 0.12 * uy;
    g.rotation.y = h + Math.sin(time * 1.2) * 0.5 * uy;
  });
  await hoist(
    'Swipe up to lift the bin!',
    () => g.getWorldPosition(V3()).add(V3(0, 0.5, 0)),
    (u) => {
      uy = u;
      g.position.y = 0.03 + 1.35 * u;
    },
    { snd: () => sound.ray?.(0.4) },
  );
  await lidTo(g, 1);
  const Q = [];
  await shakeOut(
    () => g.getWorldPosition(V3()).add(V3(0, 0.5, 0)),
    (q) => {
      g.position.y = 1.38 + q * 0.24;
    },
    (i) => {
      const o = anyLitter();
      scene.add(o);
      o.position.copy(inBin(g));
      Q.push(spiral(o, 0.75).then(() => sound.pop(2 + i)));
      if (i % 3 === 2) addFill(1);
    },
  );
  await Promise.all(Q);
  earn(5);
  await lidTo(g, 0, 0.2);
  on = 0;
  const y0 = g.position.y,
    r = g.rotation.clone();
  await tween(0.8, (u) => {
    g.position.y = lerp(y0, 0.03, u);
    g.rotation.set(r.x * (1 - u), lerp(r.y, h, u), r.z * (1 - u));
  });
  g.rotation.set(0, h, 0);
  sound.boing();
  sound.thud(0.6);
  bloom(t);
  await rayOff();
  await finish(t);
}
// a guest on board: one animal can be picked up and put down anywhere
const nearCow = () => {
  let b = null,
    d = 7;
  for (const H2 of HERDS)
    if (H2.on)
      for (const a of H2.L) {
        if ((a.P.dino && !a.P.baby) || time - (a.out || -99) < 7) continue;
        const r = Math.hypot(a.x - S.x, a.z - S.z);
        if (r < d) {
          d = r;
          b = { type: 'cow', free: 1, a, H: H2 };
        }
      }
  return b;
};
S.cows = [];
const cowHud = () => {
  const n = S.cows.length,
    e = $('cwb');
  e.classList.toggle('on', n > 0);
  e.querySelector('b').textContent = n;
};
const limbs = (a, t, k) => {
  a.P.legs?.forEach((l, i) => (l.rotation.x = Math.sin(t * 13 + i * 1.7) * 0.75 * k));
  if (a.P.head) a.P.head.rotation.z = Math.sin(t * 7) * 0.25 * k;
};
async function takeCow({ a, H: H2 }) {
  await beamOver(a.x, a.z, 4.4);
  const i = H2.L.indexOf(a);
  if (i < 0) {
    await rayOff();
    S.mode = 'drive';
    return;
  }
  H2.L.splice(i, 1);
  const m = a.m,
    p0 = m.position.clone(),
    h0 = m.rotation.y,
    k0 = m.scale.x;
  a.k1 = k0;
  S.cows.push({ a, H: H2 });
  farmVoice(a, 0);
  m.visible = true;
  await tween(0.35, (u) => {
    m.position.y = p0.y + Math.abs(Math.sin(u * 9.4)) * 0.12;
  });
  wait(0.8).then(() => farmVoice(a, 0));
  await tween(2.3, (u) => {
    const t = local(0, 0.5, 0);
    m.position.set(lerp(p0.x, t.x, u), lerp(p0.y, t.y, u), lerp(p0.z, t.z, u));
    m.rotation.set(Math.sin(u * 9) * 0.22, h0 + u * 7.5, Math.sin(u * 7) * 0.25);
    limbs(a, time, 1);
    m.scale.setScalar(k0 * (1 - (0.92 * Math.max(0, u - 0.55)) / 0.45));
  });
  m.visible = false;
  m.removeFromParent();
  limbs(a, 0, 0);
  sound.pop(6);
  cowHud();
  await rayOff();
  confetti(local(0, 2.4, 0), 26);
  ADV.count('beam');
  earn(5);
  pop(S.cows.length > 1 ? S.cows.length + ' guests on board! +5' : 'Guest on board! +5');
  sound.yay();
  S.mode = 'drive';
  near = null;
  S.cowT = time;
}
const dropOk = (x, z, r = 1.2) =>
  !wet(z, 2 + r) &&
  !W.boxes.some((b) => Math.abs(b.x - x) < b.hx + r + 0.2 && Math.abs(b.z - z) < b.hz + r + 0.2) &&
  !W.circles.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + r) &&
  !(W.things || []).some((t) => !t.st && Math.hypot(t.x - x, t.z - z) < (t.r || 1) + r + 0.3) &&
  !tasks.some((t) => !t.done && Math.hypot(t.x - x, t.z - z) < r + 1.6);
// all the guests go down one after another, each on a free spot of its own
async function dropCows() {
  if (S.mode !== 'drive' || !S.cows.length) return;
  const at = [],
    big3 = (q) => (q.a.P.r || 1) + 0.35,
    spot = (q, X, Z) => {
      const w = big3(q);
      for (let r = 0; r < 16; r += 0.7)
        for (let i = 0, n = Math.max(1, Math.round(r * 5)); i < n; i++) {
          const a = (i / n) * 6.2832 + r,
            x = X + Math.cos(a) * r,
            z = Z + Math.sin(a) * r;
          if (
            dropOk(x, z, w) &&
            !at.some((e) => Math.hypot(e.x - x, e.z - z) < e.w + w + 0.5) &&
            !HERDS.some((h) => h.on && h.L.some((o) => Math.hypot(o.x - x, o.z - z) < (o.P.r || 1) + w))
          )
            return { x, z, w, q };
        }
      return null;
    };
  const order = [...S.cows].sort((a, b) => big3(b) - big3(a));
  let X = S.x,
    Z = S.z;
  for (const q of order) {
    const e = spot(q, X, Z);
    if (!e) continue;
    if (!at.length) {
      X = e.x;
      Z = e.z;
    }
    at.push(e);
  }
  if (!at.length) {
    sound.no();
    say('Find some grass to land the guests', 2.2);
    return;
  }
  near = null;
  $('act').classList.remove('on');
  const L = [];
  for (const e of at) {
    const { a, H: H2 } = e.q,
      m = a.m;
    await beamOver(e.x, e.z, 4.6, 16);
    S.cows.splice(S.cows.indexOf(e.q), 1);
    cowHud();
    m.visible = true;
    H2.root.add(m);
    sound.pop(4);
    wait(0.2).then(() => farmVoice(a, 0));
    const h = Math.random() * 6.28,
      d = at.length > 2 ? 0.85 : 1.4;
    await tween(d, (u) => {
      const t = local(0, 0.5, 0);
      m.position.set(e.x, lerp(t.y, 0.9, u), e.z);
      m.rotation.set(0, h + (u - 1) * 6, 0);
      m.scale.setScalar(a.k1 * lerp(0.08, 1, Math.min(1, u * 1.7)));
      limbs(a, time, 1 - u * 0.4);
    });
    await tween(
      0.28,
      (u) => {
        m.position.y = lerp(0.9, 0.03, u * u);
        limbs(a, time, 0.5 * (1 - u));
      },
      (u) => u,
    );
    m.rotation.set(0, h, 0);
    m.scale.setScalar(a.k1);
    sound.thud(0.5);
    sound.boing();
    Object.assign(a, { x: e.x, z: e.z, tx: e.x, tz: e.z, h, v: 0, st: 'look', t: 2, k: { n: 'hop', t: 0, h }, out: time });
    L.push(e);
    // each keeps to its own patch, so that they never walk into one another
    const p = e.w + 0.1;
    HERDS.push({ root: H2.root, pen: [e.x - p, e.x + p, e.z - p, e.z + p], L: [a] });
    confetti(V3(e.x, 0.5, e.z), 14);
    T.ray.visible = false;
  }
  await rayOff();
  S.mode = 'drive';
  near = null;
  S.cowT = time;
  if (L.length > 1) {
    sound.yay();
    pop('Everybody out!');
  }
  if (S.cows.length) say('Not enough room for everybody here', 2.2);
}
function cowHome() {
  for (const { a, H: H2 } of S.cows || []) {
    H2.root.add(a.m);
    a.m.visible = true;
    a.m.scale.setScalar(a.k1 || 1);
    a.m.rotation.set(0, 0, 0);
    a.x = clamp(a.x, H2.pen[0], H2.pen[1]);
    a.z = clamp(a.z, H2.pen[2], H2.pen[3]);
    H2.L.push(a);
  }
  if (S.cows) {
    S.cows.length = 0;
    cowHud();
  }
}
{
  const go = () =>
    dropCows().catch((e) => {
      console.error(e);
      S.mode = 'drive';
      busyCam = null;
      S.lev2 = null;
      S.fp = null;
      T.ray.visible = false;
    });
  $('cwb').onclick = go;
  addEventListener('keydown', (e) => {
    if (!e.repeat && e.code === 'KeyG' && T.hover) go();
  });
}
// over a wheat field the saucer leaves its sign: rings and a star pressed into the ears
const cropZ = new THREE.Matrix4(),
  cropQ = new THREE.Matrix4();
function cropCircle(dt) {
  if (!T.hover || !place?.crop) return;
  for (const f of place.crop) {
    if (f.u >= 1) continue;
    const on = S.mode === 'drive' && S.y < 9 && Math.abs(S.x - f.x) < f.w * 0.42 && Math.abs(S.z - f.z) < f.d * 0.5;
    if (!f.u && !on) continue;
    if (!f.u) {
      sound.ray?.(2.5);
      say('A crop circle!', 2.4);
      wait(2.8).then(() => {
        earn(10);
        pop('Crop circle! +10');
        sound.sparkle();
      });
      f.R = Math.min(f.w, f.d) * 0.48;
    }
    f.u = Math.min(1, (f.u || 0) + dt / 3);
    const R = f.R;
    for (const l of f.L) {
      if (l.down) continue;
      const x = l[0] - f.x,
        z = l[1] - f.z,
        r = Math.hypot(x, z) / R,
        a = Math.atan2(z, x);
      if (r > 1 || (a + Math.PI) / 6.2832 > f.u) continue;
      const ring = r > 0.82 || (r > 0.46 && r < 0.6) || r < 0.16,
        star = r < 0.82 && r > 0.16 && Math.abs(Math.sin(a * 3)) < 0.16 + 0.05 / r;
      if (!ring && !star) continue;
      l.down = 1;
      for (const [m, i, s] of l.refs) {
        cropQ.makeRotationAxis(V3(-Math.sin(a + 1.4), 0, Math.cos(a + 1.4)), 1.42).setPosition(0, 0, 0);
        cropZ.copy(s);
        const px = s.elements[12],
          py = s.elements[13],
          pz = s.elements[14];
        cropZ
          .setPosition(0, 0, 0)
          .premultiply(cropQ)
          .setPosition(px, py + 0.04, pz);
        m.setMatrixAt(i, cropZ);
        m.instanceMatrix.needsUpdate = true;
      }
    }
  }
}
function collide() {
  if (T.hover) return hoverHit();
  const kk = T.k,
    pts = [2.3 * kk, 0, -(T.back ? T.back - 0.9 : 2.2) * kk];
  let hit = 0;
  for (const o of pts) {
    const px = S.x + Math.sin(S.h) * o,
      pz = S.z + Math.cos(S.h) * o,
      r = 1.35 * kk;
    let dx = 0,
      dz = 0;
    for (const c of [...W.circles]) {
      const x = px - c.x,
        z = pz - c.z,
        d = Math.hypot(x, z),
        m = r + c.r;
      if (d < m && d > 0.001) {
        if (S.y > (c.top ?? 99) - 0.3) continue;
        if (c.push) {
          shove(c, (x / d) * (m - d), (z / d) * (m - d));
          if (!c.push.stuck || S.strong) {
            if (!S.strong && Math.abs(S.v) > 4.2) S.v -= Math.sign(S.v) * 0.9;
            continue;
          }
        }
        if (c.brk && !c.brk.st && S.mode === 'drive') {
          if (S.y > BR_KIND[c.brk.k].top * c.brk.s) continue;
          if (Math.abs(S.v) > 0.8 && brk.can(c.brk, S)) {
            brk.hit(c.brk, S);
            continue;
          }
        }
        dx += (x / d) * (m - d);
        dz += (z / d) * (m - d);
      }
    }
    for (const H of HERDS)
      if (H.on)
        for (const a of H.L)
          if (a.P.dino && !a.P.baby && S.y < 3) {
            const x = px - a.x,
              z = pz - a.z,
              d = Math.hypot(x, z),
              m = r + a.P.r * 0.8;
            if (d < m && d > 0.001) {
              dx += (x / d) * (m - d);
              dz += (z / d) * (m - d);
            }
          }
    for (const b of [...W.boxes]) {
      if (S.y > (b.top ?? (b.rail ? 1.45 : b.low ? b.low * 2 + 0.2 : 99)) - 0.3) continue;
      const qx = clamp(px, b.x - b.hx, b.x + b.hx),
        qz = clamp(pz, b.z - b.hz, b.z + b.hz),
        x = px - qx,
        z = pz - qz,
        d = Math.hypot(x, z);
      if (d < r && d > 0.001) {
        if (b.brk && !b.brk.st && S.mode === 'drive' && Math.abs(S.v) > 0.8 && brk.can(b.brk, S)) {
          brk.hit(b.brk, S);
          continue;
        }
        dx += (x / d) * (r - d);
        dz += (z / d) * (r - d);
      }
    }
    if (wet(pz, 2.1) && !(big() && Math.abs(px) < 6.2)) {
      if (pz < 95 || !big()) dz -= pz - SEA + 2.1;
      else dz += S2 + 2.1 - pz;
    }
    {
      const o2 = big() && pz > 95,
        mx = o2 ? 96 : W.paths.east ? 216 : W.paths.far ? 150 : 86,
        mn = o2 ? -96 : -84;
      if (px < mn) dx += mn - px;
      if (px > mx) dx -= px - mx;
      if (o2 && pz > 258) dz -= pz - 258;
    }
    for (const t of W.things || [])
      if (!HIDE.brk && !t.st && Math.abs(S.v) > 0.8 && S.y < 1.6 && Math.hypot(px - t.x, pz - t.z) < t.r + 1.15) hitThing(t);
    if (pz < -64) dz += -64 - pz;
    if (dx || dz) {
      S.x += dx;
      S.z += dz;
      const t = (dx * Math.cos(S.h) - dz * Math.sin(S.h)) * o * 0.06;
      S.h += clamp(t, -0.05, 0.05);
      hit = Math.max(hit, Math.hypot(dx, dz));
    }
  }
  if (hit && !(S.strong && hit < 0.02)) {
    const v = Math.abs(S.v);
    S.v *= hit > 0.02 ? 0.82 : 0.97;
    if (v > 1.7 && time - (S.ht || 0) > 0.6) {
      S.ht = time;
      S.v *= -0.25;
      sound.bump(clamp(v / 14, 0.25, 1.15));
      S.jolt = -40;
      SP.pv += 1.1;
      S.shake = 0.3;
    }
  }
  for (const e of phys.o)
    if (
      e.b.sleepState !== 2 &&
      e.tag !== 'litter' &&
      e.tag !== 'junk' &&
      e.tag !== 'spill' &&
      Math.abs(S.v) > 2 &&
      Math.hypot(e.m.position.x - S.x, e.m.position.z - S.z) < 4.2 &&
      time - (e.hit || 0) > 1.2 &&
      e.b.velocity.length() > 2
    ) {
      e.hit = time;
      e.tag === 'ball' ? sound.boing() : sound.thud(0.6);
      if (!e.paid) {
        e.paid = 1;
        earn(1);
      }
    }
}

// ---------- washing: foam, sponge, water
const _v0 = V3(),
  _v1 = V3();
const foam = [];
{
  const j = (q) => (Math.random() - 0.5) * q,
    put = (x, y, z, n) =>
      foam.push({
        p: V3(x + (n[0] ? 0 : j(0.26)), y + (n[1] === 1 ? 0 : j(0.26)), z + (Math.abs(n[2]) === 1 ? 0 : j(0.26))),
        n: V3(...n).normalize(),
        t: 0,
        k: 0,
        r: 0,
        y: 0,
        s: 0.75 + Math.random() * 0.7,
        o: [0, 1, 2].map(() =>
          new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)),
        ),
        d: [0, 1, 2].map((i) => V3(j(i ? 0.5 : 0.1), j(i ? 0.5 : 0.1), j(i ? 0.5 : 0.1))),
        a: Math.random() * 6,
      });
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 5; j++)
      for (const q of [1, -1]) {
        const z = -2.7 + i * 0.44,
          y = 0.72 + j * 0.47;
        if (z > 0.9 && z < 1.8 && y > 1.2) continue;
        put(q * 1.16, y, z, [q, 0.1, 0]);
      }
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) put(-0.9 + j * 0.6, 2.68, -2.4 + i * 0.42, [0, 1, 0]);
  for (let j = 0; j < 4; j++) for (const z of [2.0, 2.55]) put(-0.85 + j * 0.57, 2.95, z, [0, 1, 0]);
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 5; i++) {
      put(-0.95 + j * 0.475, 0.75 + i * 0.45, i > 2 ? 3.22 - (i - 2) * 0.11 : 3.28, [0, 0.1, 1]);
      put(-0.9 + j * 0.45, 0.8 + i * 0.42, -2.95 + i * 0.06, [0, 0.1, -1]);
    }
}
const lump = (() => {
  const L = [];
  for (let i = 0; i < 9; i++) {
    const y = 1 - (2 * (i + 0.5)) / 9,
      a = i * 2.4,
      r = Math.sqrt(1 - y * y),
      k = 0.38 + ((i * 37) % 7) * 0.035;
    L.push(lumpy(k, 1).translate(Math.cos(a) * r * 0.55, y * 0.55, Math.sin(a) * r * 0.55));
  }
  L.push(lumpy(0.72, 1));
  const g = mergeGeometries(L),
    P = g.attributes.position,
    N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    _v0.fromBufferAttribute(P, i).normalize().multiplyScalar(0.55).add(_v1.fromBufferAttribute(N, i)).normalize();
    N.setXYZ(i, _v0.x, _v0.y, _v0.z);
  }
  return g;
})();
const foam0 = [...foam],
  FM = 300 * 3,
  foamM = new THREE.InstancedMesh(
    lump,
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, emissive: '#cfeaff', emissiveIntensity: 0.16 }),
    FM,
  );
foamM.frustumCulled = false;
foamM.castShadow = foamM.receiveShadow = true;
foamM.visible = false;
T.body.add(foamM);
const linkMud = () => {
  foamM.count = foam.length * 3;
  T.spots.forEach((s) => {
    let b = 0,
      d = 9;
    foam.forEach((f, i) => {
      const q = f.p.distanceTo(s.p);
      if (q < d) {
        d = q;
        b = i;
      }
    });
    s.f = b;
  });
};
linkMud();
const TOOL = makeTools(),
  sponge = TOOL.sponge,
  spl = new Splash(scene, 0.085);
for (const o of [TOOL.foam, TOOL.water, sponge]) scene.add(o);
let gun = TOOL.foam;
const gunOn = (s) => {
  TOOL.foam.visible = s === 0;
  TOOL.water.visible = s === 2;
  sponge.visible = s === 1;
  gun = s === 2 ? TOOL.water : TOOL.foam;
};
{
  const q = makeProps();
  q.position.set(WASH.x + 0.4, 0.05, WASH.z - 5.1);
  q.rotation.y = 0.5;
  (W.home.palms.parent || scene).add(dry(q));
}
const jet = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 34, 26, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), jetMat());
jet.visible = false;
jet.frustumCulled = false;
jet.userData.noAO = true;
jet.renderOrder = 4;
scene.add(jet);
const pool = new THREE.Mesh(new THREE.CircleGeometry(4.15, 44).rotateX(-Math.PI / 2), W.water.puddleMat);
pool.position.set(WASH.x, 0.078, WASH.z);
pool.visible = false;
scene.add(pool);
const wv = V3(),
  wq = new THREE.Vector3(),
  HIT = V3(),
  HN = V3(0, 0, 1);
let lpx = 0,
  lpy = 0;
function wash(dt) {
  S.h += dt * 0.5;
  const st = S.ws,
    px = ptr.x,
    py = ptr.y,
    rad = Math.max(88, Math.min(vp.w, vp.h) * 0.17),
    mv = Math.hypot(px - lpx, py - lpy);
  lpx = px;
  lpy = py;
  T.body.updateWorldMatrix(true, false);
  const nm = new THREE.Matrix3().getNormalMatrix(T.body.matrixWorld);
  let near2 = null,
    nd2 = 1e9,
    act2 = false;
  const touch = [];
  for (const f of foam) {
    wq.copy(f.n).applyMatrix3(nm).normalize();
    wv.copy(f.p).applyMatrix4(T.body.matrixWorld);
    if (wq.dot(HP.copy(cam.position).sub(wv)) < 0) continue;
    const X = wv.x,
      Y = wv.y,
      Z = wv.z;
    wv.project(cam);
    const d = Math.hypot(((wv.x + 1) / 2) * vp.w - px, ((1 - wv.y) / 2) * vp.h - py);
    if (d < nd2) {
      nd2 = d;
      near2 = f;
      HP.set(X, Y, Z);
      S.hx = X;
      S.hy = Y;
      S.hz = Z;
      S.nx = wq.x;
      S.ny = wq.y;
      S.nz = wq.z;
    }
    if (d < rad) touch.push(f);
  }
  if (near2) {
    const k = Math.min(1, dt * 16);
    HIT.lerp(wv.set(S.hx, S.hy, S.hz), k);
    HN.lerp(wv.set(S.nx, S.ny, S.nz), k).normalize();
  }
  act2 = ptr.on && touch.length > 0;
  S.wi = act2 ? 0 : (S.wi || 0) + dt;
  if (act2 && st === 0) {
    for (const f of touch) if (f.t < 1) f.t = Math.min(1, f.t + dt * 4.5);
    if (time - (S.wt || 0) > 0.1) {
      S.wt = time;
      sound.foam();
    }
    for (let i = 0; i < 2; i++) puff(HIT, '#ffffff', { up: 1.6, sp: 2.6, size: 0.08, life: 0.7, g: 3 });
  }
  if (act2 && st === 1) {
    const k = Math.min(1.6, mv * 0.035);
    if (k > 0.05) {
      for (const f of touch) f.r = Math.min(1, f.r + k * dt * 9 + 0.02);
      if (time - (S.wt || 0) > 0.16) {
        S.wt = time;
        sound.scrub();
      }
      if (Math.random() < 0.5) bubble(HIT);
      T.spots.forEach((q) => {
        if (q.t > 0 && foam[q.f].r > 0.5) {
          q.t = 0;
          sound.pop(Math.floor(Math.random() * 6));
        }
      });
    }
  }
  if (act2 && st === 2) {
    for (const f of touch) f.t = Math.max(0, f.t - dt * 3.2);
    if (time - (S.wt || 0) > 0.11) {
      S.wt = time;
      sound.water();
    }
    spl.hit(HIT, HN, 6);
    for (let i = 0; i < 2; i++) {
      const f = touch[Math.floor(Math.random() * touch.length)];
      spl.run(T.body, f.p, f.n);
    }
    if (Math.random() < 0.5) puff(HIT.clone().add(V3(0, -0.4, 0)), '#ffffff', { up: 0.2, sp: 0.5, size: 0.12, life: 0.8, g: 5 });
    smoke.add(HIT, { c: '#eafaff', s: 0.13, a: 0.1, life: 0.35, vy: 0.2, sp: 1.8 });
  }
  let n = 0;
  for (const f of foam) n += st === 0 ? f.t > 0.55 : st === 1 ? f.r > 0.9 : f.t < 0.2;
  const g = Math.min(1, n / foam.length / 0.86);
  S.wp = Math.max(S.wp, g);
  $('bar').style.width = S.wp * 100 + '%';
  if (st === 1) {
    sponge.position.copy(HIT).addScaledVector(HN, 0.42);
    sponge.scale.setScalar(1.15);
    sponge.quaternion.setFromUnitVectors(wv.set(0, 1, 0), HN);
    if (act2) sponge.position.addScaledVector(wv.set(HN.z, 0, -HN.x), Math.sin(time * 26) * 0.05);
  } else {
    gun.position
      .copy(cam.position)
      .add(
        wv
          .set(vp.h > vp.w ? 0.42 : 0.92, -0.56 + (act2 ? Math.sin(time * 47) * 0.004 : 0), -2.0 + (act2 ? 0.03 : 0))
          .applyQuaternion(cam.quaternion),
      );
    gun.lookAt(HIT);
    gun.updateMatrixWorld();
    jet.visible = act2;
    if (act2) {
      const o = wv.copy(gun.userData.tip).applyMatrix4(gun.matrixWorld).clone(),
        L = o.distanceTo(HIT);
      jet.position.copy(o);
      jet.lookAt(HIT);
      jet.scale.set(st ? 0.17 : 0.2, st ? 0.17 : 0.15, L);
      jet.material.uniforms.t.value = time;
      jet.material.uniforms.f.value = st ? 0 : 1;
    }
  }
  const hand = $('hand');
  hand.classList.toggle('on', S.wi > 2.2);
  if (S.wi > 2.2) {
    hand.style.opacity = 1;
    hand.style.transform = `translate(${vp.w * (0.5 + 0.16 * Math.sin(time * 2.6))}px,${vp.h * (0.5 + 0.08 * Math.cos(time * 5.2))}px)`;
  }
  if (S.wp >= 1) {
    hand.classList.remove('on');
    if (st === 0) foam.forEach((f) => (f.t = 1));
    if (st === 1) {
      foam.forEach((f) => (f.r = 1));
      T.spots.forEach((q) => (q.t = 0));
    }
    if (st === 2) foam.forEach((f) => (f.t = 0));
    sound.sparkle();
    jet.visible = false;
    washStage();
  }
}
const bub = [],
  BN = 80,
  bubM = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 26, 18),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: W.water.time },
      vertexShader: `varying vec3 n,v,o;uniform float t;void main(){vec4 q=instanceMatrix*vec4(position,1.);vec3 c=instanceMatrix[3].xyz;float s=length(instanceMatrix[0].xyz);q.xyz+=normal*s*.05*sin(t*5.+c.x*9.+position.y*3.);vec4 m=viewMatrix*q;n=normalize(mat3(viewMatrix)*normal);v=normalize(-m.xyz);o=position+c;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `varying vec3 n,v,o;uniform float t;void main(){vec3 N=normalize(n);float f=1.-max(dot(N,v),0.),k=f*f;float w=o.y*2.2+sin(o.x*3.+t*.8)*.6+sin(o.z*4.-t*.6)*.5+f*3.4;vec3 film=.55+.45*cos(6.2832*(w*.55+vec3(0.,.33,.67)));vec3 c=mix(vec3(.80,.95,1.),film,.62);float a=.05+.80*pow(f,2.4);vec3 L=normalize(vec3(-.45,.65,.60));float s1=smoothstep(.955,.985,dot(N,L)),s2=smoothstep(.97,.99,dot(N,-L*vec3(1.,1.,-1.)))*.6,win=smoothstep(.80,.96,dot(N,normalize(vec3(-.3,.75,.6))))*.20;c=mix(c,vec3(1.),clamp(s1+s2,0.,1.));a=clamp(a+s1+s2+win,0.,.95);gl_FragColor=vec4(c*1.15,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
    BN,
  );
bubM.renderOrder = 6;
bubM.frustumCulled = false;
scene.add(bubM);
const bubble = (p) => {
  if (bub.length < BN)
    bub.push({
      p: p.clone().add(V3((Math.random() - 0.5) * 0.5, 0.1, (Math.random() - 0.5) * 0.5)),
      s: 0.06 + Math.random() * 0.16,
      t: 0,
      a: Math.random() * 6,
      l: 2 + Math.random() * 2.5,
    });
};
function tickFoam(dt) {
  let any = 0;
  foam.forEach((f, i) => {
    f.k += (f.t - f.k) * Math.min(1, dt * 9);
    f.y = f.t < 0.5 && f.k > 0.02 ? f.y + dt * 1.1 : 0;
    any = Math.max(any, f.k);
    const sq = 1 - 0.42 * f.r;
    for (let q = 0; q < 3; q++) {
      const r = Math.max(0.0001, f.k * f.s * (q ? 0.15 : 0.25) * sq * (1 + Math.sin(time * 1.7 + f.a + q) * 0.05));
      _v.copy(f.p).addScaledVector(f.n, 0.02 + r * 0.15);
      if (q) _v.add(wq.copy(f.d[q]).addScaledVector(f.n, -wq.dot(f.n)));
      _v.y -= f.y * 0.8;
      foamM.setMatrixAt(i * 3 + q, _m.compose(_v, f.o[q], _s.set(r, r, r)));
    }
  });
  foamM.visible = any > 0.02;
  if (foamM.visible) foamM.instanceMatrix.needsUpdate = true;
  for (let i = bub.length - 1; i >= 0; i--) {
    const b = bub[i];
    b.t += dt;
    b.p.y += dt * 0.7;
    b.p.x += Math.sin(b.t * 2 + b.a) * dt * 0.5;
    if (b.t > b.l) {
      bub.splice(i, 1);
      for (let q = 0; q < 5; q++) puff(b.p, '#eaf8ff', { up: 1.2, sp: 2.4, size: 0.022, life: 0.35, g: 6 });
      if (S.mode === 'wash') sound.tick();
    }
  }
  if (
    W.name !== 'garage' &&
    Math.hypot(S.x - WASH.x, S.z - WASH.z) < 40 &&
    Math.random() < dt * (S.mode === 'wash' ? 6 : 2.6) &&
    bub.length < BN - 20
  ) {
    bubble(V3(WASH.x + (Math.random() - 0.5) * 6, 0.3 + Math.random() * 2.2, WASH.z + (Math.random() - 0.5) * 7.4));
    bub.at(-1).l = 4 + Math.random() * 4;
    bub.at(-1).s *= 1.35;
  }
  for (let i = 0; i < BN; i++) {
    const b = bub[i],
      r = b ? b.s * Math.min(1, b.t * 5) : 0;
    bubM.setMatrixAt(i, _m.compose(b ? b.p : _v, _q, _s.set(r, r, r)));
  }
  bubM.instanceMatrix.needsUpdate = true;
  bubM.visible = bub.length > 0;
  const wet = (S.mode === 'wash' && S.ws === 2) || S.spinB;
  S.pool = lerp(S.pool || 0, wet ? 1 : 0, Math.min(1, dt * (wet ? 0.8 : 0.25)));
  pool.visible = S.pool > 0.03 && W.name !== 'garage';
  pool.scale.setScalar(Math.max(0.01, S.pool));
  W.brush.forEach((b, i) => {
    b.userData.o.rotation.y += dt * (S.spinB ? 13 : 0.25) * (i ? -1 : 1);
  });
}
const _v = V3();

// ---------- camera
const cp = V3(20, 9, 44),
  ct = V3(8, 2, 24),
  P1 = V3(),
  P2 = V3();
let fov = 50;
function camera(dt) {
  const por = vp.h > vp.w,
    k = por ? 1.35 : 1;
  let sm = 4.5;
  const L = (x, y, z) => {
    const c = Math.cos(S.h),
      s = Math.sin(S.h);
    return V3(S.x + x * c + z * s, y, S.z - x * s + z * c);
  };
  const clear = (p) =>
    (T.hover && S.y > 2.5) ||
    (!W.boxes.some((b) => !b.rail && Math.abs(p.x - b.x) < b.hx + 1 && Math.abs(p.z - b.z) < b.hz + 1) &&
      (S.z < SEA ? p.z < SEA + 14 : S.z < S2 || p.z > S2 - 14));
  const tall = W.circles.filter((c) => c.r > 0.28 && c.r < 0.95 && !c.sea),
    seen = (p, q) =>
      clear(p) &&
      !tall.some((c) => {
        const dx = q.x - p.x,
          dz = q.z - p.z,
          u = clamp(((c.x - p.x) * dx + (c.z - p.z) * dz) / (dx * dx + dz * dz), 0, 0.8);
        return Math.hypot(p.x + dx * u - c.x, p.z + dz * u - c.z) < (u < 0.45 ? 3 : 1.2);
      });
  // picks a side from which the thing is really visible and moves on if something gets in the way
  const hid = (p, q, self) => {
    const dx = q.x - p.x,
      dz = q.z - p.z,
      n = 14;
    for (let i = 1; i < n; i++) {
      const u = i / n,
        x = p.x + dx * u,
        z = p.z + dz * u,
        y = lerp(p.y, q.y, u);
      if (W.boxes.some((b) => !b.low && !b.rail && Math.abs(x - b.x) < b.hx + 0.3 && Math.abs(z - b.z) < b.hz + 0.3 && y < 7.5))
        return true;
      if (tall.some((c) => Math.hypot(x - c.x, z - c.z) < (y > 2 ? 1.5 : 0.5))) return true;
      if ((W.things || []).some((t) => !t.st && t.k === 'stall' && Math.hypot(x - t.x, z - t.z) < 1.8 && y < 3)) return true;
      if (!self) continue;
      const G = S.pose0 || S,
        ax = x - G.x,
        az = z - G.z,
        f = ax * Math.sin(G.h) + az * Math.cos(G.h),
        l = ax * Math.cos(G.h) - az * Math.sin(G.h);
      if (Math.abs(l) < 1.25 * T.k && Math.abs(f) < 3.3 * T.k && y < 3 * T.k) return true;
    }
    return false;
  };
  const look3 = (q, R3, y, A3, self, f = q) => {
    const key = busyCam + S.shotId,
      at = (a) => V3(f.x + Math.sin(a) * R3, y + (S.oy || 0), f.z + Math.cos(a) * R3);
    if (S.shot?.k !== key) {
      const H0 = (S.pose0 || S).h;
      let i = A3.findIndex((a) => clear(at(H0 + a)) && !hid(at(H0 + a), q, self));
      S.shot = { k: key, a: H0 + A3[Math.max(0, i)], t: time };
      S.orbit = 0;
      S.oy = 0;
    }
    const o = S.shot;
    if (time - o.t > 0.3) {
      o.t = time;
      const c0 = o.a + S.orbit;
      if (time - (S.ut || -9) > 2.5 && (!clear(at(c0)) || hid(at(c0), q, self))) {
        let b = null,
          d = 9;
        for (let i = 1; i < 16; i++) {
          const a = c0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.39;
          if (Math.abs(a - c0) < d && clear(at(a)) && !hid(at(a), q, self)) {
            d = Math.abs(a - c0);
            b = a;
          }
        }
        if (b != null) {
          o.a = b;
          S.orbit = 0;
        }
      }
    }
    o.s = o.s == null ? o.a : o.s + Math.atan2(Math.sin(o.a - o.s), Math.cos(o.a - o.s)) * Math.min(1, dt * 3);
    P1.copy(at(o.s + S.orbit));
    if (S.z < SEA && P1.z > SEA + 12) P1.z = SEA + 12;
    if (S.z > S2 && P1.z < S2 - 12) P1.z = S2 - 12;
  };
  const best = (q, L2) => {
    if (S.shot?.k !== busyCam || S.shot.m !== S.shotId) {
      S.shot = {
        k: busyCam,
        m: S.shotId,
        i: Math.max(
          0,
          L2.findIndex((o) => seen(L(o[0] * k, o[1], o[2] * k), q)),
        ),
      };
    }
    const o = L2[S.shot.i];
    P1.copy(L(o[0] * k, o[1], o[2] * k));
  };
  if (S.mode === 'title') {
    const a = Math.PI - 0.35 + Math.sin(time * 0.22) * 0.5;
    P1.set(S.x + Math.sin(a) * 10.5 * k, 3.6 + Math.sin(time * 0.3) * 0.5, S.z + Math.cos(a) * 10.5 * k);
    P2.set(S.x, por ? 2.4 : 1.7, S.z);
    sm = 2;
  } else if (
    busyCam === 'arm' &&
    S.binG?.parent === scene &&
    Math.hypot(S.binG.position.x - L(...T.cam).x, S.binG.position.z - L(...T.cam).z) > 3.6
  ) {
    // both the running bin and the truck
    const a = L(...T.cam),
      q = S.binG.position,
      d = Math.hypot(q.x - a.x, q.z - a.z),
      f = V3((a.x + q.x) / 2, 1.2, (a.z + q.z) / 2),
      bin = V3(q.x, 0.8, q.z);
    if (!S.runA || S.runA.id !== S.shotId) {
      let b0 = null;
      for (let i = 0; i < 18; i++) {
        const an =
            Math.atan2(q.x - S.x, q.z - S.z) +
            [1.2, -1.2, 0.9, -0.9, 1.57, -1.57, 0.6, -0.6, 2, -2, 0.3, -0.3, 2.4, -2.4, 2.8, -2.8, 0, 3.1][i],
          R1 = 8.5 + d * 0.55,
          p = V3(f.x + Math.sin(an) * R1, 5.2, f.z + Math.cos(an) * R1);
        if (clear(p) && !hid(p, bin, 1) && !hid(p, a)) {
          b0 = an;
          break;
        }
        b0 ??= null;
      }
      S.runA = { id: S.shotId, a: b0 ?? S.h + 0.8 };
    }
    const R1 = (8.0 + d * 0.6) * (por ? 1.25 : 1);
    P1.set(f.x + Math.sin(S.runA.a) * R1, 4.4 + d * 0.14, f.z + Math.cos(S.runA.a) * R1);
    P2.copy(f);
    sm = 3.4;
  } else if (busyCam === 'arm') {
    const f = L(...T.cam);
    {
      const y = S.binG ? S.binG.getWorldPosition(P2).y : 0;
      S.hib = lerp(S.hib || 0, clamp(y - 1.3, 0, 3.4), Math.min(1, dt * 3));
      f.y += S.hib * 0.52;
    }
    look3(
      f,
      ((T.car === 2 ? 8 : 8.2) + S.hib * 0.75) * k,
      T.car === 2 ? 4.3 : 3.7,
      T.car === 16
        ? [2.3, -2.3, 2.7, -2.7, 1.9, -1.9]
        : T.car === 2 || T.car === 13
          ? [1.75, 1.4, 2.1, 2.5, 1.05, 0.7]
          : [0.85, 0.45, 1.3, 1.7, 0.15, 2.1],
      1,
    );
    P2.copy(f);
    sm = 3.2;
  } else if (busyCam === 'photo') {
    const a = S.h + PHO.a + S.orbit,
      e = clamp(0.26 + (S.oy || 0) * 0.16, 0.03, 1.2),
      r = 9.4 * PHO.z * k,
      y = T.hover ? S.y : 0;
    P1.set(S.x + Math.sin(a) * Math.cos(e) * r, 1.4 + y + Math.sin(e) * r, S.z + Math.cos(a) * Math.cos(e) * r);
    P2.set(S.x, 1.55 + y, S.z);
    sm = 7;
  } else if (busyCam === 'beam') {
    const m = S.fp || V3(S.x, 0, S.z),
      f = V3(m.x, 1.7 + S.y * 0.6, m.z);
    look3(V3(m.x, 1.5, m.z), (9.4 + S.y * 0.95) * k, 3.6 + S.y * 0.55, [0.6, 1.1, -0.6, 1.7, -1.1, 2.3, -1.7, 3.0], 0, f);
    P2.copy(f);
    sm = 2.6;
  } else if (busyCam === 'man') {
    const m = S.fp || (man.parent === scene ? man.position : L(1.5, 0, 2)),
      f = V3(lerp(S.x, m.x, 0.72), 1.3, lerp(S.z, m.z, 0.72));
    look3(V3(m.x, 1, m.z), 8.2 * k, 4.3, [0.5, 1.1, -0.2, 1.7, -0.8, 2.3, -1.5, 3.0], 1, f);
    P2.copy(f);
    sm = 3.0;
  } else if (busyCam === 'game' && MG.on) {
    MG.on.cam(P1, P2, por);
    sm = 3.2;
  } else if (busyCam === 'dump') {
    const q = S.mode === 'dump' || (S.dumping && S.z < -46);
    P1.set(
      DUMP.x + (q ? (por ? 7.5 : 10.5) : 12) * (por ? 1 : k),
      q ? (por ? 12 : 5.6) : 6.6,
      q ? (por ? -29.5 : -42.2) : -39 + 3 * k,
    );
    P2.set(q ? DUMP.x + (por ? 5 : 4.4) : lerp(S.x, DUMP.x, 0.5), q ? 1.4 : 1.9, q ? -53 : lerp(S.z, -50, 0.4));
    sm = 2.6;
  } else if (busyCam === 'talk') {
    ADV.cam(P1, P2, por);
    sm = 3.2;
  } else if (busyCam === 'wash') {
    P1.set(WASH.x + (por ? 14 : 8.8), por ? 4.4 : 3.9, WASH.z);
    P2.set(WASH.x, 1.55, WASH.z);
    sm = 3;
  } else if (busyCam === 'garage') {
    P1.set(GX + (por ? 10 : 6.7), por ? 4.9 : 3.6, GZ + (por ? 11.8 : 7.5));
    P2.set(GX + (por ? 0 : -0.5), por ? 0.1 : 0.35, GZ);
    sm = 4;
  } else {
    S.idle += dt;
    if (Math.abs(S.v) > 2 && S.idle > 1.2) S.orbit *= Math.pow(0.25, dt);
    const m = [
        [9.6, 5.3, 1.9],
        [15, 11, 1.2],
        [6.8, 2.7, 2.1],
      ][S.camMode],
      a = S.h + Math.PI + S.orbit;
    S.oy = (S.oy || 0) * Math.pow(Math.abs(S.v) > 2 && S.idle > 1.2 ? 0.2 : 1, dt);
    P1.set(S.x + Math.sin(a) * m[0] * k, Math.max(1.4, m[1] * (por ? 1.15 : 1) + S.oy), S.z + Math.cos(a) * m[0] * k);
    P2.set(S.x + Math.sin(S.h) * 3.2, m[2], S.z + Math.cos(S.h) * 3.2);
    if (Math.abs(S.orbit) > 0.3) P2.set(S.x, m[2], S.z);
    for (let q = 0; q < 12 && !clear(P1); q++) {
      P1.x = lerp(P1.x, S.x, 0.09);
      P1.z = lerp(P1.z, S.z, 0.09);
      P1.y += 0.22;
    }
    if (!T.hover) {
      if (S.z < SEA && P1.z > SEA + 12) P1.z = SEA + 12;
      if (S.z > S2 && P1.z < S2 - 12) P1.z = S2 - 12;
    }
  }
  if (!busyCam && S.mode !== 'title') {
    S.cy = lerp(S.cy || 0, Math.max(0, S.y - (T.hover ? 0 : 1)), Math.min(1, dt * 7));
    if (T.hover) {
      P1.y += S.cy * 1.02 + Math.min(3, S.cy * 0.16);
      P2.y += S.cy * 0.98 - Math.min(2.4, S.cy * 0.1);
      const h = S.mode === 'drive' && S.camMode !== 1 ? 1 + Math.min(0.45, S.cy * 0.03) : 1;
      P1.x = S.x + (P1.x - S.x) * h;
      P1.z = S.z + (P1.z - S.z) * h;
    } else {
      P1.y += S.cy * 0.7;
      P2.y += S.cy * 0.95;
    }
  }
  if (S.hl > 0.01 && !busyCam) {
    P1.y = Math.max(P1.y + S.hl, hill(P1.x, P1.z) + 2);
    P2.y += hill(S.x, S.z + Math.cos(S.h) * 3.2);
  }
  const e = 1 - Math.exp(-sm * dt);
  {
    const px = S.px ?? S.x,
      pz = S.pz ?? S.z,
      x = cp.x - px,
      z = cp.z - pz,
      a0 = Math.atan2(x, z),
      a1 = Math.atan2(P1.x - S.x, P1.z - S.z),
      da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)),
      r = lerp(Math.hypot(x, z), Math.hypot(P1.x - S.x, P1.z - S.z), e),
      an = a0 + da * e;
    cp.set(S.x + Math.sin(an) * r, lerp(cp.y, P1.y, e), S.z + Math.cos(an) * r);
    S.px = S.x;
    S.pz = S.z;
  }
  ct.lerp(P2, 1 - Math.exp(-(sm + 2) * dt));
  cam.position.copy(cp);
  if (S.mode !== 'title' && (!busyCam || busyCam === 'arm' || busyCam === 'man' || busyCam === 'photo')) {
    let n = 0;
    const o = V3();
    for (; n < 16; n++) {
      o.copy(cp);
      const w = 1 - Math.pow(0.92, n);
      o.x = lerp(o.x, S.x, w);
      o.z = lerp(o.z, S.z, w);
      if (clear(o)) break;
    }
    S.pull = lerp(S.pull || 0, n, 1 - Math.exp(-(n > (S.pull || 0) ? 14 : 3) * dt));
    const w = 1 - Math.pow(0.92, S.pull);
    cam.position.x = lerp(cp.x, S.x, w);
    cam.position.z = lerp(cp.z, S.z, w);
    cam.position.y += S.pull * 0.24;
  } else S.pull = 0;
  if (S.shake > 0) {
    S.shake -= dt;
    cam.position.y += Math.sin(time * 60) * S.shake * 0.22 * (S.shk || 1);
    if (S.shk > 1) cam.position.x += Math.sin(time * 47) * S.shake * 0.14;
    if (S.shake <= 0) S.shk = 1;
  }
  {
    let ty = ct.y;
    if (RL.on) {
      const a = alt(S.x, S.z);
      S.gh = S.gh == null ? a : S.gh + (a - S.gh) * Math.min(1, dt * 7);
      const x0 = cam.position.x,
        z0 = cam.position.z,
        y0 = cam.position.y + S.gh;
      ty += S.gh;
      let up = Math.max(0, alt(x0, z0) + 1.5 - y0);
      for (let i = 1; i < 14; i++) {
        const u = i / 14,
          q = alt(lerp(x0, ct.x, u), lerp(z0, ct.z, u)) + 0.7 - lerp(y0, ty, u);
        if (q > 0 && u < 0.9) up = Math.max(up, q / (1 - u));
      }
      S.gup = lerp(S.gup || 0, Math.min(up, 16), Math.min(1, dt * (up > (S.gup || 0) ? 9 : 2.2)));
      cam.position.y = y0 + S.gup;
    }
    cam.lookAt(ct.x, ty, ct.z);
  }
  const f = S.mode === 'drive' ? 50 + clamp(S.v, 0, 22) * 0.8 : 46;
  fov += (f - fov) * e;
  cam.fov = por ? fov + 12 : fov;
  cam.updateProjectionMatrix();
  const tx = S.x + Math.sin(S.h) * 9 * (S.mode === 'drive' ? 1 : 0),
    tz = S.z + Math.cos(S.h) * 9 * (S.mode === 'drive' ? 1 : 0),
    g = 60 / 2048;
  sunAt(tx, RL.on ? (S.gh ?? alt(S.x, S.z)) : 0, tz);
}

// how high the round picture has to float so that nothing pokes through it
function iconY(g) {
  const x = g.x,
    z = g.z + (g.z > 100 ? 0 : g.z > 0 ? 2.4 : -2.4),
    T3 = new THREE.Triangle(),
    P = V3(),
    M = new THREE.Matrix4(),
    I = new THREE.Matrix4(),
    v = [V3(), V3(), V3()],
    L = [];
  g.g.updateWorldMatrix(true, true);
  g.g.traverseVisible((o) => {
    if (!o.isMesh || o.material?.visible === false) return;
    const q = o.geometry,
      A = q.attributes.position,
      ix = q.index,
      n = ix ? ix.count : A.count;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      M.copy(o.matrixWorld);
      if (o.isInstancedMesh) {
        o.getMatrixAt(k, I);
        M.multiply(I);
      }
      for (let i = 0; i < n; i += 3) {
        for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(A, ix ? ix.getX(i + j) : i + j).applyMatrix4(M);
        const x0 = Math.min(v[0].x, v[1].x, v[2].x),
          x1 = Math.max(v[0].x, v[1].x, v[2].x),
          z0 = Math.min(v[0].z, v[1].z, v[2].z),
          z1 = Math.max(v[0].z, v[1].z, v[2].z);
        if (x0 > x + 1.55 || x1 < x - 1.55 || z0 > z + 1.55 || z1 < z - 1.55) continue;
        L.push([v[0].clone(), v[1].clone(), v[2].clone()]);
      }
    }
  });
  let y = 4.6;
  for (; y < 14; y += 0.3) {
    const free = L.every(([a, b, c]) => {
      if (Math.min(a.y, b.y, c.y) > y + 2 || Math.max(a.y, b.y, c.y) < y - 2) return true;
      T3.set(a, b, c);
      return T3.closestPointToPoint(P.set(x, y, z), v[0]).distanceTo(P) > 1.75;
    });
    if (free) break;
  }
  return y;
}
// ---------- a photo: no buttons, the camera turns round the car, the picture can be kept
const PHO = { z: 1, a: 0 };
function photoOn() {
  if (S.mode !== 'drive' || (S.fl > 0 && !T.hover)) return;
  S.mode = 'photo';
  S.v = 0;
  S.pg = S.pb = 0;
  nitro(0);
  busyCam = 'photo';
  PHO.z = 1;
  PHO.a = Math.PI + 0.7;
  S.orbit = 0;
  S.oy = 0;
  document.body.classList.add('photo');
  sound.pop(4);
  say('Turn the camera and take a picture!', 2.4);
}
function photoOff() {
  if (S.mode !== 'photo') return;
  S.mode = 'drive';
  busyCam = null;
  S.orbit = 0;
  S.oy = 0;
  document.body.classList.remove('photo');
  $('pcard').classList.remove('on');
  sound.pop(1);
}
function shutter() {
  if (S.mode !== 'photo') return;
  mark.visible = guide.visible = false;
  draw();
  const c = $('c'),
    k = Math.min(1, 1600 / Math.max(c.width, c.height)),
    o = document.createElement('canvas');
  o.width = Math.round(c.width * k);
  o.height = Math.round(c.height * k);
  o.getContext('2d').drawImage(c, 0, 0, o.width, o.height);
  sound.noise(0.05, 4200, 0.3);
  wait(0.07).then(() => sound.noise(0.06, 2600, 0.22));
  const f = $('pfl');
  f.classList.remove('on');
  void f.offsetWidth;
  f.classList.add('on');
  const u = o.toDataURL('image/jpeg', 0.92);
  PHO.u = u;
  $('pimg').src = u;
  $('pcard').classList.add('on');
}
async function savePhoto() {
  if (!PHO.u) return;
  sound.sparkle();
  try {
    const b = Uint8Array.from(atob(PHO.u.split(',')[1]), (c) => c.charCodeAt(0)),
      f = new File([b], 'clean-bay.jpg', { type: 'image/jpeg' });
    if (TOUCHY && navigator.canShare?.({ files: [f] })) {
      await navigator.share({ files: [f] });
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f);
    a.download = 'clean-bay.jpg';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    say('Picture saved!', 1.8);
  } catch (e) {
    if (e.name !== 'AbortError') say('Press and hold the picture to save it', 2.8);
  }
}
{
  $('pho').onclick = photoOn;
  $('pshot').onclick = shutter;
  $('pclose').onclick = photoOff;
  $('psave').onclick = savePhoto;
  $('px').onclick = photoOff;
  $('pback').onclick = () => {
    $('pcard').classList.remove('on');
    sound.pop();
  };
  $('c').addEventListener(
    'wheel',
    (e) => {
      if (S.mode === 'photo') PHO.z = clamp(PHO.z * Math.exp(e.deltaY * 0.0012), 0.45, 2.4);
    },
    { passive: true },
  );
  let t = new Map(),
    d0 = 0;
  const c = $('c');
  c.addEventListener('pointerdown', (e) => {
    t.set(e.pointerId, [e.clientX, e.clientY]);
    d0 = 0;
  });
  addEventListener('pointermove', (e) => {
    if (!t.has(e.pointerId)) return;
    t.set(e.pointerId, [e.clientX, e.clientY]);
    if (S.mode !== 'photo' || t.size !== 2) return;
    const [a, b] = [...t.values()],
      d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (d0) PHO.z = clamp((PHO.z * d0) / d, 0.45, 2.4);
    d0 = d;
  });
  for (const n of ['pointerup', 'pointercancel'])
    addEventListener(n, (e) => {
      t.delete(e.pointerId);
      d0 = 0;
    });
}
// ---------- frame
function step(dt) {
  S.dt = dt;
  {
    const w = W.name === 'mount' && PL.mount ? PL.mount.H : null;
    if (!!w !== RL.on) setRelief(w);
  }
  brk.tick(dt, S, T.k);
  time += dt;
  for (let i = tw.length - 1; i >= 0; i--) {
    const q = tw[i];
    q.t += dt;
    const u = q.d > 0 ? Math.min(1, q.t / q.d) : 1;
    q.f(q.e(u));
    if (u >= 1) {
      tw.splice(i, 1);
      q.r();
    }
  }
  for (let i = fly.length - 1; i >= 0; i--) {
    const q = fly[i];
    q.t += dt / q.d;
    const u = Math.min(1, q.t);
    q.o.position.lerpVectors(q.a, q.b, u);
    q.o.position.y += Math.sin(u * Math.PI) * q.h;
    q.o.rotation.x += q.spin * dt;
    q.o.rotation.z += q.spin * 0.7 * dt;
    if (u >= 1) {
      fly.splice(i, 1);
      q.r();
    }
  }
  S.strong = T.car === 9 || T.car === 10;
  drive(dt);
  coast(dt);
  SKYJ?.tick(dt, time);
  dayTick(dt);
  if (T.say) {
    const q = T.say;
    T.say = null;
    if (S.mode === 'drive' && Math.abs(S.v) < 1.5) sound[q]?.();
  }
  if (T.car === 13 && S.mode === 'drive' && Math.abs(S.v) < 0.4) {
    S.pur = (S.pur || 0) + dt;
    if (S.pur > 1.6) {
      S.pur = 0.62;
      sound.purr?.();
    }
  } else S.pur = 0;
  cropCircle(dt);
  if (S.cow) {
    const a = S.cow.a;
    if (S.mode === 'drive') {
      a.m.rotation.y = -0.5 + Math.sin(time * 0.8) * 0.5;
      if (a.P.neck) {
        a.P.neck.rotation.x = -0.1 + Math.sin(time * 1.7) * 0.12;
        a.P.neck.rotation.y = Math.sin(time * 0.9) * 0.4;
      }
      if (a.P.lids) for (const l of a.P.lids) l.visible = time % 3.1 < 0.14;
      if (time > (S.moo || 0)) {
        S.moo = time + 7 + Math.random() * 6;
        farmVoice(a, 0);
      }
    }
  }
  meters(dt);
  autoPick(dt);
  if (S.mode === 'wash') wash(dt);
  if (S.mode === 'garage' && !ptr.on && (S.idle += dt) > 3 && tab !== 'st') S.h += dt * 0.25;
  tickRides(dt);
  tickFoam(dt);
  if (W.name !== 'garage') tickThings(dt);
  else tickFlakes(dt);
  if (S.mode === 'arm') armCtl(dt);
  phys.step(dt, S);
  for (let i = eaters.length - 1; i >= 0; i--) if (eaters[i].eat()) eaters.splice(i, 1);
  for (const t of tasks)
    if (t.items && !t.done && S.mode === 'drive') {
      let x = 0,
        z = 0;
      t.items.forEach((e) => {
        x += e.m.position.x;
        z += e.m.position.z;
      });
      t.x = x / t.items.length;
      t.z = z / t.items.length;
    }
  if (S.stage === 'collect' && S.shine > 0 && S.mode === 'drive') S.shine = Math.max(0, S.shine - dt * 0.004);
  H.life(time);
  if (man.parent !== scene) H.head.rotation.y = lerp(H.head.rotation.y, clamp(S.st * 1.1, -0.6, 0.6), 0.1);
  if (W.name !== 'garage') {
    tickPets(dt);
    tickCoins(dt);
  }
  smoke.update(dt);
  T.updateHyd();
  T.updateDirt(dt);
  {
    let pl = 0;
    for (let i = 0; i < PN; i++) {
      const q = ps[i];
      if (q.l <= 0) continue;
      if (q.l > 0) {
        q.l -= dt;
        q.v.y -= q.g * dt;
        q.p.addScaledVector(q.v, dt);
        if (q.p.y < 0.06) {
          q.p.y = 0.06;
          q.v.y *= -0.3;
          q.v.x *= 0.7;
          q.v.z *= 0.7;
        }
      }
      const k = q.l > 0 ? q.s * Math.min(1, (q.l / q.L) * 2.5) * (1 + q.grow * (1 - q.l / q.L)) : 0;
      if (!k) continue;
      pm.setColorAt(pl, q.color);
      pm.setMatrixAt(pl++, _m.compose(q.p, _q, _s.set(k, k, k)));
    }
    pm.visible = pl > 0;
    pm.count = pl;
    if (pl) {
      const m = pm.instanceMatrix,
        c = pm.instanceColor;
      m.clearUpdateRanges();
      m.addUpdateRange(0, pl * 16);
      m.needsUpdate = true;
      c.clearUpdateRanges();
      c.addUpdateRange(0, pl * 3);
      c.needsUpdate = true;
    }
  }
  tasks.forEach((t, i) => {
    if (t.type === 'bin' && !t.done && t.g.parent === scene && S.mode === 'drive') {
      const d = Math.hypot(t.x - S.x, t.z - S.z);
      t.g.position.y = 0.03 + (d < 22 ? Math.max(0, Math.sin(time * 5 + i)) * 0.12 : 0);
      t.g.userData.lid.rotation.z = d < 22 ? -Math.max(0, Math.sin(time * 5 + i)) * 0.16 : 0;
    }
  });
  const nx = S.mode === 'drive' ? next() : null,
    n = S.mode === 'drive' && S.fill > 0.995 && S.stage === 'collect' ? emptyAt() : nx;
  if (n || S.mode === 'drive') S.goal = n?.t;
  near = nx && nx.d < nx.t.R ? nx.t : null;
  if (S.mode === 'drive' && S.stage === 'dump' && !near) {
    let d = 13;
    for (const t of tasks)
      if (!t.done && job(t)) {
        const r = Math.hypot(t.x - S.x, t.z - S.z);
        if (r < Math.min(d, t.R)) {
          d = r;
          near = t;
        }
      }
  }
  if (S.pressed && Math.hypot(S.pressed.px - S.x, S.pressed.pz - S.z) > 13) S.pressed = null;
  if (S.dumped && Math.hypot(DUMP.x - S.x, -42.5 - S.z) > 19) S.dumped = 0;
  if (S.mode === 'drive') {
    const c = cleanNear();
    if (c && (!near || (c.d < nx.d && near.type !== 'wash' && near.type !== 'dump'))) near = c.t;
    if (!near && S.lo > 0.9 && !S.pressed) {
      const q = nearPress(9.5);
      if (q) near = q.t;
    }
    if (!near && S.val > 0.4 && S.stage !== 'dump' && !S.dumped && Math.hypot(DUMP.x - S.x, -42.5 - S.z) < 15) near = FDUMP;
    if (S.mode === 'drive' && S.washed && Math.hypot(WFREE.x - S.x, WFREE.z - S.z) > 17) S.washed = 0;
    if ((!near || near.type === 'clean') && !S.washed && S.stage !== 'wash' && Math.hypot(WFREE.x - S.x, WFREE.z - S.z) < WFREE.R)
      near = WFREE;
    if (T.hover) {
      const q = S.y < 14 && time - (S.cowT || -9) > 1 && nearCow();
      if (q && (!near || near.type === 'wash' || near.type === 'press')) near = q;
      if (S.y > 9 && near && near.type !== 'cow' && near.type !== 'bin' && near.type !== 'litter') near = null;
    }
    if (!near)
      for (const k in MG) {
        const g = MG[k];
        if (g.k && g.g.visible && !g.done && (g.at || [[g.x, g.z, 12.5]]).some((q) => Math.hypot(q[0] - S.x, q[1] - S.z) < q[2]))
          near = { type: 'mini', g };
      }
  }
  if (ADV && S.mode === 'drive') {
    const q = ADV.near();
    if (q && (!near || (near.type !== 'bin' && near.type !== 'litter'))) near = q;
    const g2 = ADV.goal();
    if (g2) S.goal = g2;
  }
  ADV?.tick(dt, time);
  const a = $('act');
  if (near && a.dataset.k !== near.type) {
    a.dataset.k = near.type;
    a.innerHTML = svg(near.type);
  }
  if (!near !== !a.classList.contains('on')) {
    a.classList.toggle('on', !!near);
    if (near) sound.pop(4);
  }
  mark.visible = !!n && S.mode !== 'photo';
  guide.visible = !!n && save.nav !== false && n.d > (guide.visible ? 12 : 15);
  if (n) {
    mark.position.set(n.t.x, 0, n.t.z);
    arrow.position.y =
      (n.t.type === 'bin' ? 2.6 : n.t.type === 'big' ? 6.4 : n.t.type === 'litter' ? 1.7 : 4.2) + Math.sin(time * 4) * 0.22;
    arrow.scale.setScalar(clamp(n.d / 26, 0.8, 2.4));
    arrow.lookAt(cam.position.x, arrow.position.y, cam.position.z);
    arrow.rotation.x = arrow.rotation.z = 0;
    halo.scale.setScalar((n.t.type === 'dump' || n.t.type === 'wash' ? 3 : 1) * (1 + Math.sin(time * 4) * 0.07));
    let gx = n.t.x,
      gz = n.t.z;
    if (n.d > 26 && n.t.f) {
      const q = ahead(n.t.f, S.x, S.z, null, 24);
      gx = q.x;
      gz = q.z;
    }
    const b1 = Math.atan2(gx - S.x, gz - S.z);
    const wr = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    if (S.gt == null || Math.abs(wr(b1 - S.gt)) > 0.16) S.gt = b1;
    else S.gt += wr(b1 - S.gt) * Math.min(1, dt * 0.8);
    S.gb = S.gb == null ? S.gt : S.gb + wr(S.gt - S.gb) * Math.min(1, dt * 2.6);
    const b = S.gb;
    guide.scale.setScalar(0.62);
    guide.position.set(S.x + Math.sin(b) * 3.5, (S.hl || 0) + S.y + 4.15, S.z + Math.cos(b) * 3.5);
    {
      const tx = cam.position.x - guide.position.x,
        tz = cam.position.z - guide.position.z,
        l = Math.hypot(tx, tz) || 1;
      gQt.setFromAxisAngle(gv.set(tz / l, 0, -tx / l), 0.72);
      guide.quaternion.setFromAxisAngle(gv.set(0, 1, 0), b).premultiply(gQt);
    }
  }
  for (const k in MG) {
    const g = MG[k];
    if (!g.k) continue;
    g.icon.visible = g.g.visible && !g.done && S.mode !== 'game' && Math.hypot(g.x - S.x, g.z - S.z) < 70;
    if (g.ix) g.icon.position.set(g.ix[0], g.ix[1] + Math.sin(time * 2.4) * 0.3, g.ix[2]);
    else {
      if (g.iy == null || g.iw !== W.name) {
        g.iw = W.name;
        g.iy = iconY(g);
      }
      g.icon.position.set(g.x, g.iy + Math.sin(time * 2.4) * 0.3, g.z + (g.z > 100 ? 0 : g.z > 0 ? 2.4 : -2.4));
    }
  }
  for (let i = live.length - 1; i >= 0; i--) if (live[i](dt)) live.splice(i, 1);
  if (MG.on) MG.on.tick(dt, time);
  if (MG.lunch.g.visible) MG.lunch.idle(dt, time);
  if (S.mode === 'garage') placeEd();
  heroTick();
  document.body.classList.toggle(
    'busy',
    S.mode === 'busy' ||
      S.mode === 'arm' ||
      S.mode === 'lever' ||
      S.mode === 'shoot' ||
      S.mode === 'dump' ||
      S.mode === 'game' ||
      S.mode === 'ask',
  );
  document.body.classList.toggle('mini', S.mode === 'game');
  W.update.forEach((f) => f(time, cam, dt));
  W.upd.forEach((f) => f(time, cam, dt));
  bump(dt, time);
  camera(dt);
  $('rim').style.transform = `rotate(${S.wheel || Math.abs(S.wr) > 0.02 ? S.wr : -S.st * 1.6}rad)`;
  sound.music();
}
// once per place: what the light bounces off, what cars mirror, what the water can see
function lightUp(k) {
  freeAll();
  lightenAll(scene, !!place?.H);
  [W.home.palms, ...(W.bloom || []), W.home.crowd].forEach((q) => {
    if (q) {
      q.userData.own = 1;
      if (q.isGroup) pack(q);
    }
  });
  pack(W.home.root);
  scene.children.forEach((c) => {
    if (
      c.type === 'Group' &&
      c.visible &&
      !Object.keys(c.userData).length &&
      !c.position.lengthSq() &&
      c !== W.home.root &&
      c !== place?.root &&
      c !== place?.extra
    ) {
      let n = 0;
      c.traverse((m) => (n += m.isInstancedMesh ? 1 : 0));
      if (n > 12) pack(c);
    }
  });
  if (place?.root && !place.H)
    (pack(
      place.extra || place.root,
      place.things.map((t) => t.g),
    ),
      pack(place.root));
  scene.updateMatrixWorld(true);
  truck.userData.moves = 1;
  W.boats?.forEach((b) => (b.userData.moves = 1));
  shade.reset();
  W.skyM.layers.enable(1);
  const hide = [truck, smoke.m, cone, W.skyM, garageG, ...pets.map((p) => p.g), ...(W.cloudM.map ? [] : [])];
  const clouds = [];
  scene.traverse((o) => {
    if (o.isMesh && W.cloudM.includes(o.material)) clouds.push(o);
  });
  hide.push(...clouds);
  bou.see(k, scene, hide);
  if (!envs[k]) {
    const q = (W.paths.loop || Object.values(W.paths)[0])[0];
    truck.visible = smoke.m.visible = false;
    const pm = new THREE.PMREMGenerator(R),
      sh = R.shadowMap.autoUpdate;
    R.shadowMap.autoUpdate = false;
    envs[k] = pm.fromScene(scene, 0.02, 0.5, 900, { position: V3(q.x, 3.2, q.z) }).texture;
    R.shadowMap.autoUpdate = sh;
    truck.visible = smoke.m.visible = true;
  }
  scene.environment = envs[k];
}
const fr = new THREE.Frustum(),
  frM = new THREE.Matrix4(),
  sph = new THREE.Sphere();
const fauna = () => {
  const L = [...pets.map((p) => p.g), ...pigeons.map((p) => p.g)];
  scene.traverse((o) => {
    if (o.type === 'Group' && (o.userData.goose != null || o.userData.neck) && !L.includes(o)) {
      let q = o.parent,
        in_ = 0;
      for (; q; q = q.parent) if (L.includes(q)) in_ = 1;
      if (!in_) L.push(o);
    }
  });
  return L;
};
const herds = () => {
  const G = {},
    p = new THREE.Vector3();
  fauna().forEach((o, i) => {
    o.getWorldPosition(p);
    const k = pets.some((q) => q.g === o) ? 'p' + i : Math.round(p.x / 22) + '_' + Math.round(p.z / 22) + (o.parent?.id || '');
    (G[k] ||= []).push(o);
  });
  return Object.values(G).map((L) => {
    const b = new Batch(scene, L);
    b.live = () => {
      let q = L[0];
      for (; q.parent; q = q.parent)
        if (!q.parent.visible) {
          if (b.tex) b.drop();
          return 0;
        }
      return q === scene;
    };
    return b;
  });
};
sunOnly(R);
const shade = new Shade(R, sun, SUNV);
if (TOUCHY && DP >= (window.__test ? 1 : 2.5) && !/nodepot/.test(location.hash)) DEP.d = new Depot(scene, stepFar);
shade.size(GQ[gq][6]);
const still = new Still(scene),
  crowd = new Crowd(scene),
  LOOSE = [];
let carB = null,
  petB = null;
const draw = () => {
  frN++;
  flushCoins();
  flush();
  far(cam.position);
  late(scene, () => [truck, man, garageG, ...pets.map((p) => p.g)]);
  const se = GQ[gq][4];
  still.update(S.x, S.z);
  LOOSE.length = 0;
  for (const e of phys.o) LOOSE.push(e.m);
  for (const b of W.breaks || []) if (b.st === 2) for (const q of b.parts) LOOSE.push(q[0]);
  crowd.update(LOOSE, S.x, S.z);
  if (!carB || carB.parent !== truck) {
    carB?.drop();
    lightenAll(truck);
    carB = new Batch(truck, [truck]);
  }
  petB ||= herds();
  carB.update(S.dt);
  lookFrom(cam);
  for (const b of petB) if (b.live()) b.update(S.dt, cam, S.x, S.z);
  cam.updateMatrixWorld();
  DEP.d?.draw(cam);
  scene.matrixWorldAutoUpdate = false;
  R.shadowMap.autoUpdate = false;
  // Keep the same shader variant. The first draw still binds valid samplers.
  sun.shadow.intensity = QS.s && se === 1 && !window.__g?.noShade ? 1 : 0;
  R.shadowMap.needsUpdate = sun.castShadow && (!shade.ok || !!sun.shadow.intensity);
  const fill = scene.userData.fill || 0;
  hemi.intensity += fill;
  fin ? fin.render(scene, cam) : R.render(scene, cam);
  hemi.intensity -= fill;
  scene.matrixWorldAutoUpdate = true;
};
let shNow = 0;
function quality(i, keepIt = 1) {
  gq = clamp(i, 0, 5);
  const q = GQ[gq];
  PR = TOUCHY ? Math.min(DP, q[0]) : q[0];
  if (R.getPixelRatio() !== PR) R.setPixelRatio(PR);
  fin?.set(q[1], !!q[2], !!q[3]);
  shade.size(q[6]);
  size();
  QS.g = gq;
  if (keepIt) keepQ();
}
function size() {
  fit();
  if (R.domElement.width !== Math.floor(vp.w * R.getPixelRatio()) || R.domElement.height !== Math.floor(vp.h * R.getPixelRatio()))
    R.setSize(vp.w, vp.h, false);
  if (fin) {
    const v = R.getDrawingBufferSize(new THREE.Vector2());
    fin.size(v.x, v.y);
  }
  cam.aspect = vp.w / vp.h;
  cam.updateProjectionMatrix();
}
let needSize = false,
  requestedQuality = null;
addEventListener('resize', () => {
  needSize = true;
});
fin?.set(GQ[gq][1], !!GQ[gq][2], !!GQ[gq][3]);
size();
// the picture gets a little simpler by itself when the device cannot keep up; if that does not help, it stays as it was
// time for the picture runs evenly even when the frames do not come quite evenly: small errors are paid back little by little
const PF = { on: 1, fr: [], st: 0, dr: 0, n: 0, sum: 0, log: [], cap: 0 },
  TM = { sm: 1 / 60, err: 0 };
let last = 0,
  warmN = 0;
const LOWEST = () => (TOUCHY && DP >= 3 ? 3 : 4);
function even(raw) {
  if (raw > 0.12) {
    TM.err = 0;
    return 0.034;
  }
  TM.sm += (clamp(raw, 0.006, 0.05) - TM.sm) * 0.06;
  TM.err += raw;
  let d = TM.sm + clamp((TM.err - TM.sm) * 0.1, -0.35 * TM.sm, 0.6 * TM.sm);
  d = clamp(d, 0.004, 0.06);
  TM.err -= d;
  if (Math.abs(TM.err) > 0.1) TM.err = 0;
  return d;
}
// 60 on touch, including a 120 Hz callback stream. Only explicit 30 is sticky.
function limit() {
  if (QS.f === 30) return 0.0285;
  return TOUCHY ? 0.0118 : 0;
}
function loop(t) {
  requestAnimationFrame(loop);
  if (PF.hold) {
    last = t;
    return;
  }
  const raw = (t - last) / 1000,
    lim = limit();
  if (raw < lim) return;

  last = t;
  if (raw > 1) {
    TM.err = 0;
    TM.sm = 1 / 60;
    SET?.gap(raw);
    return;
  }
  // Resizing discards the framebuffer. Always repaint in this same callback.
  if (requestedQuality !== null) {
    quality(requestedQuality);
    requestedQuality = null;
    needSize = false;
  } else if (needSize) {
    size();
    needSize = false;
  }
  const a = performance.now();
  if (PF.world !== 0) {
    step(Math.min(even(raw), 1 / 30));
  }
  const b = performance.now();
  draw();
  const c = performance.now();
  PF.st += (b - a - PF.st) * 0.05;
  PF.dr += (c - b - PF.dr) * 0.05;
  PF.fr.push(raw);
  if (PF.fr.length > 600) PF.fr.shift();
  SET?.frame(raw);
  // Mobile Auto has a fixed render cost. Do not retry Best while driving.
  if (++warmN < 90 || PF.busy || !PF.on || window.__test || QS.q !== 'auto') return;
  if (raw > 0.25) {
    PF.n = PF.sum = 0;
    return;
  }
  PF.sum += raw;
  if (++PF.n < 90) return;
  const m = PF.sum / PF.n;
  PF.n = PF.sum = 0;
  if (m > 0.0205 && gq < LOWEST()) {
    if ((PF.bad = (PF.bad || 0) + 1) >= (TOUCHY ? 4 : 2)) {
      requestedQuality = gq + 1;
      PF.bad = 0;
    }
  } else PF.bad = 0;
}
const PIC = {
  get: () => ({ q: QS.q, f: QS.f, s: QS.s }),
  name: () => (TOUCHY && QS.q === 'auto' ? 'Auto' : ['Best', 'High', 'Medium', 'Low', 'Fast', 'Fast'][gq]),
  set(k, v) {
    QS[k] = v;
    if (k === 'q') {
      PF.bad = PF.n = PF.sum = 0;
      requestedQuality = v !== 'auto' ? v : TOUCHY ? mobileAuto() : gq;
    }
    if (k === 's' && v) shade.reset();
    keepQ();
  },
};

let SET = null;
// what the device manages, in numbers: everything is switched off in turn, one look at the card tells what is heavy
const PLAIN = new THREE.MeshBasicMaterial({ color: '#9fb8c8' });
async function deepTest() {
  if (S.mode === 'garage') {
    say('Start driving first, then run the test', 3);
    return;
  }
  if (S.mode !== 'drive') return;
  const card = $('spd'),
    md = S.mode;
  card.classList.add('on');
  card.innerHTML = '<div><h3>Deep test</h3><p id="dp">Getting ready…</p></div>';
  await new Promise((r) => setTimeout(r, 300));
  const { probe } = await import('./probe.js');
  let O;
  try {
    O = await probe(window.__g, (k) => ($('dp').textContent = k + '%'), window.__rounds || 5);
  } catch (e) {
    O = [['error', String(e)]];
    PF.hold = PF.busy = 0;
    S.mode = md;
  }
  let gpu = '?';
  try {
    const gl = R.getContext(),
      e = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  } catch {}
  O.unshift(
    ['version · place', VERSION + ' · ' + W.name],
    ['screen · pixels', `${vp.w}×${vp.h} · ×${R.getPixelRatio().toFixed(3)} of ${DP}`],
    ['device', (navigator.userAgent.match(/OS \d+_\d+/) || ['?'])[0].replace('_', '.') + ' · ' + gpu],
  );
  const txt = O.map((q) => q.join(': ')).join('\n');
  window.__deep = txt;
  S.mode = 'ask3';
  PF.busy = 1;
  card.innerHTML = `<div class="dt"><h3>Deep test · v${VERSION}</h3><table>${O.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table><button data-c="1">Copy</button> <button>OK</button></div>`;
  const [cp1, ok] = card.querySelectorAll('button');
  cp1.onclick = async () => {
    let y = 1;
    try {
      await navigator.clipboard.writeText(txt);
    } catch {
      const a = document.createElement('textarea');
      a.value = txt;
      document.body.append(a);
      a.select();
      y = document.execCommand('copy');
      a.remove();
    }
    cp1.textContent = y ? 'Copied' : 'Take a screenshot';
  };
  ok.onclick = () => {
    card.classList.remove('on');
    PF.busy = 0;
    PF.n = 0;
    S.mode = md;
    sound.pop();
  };
}
async function speedTest() {
  if (S.mode !== 'drive' && S.mode !== 'garage') return;
  const md = S.mode,
    hist = PF.fr.slice(),
    avg = (L) => L.reduce((a, b) => a + b, 0) / Math.max(1, L.length),
    card = $('spd'),
    q0 = gq,
    G0 = GQ[gq].slice();
  S.mode = 'ask3';
  S.pg = S.pb = 0;
  S.v = 0;
  PF.busy = 1;
  card.classList.add('on');
  card.innerHTML = '<div><h3>Speed test</h3><p>One moment…</p></div>';
  const rest = (n) =>
    new Promise((r) => {
      const f = () => (n-- > 0 ? requestAnimationFrame(f) : r());
      f();
    });
  const gl0 = R.getContext(),
    px = new Uint8Array(4),
    sync = () => gl0.readPixels(0, 0, 1, 1, gl0.RGBA, gl0.UNSIGNED_BYTE, px); // the chip is loaded without a pause: the numbers are its real work for one picture
  const run = async (n = 14) => {
      await rest(5);
      for (let i = 0; i < 3; i++) draw();
      sync();
      let s = 0,
        d = 0;
      const t0 = performance.now();
      for (let i = 0; i < n; i++) {
        let t = performance.now();
        if (PF.world !== 0) step(1 / 60);
        s += performance.now() - t;
        t = performance.now();
        draw();
        d += performance.now() - t;
      }
      sync();
      return { ms: (performance.now() - t0) / n, s: s / n, d: d / n };
    },
    O = [],
    add = (k, v) => O.push([k, v]),
    f1 = (v) => v.toFixed(1),
    Q = GQ[gq],
    tr = async (k, set, undo) => {
      set();
      const r = await run();
      undo();
      add(k, f1(r.ms));
    };
  let hid = [];
  const now = await run(24);
  add('now', `${f1(now.ms)} ms · ${(1000 / now.ms).toFixed(0)} fps`);
  add('script · draw', `${f1(now.s)} · ${f1(now.d)}`);
  await tr(
    'no shadows',
    () => {
      R.shadowMap.enabled = true;
      Q[4] = 1e9;
    },
    () => {
      Q[4] = G0[4];
    },
  );
  await tr(
    'no edges smoothing',
    () => fin?.set(0, !!G0[2], !!G0[3]),
    () => fin?.set(G0[1], !!G0[2], !!G0[3]),
  );
  await tr(
    'plain paint',
    () => {
      scene.overrideMaterial = PLAIN;
    },
    () => {
      scene.overrideMaterial = null;
    },
  );
  await tr(
    'no finish',
    () => fin?.set(0, false, false),
    () => fin?.set(G0[1], !!G0[2], !!G0[3]),
  );
  await tr(
    'half size',
    () => {
      R.setPixelRatio(PR / 2);
      size();
    },
    () => {
      R.setPixelRatio(PR);
      size();
    },
  );
  await tr(
    'no scene',
    () => {
      hid = scene.children.filter((o) => o.visible && !o.isLight);
      hid.forEach((o) => (o.visible = false));
      PF.world = 0;
    },
    () => {
      hid.forEach((o) => (o.visible = true));
      PF.world = 1;
    },
  );
  await tr(
    'no script',
    () => (PF.world = 0),
    () => (PF.world = 1),
  );
  let gpu = '?';
  try {
    const gl = R.getContext(),
      e = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).slice(0, 46);
  } catch {}
  const ios = (navigator.userAgent.match(/OS (\d+_\d+)|Android [\d.]+|Windows NT [\d.]+|Mac OS X/) || ['?'])[0].replace('_', '.');
  const L = hist.slice(-400).sort((a, b) => a - b);
  add(
    'played',
    L.length ? `${(1 / avg(L)).toFixed(0)} fps · worst ${(L[Math.floor(L.length * 0.98)] * 1000).toFixed(0)} ms` : '-',
  );
  add('place · car', `${W.name} · ${T.car}`);
  add('picture', `${vp.w}×${vp.h} ×${PR.toFixed(2)} (${DP}) · step ${gq}${PF.log.length ? ' · ' + PF.log.join(' ') : ''}`);
  add('scene', `${((fin?.tris || 0) / 1e6).toFixed(2)}M · ${fin?.calls || 0} · bodies ${phys.w.bodies.length}`);
  add('device', `${ios} · ${gpu}`);
  card.innerHTML = `<div><h3>Speed test · v${VERSION}</h3><table>${O.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table><button aria-label="Close">OK</button></div>`;
  card.querySelector('button').onclick = () => {
    card.classList.remove('on');
    PF.busy = 0;
    PF.n = PF.slow = 0;
    S.mode = md;
    sound.pop();
  };
}
// ---------- mini games
await step0(0.57);
const MG = minis({
  scene,
  cam,
  dry,
  sound,
  puff,
  flake,
  earn,
  pop,
  say,
  tween,
  wait,
  confetti,
  live,
  ptr,
  phys,
  save,
  keep: () => keep(),
  clouds: () => W.cloudM,
  dt: () => S.dt,
  time: () => time,
  ship: () => W.ship,
  shake: (k) => (S.shake = k),
  on: () => MG.on,
  win: async (n, t) => {
    const g = MG.on;
    if (!g) return;
    earn(n);
    $('say').classList.remove('on');
    pop(t + ' +' + n);
    sound.yay();
    confetti(V3(g.x, 4, g.z + (g.z > 0 ? 2 : -2)), 70);
    g.done = true;
    await wait(1.9);
    if (MG.on === g) leaveMini();
  },
});
Object.defineProperty(MG, 'on', { value: null, writable: true, enumerable: false });
async function enterMini(g) {
  S.mode = 'busy';
  await stopTruck();
  if (g.ride) {
    ADV.count('ride');
    await iris(async () => {
      MG.on = g;
      S.mode = 'game';
      busyCam = 'game';
      ptr.on = false;
      $('gx').classList.add('on');
      g.start();
      snap();
      S.mode = 'busy';
    });
    S.mode = 'game';
    say(g.tip, 3.4);
    return;
  }
  if (!g.park) {
    const x = g.x + (S.x < g.x ? -1 : 1) * 11,
      f = Math.sign((x - S.x) * Math.sin(S.h)) || 1;
    if (Math.abs(x - S.x) > 1) await drivePose(x, g.z > 0 ? 28 : -28, Math.sin(S.h) > 0 ? Math.PI / 2 : -Math.PI / 2, 1.1, f < 0);
  }
  MG.on = g;
  S.mode = 'game';
  busyCam = 'game';
  ptr.on = false;
  $('gx').classList.add('on');
  g.start();
  say(g.tip, 3.4);
  sound.pop(5);
}
async function leaveMini(q) {
  const g = MG.on;
  if (!g || g.out) return;
  if (g.ride && !q) {
    g.out = 1;
    S.mode = 'busy';
    await iris(async () => {
      MG.on = null;
      g.stop();
      $('gx').classList.remove('on');
      busyCam = null;
      S.mode = 'drive';
      snap();
      S.mode = 'busy';
    });
    g.out = 0;
    S.mode = 'drive';
    return;
  }
  MG.on = null;
  if (!g.done) g.stop?.();
  $('gx').classList.remove('on');
  if (q) return;
  busyCam = null;
  S.mode = 'drive';
}
$('gx').onclick = () => {
  sound.pop();
  leaveMini();
};
await step0(0.6);
SKYJ = makeSky({
  scene,
  cam,
  S,
  W,
  sound,
  wait,
  tween,
  spiral,
  earn,
  pop,
  say,
  confetti,
  flake,
  local,
  big,
  hover: () => T.hover,
  fill: () => {
    if (S.fill < 0.97) addFill(1 / 3);
  },
  ray: (k) => {
    if (S.mode === 'drive') T.ray.visible = !!k;
    else if (!k && S.lev2 == null) T.ray.visible = false;
  },
});
ADV = makeAdventure({
  scene,
  cam,
  S,
  W,
  save,
  keep,
  sound,
  say,
  pop,
  earn,
  confetti,
  flake,
  puff,
  wait,
  tween,
  nearest,
  hill,
  HERDS,
  MG,
  local,
  place: () => place,
  truck: () => truck,
  stop: stopTruck,
  back: () => (T.back || 3.45) * (T.k || 1),
  view: (v) => {
    busyCam = v;
  },
  dry,
  live,
  toss,
  hopper,
  lid: (t) => lidFor(t),
  lever: (t) => lever(t),
  litter: LIT,
  coins: () => coins,
  time: () => time,
  cut: (f) =>
    iris(async () => {
      f();
      snap();
    }),
});
S.lo = S.cu = S.val = S.cubes = S.fill = S.fs = 0;
await placeSlowly((save.done && save.place) || 'town', 0.62, 0.97);
save.up.truck || save.up.hero ? setCar(save.up.truck) : restick();
step(0.001);
cp.copy(P1);
ct.copy(P2);
step(0.001);
draw();
if (TOUCH && fin) {
  const g = R.getContext(),
    b = new Uint8Array(4);
  let ok = 0;
  for (const [u, v] of [
    [0.5, 0.5],
    [0.2, 0.8],
    [0.8, 0.3],
  ]) {
    g.readPixels(Math.floor(g.drawingBufferWidth * u), Math.floor(g.drawingBufferHeight * v), 1, 1, g.RGBA, g.UNSIGNED_BYTE, b);
    if (b[0] + b[1] + b[2] > 24) ok++;
  }
  if (!ok || g.getError()) {
    fin = null;
    size();
    draw();
  }
}

await step1(1);
setTimeout(() => (ld.className = ''), 260);
$('play').disabled = false;
document.body.classList.add('ready');
const CTL = makeControls({ S, save, keep, sound, press, horn });
fit();
size();
window.__g = {
  still,
  size,
  depStat,
  coinM,
  DEP,
  liteStat,
  farStat,
  REG,
  MANY,
  makeCube,
  wheelsOn,
  shade,
  CTL,
  vp,
  ADV,
  HERDS,
  sound,
  groundY,
  pigeons,
  W,
  S,
  tasks,
  step,
  act,
  play,
  get T() {
    return T;
  },
  setCar,
  ptr,
  R,
  scene,
  cam,
  save,
  next: () => near,
  render: draw,
  setPlace,
  toGarage,
  toPlace,
  openMap,
  garage,
  dropSticker,
  stick: () => stM,
  rides,
  hitThing,
  loose,
  snap,
  nitro,
  foam,
  MG,
  enterMini,
  findPath,
  doClean,
  edit,
  get near() {
    return near;
  },
  get fin() {
    return fin;
  },
  pets,
  phys,
  love,
  setLid,
  setGate,
  local,
  get coins() {
    return coins;
  },
  photoOn,
  photoOff,
  shutter,
  daylight,
  layEgg,
  glow,
  roofs,
  dropCows,
  get sky() {
    return SKYJ;
  },
  quality,
  speedTest,
  deepTest,
  PF,
  get gq() {
    return gq;
  },
  put,
};
SET = makeSettings({
  S,
  save,
  keep: () => keep(),
  sound,
  pic: PIC,
  test: speedTest,
  deep: deepTest,
  hide: {
    get: () => HIDE,
    set(k) {
      HIDE[k] = HIDE[k] ? 0 : 1;
      hideNow();
    },
  },
});
started();
started();
requestAnimationFrame(loop);
