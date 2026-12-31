// The seaside town: one loop road with a street through the middle, promenade, park, houses, recycling yard and wash.
import {
  LOD,
  THREE,
  MAT,
  Build,
  poly,
  ext,
  side,
  box as box_,
  cyl,
  lathe,
  ball,
  cap,
  tube,
  torus,
  loft,
  mtx,
  clamp,
  lerp,
  rnd,
  rr,
  pick,
  ground,
  tex,
} from './kit.js';
import { plant } from './trees.js';
import { makeWater, SHORE } from './water.js';
import { shape } from './models.js';
import { breakable } from './breaks.js';
import { offPress } from './press.js';
import { makePond } from './ponds.js';
import { makeHills } from './hills.js';
import { makeGull } from './critters.js';
import { isleHouses, isleTrees, isleTown, stuntPark, buildBridge } from './isle.js';
export const A = 48,
  B = 30,
  RC = 14,
  RW = 4.6,
  SW = 7.6; // half extents, corner radius, half road, road + pavement
export const DUMP = { x: 26, z: -48, h: Math.PI },
  WASH = { x: -62, z: 3, h: Math.PI / 2 };
export const SEA = 39.8;

const box = (w, h, d, r, s = 1) => box_(w, h, d, r, s); // distant props need fewer bevel segments
// ---- paths
const loop = [];
{
  const seg = [
    [-A + RC, -B, 1, 0, 2 * (A - RC)],
    [A - RC, -B + RC, 'c', -Math.PI / 2],
    [A, -B + RC, 0, 1, 2 * (B - RC)],
    [A - RC, B - RC, 'c', 0],
    [A - RC, B, -1, 0, 2 * (A - RC)],
    [-A + RC, B - RC, 'c', Math.PI / 2],
    [-A, B - RC, 0, -1, 2 * (B - RC)],
    [-A + RC, -B + RC, 'c', Math.PI],
  ];
  for (const s of seg)
    if (s[2] === 'c') {
      for (let i = 0; i < 22; i++) {
        const a = s[3] + ((i / 22) * Math.PI) / 2;
        loop.push({ x: s[0] + Math.cos(a) * RC, z: s[1] + Math.sin(a) * RC, tx: -Math.sin(a), tz: Math.cos(a) });
      }
    } else {
      const n = Math.round(s[4]);
      for (let i = 0; i < n; i++) loop.push({ x: s[0] + s[2] * i, z: s[1] + s[3] * i, tx: s[2], tz: s[3] });
    }
}
const far = [];
{
  const X1 = 128,
    seg = [
      [20, -B, 1, 0, X1 - RC - 20],
      [X1 - RC, -B + RC, 'c', -Math.PI / 2],
      [X1, -B + RC, 0, 1, 2 * (B - RC)],
      [X1 - RC, B - RC, 'c', 0],
      [X1 - RC, B, -1, 0, X1 - RC - 20],
    ];
  for (const s of seg)
    if (s[2] === 'c') {
      for (let i = 0; i < 22; i++) {
        const a = s[3] + ((i / 22) * Math.PI) / 2;
        far.push({ x: s[0] + Math.cos(a) * RC, z: s[1] + Math.sin(a) * RC, tx: -Math.sin(a), tz: Math.cos(a) });
      }
    } else for (let i = 0; i < s[4]; i++) far.push({ x: s[0] + s[2] * i, z: s[1] + s[3] * i, tx: s[2], tz: s[3] });
}
const mid = [];
for (let i = 0; i <= 2 * B; i++) mid.push({ x: 0, z: -B + i, tx: 0, tz: 1 });
// the big map: an eastern block, the bridge and the ring road of the town on the other shore
export const S2 = 150,
  BR = { z0: 34, z1: 156, H: 6 },
  IS = { z: 196, A: 66, B: 28 };
const track = (seg) => {
  const o = [];
  for (const s of seg)
    if (s[2] === 'c') {
      for (let i = 0; i < 22; i++) {
        const a = s[3] + ((i / 22) * Math.PI) / 2;
        o.push({ x: s[0] + Math.cos(a) * RC, z: s[1] + Math.sin(a) * RC, tx: -Math.sin(a), tz: Math.cos(a) });
      }
    } else for (let i = 0; i < s[4]; i++) o.push({ x: s[0] + s[2] * i, z: s[1] + s[3] * i, tx: s[2], tz: s[3] });
  return o;
};
const east = track([
  [114, -B, 1, 0, 200 - RC - 114],
  [200 - RC, -B + RC, 'c', -Math.PI / 2],
  [200, -B + RC, 0, 1, 2 * (B - RC)],
  [200 - RC, B - RC, 'c', 0],
  [200 - RC, B, -1, 0, 201 - RC - 114],
]);
const bridge = track([[0, B, 0, 1, IS.z - IS.B - B + 1]]),
  imid = track([[0, IS.z - IS.B, 0, 1, 2 * IS.B + 1]]);
const isle = track([
  [-IS.A + RC, IS.z - IS.B, 1, 0, 2 * (IS.A - RC)],
  [IS.A - RC, IS.z - IS.B + RC, 'c', -Math.PI / 2],
  [IS.A, IS.z - IS.B + RC, 0, 1, 2 * (IS.B - RC)],
  [IS.A - RC, IS.z + IS.B - RC, 'c', 0],
  [IS.A - RC, IS.z + IS.B, -1, 0, 2 * (IS.A - RC)],
  [-IS.A + RC, IS.z + IS.B - RC, 'c', Math.PI / 2],
  [-IS.A, IS.z + IS.B - RC, 0, -1, 2 * (IS.B - RC)],
  [-IS.A + RC, IS.z - IS.B + RC, 'c', Math.PI],
]);
const smooth = (pts, closed) => {
  const c = new THREE.CatmullRomCurve3(
      pts.map((p) => new THREE.Vector3(p[0], 0, p[1])),
      closed,
      'centripetal',
    ),
    n = Math.round(c.getLength()),
    o = [];
  for (let i = 0; i < n + (closed ? 0 : 1); i++) {
    const p = c.getPointAt(i / n),
      t = c.getTangentAt(i / n);
    o.push({ x: p.x, z: p.z, tx: t.x, tz: t.z });
  }
  return o;
};
const vil = smooth(
    [
      [0, 168],
      [26, 167],
      [54, 172],
      [74, 190],
      [70, 214],
      [46, 228],
      [18, 232],
      [-14, 226],
      [-42, 234],
      [-70, 224],
      [-78, 200],
      [-60, 178],
      [-30, 170],
    ],
    true,
  ),
  vmid = smooth(
    [
      [0, 168],
      [1, 182],
      [8, 200],
      [16, 216],
      [18, 232],
    ],
    false,
  );
export const PATHS = [
  { p: loop, closed: true },
  { p: mid, closed: false },
  { p: far, closed: false },
  { p: east, closed: false },
  { p: bridge, closed: false },
  { p: isle, closed: true },
  { p: imid, closed: false },
];
// height of the bridge deck and its slope along z
export const deckY = (x, z) =>
  z <= BR.z0 || z >= BR.z1 || Math.abs(x) > 7 ? 0 : (BR.H * (1 - Math.cos(((z - BR.z0) / (BR.z1 - BR.z0)) * Math.PI * 2))) / 2;
export const deckS = (x, z) =>
  z <= BR.z0 || z >= BR.z1 || Math.abs(x) > 7
    ? 0
    : ((BR.H * Math.PI) / (BR.z1 - BR.z0)) * Math.sin(((z - BR.z0) / (BR.z1 - BR.z0)) * Math.PI * 2);
// road graph: distance to a place along the roads, and what lies ahead on the way there
let net = null;
function graph() {
  const key = PATHS.map((P) => P.p.length).join();
  if (net?.key === key) return net;
  const N = [],
    base = [];
  PATHS.forEach((P, k) => {
    base.push(N.length);
    P.p.forEach((q, i) => N.push({ q, k, i, e: [] }));
  });
  const link = (a, b) => {
    const d = Math.hypot(N[a].q.x - N[b].q.x, N[a].q.z - N[b].q.z);
    N[a].e.push([b, d]);
    N[b].e.push([a, d]);
  };
  PATHS.forEach((P, k) => {
    for (let i = 1; i < P.p.length; i++) link(base[k] + i - 1, base[k] + i);
    if (P.closed) link(base[k], base[k] + P.p.length - 1);
  });
  const H = {};
  N.forEach((n, i) => {
    const c = Math.floor(n.q.x / 2),
      d = Math.floor(n.q.z / 2);
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++)
        for (const j of H[c + a + ',' + (d + b)] || [])
          if (N[j].k !== n.k && Math.hypot(N[j].q.x - n.q.x, N[j].q.z - n.q.z) < 0.8) link(i, j);
    (H[c + ',' + d] ||= []).push(i);
  });
  return (net = { key, N, base });
}
export function field(x, z) {
  const { N, base } = graph(),
    n = nearest(x, z),
    D = new Float32Array(N.length).fill(1e9),
    s = base[n.k] + n.i,
    h = [[0, s]];
  D[s] = 0;
  while (h.length) {
    let m = h[0],
      i = 0;
    const l = h.pop();
    if (h.length) {
      h[0] = l;
      for (;;) {
        let c = i * 2 + 1;
        if (c >= h.length) break;
        if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++;
        if (h[c][0] >= h[i][0]) break;
        [h[c], h[i]] = [h[i], h[c]];
        i = c;
      }
    }
    if (m[0] > D[m[1]]) continue;
    for (const [b, d] of N[m[1]].e)
      if (m[0] + d < D[b] - 1e-6) {
        D[b] = m[0] + d;
        let j = h.push([D[b], b]) - 1;
        while (j) {
          const p = (j - 1) >> 1;
          if (h[p][0] <= h[j][0]) break;
          [h[p], h[j]] = [h[j], h[p]];
          j = p;
        }
      }
  }
  return D;
}
export const along = (D, x, z) => {
  const { base } = graph(),
    n = nearest(x, z);
  return D[base[n.k] + n.i] + n.dist;
};
// follow the road for `len` metres from here; dir = heading (never turns back) or null (straight to the goal)
export function ahead(D, x, z, dir, len) {
  const { N, base } = graph();
  let n = dir ? nearest(x, z, dir[0], dir[1]) : nearest(x, z);
  if (dir && D) {
    let m = D[base[n.k] + n.i] + n.dist;
    PATHS.forEach((P, k) => {
      if (k === n.k) return;
      let d = 6.4,
        i = -1;
      P.p.forEach((q, j) => {
        const e = Math.hypot(q.x - x, q.z - z);
        if (e < d && Math.abs(q.tx * dir[0] + q.tz * dir[1]) > 0.8) {
          d = e;
          i = j;
        }
      });
      if (i >= 0 && D[base[k] + i] + d < m - 1) {
        m = D[base[k] + i] + d;
        n = { k, i, q: P.p[i], dist: d };
      }
    });
  }
  let c = base[n.k] + n.i,
    L = 0,
    tx = n.q.tx,
    tz = n.q.tz,
    turn = 0,
    at = 1e9;
  if (dir && tx * dir[0] + tz * dir[1] < 0) {
    tx = -tx;
    tz = -tz;
  }
  const seen = new Set([c]);
  while (L < len) {
    let b = null,
      bs = 1e18;
    const Q = [[c, 0]];
    for (let i = 0; i < Q.length; i++)
      for (const [j, d] of N[Q[i][0]].e) {
        if (seen.has(j)) continue;
        if (d < 0.85 && N[j].k !== N[Q[i][0]].k) {
          if (!Q.some((q) => q[0] === j)) Q.push([j, d]);
          continue;
        }
        const dx = N[j].q.x - N[c].q.x,
          dz = N[j].q.z - N[c].q.z,
          l = Math.hypot(dx, dz) || 1,
          a = (dx * tx + dz * tz) / l;
        if (dir && a < -0.25) continue;
        const s = (D ? D[j] : 0) + (1 - a) * (D ? 0.5 : 5);
        if (s < bs) {
          bs = s;
          b = [j, l, dx / l, dz / l, a];
        }
      }
    if (!b || (!dir && D && D[b[0]] > D[c])) break;
    Q.forEach((q) => seen.add(q[0]));
    if (b[4] < 0.75 && at > 1e8) {
      at = L;
      turn = 1;
    }
    c = b[0];
    seen.add(c);
    L += b[1];
    tx = b[2];
    tz = b[3];
  }
  return { x: N[c].q.x, z: N[c].q.z, tx, tz, turn, at, L, dist: n.dist };
}
const otherRoad = (x, z, k) => PATHS.some((P, j) => j !== k && P.p.some((q) => Math.hypot(q.x - x, q.z - z) < RW - 0.12));
export function nearest(x, z, fx = 0, fz = 0, want = -1) {
  let best = { d: 1e9 };
  PATHS.forEach((P, k) =>
    P.p.forEach((q, i) => {
      const dd = Math.hypot(q.x - x, q.z - z),
        al = Math.abs(q.tx * fx + q.tz * fz),
        s = dd + (fx || fz ? (1 - al) * 7 : 0) - (k === want ? 2.5 : 0);
      if (s < best.d) best = { d: s, dist: dd, i, k, q };
    }),
  );
  return best;
}

export const kerbMap = (l) => {
  const m = new Map();
  l.forEach((q) => {
    const k = Math.round(q[0]) + ',' + Math.round(q[1]);
    (m.get(k) || m.set(k, []).get(k)).push(q);
  });
  return m;
};
export { loop, mid, far, east, bridge, isle, imid, vil, vmid };
export const net4 = (P) =>
  ['loop', 'mid', 'far', 'east', 'bridge', 'isle', 'imid', 'vil', 'vmid']
    .filter((k) => P[k])
    .map((k) => ({ p: P[k], closed: k === 'loop' || k === 'isle' || k === 'vil' }));
export const ribbon = (P, a, b, closed) => {
  const pos = [],
    idx = [];
  P.forEach((q, i) => {
    pos.push(q.x - q.tz * a, 0, q.z + q.tx * a, q.x - q.tz * b, 0, q.z + q.tx * b);
    const j = (i + 1) % P.length;
    if (closed || i < P.length - 1) idx.push(i * 2, i * 2 + 1, j * 2 + 1, i * 2, j * 2 + 1, j * 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) {
    g.setIndex([...g.index.array].reverse());
    g.computeVertexNormals();
  }
  return g;
};
// far away the loose leaves, grass and petals are dropped (the round crowns stay) and houses swap for their simple twins
const PHN = matchMedia('(pointer: coarse)').matches;
export function leafLod(root, near, updates) {
  const L = [],
    c = new THREE.Vector3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (o.isInstancedMesh && o.material === MAT.leaf) {
      const n = (o.geometry.index?.count || o.geometry.attributes.position.count) / 3;
      o.userData.lod = 1;
      L.push([
        o,
        o.boundingSphere.center.clone().applyMatrix4(o.matrixWorld),
        o.boundingSphere.radius,
        o.userData.far || (n < 400 ? 0.72 : 1),
      ]);
    }
  });
  const lim = matchMedia('(pointer: coarse)').matches ? 52 : 74,
    D = near.map(
      ([o, k]) =>
        (o.userData.lod = 1) && [o, o.boundingSphere.center.clone().applyMatrix4(o.matrixWorld), o.boundingSphere.radius, k],
    );
  updates.push((t, cam) => {
    if (!root.visible) return;
    c.copy(cam.position);
    for (const [o, p, r, k] of D) o.visible = Math.hypot(p.x - c.x, p.z - c.z) - r < lim * 1.05 === !!k;
    for (const [o, p, r, k] of L) {
      const d = Math.hypot(p.x - c.x, p.z - c.z) - r;
      o.visible = d < lim * k;
      if (PHN) {
        o.userData.cs ??= o.castShadow;
        o.castShadow = o.userData.cs && d < 30;
      }
    }
  });
}
export const RD = 4.6,
  RP = 2.4; // length of the far side of a ramp and of the flat top
export function buildWorld(scene) {
  const town = new THREE.Group();
  scene.add(town);
  const W = {
    breaks: [],
    circles: [],
    boxes: [],
    toys: [],
    update: [],
    spots: [],
    ramps: [],
    puddles: [],
    paths: { loop, mid, far, east, bridge, isle, imid },
  };
  const water = makeWater(scene, SEA);
  W.water = water;
  W.update.push(water.update);
  const flat = (geo, c, y) => {
    const k = c === ROAD || c === '#8a90a2' ? 'road' : c === '#f6d58c' ? 'sand' : 'pave',
      m = ground(geo, c, y, k, k === 'pave' ? 4.4 : 6);
    town.add(m);
    return m;
  };
  const PAV = '#f6e2c4',
    ROAD = '#7d7f8a';
  const rect = (x0, z0, x1, z1, r = 0) =>
    new THREE.ShapeGeometry(
      poly(
        [
          [x0, -z0],
          [x0, -z1],
          [x1, -z1],
          [x1, -z0],
        ],
        r,
      ),
      8,
    ).rotateX(-Math.PI / 2);
  const ribbon = (P, a, b, closed) => {
    const pos = [],
      idx = [];
    P.forEach((q, i) => {
      pos.push(q.x - q.tz * a, 0, q.z + q.tx * a, q.x - q.tz * b, 0, q.z + q.tx * b);
      const j = (i + 1) % P.length;
      if (closed || i < P.length - 1) idx.push(i * 2, i * 2 + 1, j * 2 + 1, i * 2, j * 2 + 1, j * 2);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(a < b ? idx.reverse() : idx);
    g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) {
      g.setIndex([...g.index.array].reverse());
      g.computeVertexNormals();
    }
    return g;
  };
  // ---- ground
  {
    const g = new THREE.PlaneGeometry(520, 240, 104, 48).rotateX(-Math.PI / 2).translate(30, 0, SEA - 120),
      P = g.attributes.position,
      C = new Float32Array(P.count * 3),
      c = new THREE.Color(),
      a = new THREE.Color('#7ccb3d'),
      b = new THREE.Color('#a6de4f');
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i),
        z = P.getZ(i);
      c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * 0.11) * Math.cos(z * 0.13 + x * 0.05));
      C.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    town.add(ground(g, '#fff', 0, 'grass', 5));
  }
  {
    const g = new THREE.PlaneGeometry(520, 240, 104, 48).rotateX(-Math.PI / 2).translate(0, 0, S2 + 120),
      P = g.attributes.position,
      C = new Float32Array(P.count * 3),
      c = new THREE.Color(),
      a = new THREE.Color('#67c050'),
      b = new THREE.Color('#93d85c');
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i),
        z = P.getZ(i);
      c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * 0.11) * Math.cos(z * 0.13 + x * 0.05));
      C.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    town.add(ground(g, '#fff', 0, 'grass', 5));
  }
  flat(ribbon(loop, -SW, SW, true), PAV, 0.02);
  flat(ribbon(mid, -SW + 0.4, SW - 0.4), PAV, 0.021);
  flat(ribbon(far, -SW, SW), PAV, 0.0205);
  flat(rect(-60, 34, 206, SEA, 0), PAV, 0.019);
  flat(ribbon(east, -SW, SW), PAV, 0.0203);
  flat(ribbon(isle, -SW, SW, true), PAV, 0.02);
  flat(ribbon(imid, -SW + 0.4, SW - 0.4), PAV, 0.021);
  flat(rect(-104, S2, 104, 164), PAV, 0.019);
  flat(rect(DUMP.x - 13, -60, DUMP.x + 13, -32, 1.5), '#8a90a2', 0.03);
  flat(rect(-75, WASH.z - 8, -45, WASH.z + 8, 1.5), '#8a90a2', 0.031);
  flat(ribbon(loop, -RW, RW, true), ROAD, 0.045);
  flat(ribbon(mid, -RW, RW), ROAD, 0.046);
  flat(ribbon(far, -RW, RW), ROAD, 0.044);
  flat(ribbon(east, -RW, RW), ROAD, 0.043);
  flat(ribbon(isle, -RW, RW, true), ROAD, 0.045);
  flat(ribbon(imid, -RW, RW), ROAD, 0.046);
  // edge lines, dashes, zebra
  const near0 = (x, z) => Math.abs(x) < RW + 1.6 && Math.abs(Math.abs(z) - B) < RW + 1.6,
    inPad = (x, z) => (Math.abs(x - DUMP.x) < 12 && z < -32) || (Math.abs(z - WASH.z) < 7.4 && x < -50);
  const D = new Build().add(box(0.2, 0.02, 1.7, 0.005, 1), '#fff8e6', 0, 0, 1, 'matte'),
    dl = [];
  far.forEach((q, i) => {
    if (i % 4 === 0 && q.x > 53 && !(q.x > 107 && Math.abs(q.z) > 19)) dl.push([q.x, q.z, Math.atan2(q.tx, q.tz), 1, 0.05]);
  });
  loop.forEach((q, i) => {
    if (i % 4 === 0 && !near0(q.x, q.z) && !(q.x > 36 && Math.abs(q.z) > 19))
      dl.push([q.x, q.z, Math.atan2(q.tx, q.tz), 1, 0.05]);
  });
  mid.forEach((q, i) => {
    if (i % 4 === 0 && Math.abs(q.z) < B - RW - 1) dl.push([q.x, q.z, 0, 1, 0.05]);
  });
  town.add(D.inst(dl, false));
  const crowd = (q, k) => PATHS.some((P, j) => j !== k && P.p.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < RW + 1.4));
  {
    const e = [];
    [
      [east, 3],
      [isle, 5],
      [imid, 6],
    ].forEach(([P, k]) =>
      P.forEach((q, i) => {
        if (i % 4 === 0 && !crowd(q, k)) e.push([q.x, q.z, Math.atan2(q.tx, q.tz), 1, 0.05]);
      }),
    );
    town.add(D.inst(e, false));
  }
  const Z = new Build();
  for (let i = -4; i <= 4; i++) Z.add(box(0.5, 0.02, 2.6, 0.005, 1), '#fff8e6', [i * 0.95, 0, 0], 0, 1, 'matte');
  town.add(
    Z.inst(
      [
        [0, B - 8.5, 0, 1, 0.055],
        [0, -B + 8.5, 0, 1, 0.055],
        [A, -6, 0, 1, 0.055],
        [-A, 20 - 6, 0, 1, 0.055],
        [0, 176.5, 0, 1, 0.055],
        [0, 215.5, 0, 1, 0.055],
        [66, 196, 0, 1, 0.055],
        [-66, 196, 0, 1, 0.055],
        [200, 14, 0, 1, 0.055],
      ],
      false,
    ),
  );
  // kerb stones
  {
    const K = new Build().add(box(0.3, 0.16, 0.92, 0.05, 1), '#fbeed8', [0, 0.06, 0], 0, 1, 'matte'),
      l = [];
    const put = (q, s, k) => {
      const x = q.x - q.tz * s * (RW + 0.12),
        z = q.z + q.tx * s * (RW + 0.12);
      if (inPad(x, z) || otherRoad(x, z, k)) return;
      l.push([x, z, Math.atan2(q.tx, q.tz)]);
    };
    loop.forEach((q) => {
      put(q, 1, 0);
      put(q, -1, 0);
    });
    mid.forEach((q) => {
      put(q, 1, 1);
      put(q, -1, 1);
    });
    far.forEach((q) => {
      if (q.x > 34.5) {
        put(q, 1, 2);
        put(q, -1, 2);
      }
    });
    [
      [east, 3],
      [bridge, 4],
      [isle, 5],
      [imid, 6],
    ].forEach(([P, k]) =>
      P.forEach((q) => {
        if (k === 4 && (q.z < 34 || (q.z < 155.6 && q.z > 34.2))) return;
        put(q, 1, k);
        put(q, -1, k);
      }),
    );
    town.add(K.inst(l, false));
    W.kerb = kerbMap(l);
  }

  // ---- houses
  const TEAL = '#1b9c8c',
    CREAM = '#fff1d6',
    ROOF = '#f0703a';
  const flowerBox = (b, x, y, z, w, c) => {
    b.add(box(w, 0.28, 0.36, 0.05), '#d9743c', [x, y, z]).add(box(w + 0.06, 0.07, 0.42, 0.03), '#ee8a4e', [x, y + 0.13, z]);
    const n = Math.round(w * 5.5);
    for (let i = 0; i < n * 2; i++) {
      const u = x - w / 2 + rnd() * w;
      b.blade(
        [u, y + 0.12, z + rr(-0.1, 0.12)],
        [rr(-0.7, 0.7), rr(0.4, 1), rr(0.1, 1)],
        rr(0.2, 0.34),
        0.07,
        pick(['#3f9f3a', '#5fbe48', '#2f8a38']),
      );
    }
    for (let i = 0; i < n; i++) {
      const u = x - w / 2 + ((i + 0.5) * w) / n,
        k = i % 3;
      b.flower(
        [u + rr(-0.03, 0.03), y + 0.22 + (k === 1 ? 0.17 : k * 0.05) + rr(0, 0.05), z + 0.1 + (k === 1 ? -0.06 : 0.1)],
        [rr(-0.35, 0.35), 0.5, 1],
        rr(0.115, 0.145),
        i % 4 === 3 ? '#ffffff' : c,
        '#ffe066',
      );
    }
  };
  const win = (b, x, y, z, w = 1.05, h = 1.35, fl = '#ff5f9e', shut = true, col = TEAL) => {
    const arch = (W2, H) => {
      const s = new THREE.Shape();
      s.moveTo(-W2 / 2, -H / 2);
      s.lineTo(W2 / 2, -H / 2);
      s.lineTo(W2 / 2, H / 2 - W2 * 0.28);
      s.quadraticCurveTo(W2 / 2, H / 2, 0, H / 2);
      s.quadraticCurveTo(-W2 / 2, H / 2, -W2 / 2, H / 2 - W2 * 0.28);
      s.closePath();
      return s;
    };
    b.add(ext(arch(w + 0.34, h + 0.3), 0.14, 0.04, 2), CREAM, [x, y + 0.02, z])
      .add(ext(arch(w, h), 0.1, 0.02, 1), col, [x, y, z + 0.06])
      .add(ext(arch(w - 0.16, h - 0.16), 0.06, 0.01, 1), ['#2c7f9e', '#a9e6f5'], [x, y, z + 0.1], 0, 1, 'window')
      .add(box(0.06, h - 0.1, 0.05, 0.015, 1), col, [x, y, z + 0.14])
      .add(box(w - 0.1, 0.06, 0.05, 0.015, 1), col, [x, y + 0.05, z + 0.14]);
    if (shut)
      for (const s of [1, -1]) {
        b.add(box(0.46, h + 0.1, 0.1, 0.04, 2), col, [x + s * (w / 2 + 0.42), y, z + 0.07]);
        for (let i = 0; i < 5; i++)
          b.add(
            box(0.34, 0.06, 0.05, 0.02, 1),
            '#2fb9a6',
            [x + s * (w / 2 + 0.42), y - h / 2 + 0.22 + (i * (h - 0.3)) / 4.2, z + 0.125],
            [0.5, 0, 0],
          );
      }
    if (fl) flowerBox(b, x, y - h / 2 - 0.2, z + 0.24, w + 0.5, fl);
  };
  const doorG = (b, x, z, col = TEAL) => {
    const s = new THREE.Shape();
    s.moveTo(-0.6, 0);
    s.lineTo(0.6, 0);
    s.lineTo(0.6, 1.7);
    s.absarc(0, 1.7, 0.6, 0, Math.PI);
    s.closePath();
    const s2 = new THREE.Shape();
    s2.moveTo(-0.8, 0);
    s2.lineTo(0.8, 0);
    s2.lineTo(0.8, 1.7);
    s2.absarc(0, 1.7, 0.8, 0, Math.PI);
    s2.closePath();
    b.add(ext(s2, 0.16, 0.04, 2), CREAM, [x, 0.2, z])
      .add(ext(s, 0.14, 0.03, 2), col, [x, 0.2, z + 0.07])
      .add(ball(0.07, 2), '#ffc93d', [x + 0.4, 1.2, z + 0.17]);
    for (const y of [0.75, 1.45]) b.add(box(0.66, 0.5, 0.04, 0.015, 1), '#17887a', [x, y, z + 0.15]);
    b.add(box(2.1, 0.2, 1.1, 0.06), '#f3e0c2', [x, 0.1, z + 0.4]);
  };
  const roof = (b, w, d, y, h, x = 0, z = 0) => {
    // gable along X with rolled tiles
    const L = Math.hypot(d / 2 + 0.5, h),
      an = Math.atan2(h, d / 2 + 0.5),
      n = Math.round((w + 0.9) / 0.42);
    b.add(
      ext(
        new THREE.Shape([new THREE.Vector2(-d / 2 - 0.2, 0), new THREE.Vector2(d / 2 + 0.2, 0), new THREE.Vector2(0, h)]),
        w,
        0.02,
        1,
      ).rotateY(Math.PI / 2),
      CREAM,
      [x, y, z],
    );
    for (const s of [1, -1]) {
      const M = mtx([x, y + h / 2 - 0.02, z + (s * (d / 2 + 0.5)) / 2], [s * an, 0, 0]);
      b.add(box(w + 0.8, 0.16, L + 0.1, 0.06), '#d9572b', M.clone());
      for (let i = 0; i < n; i++)
        b.add(
          cyl(0.15, 0.15, L - 0.05, 7),
          i % 3 ? ROOF : '#ff8a4e',
          M.clone().multiply(mtx([-w / 2 - 0.32 + (i * (w + 0.64)) / (n - 1), 0.09, 0], [Math.PI / 2, 0, 0])),
        );
    }
    b.add(cap(0.2, w + 0.5, 9), '#ff8a4e', [x, y + h + 0.1, z], [0, 0, Math.PI / 2]);
  };
  const quoin = (b, w, d, h) => {
    for (const s of [1, -1])
      for (let i = 0; i < Math.floor(h / 0.55); i++)
        b.add(box(i % 2 ? 0.5 : 0.34, 0.46, 0.2, 0.05, 2), CREAM, [
          s * (w / 2 - (i % 2 ? 0.19 : 0.11)),
          0.35 + i * 0.55,
          d / 2 + 0.02,
        ]);
  };
  const HB = [
      (b) => {
        b.add(box(8, 6.2, 6.4, 0.12), ['#f7936b', '#ffb08a'], [0, 3.1, 0]);
        quoin(b, 8, 6.4, 6);
        roof(b, 8, 6.4, 6.2, 2.1);
        b.add(box(8.2, 0.26, 6.6, 0.08), CREAM, [0, 3.4, 0]);
        win(b, -2, 4.9, 3.2);
        win(b, 2, 4.9, 3.2); // bakery
        b.add(box(5, 2.3, 0.2, 0.08), TEAL, [-1, 1.5, 3.22])
          .add(box(4.5, 1.7, 0.1, 0.03), ['#ffdf9a', '#fff3cf'], [-1, 1.65, 3.32], 0, 1, 'window')
          .add(box(0.1, 1.8, 0.14, 0.03), TEAL, [-1, 1.65, 3.36])
          .add(box(4.4, 0.1, 0.4, 0.03), '#c98544', [-1, 1.1, 3.4]);
        for (let i = 0; i < 9; i++)
          b.add(cap(0.13, 0.22, 8), i % 2 ? '#e09a45' : '#c87a2c', [-2.9 + i * 0.47, 1.27, 3.45], [0, 0.4, 1.57]);
        doorG(b, 2.6, 3.2);
        for (let i = 0; i < 11; i++) {
          const s = new THREE.Shape();
          s.moveTo(-0.29, 0);
          s.lineTo(-0.29, -0.2);
          s.absarc(0, -0.2, 0.29, Math.PI, 0, false);
          s.lineTo(0.29, 0);
          s.closePath();
          const c = i % 2 ? '#ffffff' : '#ffc02e';
          b.add(box(0.58, 0.08, 1.5, 0.02, 1), c, [-2.9 + i * 0.58, 3.02, 3.86], [0.42, 0, 0]).add(ext(s, 0.06, 0.01, 1), c, [
            -2.9 + i * 0.58,
            2.73,
            4.55,
          ]);
        }
      },
      (b) => {
        b.add(box(7, 5.6, 6, 0.12), ['#ffd166', '#ffe08f'], [0, 2.8, 0]);
        quoin(b, 7, 6, 5.4);
        roof(b, 7, 6, 5.6, 2);
        win(b, -1.9, 1.9, 3, 1.1, 1.4, '#ff5f9e');
        doorG(b, 1.7, 3);
        win(b, 0, 4.35, 3, 1.3, 1.5, null);
        b.add(box(3.2, 0.18, 1.1, 0.05), TEAL, [0, 3.35, 3.5]);
        for (let i = 0; i < 9; i++) b.add(cyl(0.04, 0.04, 0.7, 8), TEAL, [-1.5 + i * 0.375, 3.75, 3.98]);
        b.add(box(3.2, 0.1, 0.12, 0.04), TEAL, [0, 4.1, 3.98]);
        flowerBox(b, 0, 3.62, 4.1, 2.8, '#ff77b0');
        b.both(box(0.16, 0.5, 0.7, 0.04), TEAL, [1.2, 3.05, 3.3]);
        b.add(box(0.8, 1.6, 0.8, 0.1), CREAM, [2, 7.4, -0.8]).add(box(1, 0.2, 1, 0.06), ROOF, [2, 8.2, -0.8]);
      },
      (b) => {
        b.add(box(7.4, 3.6, 6.2, 0.12), ['#ffeccb', '#fff7e4'], [0, 1.8, 0]);
        quoin(b, 7.4, 6.2, 3.4);
        roof(b, 7.4, 6.2, 3.6, 2.1);
        win(b, -2, 1.95, 3.1, 1.2, 1.4, '#ff8ac0');
        win(b, 2.2, 1.95, 3.1, 1.1, 1.4, '#ffd93d', false);
        doorG(b, 0.3, 3.1, '#e8584a');
        b.add(box(0.8, 1.5, 0.8, 0.1), CREAM, [-2.2, 5.5, -0.9]).add(box(1, 0.2, 1, 0.06), ROOF, [-2.2, 6.25, -0.9]);
      },
      (b) => {
        b.add(box(6.6, 7.4, 6, 0.12), ['#8fd3e8', '#b5e6f2'], [0, 3.7, 0]);
        quoin(b, 6.6, 6, 7.2);
        roof(b, 6.6, 6, 7.4, 1.9);
        for (const y of [4.1, 6.2]) {
          win(b, -1.6, y, 3, 0.95, 1.2, '#ffd93d', true, '#3a6fc4');
          win(b, 1.6, y, 3, 0.95, 1.2, '#ff77b0', true, '#3a6fc4');
        }
        win(b, -1.6, 1.85, 3, 1.2, 1.4, '#ff77b0', true, '#3a6fc4');
        doorG(b, 1.6, 3, '#3a6fc4');
      },
      (b) => {
        b.add(box(8.4, 4.6, 6.4, 0.12), ['#ff9fb2', '#ffc2cd'], [0, 2.3, 0]);
        quoin(b, 8.4, 6.4, 4.4);
        roof(b, 8.4, 6.4, 4.6, 2.2);
        win(b, -2.6, 2.4, 3.2, 1.1, 1.5, '#ffd93d');
        win(b, 2.6, 2.4, 3.2, 1.1, 1.5, '#ffffff');
        doorG(b, 0, 3.2);
        b.add(box(2.6, 0.16, 1.4, 0.05), ROOF, [0, 3.35, 3.8], [0.3, 0, 0]).both(box(0.12, 0.6, 0.9, 0.04), TEAL, [1, 3.0, 3.55]);
      },
    ],
    mkH = () =>
      HB.map((f, i) => {
        const b = new Build();
        f(b); // windows on the side and back walls too
        const [w, d, ys, col] = [
          [8, 6.4, [1.8, 4.9]],
          [7, 6, [1.9, 4.2]],
          [7.4, 6.2, [1.95]],
          [6.6, 6, [2, 4.1, 6.2], '#3a6fc4'],
          [8.4, 6.4, [2.4]],
        ][i];
        for (const [ang, dist, xs] of [
          [Math.PI / 2, w / 2, [-1.35, 1.35]],
          [-Math.PI / 2, w / 2, [0]],
          [Math.PI, d / 2, [-2, 1.8]],
        ]) {
          const q = new Build();
          ys.forEach((y, j) =>
            xs.forEach((x, k) =>
              win(q, x, y, dist, 0.9, 1.2, (j + k) % 2 && ang > 0 && ang < 2 ? '#ff77b0' : null, xs.length < 2 || w > 7.2, col),
            ),
          );
          const G = q.geos(),
            m4 = new THREE.Matrix4().makeRotationY(ang);
          for (const k in G) b.raw((b.g[k]?.[0]?.index || (!b.g[k] && false) ? G[k] : G[k].toNonIndexed()).applyMatrix4(m4), k);
        }
        return b;
      }),
    H = mkH();
  LOD.on = true;
  const Hlow = mkH();
  LOD.on = false;
  const HL = [[], [], [], [], []];
  const house = (t, x, z, r) => {
    HL[t].push([x, z, r]);
    const o = Math.abs(Math.sin(r)) > 0.5;
    W.boxes.push({ x, z, hx: o ? 3.3 : 4.2, hz: o ? 4.2 : 3.3 });
  };
  [
    [1, -41],
    [0, -30],
    [3, -19.5],
    [2, -9],
    [4, 2],
  ].forEach(([t, x]) => house(t, x, -42.6, 0));
  house(1, 47, -43.2, 0);
  [
    [4, 58],
    [0, 69],
    [2, 80],
    [3, 91],
    [1, 101.5],
    [0, 112],
  ].forEach(([t, x]) => house(t, x, -42.6, 0));
  [
    [2, -17],
    [3, -6],
    [4, 5],
    [1, 16],
  ].forEach(([t, z]) => house(t, 140.8, z, -Math.PI / 2));
  [
    [2, -14.5],
    [0, -4.5],
    [3, 5.5],
    [1, 15],
  ].forEach(([t, z]) => house(t, 60.6, z, -Math.PI / 2));
  [
    [3, -28],
    [4, -17],
    [1, 20],
    [2, 30],
  ].forEach(([t, z]) => house(t, -60.6, z, Math.PI / 2));
  [
    [0, 13],
    [2, 24],
    [3, 34.5],
  ].forEach(([t, x]) => {
    house(t, x, 17.2, 0);
  });
  [
    [4, 13.5],
    [1, 24],
    [2, 34.5],
  ].forEach(([t, x]) => house(t, x, -17.2, Math.PI));
  [
    [2, 123.5],
    [3, 134.5],
    [4, 146],
    [1, 157],
    [0, 168.5],
    [2, 180],
  ].forEach(([t, x]) => house(t, x, -42.6, 0));
  [
    [3, -17],
    [2, -6],
    [0, 5],
    [4, 16],
  ].forEach(([t, z]) => house(t, 213, z, -Math.PI / 2));
  const X = { scene, town, W, flat, rect, win, doorG, flowerBox, PAV, ROAD, TEAL, CREAM, ROOF };
  W.near = [];
  W.homes = [];
  X.houses = (hi, lo, lists) =>
    W.homes.push(...lists.flat()) &&
    hi.forEach((b, i) => {
      const g = b.inst(lists[i]),
        l = new THREE.Group();
      delete lo[i].K;
      const s = lo[i].inst(lists[i], false);
      g.traverse((o) => {
        if (o.material === MAT.leaf || o.material === MAT.window) o.castShadow = false;
        if (o.isInstancedMesh && o.material !== MAT.leaf) W.near.push([o, 1]);
      });
      [...s.children].forEach((o) => (o.material === MAT.leaf ? s.remove(o) : W.near.push([o, 0])));
      town.add(g, s);
    });
  isleHouses(X);
  X.houses(H, Hlow, HL);

  // ---- trees and flowers
  const LG = ['#3f9e2c', '#c6ee4e'],
    TR = ['#a35a28', '#c9793c'],
    trunk = (b, h, r) =>
      b.add(
        lathe(
          [
            [0, 0],
            [r * 1.7, 0],
            [r * 1.15, h * 0.2],
            [r, h * 0.6],
            [r * 0.9, h],
            [0, h],
          ],
          12,
        ),
        TR,
      );
  const GRN = ['#3a8a2f', '#58b83a', '#d2f05c'],
    GR2 = ['#2b7a3a', '#3fa046', '#a8e055'];
  const bush = new Build();
  bush.foliage(
    [
      [0, 0.42, 0, 0.55],
      [0.5, 0.34, 0.1, 0.42],
      [-0.5, 0.34, -0.05, 0.44],
    ],
    230,
    GR2,
    0.24,
  );
  const hyd = (cols) => {
    const b = new Build();
    b.foliage(
      [
        [0, 0.36, 0, 0.5],
        [0.45, 0.28, 0.12, 0.38],
        [-0.45, 0.28, 0.04, 0.38],
      ],
      130,
      ['#1f6b33', '#2f8a3a', '#6fc04a'],
      0.27,
    );
    [
      [0, 0.92, 0.06],
      [0.5, 0.68, 0.26],
      [-0.48, 0.7, 0.24],
      [0.08, 0.6, 0.52],
      [-0.2, 0.78, -0.36],
      [0.38, 0.74, -0.26],
    ].forEach((q, i) => {
      const c = cols[i % cols.length];
      b.add(ball(0.17, 1), c, q, 0, 1, 'matte');
      for (let k = 0; k < 20; k++) {
        const y = 1 - (1.7 * (k + 0.5)) / 20,
          a = k * 2.4,
          r = Math.sqrt(1 - y * y),
          n = [Math.cos(a) * r, y, Math.sin(a) * r];
        b.flower(
          [q[0] + n[0] * 0.185, q[1] + n[1] * 0.185, q[2] + n[2] * 0.185],
          n,
          0.072,
          k % 4 ? c : cols[(i + 1) % cols.length],
          '#fff6cf',
          4,
          0.15,
        );
      }
    });
    return b;
  };
  const stemmed = (n, f) => {
    const b = new Build();
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i / n) * 0.62,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        h = rr(0.34, 0.56);
      b.add(new THREE.CylinderGeometry(0.011, 0.014, h, 4, 1, true), '#4aa53a', [x, h / 2, z]);
      b.blade([x, 0.04, z], [rr(-0.6, 0.6), 1, rr(-0.6, 0.6)], h * 0.8, 0.04, '#4aa53a').blade(
        [x, 0.04, z],
        [rr(-0.8, 0.8), 0.8, rr(-0.8, 0.8)],
        h * 0.7,
        0.045,
        '#63bd45',
      );
      f(b, x, h, z, i);
    }
    return b;
  };
  const poppy = stemmed(9, (b, x, h, z, i) =>
      b.flower([x, h, z], [rr(-0.4, 0.4), 1, rr(-0.1, 0.7)], 0.125, i % 4 ? '#f23b2f' : '#ff6b4a', '#2a2326', 5, 0.5),
    ),
    tulip = stemmed(10, (b, x, h, z, i) =>
      b.flower([x, h, z], [0, 1, 0.05], 0.13, ['#ff5f9e', '#ffc21f', '#ff7a3c', '#ffffff'][i % 4], '#ffe066', 6, 1.9),
    ),
    lav = stemmed(16, (b, x, h, z) => {
      for (let k = 0; k < 7; k++)
        b.flower(
          [x, h - 0.02 + k * 0.035, z],
          [Math.cos(k * 2.4), 0.5, Math.sin(k * 2.4)],
          0.038,
          k % 2 ? '#8f6fe0' : '#b094f2',
          '#7a55d0',
          4,
          0.3,
        );
    });
  const hy = [hyd(['#ff5f9e', '#ff9cc8']), hyd(['#6a97ff', '#9d86f5']), hyd(['#ffffff', '#ffc4dc']), poppy, tulip, lav];
  const daisy = new Build();
  for (let i = 0; i < 3; i++) {
    const x = rr(-0.22, 0.22),
      z = rr(-0.22, 0.22),
      h = rr(0.2, 0.32);
    daisy
      .add(new THREE.CylinderGeometry(0.009, 0.011, h, 4, 1, true), '#4aa53a', [x, h / 2, z])
      .flower([x, h, z], [rr(-0.3, 0.3), 1, 0.35], 0.115, '#ffffff', '#ffc21f', 9, 0.12);
  }
  const grass = new Build();
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    grass.blade(
      [Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1],
      [Math.cos(a) * 0.55, 1, Math.sin(a) * 0.55],
      rr(0.24, 0.46),
      0.035,
      pick(['#9ad94f', '#b2e65c', '#7fcb45']),
    );
  }
  const L = { r: [], o: [], c: [], u: [], p: [], b: [], h: [[], [], [], [], [], []] };
  const free = (x, z, r) => {
    if (z > SEA - 1.5) return false;
    if ((Math.abs(x - DUMP.x) < 15 && z < -33) || (Math.abs(z - WASH.z) < 10 && x < -44 && x > -78)) return false;
    if (nearest(x, z).dist < SW + r || (x > 63 && x < 123 && Math.abs(z) < 23)) return false;
    return (
      !W.boxes.some((b) => Math.abs(b.x - x) < b.hx + r + 0.6 && Math.abs(b.z - z) < b.hz + r + 0.6) &&
      !W.circles.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + r + 1.1)
    );
  };
  const freeN = (x, z, r) =>
    nearest(x, z).dist > SW + r &&
    !W.boxes.some((b) => Math.abs(b.x - x) < b.hx + r + 0.6 && Math.abs(b.z - z) < b.hz + r + 0.6) &&
    !W.circles.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + r + 0.3) &&
    !(W.pads || []).some((p) => x > p[0] - r && x < p[2] + r && z > p[1] - r && z < p[3] + r);
  const tree = (k, x, z, s = 1) => {
    L[k].push([x, z, rnd() * 6.3, s]);
    W.circles.push({ x, z, r: 0.5 * s });
  };
  // park (inner west block)
  const FN = [-24, 0];
  {
    const f = new Build();
    f.add(
      lathe(
        [
          [0, 0],
          [3.4, 0],
          [3.5, 0.1],
          [3.5, 0.62],
          [3.4, 0.72],
          [3.05, 0.72],
          [2.98, 0.6],
          [2.98, 0.35],
          [0, 0.35],
        ],
        32,
      ),
      '#fbe6c4',
    ).add(
      lathe(
        [
          [0, 0.3],
          [0.5, 0.3],
          [0.34, 0.7],
          [0.3, 1.5],
          [0.5, 1.7],
          [1.3, 1.95],
          [1.36, 2.08],
          [1.2, 2.1],
          [0.4, 1.92],
          [0.25, 2.0],
          [0.2, 2.6],
          [0.5, 2.85],
          [0.3, 2.86],
          [0, 2.8],
        ],
        24,
      ),
      '#fff4dd',
    );
    const m = f.mesh();
    for (const [r, y] of [
      [3.0, 0.56],
      [1.19, 2.05],
    ]) {
      const q = new THREE.Mesh(new THREE.CircleGeometry(r, 36).rotateX(-Math.PI / 2), W.water.pondMat);
      q.position.y = y;
      m.add(q);
    }
    m.position.set(FN[0], 0, FN[1]);
    town.add(m);
    W.circles.push({ x: FN[0], z: FN[1], r: 3.7 });
    flat(new THREE.CircleGeometry(6.2, 40).rotateX(-Math.PI / 2).translate(FN[0], 0, FN[1]), PAV, 0.022);
    flat(rect(-41, -1.4, -7, 1.4), PAV, 0.0215);
    flat(rect(-25.4, -23, -22.6, 23), PAV, 0.0212);
    const N = 240,
      dg = new THREE.InstancedMesh(
        ball(0.05, 1),
        new THREE.MeshStandardMaterial({ color: '#e4faff', roughness: 0.1, transparent: true, opacity: 0.85 }),
        N,
      ),
      dm = new THREE.Matrix4();
    dg.frustumCulled = false;
    town.add(dg);
    W.update.push((t) => {
      for (let i = 0; i < N; i++) {
        const u = (t * 0.75 + (i / N) * 9.7) % 1,
          a = i * 2.399,
          top = i % 3 === 0;
        const r = top ? 0.2 + u * 0.95 : 1.2 + u * 1.3,
          y = top ? 2.9 + 2.2 * u - 3.1 * u * u : 2.05 + 0.8 * u - 2.3 * u * u;
        dm.makeTranslation(FN[0] + Math.cos(a) * r, y, FN[1] + Math.sin(a) * r);
        dg.setMatrixAt(i, dm);
      }
      dg.instanceMatrix.needsUpdate = true;
    });
  }
  {
    // playground
    const p = new Build();
    const C1 = '#ff5b4d',
      C2 = '#ffc21f',
      C3 = '#37a7f0';
    for (const x of [-0.9, 0.9]) for (const z of [-0.9, 0.9]) p.add(cyl(0.09, 0.09, 3.2, 10), C3, [x, 1.6, z]);
    p.add(box(2.1, 0.16, 2.1, 0.05), C2, [0, 1.6, 0])
      .add(new THREE.ConeGeometry(1.75, 1.1, 4).rotateY(Math.PI / 4), C1, [0, 3.7, 0])
      .add(box(0.1, 0.7, 1.9, 0.04), C1, [-0.95, 2.1, 0])
      .add(box(1.9, 0.7, 0.1, 0.04), C1, [0, 2.1, -0.95]);
    {
      // a chute with a soft run-out and round rims
      const N = 40,
        prof = [],
        at = (u) => {
          const x = 0.98 + u * 3.35,
            y =
              u < 0.08
                ? 1.7
                : 1.7 -
                  1.5 *
                    Math.pow(Math.sin((Math.min(1, (u - 0.08) / 0.84) * Math.PI) / 2), 1.0) *
                    (0.55 + 0.45 * Math.min(1, (u - 0.08) / 0.84));
          return [x, Math.max(0.2, y)];
        },
        U = [
          [-0.5, 0.3],
          [-0.49, 0.12],
          [-0.4, 0.02],
          [-0.22, -0.015],
          [0, -0.02],
          [0.22, -0.015],
          [0.4, 0.02],
          [0.49, 0.12],
          [0.5, 0.3],
        ],
        pos = [],
        ix = [],
        M = U.length;
      for (const off of [0, -0.05])
        for (let i = 0; i <= N; i++) {
          const [x, y] = at(i / N),
            [x1, y1] = at(Math.min(1, i / N + 0.01)),
            [x0, y0] = at(Math.max(0, i / N - 0.01)),
            l = Math.hypot(x1 - x0, y1 - y0),
            nx = -(y1 - y0) / l,
            ny = (x1 - x0) / l;
          for (const [z, h] of U) pos.push(x + nx * (h + off), y + ny * (h + off), z * (off ? 1.07 : 1));
        }
      const K = (N + 1) * M;
      for (let i = 0; i < N; i++)
        for (let j = 0; j < M - 1; j++) {
          const a = i * M + j,
            b = a + M;
          ix.push(a, a + 1, b, b, a + 1, b + 1);
          const c = a + K,
            d = b + K;
          ix.push(c, d, c + 1, d, d + 1, c + 1);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      p.add(g, C2);
      for (const z of [-0.515, 0.515])
        p.add(
          tube(
            Array.from({ length: 13 }, (_, i) => {
              const [x, y] = at(i / 12),
                [x1, y1] = at(Math.min(1, i / 12 + 0.01)),
                [x0, y0] = at(Math.max(0, i / 12 - 0.01)),
                l = Math.hypot(x1 - x0, y1 - y0);
              return [x - ((y1 - y0) / l) * 0.3, y + ((x1 - x0) / l) * 0.3, z];
            }),
            0.05,
            12,
            44,
          ),
          C1,
        );
      p.add(
        tube(
          [
            [4.22, 0.2, -0.42],
            [4.34, 0.19, 0],
            [4.22, 0.2, 0.42],
          ],
          0.045,
          10,
          14,
        ),
        C1,
      )
        .add(cyl(0.05, 0.05, 1.0, 14), C3, [2.45, 0.47, 0.4])
        .add(cyl(0.05, 0.05, 1.0, 14), C3, [2.45, 0.47, -0.4]);
    }
    for (let i = 0; i < 5; i++) p.add(cyl(0.04, 0.04, 1.2, 8), C2, [0, 0.3 + i * 0.28, 1.25 - i * 0.06], [0, 0, Math.PI / 2]);
    p.both(cyl(0.07, 0.07, 1.7, 8), C1, [0.6, 0.8, 1.25]);
    for (const x of [-7, -3.4])
      p.add(
        tube(
          [
            [x, 0, -0.9],
            [x, 2.8, 0],
            [x, 0, 0.9],
          ],
          0.08,
          10,
          18,
        ),
        C3,
      );
    p.add(cyl(0.08, 0.08, 3.8, 14), C3, [-5.2, 2.62, 0], [0, 0, Math.PI / 2]);
    const PX = -34,
      PZ = -13,
      PA = 0.5,
      pw = (x, z) => [PX + x * Math.cos(PA) + z * Math.sin(PA), PZ - x * Math.sin(PA) + z * Math.cos(PA)],
      sw = [];
    const m = p.mesh();
    m.position.set(PX, 0, PZ);
    m.rotation.y = PA;
    town.add(m);
    for (const x of [-6.05, -4.35]) {
      const q = new Build().add(box(0.7, 0.08, 0.34, 0.035, 3), C1, [0, -1.9, 0]);
      for (const k of [0.28, -0.28])
        q.add(cyl(0.018, 0.018, 1.86, 8), '#8d93a0', [k, -0.95, 0]).add(
          torus(0.09, 0.018, 6.2832, 16, 6),
          '#8d93a0',
          [k, 0, 0],
          [0, Math.PI / 2, 0],
        );
      const g = q.mesh();
      g.position.set(x, 2.62, 0);
      m.add(g);
      sw.push({ g, a: 0, v: 0, p: pw(x, 0) });
    }
    W.update.push((t, cam, dt = 0) => {
      const T = W.push;
      for (const q of sw) {
        const d = T ? Math.hypot(T.x - q.p[0], T.z - q.p[1]) : 99;
        if (d < 4.6 && Math.abs(T.v) > 1.5) q.v += dt * 5 * Math.sign(Math.cos(t * 2.3));
        q.v += (-5.1 * Math.sin(q.a) - q.v * 0.22) * Math.min(dt, 0.05) + Math.sin(t * 0.9 + q.p[0]) * 0.0012;
        q.a = clamp(q.a + q.v * Math.min(dt, 0.05), -0.85, 0.85);
        q.g.rotation.x = q.a;
      }
    });
    for (const [x, z, r] of [
      [0, 0, 1.05],
      [-0.55, 0.55, 0.7],
      [0.55, 0.55, 0.7],
      [1.7, 0, 0.55],
      [2.6, 0, 0.5],
      [3.5, 0, 0.45],
      [-7, 0.8, 0.16],
      [-7, -0.8, 0.16],
      [-3.4, 0.8, 0.16],
      [-3.4, -0.8, 0.16],
      [-7, 0, 0.2],
      [-6.05, 0, 0.34],
      [-5.2, 0, 0.3],
      [-4.35, 0, 0.34],
      [-3.4, 0, 0.2],
    ]) {
      const [a, b] = pw(x, z);
      W.circles.push({ x: a, z: b, r });
    }
    flat(new THREE.CircleGeometry(7, 36).rotateX(-Math.PI / 2).translate(-35.5, 0, -13.5), '#f6d58c', 0.023);
  }
  makePond(W, town, -13.5, 14, 4.8, 3.2, [4, 1, 2, 3, 3, 3], W.circles);
  [
    ['r', -38, 8],
    ['u', -34, 17],
    ['o', -28, 13],
    ['r', -19, -9],
    ['o', -14, -16],
    ['c', -8.7, -20],
    ['c', -8.7, -8],
    ['c', -8.7, 6],
    ['u', -20, 20.5],
    ['r', -29, -21],
    ['o', -39, -3.5],
    ['r', -12.5, 7.5],
    ['r', -15, -4],
    ['o', -39.5, 21],
  ].forEach((t) => tree(t[0], t[1], t[2], rr(0.95, 1.25)));
  // gardens and street trees
  [
    ['o', 18.6, 16],
    ['r', 29.4, 17],
    ['c', 18.8, -17],
    ['c', 29.3, -17],
    ['r', 22, 0],
    ['o', 14, 3],
    ['u', 31, 2],
    ['r', 38, -1],
    ['o', 37, 7],
    ['c', 9.5, 8],
    ['c', 9.5, -8],
  ].forEach((t) => tree(t[0], t[1], t[2], rr(0.95, 1.2)));
  [
    [-35.5, -41],
    [-24.7, -41],
    [-14, -41],
    [-3.4, -41],
    [8, -41],
    [41, -41],
  ].forEach((p, i) => tree('co'[i % 2], p[0], p[1], 1.05));
  [-9.6, 0.5, 10.2].forEach((z, i) => tree('co'[i % 2], 58.8, z));
  [
    [63.6, -41],
    [74.6, -41],
    [85.5, -41],
    [96.4, -41],
    [106.8, -41],
  ].forEach((p, i) => tree('oc'[i % 2], p[0], p[1]));
  [-11.5, -0.5, 10.6].forEach((z, i) => tree('co'[i % 2], 139.6, z));
  [
    [70, -17, 'r'],
    [119, -17, 'r'],
    [139.6, -22.5, 'u'],
    [70, 2, 'o'],
    [98, 18, 'r'],
    [116, -4, 'c'],
    [76, -18, 'c'],
    [103, -18, 'u'],
  ].forEach((t) => tree(t[2], t[0], t[1], 1.1));
  [-22.5, -10, 25].forEach((z, i) => tree('oc'[i % 2], -59.5, z));
  for (let i = 0; i < 190; i++) {
    const x = rr(-125, 260),
      z = rr(-110, 36);
    if ((x < -68 || x > 219 || z < -52) && free(x, z, 2.4)) tree(pick(['r', 'u', 'c', 'o', 'r']), x, z, rr(1, 1.7));
  }
  [129, 140.3, 151.6, 162.8, 174.3].forEach((x, i) => tree('co'[i % 2], x, -41));
  [-11.5, -0.5, 10.6].forEach((z, i) => tree('oc'[i % 2], 211.8, z));
  isleTrees(tree, L);
  for (let x = -54; x <= 198; x += 9) if (Math.abs(x) > 2 && x !== -27) tree('p', x, 37.7, rr(1, 1.2));
  for (let i = 0; i < 150; i++) {
    const x = rr(-130, 130),
      z = rr(158, 285);
    if ((Math.abs(x) > 88 || z > 246) && !W.circles.some((c) => Math.hypot(c.x - x, c.z - z) < 3.4))
      tree(pick(['r', 'c', 'c', 'u']), x, z, rr(1, 1.7));
  }
  for (let i = 0; i < 260; i++) {
    const x = i % 5 ? rr(-90, 90) : rr(134, 206),
      z = i % 5 ? rr(163, 243) : rr(-38, 32);
    if (freeN(x, z, 0.8)) (rnd() < 0.35 ? L.b : L.h[Math.floor(rnd() * 6)]).push([x, z, rnd() * 6, rr(0.85, 1.25)]);
  }
  for (let i = 0; i < 330; i++) {
    const x = rr(-66, 132),
      z = rr(-56, 33);
    if (free(x, z, 0.8)) (rnd() < 0.4 ? L.b : L.h[Math.floor(rnd() * 6)]).push([x, z, rnd() * 6, rr(0.85, 1.25)]);
  }
  HL.flat().forEach((h) => {
    for (const s of [1, -1]) {
      const c = Math.cos(h[2]),
        n = Math.sin(h[2]),
        a = s * 3.6,
        b = 4.2;
      L.h[Math.floor(rnd() * 6)].push([h[0] + a * c + b * n, h[1] - a * n + b * c, rnd() * 6, 0.85]);
    }
  });
  const dryLand =
    (r, z0 = 1.2) =>
    (q) =>
      offPress('town', q[0], q[1], 2.4 + r) &&
      nearest(q[0], q[1]).dist > SW + r &&
      !(Math.abs(q[0] - DUMP.x) < 13.4 + r && q[1] < -31.6 && q[1] > -61) &&
      !(Math.abs(q[1] - WASH.z) < 8.4 + r && q[0] < -44.6 && q[0] > -75.4) &&
      !(q[1] > SEA - z0 && q[1] < S2 + z0) &&
      !(q[1] > 34 - r && q[1] < SEA && q[0] > -60 && q[0] < 206) &&
      !(q[1] < 164 + r && q[1] > S2 && Math.abs(q[0]) < 104) &&
      !(q[0] > 146.6 && q[0] < 192.8 && Math.abs(q[1]) < 21.4);
  L.h = L.h.map((l) => l.filter(dryLand(0.55)));
  L.b = L.b.filter(dryLand(0.7));
  town.add(
    plant('r', L.r, [3, 2, 1.1, 2, 0.8]),
    plant('o', L.o),
    plant('c', L.c, [2, 2, 1.4]),
    plant('u', L.u),
    (W.palms = plant('p', L.p)),
    bush.inst(L.b),
  );
  W.bloom = hy.map((b, i) => {
    const g = b.inst(L.h[i]);
    town.add(g);
    return g;
  });
  W.flower = (i) => hy[i % 6].mesh();
  const gl = [],
    dy = [];
  for (let i = 0; i < 2600; i++) {
    const x = rr(-80, 146),
      z = rr(-62, 33);
    if (
      Math.hypot((x - 94) / 29.5, z / 21.5) > 1 &&
      Math.hypot(x + 24, z) > 6.6 &&
      nearest(x, z).dist > SW + 0.3 &&
      !(Math.abs(x - DUMP.x) < 14 && z < -31) &&
      !(Math.abs(z - WASH.z) < 9 && x < -44)
    )
      (i % 5 ? gl : dy).push([x, z, rnd() * 6, rr(0.8, 1.5)]);
  }
  for (let i = 0; i < 1900; i++) {
    const x = i % 4 ? rr(-100, 100) : rr(134, 222),
      z = i % 4 ? rr(162, 250) : rr(-60, 33);
    if (freeN(x, z, 0.2)) (i % 5 ? gl : dy).push([x, z, rnd() * 6, rr(0.8, 1.5)]);
  }
  {
    const d = daisy.inst(dy.filter(dryLand(0.1)), false),
      g = grass.inst(gl.filter(dryLand(0.1)), false);
    town.add(g, d);
    W.bloom.push(d, g);
  }

  // ---- street furniture
  const lamp = new Build()
    .add(
      lathe(
        [
          [0, 0],
          [0.24, 0],
          [0.24, 0.1],
          [0.16, 0.2],
          [0.11, 0.5],
          [0.08, 0.6],
          [0.07, 3.4],
          [0.1, 3.45],
          [0, 3.5],
        ],
        14,
      ),
      '#17806f',
    )
    .add(
      tube(
        [
          [0, 3.4, 0],
          [0, 4.1, 0],
          [0.35, 4.45, 0],
          [0.75, 4.3, 0],
          [0.8, 4.05, 0],
        ],
        0.055,
        8,
        16,
      ),
      '#17806f',
    )
    .add(
      lathe(
        [
          [0, 0.5],
          [0.12, 0.48],
          [0.26, 0.3],
          [0.28, 0.26],
          [0.22, 0.22],
        ],
        14,
      ),
      '#e6a62d',
      [0.8, 3.55, 0],
    )
    .add(
      lathe(
        [
          [0, 0],
          [0.13, 0],
          [0.21, 0.24],
          [0, 0.24],
        ],
        14,
      ),
      '#fff0b8',
      [0.8, 3.55, 0],
    );
  const ll = [];
  [
    [loop, 0],
    [far, 2],
    [east, 3],
    [isle, 5],
    [imid, 6],
  ].forEach(([P, k]) =>
    P.forEach((q, i) => {
      if (i % 21 === 8 && !(k === 2 && q.x < 54)) {
        const x = q.x + q.tz * 5.6,
          z = q.z - q.tx * 5.6;
        if (!inPad(x, z) && !near0(x, z) && !otherRoad(x, z, k) && nearest(x, z).dist > RW + 0.5) {
          ll.push([x, z, Math.atan2(q.tx, q.tz) + Math.PI]);
          const c = { x, z, r: 0.3 };
          W.circles.push(c);
          breakable(W.breaks, 'lamp', ll.at(-1), c);
        }
      }
    }),
  );
  town.add(lamp.inst(ll));
  W.lamps = ll;
  const bench = new Build();
  for (let i = 0; i < 3; i++)
    bench
      .add(box(2, 0.07, 0.17, 0.03), '#e79a3e', [0, 0.5, -0.2 + i * 0.2])
      .add(box(2, 0.17, 0.07, 0.03), '#e79a3e', [0, 0.72 + i * 0.2, -0.36 - i * 0.04]);
  bench
    .both(
      tube(
        [
          [0.85, 0, 0.3],
          [0.85, 0.42, 0.28],
          [0.85, 0.46, -0.25],
          [0.85, 1.2, -0.46],
        ],
        0.05,
        8,
        14,
      ),
      '#17806f',
    )
    .both(
      tube(
        [
          [0.85, 0, -0.35],
          [0.85, 0.45, -0.25],
        ],
        0.05,
        8,
        4,
      ),
      '#17806f',
    );
  const bl = [-40, -13, 14, 32, 41, 140.5, 158.5, 176.5].map((x) => [x, 37.6, Math.PI]);
  bl.push([-24, 7, Math.PI], [-24, -7, 0], [-17, 0, -Math.PI / 2]);
  bl.forEach((b) => {
    const c = { x: b[0], z: b[1], r: 0.9 };
    W.circles.push(c);
    breakable(W.breaks, 'bench', b, c);
  });
  town.add(bench.inst(bl));
  const bal = new Build();
  for (let i = 0; i < 7; i++)
    bal.add(
      lathe(
        [
          [0, 0],
          [0.1, 0],
          [0.07, 0.08],
          [0.12, 0.3],
          [0.06, 0.55],
          [0.09, 0.68],
          [0, 0.7],
        ],
        10,
      ),
      '#17a08e',
      [-1.35 + i * 0.45, 0.18, 0],
    );
  bal
    .add(box(3.4, 0.18, 0.4, 0.05), '#fbe6c4', [0, 0.09, 0])
    .add(cap(0.1, 3.2, 8), '#e79a3e', [0, 0.95, 0], [0, 0, Math.PI / 2])
    .add(box(0.5, 1.15, 0.5, 0.07), '#fff1d6', [1.8, 0.57, 0])
    .add(ball(0.27, 2), '#fff1d6', [1.8, 1.36, 0]);
  const bb = [];
  for (let x = 10.1; x < 77; x += 3.7) {
    bb.push([-x, SEA - 0.4, 0]);
    if (x < 63) bb.push([x, SEA - 0.4, 0]);
  }
  for (let x = 123; x < 216; x += 3.7) bb.push([x, SEA - 0.4, 0]);
  for (let x = 10.1; x < 100; x += 3.7)
    for (const s of [1, -1]) if (!(s < 0 && x > 34 && x < 62)) bb.push([s * x, S2 + 0.4, Math.PI]);
  town.add(bal.inst(bb));
  {
    const w = new Build()
      .add(box(280, 3, 0.7, 0.05, 1), ['#c79f6f', '#f3dcb6'], [-75.5, -1.46, SEA], 0, 1, 'matte')
      .add(box(240, 3, 0.7, 0.05, 1), ['#c79f6f', '#f3dcb6'], [239.5, -1.46, SEA], 0, 1, 'matte')
      .add(box(520, 3, 0.7, 0.05, 1), ['#a9a7b4', '#e4e2ea'], [0, -1.46, S2], 0, 1, 'matte');
    town.add(w.mesh(false));
  }
  // ---- things that can be knocked about (cannon bodies are added by the game)
  const cone = new Build()
    .add(box(0.5, 0.06, 0.5, 0.02), '#ff7a1a', [0, 0.03, 0])
    .add(
      lathe(
        [
          [0, 0],
          [0.19, 0],
          [0.05, 0.62],
          [0, 0.64],
        ],
        16,
      ),
      '#ff7a1a',
      [0, 0.05, 0],
    )
    .add(
      lathe(
        [
          [0.152, 0.2],
          [0.158, 0.2],
          [0.115, 0.36],
          [0.108, 0.36],
        ],
        16,
      ),
      '#ffffff',
      [0, 0.04, 0],
    )
    .mesh();
  const crate = new Build().add(box(0.86, 0.86, 0.86, 0.04), '#d9a05b');
  for (const a of [0, 1.5708, 3.1416, 4.7124])
    for (const y of [-0.36, 0.36])
      crate.add(box(0.9, 0.14, 0.05, 0.02), '#b97c3a', new THREE.Matrix4().makeRotationY(a).multiply(mtx([0, y, 0.43])));
  const crM = crate.mesh();
  crM.children.forEach((m) => m.geometry.translate(0, 0.43, 0));
  const ballG = (a, b) => {
    const g = ball(0.42, 4),
      P = g.attributes.position,
      C = new Float32Array(P.count * 3),
      c = new THREE.Color();
    for (let i = 0; i < P.count; i++) {
      const k = Math.floor((Math.atan2(P.getZ(i), P.getX(i)) / 6.2832 + 1) * 6) % 3;
      c.set(Math.abs(P.getY(i)) > 0.39 ? '#ffffff' : [a, '#ffffff', b][k]);
      C.set([c.r, c.g, c.b], i * 3);
    }
    for (const k of ['uv']) g.deleteAttribute(k);
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.translate(0, 0.42, 0);
    const m = new THREE.Mesh(g, MAT.paint);
    m.castShadow = true;
    return m;
  };
  const barrel = new Build()
    .add(
      lathe(
        [
          [0, 0],
          [0.3, 0],
          [0.34, 0.1],
          [0.36, 0.45],
          [0.34, 0.8],
          [0.3, 0.9],
          [0, 0.9],
        ],
        20,
      ),
      '#2f8fe0',
    )
    .add(torus(0.35, 0.025), '#ffffff', [0, 0.28, 0], [1.571, 0, 0])
    .add(torus(0.35, 0.025), '#ffffff', [0, 0.62, 0], [1.571, 0, 0])
    .mesh();
  const toy = (m, x, z, o, y = 0.05) => {
    const q = m.clone();
    q.position.set(x, y, z);
    q.rotation.y = o.rot || 0;
    town.add(q);
    W.toys.push({ m: q, o });
  };
  const cO = { half: [0.24, 0.32, 0.24], mass: 0.5, tag: 'cone' };
  [
    [7.5, -33],
    [8.7, -33.4],
    [-43, -8],
    [-43.2, -9.4],
    [44, 12],
    [43.7, 13.3],
    [12.6, -34.5],
    [39.4, -34.5],
    [66, -33],
    [67.6, -33],
    [69.2, -33],
    [70.8, -33],
    [124, 6],
    [124, 8],
    [124, 10],
    [150, -18.6],
    [150, -17.2],
    [150, 17.4],
    [150, 18.8],
    [188.6, 17.2],
    [188.6, 18.6],
    [-12, 178.6],
    [-13.4, 178.6],
    [44, 160],
    [45.4, 160],
  ].forEach((p) => toy(cone, p[0], p[1], cO));
  for (const [x, z, a, b] of [
    [-20, 11, '#ff5f6d', '#37a7f0'],
    [75, 34.6, '#ffc21f', '#ff6fae'],
    [96, 35, '#37a7f0', '#ffc21f'],
    [108, 34.8, '#4cd07d', '#ff5f6d'],
    [-31, -24, '#ff9f43', '#4cd07d'],
    [3.5, 5, '#ff5f6d', '#ffc21f'],
    [124.5, -9, '#37a7f0', '#ff6fae'],
    [165, -4, '#ff5f6d', '#ffc21f'],
    [-22, 185, '#4cd07d', '#ffc21f'],
    [35.5, 157, '#37a7f0', '#ff6fae'],
  ])
    toy(ballG(a, b), x, z, { r: 0.42, mass: 0.25, bounce: 0.75, damp: 0.28, tag: 'ball' });
  for (const [x, z] of [
    [33, -33.4],
    [34, -33.6],
    [33.5, -34.4],
    [-49.6, 12.5],
    [-59, 157.6],
    [-60, 157.4],
    [-59.4, 158.4],
    [186, -18],
    [187, -18.2],
  ])
    toy(barrel, x, z, { half: [0.32, 0.45, 0.32], mass: 1, tag: 'barrel' });
  // ---- wooden jump ramps and puddles
  {
    const L = 6.5,
      H2 = 1.15,
      w = 3.6,
      a2 = Math.atan2(H2, RD),
      b = new Build().add(
        side(
          poly(
            [
              [0, 0],
              [L + RP + RD, 0],
              [L + RP, H2],
              [L, H2],
            ],
            0.02,
          ),
          w,
          0.03,
          1,
        ),
        ['#c98b48', '#f0b566'],
        [0, 0, 0],
      );
    for (let i = 0; i < 7; i++)
      b.add(
        box(w - 0.1, 0.05, 0.12, 0.02),
        '#a96c30',
        [0, (H2 * (i + 0.7)) / 7.2 + 0.02, (L * (i + 0.7)) / 7.2],
        [-Math.atan2(H2, L), 0, 0],
      );
    for (const s2 of [1, -1])
      b.add(box(0.14, 0.16, 6.6, 0.04), '#ffc21f', [s2 * (w / 2 - 0.05), H2 / 2 + 0.06, L / 2], [-Math.atan2(H2, L), 0, 0]);
    b.add(
      ext(
        poly(
          [
            [-0.9, 0],
            [0, 1.1],
            [0.9, 0],
            [0.9, 0.5],
            [0, 1.6],
            [-0.9, 0.5],
          ],
          0.06,
        ),
        0.03,
        0.01,
        1,
      ).rotateX(Math.PI / 2),
      '#ffffff',
      mtx([0, 0.5, 2.2], [-Math.atan2(H2, L), 0, 0]),
    );
    for (let i = 0; i < 4; i++)
      b.add(
        box(w - 0.1, 0.05, 0.12, 0.02),
        '#a96c30',
        [0, H2 * (1 - (i + 0.6) / 4.3) + 0.02, L + RP + (RD * (i + 0.6)) / 4.3],
        [a2, 0, 0],
      );
    for (const s2 of [1, -1])
      b.add(
        box(0.14, 0.16, Math.hypot(RD, H2) - 0.02, 0.04),
        '#ffc21f',
        [s2 * (w / 2 - 0.05), H2 / 2 + 0.06, L + RP + RD / 2],
        [a2, 0, 0],
      ).add(box(0.14, 0.16, RP + 0.1, 0.04), '#ffc21f', [s2 * (w / 2 - 0.05), H2 + 0.06, L + RP / 2]);
    b.add(
      ext(
        poly(
          [
            [-0.9, 0],
            [0, 1.1],
            [0.9, 0],
            [0.9, 0.5],
            [0, 1.6],
            [-0.9, 0.5],
          ],
          0.06,
        ),
        0.03,
        0.01,
        1,
      ).rotateX(Math.PI / 2),
      '#ffffff',
      mtx([0, H2 * 0.33 + 0.065, L + RP + RD * 0.67], [a2, Math.PI, 0, 'YXZ']),
      0,
      0.8,
    )
      .add(box(w - 0.06, 0.07, 0.3, 0.03, 2), '#ffc21f', [0, H2 + 0.015, L])
      .add(box(w - 0.06, 0.07, 0.3, 0.03, 2), '#ffc21f', [0, H2 + 0.015, L + RP]);
    for (let i = 0; i < 6; i++)
      b.add(box(0.36, 0.02, RP - 0.5, 0.008, 1), i % 2 ? '#ffffff' : '#ff6b4a', [(i - 2.5) * 0.52, H2 + 0.012, L + RP / 2]);
    const m = (W.rampMesh = b.mesh());
    for (const [x, z, h] of [
      [84, -32.1, Math.PI / 2],
      [30, 32.1, -Math.PI / 2],
      [-50.1, -16, 0],
    ]) {
      const q = m.clone();
      q.position.set(x, 0.045, z);
      q.rotation.y = h;
      town.add(q);
      W.ramps.push({ x, z, h, L, P: RP, D: RD, H: H2, w });
    }
    for (const [x, z, h, k, kh] of [
      [186.5, -12, -Math.PI / 2, 1, 1],
      [151.5, 12, Math.PI / 2, 1, 1],
      [189, 0, -Math.PI / 2, 1.5, 1.7],
      [30, 226.1, -Math.PI / 2, 1, 1],
    ]) {
      const q = m.clone();
      q.position.set(x, 0.045, z);
      q.rotation.y = h;
      q.scale.set(k, kh, k);
      town.add(q);
      W.ramps.push({ x, z, h, L: L * k, P: RP * k, D: RD * k, H: H2 * kh, w: w * k });
    }
  }
  for (const [x, z, r] of [
    [-20, 28.4, 1.5],
    [2, -9, 1.3],
    [46, -4, 1.4],
    [110, 28, 1.6],
    [126, -8, 1.3],
    [-14, -28.5, 1.4],
    [72, 28.6, 1.2],
  ]) {
    const sh = new THREE.Shape();
    for (let i = 0; i <= 26; i++) {
      const a = (i / 26) * 6.2832,
        q = r * (1 + 0.16 * Math.sin(a * 3 + x) + 0.09 * Math.sin(a * 5));
      i ? sh.lineTo(Math.cos(a) * q * 1.25, Math.sin(a) * q * 0.85) : sh.moveTo(Math.cos(a) * q * 1.25, Math.sin(a) * q * 0.85);
    }
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), W.water.puddleMat);
    m.position.set(x, 0.062, z);
    town.add(m);
    W.puddles.push({ x, z, r: r * 1.1, m });
  }

  // ---- funfair in the new block
  {
    const X = 91,
      Z = -5,
      H = 12.4,
      Rw = 9.2;
    flat(
      new THREE.CircleGeometry(1, 56)
        .rotateX(-Math.PI / 2)
        .scale(29, 1, 21)
        .translate(94, 0, 0),
      PAV,
      0.024,
    );
    const C = ['#ff5f6d', '#ffc21f', '#4cd07d', '#37a7f0', '#a77be0', '#ff8ac0'];
    // round flower beds with a young tree
    {
      const beds = [
          [79, -9, 2.0],
          [103.5, -11.5, 2.2],
          [113.5, -4, 1.9],
          [98.5, 13.5, 2.0],
        ],
        b = new Build(),
        F = ['#ff5f9e', '#ffc21f', '#ffffff', '#a77be0', '#ff7a5c', '#6a97ff'];
      for (const [x, z, r] of beds) {
        b.add(
          lathe(
            [
              [r * 0.86, 0.03],
              [r, 0.03],
              [r + 0.06, 0.1],
              [r + 0.06, 0.44],
              [r - 0.02, 0.52],
              [r * 0.88, 0.52],
              [r * 0.86, 0.4],
            ],
            56,
          ),
          '#fbe6c4',
          [x, 0, z],
        )
          .add(new THREE.CircleGeometry(r * 0.88, 44).rotateX(-Math.PI / 2), '#6b4a2f', [x, 0.4, z], 0, 1, 'matte')
          .add(
            loft(
              [
                [0, 0.3, 0, 0.14, 0.14],
                [0.04, 1.0, 0, 0.1, 0.1],
                [0.02, 1.9, 0.03, 0.08, 0.08],
              ],
              14,
              6,
            ),
            '#8a5a34',
            [x, 0, z],
            0,
            1,
            'matte',
          );
        b.foliage(
          [
            [x, 2.35, z, 0.82],
            [x + 0.45, 2.05, z + 0.2, 0.52],
            [x - 0.42, 2.12, z - 0.15, 0.55],
          ],
          460,
          ['#2f8a3f', '#4fb24a', '#a8e055'],
          0.22,
          0,
        );
        for (let i = 0; i < 46; i++) {
          const a = i * 2.4,
            q = r * 0.8 * Math.sqrt((i + 5) / 51),
            X = x + Math.cos(a) * q,
            Z = z + Math.sin(a) * q,
            h = 0.66 + (i % 4) * 0.05;
          b.blade([X, 0.4, Z], [Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3], 0.34, 0.06, '#4aa53a')
            .blade([X, 0.4, Z], [-Math.sin(a) * 0.5, 1, Math.cos(a) * 0.5], 0.26, 0.06, '#3f9334')
            .flower([X, h, Z], [Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3], 0.15, F[(i + Math.round(x)) % 6], '#ffd23d', 6, 0.3);
        }
        W.circles.push({ x, z, r: r + 0.08 });
      }
      town.add(b.mesh());
    }
    // market stalls
    const stall = (c, goods) => {
      const b = new Build();
      b.add(box(3.4, 0.9, 1.4, 0.08), '#d9a05b', [0, 0.45, 0]).add(box(3.6, 0.12, 1.7, 0.05), '#f3c98a', [0, 0.94, 0]);
      for (const x of [1.65, -1.65]) for (const z of [0.75, -0.75]) b.add(cyl(0.05, 0.05, 2.7, 8), '#ffffff', [x, 1.35, z]);
      for (let i = 0; i < 9; i++) {
        b.add(box(0.42, 0.06, 2.4, 0.02), i % 2 ? '#ffffff' : c, [-1.68 + i * 0.42, 2.85, 0.1], [0.2, 0, 0]).add(
          ball(0.21, 2),
          i % 2 ? '#ffffff' : c,
          [-1.68 + i * 0.42, 2.6, 1.29],
          0,
          [1, 1, 0.15],
        );
      }
      goods(b);
      return b.mesh();
    };
    [
      [
        '#ff5f6d',
        (b) => {
          for (let k = 0; k < 3; k++) {
            b.add(box(0.98, 0.2, 1.1, 0.03), '#b97c3a', [-1.1 + k * 1.1, 1.08, 0.12], [0.2, 0, 0]);
            for (let i = 0; i < 18; i++)
              b.add(
                ball(0.115, 2),
                [
                  ['#e5342b', '#ff7a5c'],
                  ['#f59a0a', '#ffc45c'],
                  ['#67b936', '#b4e35a'],
                ][k],
                [-1.45 + k * 1.1 + (i % 4) * 0.23, 1.27 - Math.floor(i / 4) * 0.035, -0.25 + Math.floor(i / 4) * 0.21],
              );
          }
        },
      ],
      [
        '#37a7f0',
        (b) => {
          for (let i = 0; i < 7; i++) {
            b.add(
              lathe(
                [
                  [0, 0],
                  [0.13, 0],
                  [0.17, 0.26],
                  [0.15, 0.27],
                  [0, 0.24],
                ],
                14,
              ),
              '#d9743c',
              [-1.35 + i * 0.45, 1.0, 0.25],
            );
            for (let k = 0; k < 6; k++)
              b.flower(
                [-1.35 + i * 0.45 + Math.cos(k) * 0.11, 1.42 + (k % 2) * 0.09, 0.25 + Math.sin(k) * 0.11],
                [Math.cos(k), 1.2, Math.sin(k) + 0.5],
                0.1,
                ['#ff5f9e', '#ffc21f', '#ffffff', '#a77be0', '#ff6b4a', '#6a97ff', '#ff9cc8'][i],
              ).blade([-1.35 + i * 0.45, 1.22, 0.25], [Math.cos(k), 1, Math.sin(k)], 0.26, 0.045, '#4aa53a');
          }
        },
      ],
      [
        '#ffc21f',
        (b) => {
          for (let i = 0; i < 8; i++)
            b.add(new THREE.ConeGeometry(0.09, 0.26, 18).rotateX(Math.PI), '#e0a458', [-1.4 + i * 0.4, 1.17, 0.3])
              .add(ball(0.105, 2), ['#ffb3cf', '#fff3d6', '#9be0c8', '#8a5a3a'][i % 4], [-1.4 + i * 0.4, 1.35, 0.3])
              .add(ball(0.03, 1), '#e5342b', [-1.4 + i * 0.4, 1.46, 0.3]);
          b.add(box(1.4, 0.5, 0.4, 0.06), '#ffffff', [0, 1.25, -0.35]);
        },
      ],
    ].forEach(([c, f2], i) => {
      const m2 = stall(c, f2);
      m2.position.set(75.5 + i * 4.9, 0, 13.5 + (i === 1 ? 1 : 0));
      town.add(m2);
      W.boxes.push({ x: 75.5 + i * 4.9, z: 13.5, hx: 1.9, hz: 1.7 });
    });
    const bl2 = new Build();
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9,
        x = Math.cos(a) * 0.4,
        z = Math.sin(a) * 0.4,
        y = 3.2 + (i % 3) * 0.5;
      bl2
        .add(ball(0.34, 3), C[i % 6], [x, y, z], 0, [1, 1.18, 1])
        .add(new THREE.ConeGeometry(0.05, 0.08, 6), C[i % 6], [x, y - 0.42, z])
        .add(
          tube(
            [
              [x, y - 0.44, z],
              [x * 0.4, 2.2, z * 0.4],
              [0, 1.2, 0],
            ],
            0.008,
            4,
            6,
          ),
          '#ffffff',
        );
    }
    const bm = bl2.add(cyl(0.05, 0.08, 1.3, 8), '#d9743c', [0, 0.65, 0]).mesh();
    bm.position.set(82.5, 0, 6);
    town.add(bm);
    W.update.push((t) => {
      bm.rotation.set(Math.sin(t * 0.9) * 0.04, 0, Math.cos(t * 0.7) * 0.05);
    });
  }
  stuntPark(X);
  isleTown(X);
  buildBridge(X);
  // ---- beach and lighthouse
  {
    const g = new THREE.PlaneGeometry(66, 26, 66, 26).rotateX(-Math.PI / 2).translate(92, 0, 49),
      P = g.attributes.position,
      C = new Float32Array(P.count * 3),
      c = new THREE.Color(),
      a = new THREE.Color('#fbe3a8'),
      d = new THREE.Color('#d9b87c');
    const sm = (e0, e1, x) => {
      const t = clamp((x - e0) / (e1 - e0), 0, 1);
      return t * t * (3 - 2 * t);
    };
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i),
        z = P.getZ(i),
        k = sm(37, 60, z),
        y = (z < 39.3 ? -0.12 : 0.034) - k * 2.6 + (z > 38 ? Math.sin(x * 0.7 + z) * 0.03 * (1 - k) : 0);
      P.setY(i, y - (z > 39 ? sm(118, 124, x) * 3 + sm(66, 60, x) * 3 : 0));
      c.copy(a).lerp(d, sm(-0.55, -0.95, y));
      C.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.computeVertexNormals();
    town.add(ground(g, '#fff', 0, 'sand', 5));
    const um = (c1) => {
      const b = new Build().add(cyl(0.05, 0.05, 2.6, 8), '#ffffff', [0, 1.3, 0]);
      for (let i = 0; i < 12; i++) {
        const a0 = (i / 12) * 6.2832,
          a1 = ((i + 1) / 12) * 6.2832,
          q = new THREE.BufferGeometry(),
          v = (a2, r, y) => [Math.sin(a2) * r, y, Math.cos(a2) * r];
        q.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(
            [
              ...v(a0, 1.7, 2.1),
              ...v(a1, 1.7, 2.1),
              ...v(a1, 0.95, 2.5),
              ...v(a0, 1.7, 2.1),
              ...v(a1, 0.95, 2.5),
              ...v(a0, 0.95, 2.5),
              ...v(a0, 0.95, 2.5),
              ...v(a1, 0.95, 2.5),
              0,
              2.72,
              0,
            ],
            3,
          ),
        );
        q.computeVertexNormals();
        b.raw(
          (() => {
            const n = q.attributes.position.count,
              c2 = new THREE.Color(i % 2 ? '#ffffff' : c1),
              k = new Float32Array(n * 3);
            for (let j = 0; j < n; j++) k.set([c2.r, c2.g, c2.b], j * 3);
            q.setAttribute('color', new THREE.BufferAttribute(k, 3));
            return q;
          })(),
        );
      }
      return b
        .add(ball(0.07, 1), '#ffc21f', [0, 2.76, 0])
        .add(box(1.0, 0.03, 2.1, 0.01), c1, [1.5, 0.03, 0.3])
        .add(box(0.96, 0.032, 0.3, 0.01), '#ffffff', [1.5, 0.032, -0.1])
        .add(box(0.96, 0.032, 0.3, 0.01), '#ffffff', [1.5, 0.032, 0.8])
        .mesh();
    };
    [
      [72, 42, '#ff5f6d'],
      [80, 43.5, '#37a7f0'],
      [89, 41.8, '#ffc21f'],
      [98, 43.4, '#4cd07d'],
      [107, 42.2, '#ff8ac0'],
    ].forEach(([x, z, c1]) => {
      const m = um(c1);
      m.position.set(x, -0.12 - (z - 41) * 0.06, z);
      m.rotation.set(0.05, x, 0.06);
      town.add(m);
    });
    const sc = new Build(),
      S1 = '#eccb8a';
    for (const [x, z, h] of [
      [0, 0, 0.9],
      [0.6, 0.3, 0.55],
      [-0.6, 0.25, 0.55],
      [0.45, -0.45, 0.5],
      [-0.45, -0.45, 0.5],
    ]) {
      sc.add(cyl(0.27, 0.22, h, 14), S1, [x, h / 2, z], 0, 1, 'matte').add(
        new THREE.ConeGeometry(0.25, 0.3, 24),
        '#e0ba74',
        [x, h + 0.15, z],
        0,
        1,
        'matte',
      );
    }
    sc.add(box(1.4, 0.35, 1.1, 0.08), S1, [0, 0.17, 0], 0, 1, 'matte')
      .add(
        ext(
          poly([
            [0, 0],
            [0.24, 0.07],
            [0, 0.14],
          ]),
          0.01,
          0.002,
          1,
        ),
        '#ff5f6d',
        [0, 1.25, 0],
      )
      .add(
        lathe(
          [
            [0, 0],
            [0.1, 0],
            [0.14, 0.22],
            [0.12, 0.22],
            [0, 0.03],
          ],
          14,
        ),
        '#37a7f0',
        [1.2, 0, 0.4],
      );
    const sm2 = sc.mesh();
    sm2.position.set(93.5, -0.2, 44);
    town.add(sm2);
    const li = new Build(),
      rk = ['#8d8478', '#c9bca6'];
    for (let i = 0; i < 16; i++) {
      const g2 = ball(1, 2),
        p2 = g2.attributes.position;
      for (let k = 0; k < p2.count; k++) {
        const q = 1 + 0.22 * Math.sin(p2.getX(k) * 5 + i) * Math.cos(p2.getZ(k) * 4 + i * 2);
        p2.setXYZ(k, p2.getX(k) * q, p2.getY(k) * q, p2.getZ(k) * q);
      }
      g2.computeVertexNormals();
      const a3 = i * 2.4,
        r = Math.sqrt(i) * 1.7;
      li.add(g2, rk, [Math.cos(a3) * r, -0.6, Math.sin(a3) * r], [i, i * 2, 0], rr(1.6, 2.7), 'matte');
    }
    for (let i = 0; i < 6; i++)
      li.add(cyl(2.1 - i * 0.2, 1.9 - i * 0.2, 2.1, 32), i % 2 ? '#ffffff' : '#f0453a', [0, 2.1 + i * 2.1, 0]);
    li.add(cyl(1.5, 1.5, 0.25, 32, 0.05), '#2f3a4c', [0, 13.8, 0])
      .add(cyl(0.75, 0.75, 1.5, 20), '#fff2b0', [0, 14.7, 0], 0, 1, 'window')
      .add(
        lathe(
          [
            [0, 1.3],
            [0.2, 1.1],
            [1.0, 0.1],
            [1.05, 0],
            [0, 0],
          ],
          28,
        ),
        '#f0453a',
        [0, 15.4, 0],
      )
      .add(ball(0.14, 2), '#ffc21f', [0, 16.8, 0]);
    for (let i = 0; i < 14; i++) {
      const a4 = (i / 14) * 6.2832;
      li.add(cyl(0.03, 0.03, 0.7, 6), '#ffffff', [Math.cos(a4) * 1.4, 14.25, Math.sin(a4) * 1.4]);
    }
    li.add(torus(1.4, 0.04, 6.2832, 32, 6), '#ffffff', [0, 14.6, 0], [Math.PI / 2, 0, 0]).add(
      box(0.9, 1.7, 0.2, 0.06),
      '#2f3a4c',
      [0, 1.9, -2.0],
    );
    const lm = li.mesh();
    lm.position.set(139, 0, 49);
    town.add(lm);
  }

  const townUp = W.update.splice(0).filter((f) => f !== water.update),
    nB = W.boxes.length,
    nC = W.circles.length;
  W.update.push(water.update);
  // ---- recycling yard
  {
    const b = new Build(),
      X = DUMP.x,
      Zb = -58;
    b.add(box(20, 6.4, 6, 0.2, 3), ['#36b0a0', '#5fd0bd'], [0, 3.2, 0]).add(box(20.6, 0.5, 6.6, 0.15), '#ffc21f', [0, 6.5, 0]);
    for (const x of [-8, 8]) win(b, x, 3.4, 3, 1.6, 1.7, '#ff5f9e', false, '#ffffff');
    b.add(
      ext(
        (() => {
          const s = new THREE.Shape();
          s.moveTo(-3.6, 0);
          s.lineTo(3.6, 0);
          s.lineTo(3.6, 3);
          s.absarc(0, 3, 3.6, 0, Math.PI);
          s.closePath();
          return s;
        })(),
        0.3,
        0.08,
        2,
        16,
      ),
      '#ffc21f',
      [0, -0.7, 3.05],
    ).add(
      ext(
        (() => {
          const s = new THREE.Shape();
          s.moveTo(-3, 0);
          s.lineTo(3, 0);
          s.lineTo(3, 2.9);
          s.absarc(0, 2.9, 3, 0, Math.PI);
          s.closePath();
          return s;
        })(),
        0.2,
        0.03,
        1,
        16,
      ),
      '#173d3a',
      [0, -0.5, 3.18],
    ); // smiling hatch
    for (const s of [1, -1])
      b.add(ball(0.85, 3), '#ffffff', [s * 1.25, 6.9, 2.9], 0, [1, 1, 0.6])
        .add(ball(0.42, 2), '#22252c', [s * 1.18, 6.8, 3.32], 0, [1, 1, 0.5])
        .add(ball(0.13, 1), '#ffffff', [s * 1.18 + 0.15, 6.98, 3.52]);
    for (let i = 0; i < 7; i++) b.add(box(0.62, 0.5, 0.1, 0.08), '#ffffff', [-2.1 + i * 0.7, 4.85 - Math.abs(i - 3) * 0.28, 3.3]);
    for (const x of [-6.5, 6.5])
      b.add(cyl(0.6, 0.5, 3, 18, 0.06), '#ff8d5c', [x, 8, -1]).add(torus(0.52, 0.08), '#ffffff', [x, 9.2, -1], [1.57, 0, 0]);
    const m = b.mesh();
    m.position.set(X, 0, Zb);
    scene.add(m);
    W.boxes.push({ x: X, z: Zb, hx: 10.3, hz: 3.4 });
    // conveyor: hopper pit -> belt to the right -> recycling machine with a face
    const c = new Build(),
      DK = '#3b3f4b',
      Y = '#ffc21f';
    c.add(box(11.4, 0.34, 2.1, 0.1), Y, [2.4, 0.3, 0]).add(box(11.0, 0.1, 1.7, 0.04), DK, [2.4, 0.49, 0]);
    for (const z of [0.98, -0.98]) c.add(box(11.4, 0.34, 0.12, 0.05), '#ffd95c', [2.4, 0.62, z]);
    for (const x of [-3.1, -0.4, 2.3, 5, 7.7]) c.add(box(0.3, 0.3, 1.7, 0.05), DK, [x, 0.12, 0]);
    for (const x of [-3.25, 8.05]) c.add(cyl(0.2, 0.2, 1.72, 20, 0.03), '#c3c9d2', [x, 0.4, 0], [Math.PI / 2, 0, 0], 1, 'metal');
    const cm = c.mesh();
    cm.position.set(X, 0, -53.6);
    scene.add(cm);
    const sl = new Build().add(box(0.09, 0.035, 1.6, 0.012, 1), '#6b7282'),
      SN = 18,
      slats = new THREE.InstancedMesh(sl.geos().paint, MAT.paint, SN),
      M4 = new THREE.Matrix4();
    slats.receiveShadow = true;
    slats.position.set(X, 0, -53.6);
    slats.frustumCulled = false;
    scene.add(slats);
    W.belt = 0;
    W.update.push((t, cam, dt) => {
      W.bp = ((W.bp || 0) + (W.belt || 0) * (dt || 0.016)) % 0.6;
      for (let i = 0; i < SN; i++) slats.setMatrixAt(i, M4.makeTranslation(-2.9 + i * 0.6 + W.bp, 0.555, 0));
      slats.instanceMatrix.needsUpdate = true;
    });
    const g = (W.machine = new THREE.Group()),
      q = new Build(),
      T2 = '#7b61e8';
    q.add(box(3.2, 3.3, 2.9, 0.35, 5), ['#6a4fdc', '#9a83f5'], [0, 1.85, 0])
      .add(box(3.4, 0.34, 3.1, 0.12), Y, [0, 0.22, 0])
      .add(box(3.3, 0.22, 3.0, 0.1), Y, [0, 3.1, 0])
      .add(
        ext(
          (() => {
            const h = new THREE.Shape();
            h.moveTo(-0.95, 0);
            h.lineTo(0.95, 0);
            h.lineTo(0.95, 0.7);
            h.quadraticCurveTo(0, 1.55, -0.95, 0.7);
            h.closePath();
            return h;
          })(),
          0.12,
          0.04,
          3,
          12,
        ).rotateY(-Math.PI / 2),
        '#241a4d',
        [-1.62, 0.55, 0],
      );
    for (const s of [1, -1])
      q.add(ball(0.44, 3), '#ffffff', [s * 0.62, 3.62, 1.05], 0, [1, 1.08, 0.8])
        .add(ball(0.2, 3), '#22252c', [s * 0.58, 3.6, 1.38], 0, [1, 1, 0.5])
        .add(ball(0.065, 2), '#ffffff', [s * 0.58 + 0.08, 3.68, 1.48]);
    q.add(
      tube(
        [
          [-0.62, 2.52, 1.47],
          [-0.3, 2.3, 1.5],
          [0.3, 2.3, 1.5],
          [0.62, 2.52, 1.47],
        ],
        0.07,
        10,
        18,
      ),
      '#241a4d',
    ).both(ball(0.2, 2), '#ff8fc0', [1.02, 2.5, 1.4], 0, [1, 0.7, 0.25]);
    q.add(
      ext(
        poly(
          [
            [-0.75, 0],
            [0.75, 0],
            [0.6, 0.55],
            [-0.6, 0.55],
          ],
          0.1,
        ),
        0.5,
        0.06,
        3,
      ),
      Y,
      [0, 0.72, 1.5],
    ).add(box(1.0, 0.3, 0.1, 0.05), '#241a4d', [0, 0.98, 1.76]);
    ['#37a7f0', '#ffc21f', '#4cc04a'].forEach((k, i) =>
      q.add(
        lathe(
          [
            [0, 0],
            [0.3, 0],
            [0.3, 0.5],
            [0.4, 0.62],
            [0.4, 0.9],
            [0.32, 0.9],
            [0.32, 0.7],
            [0, 0.6],
          ],
          22,
        ),
        k,
        [-1 + i, 3.2, -0.85],
      ),
    );
    q.add(
      tube(
        [
          [1.55, 1.2, -0.6],
          [2.1, 1.3, -0.6],
          [2.2, 2.6, -0.6],
          [1.7, 3.0, -0.6],
          [1.5, 2.7, -0.6],
        ],
        0.16,
        12,
        24,
      ),
      '#d5dae1',
      0,
      0,
      1,
      'metal',
    );
    const gear = new Build(),
      gs = new THREE.Shape();
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * 6.2832,
        r = i % 4 < 2 ? 0.42 : 0.33;
      i ? gs.lineTo(Math.cos(a) * r, Math.sin(a) * r) : gs.moveTo(r, 0);
    }
    gear.add(ext(gs, 0.12, 0.03, 2), '#ffd95c').add(cyl(0.12, 0.12, 0.2, 16), '#ff6b1a', 0, [1.571, 0, 0]);
    W.gears = [
      [-1.02, 1.62, 0.9],
      [1.02, 1.62, 0.9],
      [1.18, 2.08, 0.6],
    ].map(([x, y, k]) => {
      const o = gear.mesh();
      o.position.set(x, y, 1.52);
      o.scale.setScalar(k);
      g.add(o);
      return o;
    });
    W.update.push((t, cam, dt) =>
      W.gears.forEach((o, i) => (o.rotation.z += (i % 2 ? -1 : 1) * (W.belt || 0.15) * (dt || 0.016) * 2.4)),
    );
    g.add(q.mesh());
    g.position.set(X + 9.9, 0, -53.6);
    scene.add(g);
    W.boxes.push({ x: X + 9.9, z: -53.6, hx: 1.8, hz: 1.6 }, { x: X + 2.4, z: -53.6, hx: 5.7, hz: 1.05, low: 0.27 });
  }
  {
    const t = (W.table = new Build()
      .add(cyl(4.4, 4.4, 0.08, 48, 0.02), '#7e8698', [0, 0.05, 0])
      .add(torus(4.4, 0.1, 6.3, 48, 6), '#ffc21f', [0, 0.07, 0], [Math.PI / 2, 0, 0])
      .add(box(0.5, 0.02, 5, 0.005), '#ffc21f', [0, 0.1, 0])
      .add(
        ext(
          poly(
            [
              [-1.1, 0],
              [1.1, 0],
              [0, 1.5],
            ],
            0.1,
          ),
          0.02,
          0.005,
        ).rotateX(Math.PI / 2),
        '#ffc21f',
        [0, 0.1, 2.2],
      )
      .mesh(false));
    t.position.set(DUMP.x, 0, -42.5);
    t.rotation.y = Math.PI;
    scene.add(t);
  }
  // ---- wash
  {
    const m = shape('wash', 'a'),
      drop = (W.drop = shape('wash', 'drop'));
    m.add(drop);
    m.position.set(WASH.x, 0.048, WASH.z);
    m.rotation.y = Math.PI / 2;
    scene.add(m);
    for (const x of [-3.6, 3.6]) for (const z of [-4.6, 4.6]) W.circles.push({ x: WASH.x + x, z: WASH.z + z, r: 0.5 });
    W.circles.push({ x: WASH.x - 7.5, z: WASH.z, r: 1.5 });
    // soft roller brushes: hundreds of bristles round a core
    W.brush = [
      ['#ff6fae', '#ffd1e6', '#ffffff'],
      ['#2f9df0', '#bfe6ff', '#ffffff'],
    ].map((cs, i) => {
      const q = new Build(),
        K = (q.K2 = []),
        g = new THREE.Group();
      q.add(cyl(0.16, 0.16, 3.3, 16), '#fff1d6', [0, 1.9, 0])
        .add(cyl(0.32, 0.32, 0.16, 20, 0.04), TEAL, [0, 0.18, 0])
        .add(cyl(0.32, 0.32, 0.16, 20, 0.04), TEAL, [0, 3.6, 0]);
      for (let r = 0; r < 30; r++)
        for (let k = 0; k < 20; k++) {
          const a = (k / 20) * 6.2832 + r * 0.16,
            y = 0.34 + r * 0.108,
            c = cs[Math.floor((r + k * 0.5) / 5) % 3];
          q.blade([Math.cos(a) * 0.14, y, Math.sin(a) * 0.14], [Math.cos(a), -0.1, Math.sin(a)], 0.54, 0.085, c);
        }
      const o = q.mesh();
      g.add(o);
      g.userData.o = o;
      g.userData.home = [WASH.x - 2.5, WASH.z + (i ? 4.1 : -4.1)];
      g.position.set(g.userData.home[0], 0.06, g.userData.home[1]);
      scene.add(g);
      return g;
    });
    const st = new Build()
      .add(box(1.5, 0.12, 0.5, 0.04), '#e79a3e', [0, 1.02, 0])
      .both(box(0.1, 1.0, 0.42, 0.03), TEAL, [0.62, 0.5, 0])
      .add(box(1.4, 0.08, 0.4, 0.03), '#e79a3e', [0, 0.42, 0]);
    [
      ['#ff6fae', -0.5],
      ['#37a7f0', -0.18],
      ['#ffc21f', 0.14],
    ].forEach(([k, x]) =>
      st
        .add(
          lathe(
            [
              [0, 0],
              [0.11, 0],
              [0.12, 0.04],
              [0.12, 0.3],
              [0.05, 0.38],
              [0.05, 0.44],
              [0, 0.44],
            ],
            18,
          ),
          k,
          [x, 1.08, 0],
        )
        .add(box(0.1, 0.12, 0.1, 0.03), '#ffffff', [x, 1.56, 0.02]),
    );
    st.add(box(0.34, 0.2, 0.24, 0.07, 4), '#ffd84a', [0.5, 1.18, 0])
      .add(
        lathe(
          [
            [0, 0],
            [0.2, 0],
            [0.26, 0.36],
            [0.24, 0.37],
            [0.18, 0.03],
            [0, 0.03],
          ],
          20,
        ),
        '#37a7f0',
        [-0.3, 0.46, 0],
      )
      .add(ball(0.09, 2), '#ffffff', [-0.3, 0.82, 0])
      .add(ball(0.07, 2), '#ffffff', [-0.2, 0.8, 0.05])
      .add(ball(0.08, 2), '#ffffff', [-0.38, 0.8, -0.04]);
    const sm = st.mesh();
    sm.position.set(WASH.x - 4.2, 0.05, WASH.z + 4.4);
    sm.rotation.y = 2.4;
    scene.add(sm);
    W.circles.push({ x: WASH.x - 4.2, z: WASH.z + 4.4, r: 0.7 });
  }

  // ---- sea, boats, far shore, sky
  const boat = (c1, c2) => {
    const b = new Build(),
      s = new THREE.Shape();
    s.moveTo(-2, 0.9);
    s.quadraticCurveTo(-1.9, 0.1, -1.2, 0);
    s.lineTo(1.1, 0);
    s.quadraticCurveTo(2.1, 0.2, 2.6, 1.05);
    s.closePath();
    const h = ext(s, 1.5, 0.3, 4),
      p = h.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      p.setZ(i, p.getZ(i) * clamp(1.15 - Math.pow(Math.max(0, x) / 2.7, 2) - Math.pow(Math.max(0, -x) / 4, 2), 0.05, 1));
    }
    h.computeVertexNormals();
    b.add(h, ['#ffffff', c1])
      .add(box(1.2, 0.4, 0.7, 0.12), '#e79a3e', [-0.4, 1.05, 0])
      .add(cyl(0.06, 0.05, 5, 8), '#b9742f', [0.3, 3.4, 0])
      .add(cyl(0.045, 0.045, 2.5, 8), '#b9742f', [-0.9, 1.55, 0], [0, 0, 1.5]);
    const a = new THREE.Shape();
    a.moveTo(0, 0);
    a.quadraticCurveTo(-1.6, 0.9, -2.1, 0);
    a.lineTo(0, 3.9);
    a.closePath();
    const f = new THREE.Shape();
    f.moveTo(0, 0);
    f.lineTo(1.9, -0.3);
    f.quadraticCurveTo(0.9, 1.2, 0, 3.5);
    f.closePath();
    return b
      .add(ext(a, 0.06, 0.02, 1), '#fff8e6', [0.15, 1.75, 0])
      .add(ext(f, 0.06, 0.02, 1), c2, [0.5, 1.7, 0])
      .add(
        ext(
          poly([
            [0, 0],
            [0.7, 0.18],
            [0, 0.4],
          ]),
          0.03,
          0.005,
          1,
        ),
        '#ffb300',
        [0.3, 5.6, 0],
      )
      .mesh(false);
  };
  [
    ['#ff6b57', '#fff3dc', -40, 62, 1.2],
    ['#2f8fe0', '#ffd257', 44, 84, 1.5],
    ['#ffc21f', '#7fd6e6', 74, 66, 1.1],
    ['#1b9c8c', '#ffb0c8', -72, 88, 1.6],
  ].forEach((c, i) => {
    const m = boat(c[0], c[1]);
    m.scale.setScalar(c[4]);
    ((W.boats ||= []).push(m), scene.add(m));
    W.update.push((t) => {
      const a = t * 0.035 + i;
      const x = c[2] + Math.sin(a) * 26,
        H3 = W.water.height,
        y = H3(x, c[3], t);
      m.position.set(x, y - 0.28 * c[4], c[3]);
      m.rotation.set(
        (H3(x, c[3] + 1.5, t) - H3(x, c[3] - 1.5, t)) * 0.5,
        Math.cos(a) > 0 ? 0 : Math.PI,
        (H3(x + 2, c[3], t) - H3(x - 2, c[3], t)) * 0.32 * (Math.cos(a) > 0 ? 1 : -1),
      );
    });
  });
  W.hills = makeHills(scene);
  {
    const s = (W.skyM = new THREE.Mesh(
      new THREE.SphereGeometry(480, 32, 20),
      new THREE.ShaderMaterial({
        uniforms: { nite: W.water.nite, cosmo: W.water.cosmo, t: W.water.time },
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 p;uniform float nite;uniform float cosmo;uniform float t;float h2(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.54);}void main(){float h=normalize(p).y;vec3 c=mix(vec3(.62,.88,.98),vec3(.10,.46,.92),pow(clamp(h*1.5,0.,1.),.65));vec3 s=normalize(vec3(.5,.62,.42));float d=max(dot(normalize(p),s),0.);c+=vec3(1.,.85,.5)*(pow(d,220.)*1.2+pow(d,14.)*.16);if(nite>.01){vec3 g=mix(vec3(.62,.36,.52),vec3(.045,.075,.24),pow(clamp(h*2.1,0.,1.),.55));vec3 v=normalize(p);vec2 q=floor(v.xz/(abs(v.y)+.25)*150.);float st=step(.985,h2(q))*smoothstep(.08,.35,h);g+=st*(.35+.6*h2(q+3.));float mo=dot(v,normalize(vec3(-.35,.36,.75)));g+=vec3(1.,.97,.86)*(smoothstep(.9985,.9989,mo)*1.1+pow(max(mo,0.),180.)*.28);float dk=4.*nite*(1.-nite);c=mix(c,g,nite);c=mix(c,mix(vec3(1.,.56,.34),vec3(.93,.52,.62),smoothstep(.02,.34,h)),dk*.72*(1.-smoothstep(.0,.55,h)));}
    if(cosmo>.5){vec3 v=normalize(p);float y=v.y;vec3 g=mix(vec3(1.,.56,.62),mix(vec3(.45,.22,.62),vec3(.055,.045,.20),smoothstep(.18,.75,y)),smoothstep(-.02,.24,y));vec2 q0=v.xz/(abs(y)+.35);
     float nb=0.,a=.5;vec2 nq=q0*2.2+vec2(3.,1.);for(int i=0;i<5;i++){vec2 ii=floor(nq),f=fract(nq);f=f*f*(3.-2.*f);nb+=a*mix(mix(h2(ii),h2(ii+vec2(1,0)),f.x),mix(h2(ii+vec2(0,1)),h2(ii+vec2(1,1)),f.x),f.y);a*=.5;nq=nq*2.03+7.;}
     g+=mix(vec3(.05,.42,.55),vec3(.75,.16,.55),smoothstep(.35,.7,fract(nb*1.7)))*smoothstep(.48,.80,nb)*smoothstep(.06,.4,y)*.75;
     for(int k=0;k<2;k++){vec2 q=q0*(k==0?95.:46.),i=floor(q),f=fract(q)-.5;float r=h2(i+float(k)*9.);vec2 o=vec2(h2(i+1.),h2(i+2.))*.6-.3;float d=length(f-o);float s=step(k==0?.90:.93,r)*smoothstep(k==0?.16:.12,.0,d);g+=s*mix(vec3(1.,.86,.7),vec3(.7,.92,1.),h2(i+5.))*(.65+.35*sin(t*(1.+r*3.)+r*40.))*smoothstep(.05,.30,y)*(k==0?.8:1.4);}
     {vec3 C=normalize(vec3(-.52,.40,.76)),X=normalize(cross(vec3(0,1,0),C)),Y=cross(C,X);vec2 u=vec2(dot(v,X),dot(v,Y))/max(dot(v,C),.01);if(dot(v,C)>0.){float R=.135,d=length(u);vec2 ru=mat2(.94,.34,-.34,.94)*u;float e=length(vec2(ru.x,ru.y*3.6));float ring=smoothstep(.185,.20,e)*(1.-smoothstep(.285,.30,e))*(.55+.45*sin(e*170.));float body=1.-smoothstep(R-.002,R+.002,d);vec3 n=vec3(u/R,sqrt(max(0.,1.-d*d/R/R)));float lt=clamp(dot(n,normalize(vec3(.6,.5,.6))),0.,1.);float bn=sin((ru.y/R)*9.+sin(ru.x*30.)*.4)*.5+.5;vec3 pc=mix(vec3(1.,.62,.36),vec3(1.,.86,.62),bn)*(.22+.95*lt);vec3 rc=vec3(1.,.80,.88);g=mix(g,rc,ring*step(0.,ru.y)*.85);g=mix(g,pc,body);g=mix(g,rc,ring*step(ru.y,0.)*.9);g+=vec3(1.,.6,.5)*exp(-max(d-R,0.)*16.)*.16;}}
     {vec3 C=normalize(vec3(.70,.52,.30)),X=normalize(cross(vec3(0,1,0),C)),Y=cross(C,X);vec2 u=vec2(dot(v,X),dot(v,Y))/max(dot(v,C),.01);if(dot(v,C)>0.){float R=.062,d=length(u);float body=1.-smoothstep(R-.0015,R+.0015,d);vec3 n=vec3(u/R,sqrt(max(0.,1.-d*d/R/R)));float cr=0.;for(int i=0;i<6;i++){vec2 cc=vec2(sin(float(i)*2.4),cos(float(i)*2.4))*R*(.2+.12*float(i));cr+=1.-smoothstep(R*.10,R*.17,length(u-cc));}g=mix(g,mix(vec3(.55,.92,.95),vec3(.32,.66,.78),clamp(cr,0.,1.))*(.35+.8*clamp(dot(n,normalize(vec3(-.4,.5,.7))),0.,1.)),body);}}
     {vec3 C=normalize(vec3(-.30,.46,-.84)),X=normalize(cross(vec3(0,1,0),C)),Y=cross(C,X);vec2 u=vec2(dot(v,X),dot(v,Y))/max(dot(v,C),.01);if(dot(v,C)>0.){float R=.09,d=length(u);float body=1.-smoothstep(R-.0015,R+.0015,d);vec3 n=vec3(u/R,sqrt(max(0.,1.-d*d/R/R)));float w=sin(u.x*70.+sin(u.y*60.)*2.)*.5+.5;g=mix(g,mix(vec3(.28,.46,.95),vec3(.45,.92,.66),smoothstep(.5,.6,w))*(.25+.9*clamp(dot(n,normalize(vec3(.5,.6,.6))),0.,1.)),body);}}
     c=g;}gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`,
      }),
    ));
    s.renderOrder = -10;
    scene.add(s);
    W.update.push((t, cam) => s.position.copy(cam.position));
  }
  {
    const mk = (k) => {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 256;
        const x = c.getContext('2d'),
          bl = [];
        for (let i = 0; i < 9 + k; i++) {
          const u = (i / (8 + k)) * 2 - 1;
          bl.push([256 + u * 175, 168 - (1 - u * u) * rr(30, 78), (1 - u * u * 0.62) * rr(46, 64)]);
        }
        for (let pass = 0; pass < 3; pass++)
          for (const [X, Y, r] of bl)
            for (let j = 0; j < 9; j++) {
              const a = rnd() * 6.283,
                q = rnd() * r * 0.7,
                px = X + Math.cos(a) * q,
                py = Math.min(196, Y + Math.sin(a) * q * 0.8 - pass * 9),
                rad = r * rr(0.4, 0.72),
                g = x.createRadialGradient(px, py, 0, px, py, rad),
                col = ['178,204,232', '226,238,250', '255,255,255'][pass];
              g.addColorStop(0, `rgba(${col},.62)`);
              g.addColorStop(0.7, `rgba(${col},.28)`);
              g.addColorStop(1, `rgba(${col},0)`);
              x.fillStyle = g;
              x.fillRect(px - rad, py - rad, rad * 2, rad * 2);
            }
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return new THREE.MeshBasicMaterial({
          map: t,
          transparent: true,
          depthWrite: false,
          fog: false,
          color: new THREE.Color(1.22, 1.22, 1.24),
        });
      },
      ms = (W.cloudM = [mk(0), mk(2), mk(4)]),
      g = new THREE.PlaneGeometry(2, 1);
    for (let k = 0; k < 13; k++) {
      const m = new THREE.Mesh(g, ms[k % 3]),
        a = (k / 13) * 6.283 + rr(-0.2, 0.2),
        R = 390,
        y = rr(75, 175),
        z = rr(48, 88);
      m.scale.set(z, z, 1);
      m.renderOrder = -5;
      m.userData.noAO = true;
      scene.add(m);
      W.update.push((t, cam) => {
        const q = a + t * 0.0022;
        m.position.set(cam.position.x + Math.cos(q) * R, y, cam.position.z + Math.sin(q) * R);
        m.lookAt(cam.position.x, y * 0.6, cam.position.z);
      });
    }
  }
  // gulls
  // they glide, flap a few times and glide again; touched, they cry out and swoop
  W.gulls = [];
  for (let i = 0; i < 9; i++) {
    const g = makeGull(),
      far = i > 5;
    scene.add(g);
    const q = {
      g,
      i,
      a: i * 1.37,
      cx: far ? -20 + (i - 6) * 34 : -14 + i * 13,
      cz: far ? 146 + i : 45,
      R: 12 + ((i * 5) % 9),
      y: 11 + ((i * 3) % 7) * 1.1,
      d: i % 2 ? -1 : 1,
      f: 0,
      p: i,
      cry: -9,
    };
    W.gulls.push(q);
    g.rotation.order = 'YXZ';
    W.update.push((t, cam, dt = 0) => {
      g.visible = W.sea !== false && Math.hypot(g.position.x - cam.position.x, g.position.z - cam.position.z) < 150;
      const b = Math.sin(t * 0.32 + i * 2) > -0.1 || t - q.cry < 2 ? 1 : 0;
      q.f = lerp(q.f, b, Math.min(1, dt * 1.6));
      q.p += dt * (5 + q.f * 4.5);
      q.a += dt * 0.3 * q.d;
      const u = t - q.cry,
        dive = u > 0 && u < 3 ? Math.sin((u / 3) * Math.PI) * 5.5 : 0,
        X = q.cx + Math.cos(q.a) * q.R,
        Z = q.cz + Math.sin(q.a) * q.R * 0.7;
      const vx = -Math.sin(q.a) * q.R * q.d,
        vz = Math.cos(q.a) * q.R * 0.7 * q.d;
      g.position.set(X, q.y + Math.sin(t * 0.4 + i) * 0.9 - dive, Z);
      g.rotation.set(dive ? Math.cos((u / 3) * Math.PI) * 0.5 : 0.03, Math.atan2(vx, vz), q.d * 0.3);
      g.userData.fly(q.p, 0.22 + q.f * 0.78);
    });
  }

  // ---- where work appears: position on the pavement along the loop / street
  const at = (P, i, s, o = 6.0) => {
    const q = P[((i % P.length) + P.length) % P.length];
    return { x: q.x - q.tz * o * s, z: q.z + q.tx * o * s, rot: Math.atan2(q.tx, q.tz) + (s > 0 ? 0 : Math.PI) };
  };
  W.at = at;
  W.bins = [
    [loop, 14, -1],
    [loop, 40, 1],
    [loop, 100, -1],
    [loop, 118, 1],
    [loop, 158, -1],
    [loop, 186, 1],
    [loop, 205, -1],
    [loop, 250, 1],
    [mid, 18, 1],
    [mid, 42, -1],
    [loop, 28, -1],
    [loop, 172, 1],
    [far, 44, -1],
    [far, 78, 1],
    [far, 118, -1],
    [far, 146, 1],
    [far, 176, -1],
    [far, 205, 1],
    [east, 34, -1],
    [east, 62, 1],
    [east, 108, -1],
    [east, 150, 1],
    [isle, 20, -1],
    [isle, 84, 1],
    [isle, 118, -1],
    [isle, 160, 1],
    [isle, 206, -1],
    [isle, 250, 1],
    [isle, 292, -1],
    [isle, 336, 1],
    [imid, 20, 1],
    [imid, 38, -1],
  ].map((a) => at(...a));
  W.litter = [
    [loop, 26, 1],
    [loop, 62, -1],
    [loop, 92, 1],
    [loop, 110, -1],
    [loop, 148, 1],
    [loop, 176, -1],
    [loop, 196, 1],
    [loop, 262, -1],
    [mid, 30, -1],
    [mid, 12, 1],
    [loop, 128, -1],
    [loop, 275, 1],
    [far, 60, 1],
    [far, 98, -1],
    [far, 132, 1],
    [far, 162, -1],
    [far, 192, 1],
    [east, 46, 1],
    [east, 92, 1],
    [east, 170, -1],
    [isle, 34, 1],
    [isle, 96, -1],
    [isle, 140, -1],
    [isle, 190, 1],
    [isle, 230, -1],
    [isle, 270, 1],
    [isle, 318, 1],
    [imid, 30, 1],
  ].map((a) => at(...a, 3.6));
  const shared = { boxes: W.boxes.slice(nB), circles: W.circles.slice(nC) };
  W.shared = { update: W.update, ...shared };
  W.PATHS = PATHS;
  // far away the loose leaves, grass and petals are dropped: the round crowns stay
  leafLod(town, W.near, W.update);
  W.home = {
    breaks: W.breaks,
    root: town,
    boxes: W.boxes,
    circles: W.circles,
    toys: W.toys,
    ramps: W.ramps,
    puddles: W.puddles,
    bins: W.bins,
    litter: W.litter,
    paths: W.paths,
    kerb: W.kerb,
    update: townUp,
    lamps: W.lamps,
    palms: W.palms,
    at: W.at,
  };
  return W;
}
