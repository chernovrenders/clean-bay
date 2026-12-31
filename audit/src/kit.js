// Shared modelling helpers: every prop is merged into a few vertex-coloured meshes.
import * as THREE from 'three';
import './look.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from './BufferGeometryUtils.js';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
export { THREE, mergeGeometries };

export const MAT = {
  paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 }),
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.8, envMapIntensity: 1.7 }),
  glass: new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.04,
    metalness: 0,
    envMapIntensity: 2.2,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  }),
  window: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.35 }),
  glow: new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.6,
    emissive: 0xffffff,
    emissiveIntensity: 0,
  }),
};
MAT.gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0, envMapIntensity: 1.2 });
MAT.glass.defines.LKGLASS = '';
MAT.glow.defines.LKLAMP = '';
MAT.lens = new THREE.MeshPhysicalMaterial({
  vertexColors: true,
  roughness: 0.04,
  clearcoat: 1,
  clearcoatRoughness: 0.02,
  envMapIntensity: 2.4,
  transparent: true,
  opacity: 0.54,
  depthWrite: false,
});
MAT.lens.defines.LKGLASS = '';
export const rnd = ((seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
})(20261224);
export const rr = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// polygon [[x,y,radius?],...] -> Shape with soft corners
export function poly(pts, r = 0) {
  const s = new THREE.Shape(),
    n = pts.length,
    V = (p) => new THREE.Vector2(p[0], p[1]);
  for (let i = 0; i < n; i++) {
    const p = V(pts[i]),
      a = V(pts[(i + n - 1) % n]),
      b = V(pts[(i + 1) % n]);
    const la = a.distanceTo(p),
      lb = b.distanceTo(p),
      q = Math.min(pts[i][2] ?? r, la * 0.49, lb * 0.49);
    const p0 = p.clone().lerp(a, q / la),
      p1 = p.clone().lerp(b, q / lb);
    i ? s.lineTo(p0.x, p0.y) : s.moveTo(p0.x, p0.y);
    q > 0 ? s.quadraticCurveTo(p.x, p.y, p1.x, p1.y) : 0;
  }
  s.closePath();
  return s;
}
// round things never get fewer sides than their size asks for (4 sides or less is a shape on purpose)
export const SMALL =
  matchMedia('(pointer:coarse)').matches && !/full/.test(location.hash)
    ? Math.min(innerWidth, innerHeight) < 560
      ? 0.62
      : 0.8
    : 1;
const less = (n) => (SMALL === 1 || n < 9 ? n : Math.max(8, Math.round(n * SMALL))),
  sides = (r, n) => less(n < 5 ? n : Math.max(n, r < 0.02 ? 5 : r < 0.045 ? 8 : r < 0.1 ? 12 : r < 0.3 ? 18 : r < 0.8 ? 28 : 40));
export const LOD = { on: false }; // while on, everything is built from as few faces as possible (houses seen from afar)
export function ext(shape, depth, bev = 0.03, seg = 3, curve = 6) {
  if (LOD.on) {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.001, depth),
      bevelEnabled: false,
      curveSegments: Math.min(curve, 4),
    });
    g.translate(0, 0, -depth / 2);
    return g;
  }
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, depth - 2 * bev),
    bevelEnabled: bev > 0,
    bevelThickness: bev,
    bevelSize: bev,
    bevelOffset: -bev,
    bevelSegments: seg,
    curveSegments: Math.max(curve, 7),
  });
  g.translate(0, 0, -depth / 2 + bev);
  return toCreasedNormals(g, 0.75);
}
export const side = (shape, depth, bev, seg, curve) => ext(shape, depth, bev, seg, curve).rotateY(-Math.PI / 2); // shape x -> +z, depth along x
export const box = (w, h, d, r = 0.04, s = 2) =>
  LOD.on
    ? new THREE.BoxGeometry(w, h, d)
    : new RoundedBoxGeometry(
        w,
        h,
        d,
        SMALL < 1 ? Math.min(s, w + h + d > 6 ? 3 : 2) : s,
        Math.min(r, w / 2.01, h / 2.01, d / 2.01),
      );
export const cyl = (r0, r1, h, n = 16, b = 0) =>
  ((n = sides(Math.max(r0, r1), n)), LOD.on)
    ? new THREE.CylinderGeometry(r1, r0, h, Math.min(n, r0 > 0.4 ? 12 : 5))
    : b
      ? lathe(
          [
            [0, 0],
            [r0 - b, 0],
            [r0, b],
            [r1, h - b],
            [r1 - b, h],
            [0, h],
          ],
          n,
        ).translate(0, -h / 2, 0)
      : new THREE.CylinderGeometry(r1, r0, h, n);
export const lathe = (p, n = 20) =>
  toCreasedNormals(
    new THREE.LatheGeometry(
      p.map((q) => new THREE.Vector2(Math.max(q[0], 0), q[1])),
      LOD.on ? n : sides(Math.max(...p.map((q) => q[0])), n),
    ),
    0.8,
  );
export const ball = (r, d = 2) =>
  new THREE.IcosahedronGeometry(
    r,
    LOD.on
      ? Math.min(d, r > 0.3 ? 1 : 0)
      : ((d = Math.max(d, r > 0.6 ? 4 : r > 0.2 ? 3 : r > 0.05 ? 2 : 1)), SMALL < 1 && d > 2 ? d - 1 : d),
  );
export const lumpy = (r, d) => new THREE.IcosahedronGeometry(r, d); // for things repeated thousands of times
export const cap = (r, l, n = 10) => new THREE.CapsuleGeometry(r, l, LOD.on ? 1 : 4, LOD.on ? 5 : sides(r, n));
export const tube = (pts, r, n = 8, seg = 16) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))),
    LOD.on ? Math.min(seg, 14) : pts.length > 2 ? Math.max(seg, 16) : seg,
    r,
    LOD.on ? 4 : n < 5 ? n : less(Math.max(n, r < 0.03 ? 6 : r < 0.08 ? 9 : r < 0.2 ? 14 : 20)),
  );
export const torus = (R, r, a = Math.PI * 2, n = 24, m = 8) =>
  new THREE.TorusGeometry(
    R,
    r,
    LOD.on || m < 5 ? m : less(Math.max(m, r > 0.05 ? 10 : r > 0.02 ? 7 : 5)),
    LOD.on || n < 7 ? n : Math.max(n, Math.ceil(sides(R, 12) * 1.1 * Math.min(1, a / 6.28))),
    a,
  );

const _c = new THREE.Color(),
  _c2 = new THREE.Color(),
  _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler();
export const mtx = (p, r, s) =>
  ((p ||= [0, 0, 0]), (r ||= [0, 0, 0]), (s ||= 1), p instanceof THREE.Matrix4)
    ? p.clone()
    : new THREE.Matrix4().compose(
        new THREE.Vector3(...p),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
        Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s),
      );
export class Build {
  constructor() {
    this.g = {};
  }
  // color: '#hex' or ['#bottom','#top'] for a vertical gradient over the part
  add(geo, color, p, r, s, mat = 'paint') {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.morphAttributes = {};
    if (Array.isArray(color)) {
      g.computeBoundingBox();
    }
    const y0 = g.boundingBox?.min.y ?? 0,
      y1 = g.boundingBox?.max.y ?? 1,
      P = g.attributes.position,
      n = P.count,
      C = new Float32Array(n * 3);
    if (Array.isArray(color)) {
      _c.set(color[0]);
      _c2.set(color[1]);
      for (let i = 0; i < n; i++) {
        const t = clamp((P.getY(i) - y0) / (y1 - y0), 0, 1);
        C[i * 3] = lerp(_c.r, _c2.r, t);
        C[i * 3 + 1] = lerp(_c.g, _c2.g, t);
        C[i * 3 + 2] = lerp(_c.b, _c2.b, t);
      }
    } else {
      _c.set(color);
      for (let i = 0; i < n; i++) {
        C[i * 3] = _c.r;
        C[i * 3 + 1] = _c.g;
        C[i * 3 + 2] = _c.b;
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    const M = p instanceof THREE.Matrix4 ? p : mtx(p, r, s);
    g.applyMatrix4(M);
    if (M.determinant() < 0) {
      for (const a of [g.attributes.position, g.attributes.normal])
        for (let i = 0; i < a.count; i += 3)
          for (let k = 0; k < 3; k++) {
            const t = a.array[(i + 1) * 3 + k];
            a.array[(i + 1) * 3 + k] = a.array[(i + 2) * 3 + k];
            a.array[(i + 2) * 3 + k] = t;
          }
    }
    (this.g[mat] ||= []).push(g);
    return this;
  }
  both(geo, color, p, r, s, mat) {
    this.add(geo, color, p, r, s, mat);
    this.add(geo, color, new THREE.Matrix4().makeScale(-1, 1, 1).multiply(mtx(p, r, s)), 0, 0, mat);
    return this;
  }
  geos() {
    const o = {};
    for (const k in this.g) o[k] = mergeVertices(mergeGeometries(this.g[k]), 1e-4);
    return o;
  }
  mesh(shadow = true, over = {}) {
    const G = new THREE.Group(),
      o = this.geos();
    for (const k in o) {
      const m = new THREE.Mesh(o[k], over[k] || MAT[k]);
      m.castShadow = shadow && k !== 'glass';
      m.receiveShadow = k !== 'glass';
      m.name = k;
      G.add(m);
    }
    return G;
  }
  inst(list, shadow = true, cell = 34) {
    // list: [x,z,rot,scale,y]; split into map cells so off-screen ones are culled
    const G = new THREE.Group(),
      o = this.geos(),
      cells = {};
    for (const l of list) (cells[Math.round(l[0] / cell) + '_' + Math.round(l[1] / cell)] ||= []).push(l);
    for (const L of Object.values(cells))
      for (const k in o) {
        const m = new THREE.InstancedMesh(o[k], MAT[k], L.length);
        L.forEach((l, i) => {
          const s = l[3] || 1;
          m.setMatrixAt(i, mtx([l[0], l[4] || 0, l[1]], [0, l[2] || 0, 0], l[5] ? [s, s * l[5], s] : s));
          {
            const q = new THREE.Matrix4();
            m.getMatrixAt(i, q);
            (l.refs ||= []).push([m, i, q]);
          }
          if (l[6]) m.setColorAt(i, l[6]);
        });
        m.castShadow = shadow;
        m.receiveShadow = true;
        m.computeBoundingSphere();
        G.add(m);
      }
    return G;
  }
}

// ---- organic shapes -------------------------------------------------------
MAT.leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide });
MAT.leaf.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader.replace(
    '#include <normal_fragment_begin>',
    THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - ?1\.0/, '1.0'),
  );
};
// smooth body through [x,y,z,rx,ry] stations; closed at both ends
export function loft(P, n = 14, sub = 5) {
  if (!LOD.on && n > 6) {
    const m = Math.max(...P.map((p) => Math.max(p[3] || 0, p[4] ?? p[3] ?? 0)));
    n = Math.max(n, m > 0.35 ? 24 : m > 0.1 ? 16 : m > 0.03 ? 10 : 7);
  }
  const c = new THREE.CatmullRomCurve3(
      P.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
      false,
      'centripetal',
    ),
    N = (P.length - 1) * sub,
    pos = [],
    idx = [],
    X = new THREE.Vector3(1, 0, 0),
    t = new THREE.Vector3(),
    u = new THREE.Vector3(),
    v = new THREE.Vector3();
  const cr = (a, b, c2, d, k) =>
      0.5 * (2 * b + (c2 - a) * k + (2 * a - 5 * b + 4 * c2 - d) * k * k + (3 * b - a - 3 * c2 + d) * k * k * k),
    at = (j, k) => {
      const i = Math.min(P.length - 2, Math.floor(k * (P.length - 1))),
        f = k * (P.length - 1) - i,
        g = (q) => P[clamp(q, 0, P.length - 1)][j];
      return Math.max(0.002, cr(g(i - 1), g(i), g(i + 1), g(i + 2), f));
    };
  for (let i = 0; i <= N; i++) {
    const k = i / N,
      seg = Math.min(P.length - 2, Math.floor(k * (P.length - 1))),
      f = k * (P.length - 1) - seg;
    const p = new THREE.Vector3();
    for (const [j, ax] of [
      [0, 'x'],
      [1, 'y'],
      [2, 'z'],
    ]) {
      const g = (q) => P[clamp(q, 0, P.length - 1)][j];
      p[ax] = cr(g(seg - 1), g(seg), g(seg + 1), g(seg + 2), f);
    }
    const e = 1e-3;
    const pt = (k2, o) => {
      const s = Math.min(P.length - 2, Math.floor(k2 * (P.length - 1))),
        f2 = k2 * (P.length - 1) - s;
      for (const [j, ax] of [
        [0, 'x'],
        [1, 'y'],
        [2, 'z'],
      ]) {
        const g = (q) => P[clamp(q, 0, P.length - 1)][j];
        o[ax] = cr(g(s - 1), g(s), g(s + 1), g(s + 2), f2);
      }
      return o;
    };
    pt(Math.min(1, k + e), t)
      .sub(pt(Math.max(0, k - e), u))
      .normalize();
    u.copy(X).addScaledVector(t, -X.dot(t));
    if (u.lengthSq() < 0.02) u.set(0, 0, 1).addScaledVector(t, -t.z);
    u.normalize();
    v.crossVectors(t, u);
    const rx = at(3, k),
      ry = at(4, k);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2;
      pos.push(
        p.x + u.x * Math.cos(a) * rx + v.x * Math.sin(a) * ry,
        p.y + u.y * Math.cos(a) * rx + v.y * Math.sin(a) * ry,
        p.z + u.z * Math.cos(a) * rx + v.z * Math.sin(a) * ry,
      );
    }
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < n; j++) {
      const a = i * n + j,
        b = i * n + ((j + 1) % n);
      idx.push(a, b, b + n, a, b + n, a + n);
    }
  for (const [r, f] of [
    [0, 1],
    [N, 0],
  ]) {
    const o = pos.length / 3;
    let x = 0,
      y = 0,
      z = 0;
    for (let j = 0; j < n; j++) {
      x += pos[(r * n + j) * 3];
      y += pos[(r * n + j) * 3 + 1];
      z += pos[(r * n + j) * 3 + 2];
    }
    pos.push(x / n, y / n, z / n);
    for (let j = 0; j < n; j++) {
      const a = r * n + j,
        b = r * n + ((j + 1) % n);
      f ? idx.push(o, b, a) : idx.push(o, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const _a = new THREE.Vector3(),
  _b = new THREE.Vector3(),
  _d = new THREE.Vector3(),
  _u = new THREE.Vector3(),
  _w = new THREE.Vector3();
class Cards {
  // little folded leaves and petals collected into one buffer
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
  }
  tri(a, b, c, n, col) {
    for (const v of [a, b, c]) {
      this.p.push(v.x, v.y, v.z);
      this.n.push(n.x, n.y, n.z);
      this.c.push(col.r, col.g, col.b);
    }
  }
  leaf(o, dir, nor, l, w, col, tip = col) {
    // pointed leaf from o along dir, shaded with nor
    _u.crossVectors(dir, nor).normalize();
    const O = o.clone(),
      T = _b
        .copy(o)
        .addScaledVector(dir, l)
        .addScaledVector(nor, -l * 0.1)
        .clone(),
      P = (k, s, h) =>
        O.clone()
          .addScaledVector(dir, l * k)
          .addScaledVector(_u, w * s)
          .addScaledVector(nor, w * h);
    if (LOD.on || l > 1) {
      const L = P(0.45, 1, 0.35),
        R = P(0.45, -1, 0.35);
      this.tri(O, L, T, nor, col);
      this.tri(O, T, R, nor, tip);
      return;
    }
    const a = P(0.28, 0.92, 0.3),
      b = P(0.68, 0.8, 0.22),
      c = P(0.28, -0.92, 0.3),
      d = P(0.68, -0.8, 0.22),
      nl = nor.clone().addScaledVector(_u, -0.35).normalize(),
      nr = nor.clone().addScaledVector(_u, 0.35).normalize();
    this.tri(O, a, b, nl, col);
    this.tri(O, b, T, nl, col);
    this.tri(O, d, c, nr, tip);
    this.tri(O, T, d, nr, tip);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}
Build.prototype.raw = function (g, mat = 'leaf') {
  (this.g[mat] ||= []).push(g);
  return this;
};
const C3 = (h) => new THREE.Color(h);
// leafy crown: dark core plus hundreds of leaves, blobs = [x,y,z,r,squash]
Build.prototype.foliage = function (blobs, N, [dark, low, high], size = 0.3, droop = 0.25) {
  N = Math.round(N * 1.3);
  size *= 0.94;
  const K = new Cards(),
    lo = C3(low),
    hi = C3(high),
    y0 = Math.min(...blobs.map((b) => b[1] - b[3])),
    y1 = Math.max(...blobs.map((b) => b[1] + b[3])),
    A = blobs.reduce((s, b) => s + b[3] * b[3], 0),
    col = C3('#fff'),
    c2 = C3('#fff');
  for (const b of blobs) {
    const q = b[4] ?? 0.88;
    this.add(ball(b[3] * 0.9, 2), [dark, low], [b[0], b[1], b[2]], 0, [1, q, 1], 'matte');
    const m = Math.round((N * b[3] * b[3]) / A);
    for (let i = 0; i < m; i++) {
      const y = 1 - (2 * (i + 0.5)) / m,
        a = i * 2.39996 + rnd() * 0.5,
        r = Math.sqrt(1 - y * y),
        n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      if (n.y < -0.75) continue;
      const o = new THREE.Vector3(b[0], b[1], b[2]).addScaledVector(_w.set(n.x, n.y * q, n.z), b[3] * (0.84 + rnd() * 0.14));
      _d.set(rnd() - 0.5, rnd() - 0.5 - droop, rnd() - 0.5)
        .addScaledVector(n, 0.62)
        .normalize();
      const t = clamp((o.y - y0) / (y1 - y0) + (rnd() - 0.5) * 0.3, 0, 1);
      col.copy(lo).lerp(hi, t);
      col.multiplyScalar(0.88 + rnd() * 0.24);
      c2.copy(col).multiplyScalar(0.9);
      K.leaf(
        o,
        _d.clone(),
        n
          .clone()
          .add(_w.set(0, 0.35, 0))
          .normalize(),
        size * (0.8 + rnd() * 0.5),
        size * 0.3,
        col,
        c2,
      );
    }
  }
  return this.raw(K.geo());
};
// a readable flower: petals round a centre, facing dir
Build.prototype.flower = function (p, dir, r, color, centre = '#ffd23d', petals = 5, cup = 0.35) {
  const K = (this.K ||= new Cards()),
    n = new THREE.Vector3(...dir).normalize(),
    x = new THREE.Vector3(1, 0.01, 0).addScaledVector(n, -n.x).normalize(),
    y = new THREE.Vector3().crossVectors(n, x),
    o = new THREE.Vector3(...p),
    c = C3(color),
    c2 = c.clone().lerp(C3('#ffffff'), 0.28),
    off = rnd() * 6;
  for (let i = 0; i < petals; i++) {
    const a = off + (i / petals) * Math.PI * 2,
      d = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)).addScaledVector(n, cup).normalize(),
      s = x.clone().multiplyScalar(-Math.sin(a)).addScaledVector(y, Math.cos(a)),
      w = ((r * 2.1) / petals) * 1.18,
      m = o.clone().addScaledVector(d, r * 0.62),
      L = m.clone().addScaledVector(s, w),
      R2 = m.clone().addScaledVector(s, -w),
      T = o.clone().addScaledVector(d, r),
      TL = T.clone().addScaledVector(s, w * 0.55),
      TR = T.clone().addScaledVector(s, -w * 0.55);
    K.tri(o, L, R2, n, c);
    K.tri(L, TL, TR, n, c2);
    K.tri(L, TR, R2, n, c2);
  }
  const ce = C3(centre),
    h = o.clone().addScaledVector(n, r * 0.16);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.2832,
      b2 = ((i + 1) / 6) * 6.2832,
      q = (k) =>
        o
          .clone()
          .addScaledVector(x, Math.cos(k) * r * 0.26)
          .addScaledVector(y, Math.sin(k) * r * 0.26)
          .addScaledVector(n, r * 0.08);
    K.tri(h, q(a), q(b2), n, ce);
  }
  return this;
};
Build.prototype.blade = function (p, dir, l, w, color) {
  const K = (this.K ||= new Cards()),
    d = new THREE.Vector3(...dir).normalize(),
    n = new THREE.Vector3(-d.y * d.x, 1, -d.y * d.z + 0.3).normalize();
  K.leaf(new THREE.Vector3(...p), d, n, l, w, C3(color), C3(color).multiplyScalar(0.85));
  return this;
};
const _geos = Build.prototype.geos;
Build.prototype.geos = function () {
  if (this.K) {
    this.raw(this.K.geo());
    this.K = null;
  }
  return _geos.call(this);
};

// ---- painted ground textures ---------------------------------------------
export function tex(kind) {
  const S = 512,
    c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#e9e9e9';
  x.fillRect(0, 0, S, S);
  const wrap = (f) => {
    for (const ox of [-S, 0, S])
      for (const oy of [-S, 0, S]) {
        x.save();
        x.translate(ox, oy);
        f();
        x.restore();
      }
  };
  if (kind === 'grass')
    for (let i = 0; i < 2600; i++) {
      const X = rnd() * S,
        Y = rnd() * S,
        l = rr(7, 20),
        a = rr(-0.5, 0.5),
        v = Math.floor(rr(195, 256));
      x.strokeStyle = `rgba(${v},${v},${Math.floor(v * 0.93)},.55)`;
      x.lineWidth = rr(1, 2.6);
      x.beginPath();
      x.moveTo(X, Y);
      x.quadraticCurveTo(X + a * l * 0.4, Y - l * 0.6, X + a * l, Y - l);
      x.stroke();
    }
  if (kind === 'road') {
    for (let i = 0; i < 9000; i++) {
      const v = Math.floor(rr(170, 256));
      x.fillStyle = `rgba(${v},${v},${v},.5)`;
      x.fillRect(rnd() * S, rnd() * S, rr(1, 2.6), rr(1, 2.6));
    }
  }
  if (kind === 'pave') {
    const n = 4,
      q = S / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const v = Math.floor(rr(222, 255));
        x.fillStyle = `rgb(${v},${v - 3},${v - 8})`;
        x.beginPath();
        x.roundRect(i * q + 3, j * q + 3, q - 6, q - 6, 12);
        x.fill();
      }
    x.globalAlpha = 0.25;
    for (let i = 0; i < 1600; i++) {
      x.fillStyle = rnd() < 0.5 ? '#fff' : '#b9ab95';
      x.fillRect(rnd() * S, rnd() * S, 2, 2);
    }
    x.globalAlpha = 1;
    x.strokeStyle = '#c9b79c';
    x.lineWidth = 5;
    for (let i = 0; i <= n; i++) {
      x.beginPath();
      x.moveTo(i * q, 0);
      x.lineTo(i * q, S);
      x.moveTo(0, i * q);
      x.lineTo(S, i * q);
      x.stroke();
    }
  }
  if (kind === 'sand') {
    for (let i = 0; i < 26; i++) {
      x.strokeStyle = 'rgba(200,190,170,.35)';
      x.lineWidth = 6;
      x.beginPath();
      for (let u = 0; u <= S; u += 16) x.lineTo(u, (i * S) / 26 + Math.sin((u / S) * 6.283 * 3 + i) * 5);
      x.stroke();
    }
    for (let i = 0; i < 5000; i++) {
      const v = Math.floor(rr(205, 256));
      x.fillStyle = `rgba(${v},${v},${v},.5)`;
      x.fillRect(rnd() * S, rnd() * S, 2, 2);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
// places where the ground is cut out for a pond: centre and half axes
export const PONDS = {
  list: [],
  u: { value: [0, 1].map(() => new THREE.Vector4(0, -999, 1, 1)) },
  set() {
    const L = this.list.filter((p) => {
      let v = p.root;
      while (v) {
        if (!v.visible) return false;
        v = v.parent;
      }
      return true;
    });
    this.u.value.forEach((v, i) => (L[i] ? v.set(L[i].x, L[i].z, L[i].rx, L[i].rz) : v.set(0, -999, 1, 1)));
  },
};
const dig = (m) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.uPd = PONDS.u;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPd;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvPd=(modelMatrix*vec4(transformed,1.)).xz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPd;uniform vec4 uPd[2];')
      .replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\nfor(int i=0;i<2;i++){vec2 q=(vPd-uPd[i].xy)/uPd[i].zw;if(dot(q,q)<1.)discard;}',
      );
  };
  return m;
};
// stone, grass, asphalt and sand were modelled and photographed from above: colour and relief
const TS = { pave: 0.8, grass: 0.62, road: 0.4, sand: 0.9 },
  TT = {};
const pic = (n, col) =>
  (TT[n] ||= (() => {
    const t = new THREE.TextureLoader().load('./' + n + '.webp');
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (col) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })());
export function ground(geo, color, y, kind, scale, G = ground) {
  // flat piece with world-space texture
  const g = geo.index ? geo.toNonIndexed() : geo,
    P = g.attributes.position,
    n = P.count,
    U = new Float32Array(n * 2),
    c = new THREE.Color(color);
  scale *= TS[kind] || 1;
  for (let i = 0; i < n; i++) {
    U[i * 2] = P.getX(i) / scale;
    U[i * 2 + 1] = P.getZ(i) / scale;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  if (!g.attributes.color) {
    const C = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) C.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  }
  const T = ((G.t ||= {})[kind] ||= dig(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: pic('t_' + kind, 1),
      normalMap: pic('n_' + kind),
      color: new THREE.Color(1.67, 1.67, 1.67),
      roughness: { road: 0.72, pave: 0.68, sand: 0.95 }[kind] || 0.88,
    }),
  ));
  T.defines.LKGND = '';
  T.normalScale.setScalar({ grass: 0.55, sand: 0.8, road: 0.55 }[kind] || 1);
  const m = new THREE.Mesh(g, T);
  m.position.y = y;
  m.receiveShadow = true;
  return m;
}
// like add(), but every point asks f(x, y, z) for its colour: patches, bellies, stripes
Build.prototype.tint = function (geo, f, p, r, s, mat = 'matte') {
  const g = geo.index ? geo.toNonIndexed() : geo,
    P = g.attributes.position,
    C = new Float32Array(P.count * 3),
    c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const q = f(P.getX(i), P.getY(i), P.getZ(i));
    q.isColor ? c.copy(q) : c.set(q);
    C.set([c.r, c.g, c.b], i * 3);
  }
  this.add(g, '#ffffff', p, r, s, mat);
  const o = this.g[mat].at(-1);
  o.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return this;
};
