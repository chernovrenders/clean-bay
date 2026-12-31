// Five more rubbish trucks. Everything is modelled in metres; the footprint is the same as that of the ordinary truck. Forward is +Z, bins are taken on +X.
import { halo, pool } from './fx.js';
import { THREE, MAT, Build, poly, ext, side, box, cyl, lathe, ball, cap, tube, torus, mtx, clamp, lerp, rnd, rr } from './kit.js';
import { Hull, limb, paint, mixc, twoTone } from './hull.js';
import { crane, hen, hippo, cat, frontal, lateral, rear } from './rigs2.js';
import { jelly, bug, saucer } from './rigs3.js';
import { LITTER, addArm, addDirt, setArm, POSE } from './truck.js';
export const MAN = 0.96;
const G3 = THREE.Group,
  U = 1 / 0.82; // the ordinary truck is drawn at .82, points for the game are given in its units
// colours named in the tint table go to the two repaintable materials
export class B extends Build {
  constructor(t) {
    super();
    this.t = t || {};
  }
  add(g, c, p, r, s, mat = 'paint') {
    const k = mat === 'car' && typeof c === 'string' && this.t[c];
    return k ? super.add(g, '#ffffff', p, r, s, k) : super.add(g, c, p, r, s, mat);
  }
  put(g, mat = 'car', M) {
    if (mat === 'car') {
      const a = g.attributes.color.array,
        q = (o) => new THREE.Color().fromArray(a, o).getHexString(),
        h = q(0),
        k = this.t['#' + h];
      if (k && h === q(a.length - 3) && h === q(Math.floor(a.length / 6) * 3)) {
        g = g.clone();
        g.attributes.color.array.fill(1);
        mat = k;
      }
    }
    return super.put(g, mat, M);
  }
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z),
  HP = Math.PI / 2;
const DK = '#343946',
  BK = '#1b1e25',
  RB = '#24262c',
  GL = '#16324a',
  MT = '#d8dde5';
MAT.car = new THREE.MeshPhysicalMaterial({
  vertexColors: true,
  roughness: 0.38,
  clearcoat: 1,
  clearcoatRoughness: 0.05,
  envMapIntensity: 1.35,
});
MAT.dark = new THREE.MeshPhysicalMaterial({
  vertexColors: true,
  roughness: 0.08,
  metalness: 0.2,
  clearcoat: 1,
  clearcoatRoughness: 0.02,
  envMapIntensity: 1.7,
});
MAT.clear = new THREE.MeshPhysicalMaterial({
  vertexColors: true,
  roughness: 0.03,
  transparent: true,
  opacity: 0.26,
  depthWrite: false,
  clearcoat: 1,
  clearcoatRoughness: 0.02,
  envMapIntensity: 2.2,
});
MAT.clear.defines.LKGLASS = '';
MAT.lit = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
MAT.soft = new THREE.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.32,
  depthWrite: false,
  side: THREE.DoubleSide,
  toneMapped: false,
});
const arc = (R, r, a0, a1) => {
  const s = new THREE.Shape();
  s.absarc(0, 0, R, a0, a1, false);
  s.absarc(0, 0, r, a1, a0, true);
  s.closePath();
  return s;
};
export const hot = (h, k) => {
  const c = new THREE.Color(h).multiplyScalar(k);
  return () => c;
};
export const sides = (b, h, q, col, o, mat = 'car') => {
  b.put(h.patch('side', q, col, o), mat);
  b.put(h.patch('side', q, col, { ...o, flip: -1 }), mat);
};
export const rim = (b, h, m, q, frame, glass, o = {}) => {
  const f = { off: 0.035, hole: 0.86, n: 6, ...o },
    g = { off: 0.012, n: f.n, ...o };
  const G = q.map((p) => {
    const cx = q.reduce((s, k) => s + k[0], 0) / 4,
      cy = q.reduce((s, k) => s + k[1], 0) / 4;
    return [lerp(cx, p[0], 0.93), lerp(cy, p[1], 0.93)];
  });
  if (m === 'side') {
    sides(b, h, q, frame, f);
    sides(b, h, G, glass, { ...g, hole: 0 }, 'dark');
  } else {
    b.put(h.patch(m, q, frame, f), 'car');
    b.put(h.patch(m, G, glass, { ...g, hole: 0 }), 'dark');
  }
};
export const both = (b, g, mat, M = [0, 0, 1]) => {
  b.put(g, mat, M);
  const m = g.clone();
  m.applyMatrix4(M instanceof THREE.Matrix4 ? M : mtx(...M));
  m.applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1));
  for (const k of ['position', 'normal', 'color']) {
    const a = m.attributes[k].array;
    for (let i = 0; i < a.length; i += 9)
      for (let j = 0; j < 3; j++) {
        const t = a[i + 3 + j];
        a[i + 3 + j] = a[i + 6 + j];
        a[i + 6 + j] = t;
      }
  }
  b.put(m, mat);
};

// ---- wheels
export function wheel(r, w, o = {}, tint) {
  let b = new B(tint);
  const h = w / 2,
    R0 = r * (o.k || 0.62),
    T = o.tyre || RB;
  const tl = lathe(
    [
      [R0, -h * 0.72],
      [R0 + 0.02, -h * 0.92],
      [r * 0.8, -h],
      [r * 0.93, -h * 0.92],
      [r * 0.985, -h * 0.66],
      [r * 0.985, h * 0.66],
      [r * 0.93, h * 0.92],
      [r * 0.8, h],
      [R0 + 0.02, h * 0.92],
      [R0, h * 0.72],
    ],
    56,
  );
  b.add(tl, T, 0, 0, 1, 'matte');
  const n = o.lugs || 26;
  if (o.farm)
    for (let i = 0; i < n; i++)
      for (const s of [1, -1]) {
        const a = ((i + (s > 0 ? 0.5 : 0)) / n) * 6.2832;
        b.add(
          box(0.075, h * 1.12, 0.09, 0.02, 1),
          T,
          new THREE.Matrix4().makeRotationY(a).multiply(mtx([r * 1.0, s * h * 0.46, 0], [s * 0.62, 0, 0])),
          0,
          1,
          'matte',
        );
      }
  else
    for (let i = 0; i < n; i++)
      for (const s of [1, -1]) {
        const a = ((i + (s > 0 ? 0.5 : 0)) / n) * 6.2832;
        b.add(
          box(0.03, h * 0.82, ((r * 6.28) / n) * 0.62, 0.01, 1),
          T,
          new THREE.Matrix4().makeRotationY(a).multiply(mtx([r * 0.99, s * h * 0.46, 0], [s * 0.18, 0, 0])),
          0,
          1,
          'matte',
        );
      }
  if (o.white)
    for (const s of [1, -1])
      b.add(torus(r * 0.77, r * 0.045, 6.2832, 56, 8), '#fff6e6', [0, s * h * 0.985, 0], [HP, 0, 0], [1, 1, 0.5], 'matte');
  const ty = b;
  b = new B(tint);
  const C = o.rim || '#ffe0a3',
    M = o.metal ? 'metal' : 'car';
  b.add(
    lathe(
      [
        [R0 * 0.3, -h * 0.5],
        [R0 * 0.9, -h * 0.5],
        [R0 * 0.96, -h * 0.84],
        [R0 * 1.05, -h * 0.86],
        [R0 * 1.04, -h * 0.6],
        [R0 * 1.04, h * 0.6],
        [R0 * 1.05, h * 0.86],
        [R0 * 0.96, h * 0.84],
        [R0 * 0.88, h * 0.45],
        [R0 * 0.3, h * 0.52],
      ],
      48,
    ),
    C,
    0,
    0,
    1,
    M,
  );
  if (o.dome)
    for (const s of [1, -1])
      b.add(
        lathe(
          [
            [0, 0.1],
            [R0 * 0.3, 0.095],
            [R0 * 0.6, 0.055],
            [R0 * 0.84, 0],
          ].reverse(),
          40,
        ),
        o.dome,
        [0, s * h * 0.5, 0],
        [s > 0 ? 0 : Math.PI, 0, 0],
        1,
        'metal',
      );
  else
    for (const s of [1, -1]) {
      b.add(
        lathe(
          [
            [R0 * 0.36, 0],
            [R0 * 0.33, 0.07],
            [R0 * 0.24, 0.1],
            [0, 0.105],
          ],
          32,
        ),
        o.hub || DK,
        [0, s * h * 0.5, 0],
        [s > 0 ? 0 : Math.PI, 0, 0],
        1,
        M === 'metal' ? 'metal' : 'car',
      );
      const k = o.sp || 5;
      for (let i = 0; i < k; i++) {
        const a = (i / k) * 6.2832;
        o.holes === false ||
          b.add(
            cyl(R0 * 0.15, R0 * 0.15, 0.02, 18, 0.004),
            BK,
            [Math.cos(a) * R0 * 0.63, s * h * 0.485, Math.sin(a) * R0 * 0.63],
            0,
            1,
            'matte',
          );
        b.add(
          ball(R0 * 0.05, 1),
          MT,
          [Math.cos(a + 0.6) * R0 * 0.27, s * (h * 0.5 + 0.085), Math.sin(a + 0.6) * R0 * 0.27],
          0,
          1,
          'metal',
        );
      }
    }
  return { ty, rim: b, r, w, R0 };
}
export const fender = (b, x, z, y, R, w, col, a0 = 0.1, a1 = Math.PI - 0.1, t = 0.055) =>
  both(b, paint(ext(arc(R, R - t, a0, a1), w, 0.024, 3, 26).rotateY(-HP), col), 'car', [[x, y, z], 0, 1]);
export const lamp = (b, p, r, col = MT, dir = [HP, 0, 0]) => {
  b.add(
    lathe(
      [
        [0, -0.1],
        [r * 0.7, -0.09],
        [r * 1.1, -0.02],
        [r * 1.16, 0.03],
        [r * 1.02, 0.05],
        [r * 0.98, 0.02],
      ],
      32,
    ),
    col,
    p,
    dir,
    1,
    'metal',
  );
  b.put(
    paint(
      lathe(
        [
          [0, 0.075],
          [r * 0.5, 0.065],
          [r * 0.85, 0.035],
          [r * 0.98, 0.015],
        ].reverse(),
        32,
      ),
      '#fff2c8',
    ),
    'hd',
    [p, dir, 1],
  );
};
export const tail = (b, x, y, z) => {
  for (const s of [1, -1]) {
    b.add(cyl(0.085, 0.085, 0.05, 24, 0.012), BK, [s * x, y, z], [HP, 0, 0]);
    b.put(
      paint(
        lathe(
          [
            [0, 0.04],
            [0.04, 0.034],
            [0.066, 0.012],
            [0.07, 0],
          ].reverse(),
          24,
        ),
        '#ff5a4a',
      ),
      'br',
      [[s * x, y, z - 0.02], [-HP, 0, 0], 1],
    );
  }
};
export const rope = (b, a, c, r = 0.018, col = '#c9a56a') =>
  b.put(limb([a, a.map((v, i) => (v + c[i]) / 2), c], [r, r], col, 10, 14), 'matte');
export const joint = (b, p, r, w, col, c2 = MT, ax = [0, 0, HP]) => {
  b.add(cyl(r, r, w, 32, 0.02), col, p, ax, 1, 'car').add(cyl(r * 0.5, r * 0.5, w + 0.05, 24, 0.012), c2, p, ax, 1, 'metal');
};
export const beam = (b, a, c, w, h, col) => {
  const A = V3(...a),
    B = V3(...c),
    L = A.distanceTo(B),
    z = B.clone().sub(A).normalize(),
    x = Math.abs(z.y) > 0.97 ? V3(1, 0, 0) : V3(0, 1, 0).cross(z).normalize(),
    y = z.clone().cross(x),
    M = new THREE.Matrix4().makeBasis(x, y, z).setPosition(A.lerp(B, 0.5));
  const S = poly(
    [
      [-L / 2 - 0.02, -h * 0.62],
      [L / 2, -h * 0.38],
      [L / 2, h * 0.38],
      [-L / 2 - 0.02, h * 0.62],
    ],
    h * 0.3,
  );
  b.put(paint(side(S, w, 0.02, 3), col), 'car', M);
};

// ---- a bendy tube that is rebuilt from two ends every frame: the hose and the neck. b = lumps travelling inside
export class Flex {
  constructor(n, m, R, col, mat) {
    this.n = n;
    this.m = m;
    this.R = R;
    const g = new THREE.BufferGeometry(),
      V = (n + 1) * (m + 1),
      I = [];
    this.p = new Float32Array(V * 3);
    this.q = new Float32Array(V * 3);
    const c = new Float32Array(V * 3),
      K = new THREE.Color();
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        col(i / n, K);
        K.toArray(c, (i * (m + 1) + j) * 3);
        if (i < n && j < m) {
          const a = i * (m + 1) + j,
            b = a + m + 1;
          I.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.q, 3));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setIndex(I);
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.b = [];
    this.f = [];
  }
  set(a, ta, b, tb, up) {
    const n = this.n,
      m = this.m,
      p = V3(),
      t = V3(),
      N = V3(),
      Bn = V3(),
      pt = V3();
    this.f.length = 0;
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        v = 1 - u;
      p.set(0, 0, 0)
        .addScaledVector(a, v * v * v)
        .addScaledVector(ta, 3 * v * v * u)
        .addScaledVector(tb, 3 * v * u * u)
        .addScaledVector(b, u * u * u);
      t.copy(ta)
        .sub(a)
        .multiplyScalar(3 * v * v)
        .addScaledVector(pt.copy(tb).sub(ta), 6 * v * u)
        .addScaledVector(pt.copy(b).sub(tb), 3 * u * u)
        .normalize();
      if (!i) N.copy(up);
      N.addScaledVector(t, -N.dot(t)).normalize();
      Bn.crossVectors(t, N);
      let r = this.R(u);
      for (const q of this.b) r += q.k * Math.exp(-(((u - q.u) / q.w) ** 2));
      if (i % 4 === 0) this.f.push([u, p.clone(), t.clone(), N.clone(), r]);
      for (let j = 0; j <= m; j++) {
        const w = (j / m) * 6.283185,
          x = Math.cos(w),
          y = Math.sin(w),
          o = (i * (m + 1) + j) * 3;
        for (let k = 0; k < 3; k++) {
          const e = N.getComponent(k) * x + Bn.getComponent(k) * y;
          this.q[o + k] = e;
          this.p[o + k] = p.getComponent(k) + e * r;
        }
      }
    }
    const A = this.mesh.geometry.attributes;
    A.position.needsUpdate = A.normal.needsUpdate = true;
  }
  flow(d) {
    for (const q of this.b) q.u -= d;
    for (let i = this.b.length - 1; i >= 0; i--) if (this.b[i].u < -0.1) this.b.splice(i, 1);
  }
  frame(u) {
    return this.f.reduce((a, b) => (Math.abs(b[0] - u) < Math.abs(a[0] - u) ? b : a));
  }
}
export const qz = (dir, up = V3(0, 1, 0)) => {
  const z = dir.clone().normalize(),
    x = V3().crossVectors(up, z);
  if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
  x.normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, V3().crossVectors(z, x), z));
};

// how hard the car speeds up and turns, smoothed: used by everything that hangs or sloshes
export function motion(P, dt, S) {
  const m = (P.mo ||= { v: 0, h: 0, z: 0, x: 0 });
  const d = Math.max(dt, 0.004),
    v = S.v || 0,
    h = S.h || 0;
  let dh = Math.atan2(Math.sin(h - m.h), Math.cos(h - m.h)) / d;
  if (Math.abs(dh) > 6) dh = 0;
  const z = clamp((v - m.v) / d, -16, 16),
    x = clamp(v * dh, -16, 16),
    k = Math.min(1, d * 12);
  m.z += (z - m.z) * k;
  m.x += (x - m.x) * k;
  m.dh = dh;
  m.v = v;
  m.h = h;
  return m;
}
// liquid in a tank: the surface tilts like a pendulum, carries ripples, and everything above it is folded onto it
class Liquid {
  constructor(h, y0, deep, top, P) {
    const g = h.geo(0, h.n, mixc && ((p) => mixc(deep, top)((p.y - 0.86) / 0.9)), 9, 84),
      a = g.attributes;
    this.y0 = y0;
    this.o = a.position.array.slice();
    this.on = a.normal.array.slice();
    this.oc = a.color.array.slice();
    this.a = a;
    this.tc = new THREE.Color(top);
    const M = (this.mat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.6,
      emissive: new THREE.Color(deep),
      emissiveIntensity: 0.22,
    }));
    const m = (this.mesh = new THREE.Mesh(g, M));
    m.name = 'liquid';
    m.frustumCulled = false;
    m.renderOrder = 1;
    m.receiveShadow = true;
    m.userData.skip = 1;
    P.inner.add(m);
    this.ax = this.az = this.vx = this.vz = 0;
    this.e = 0.02;
    this.t = 0;
    this.z0 = (h.s[0][0] + h.s[h.n][0]) / 2;
    this.bu = Array.from({ length: 14 }, (_, i) => {
      const b = P.make(new Build().add(ball(1, 3), '#efffc0', 0, 0, 1, 'clear'));
      b.userData.skip = 1;
      return { b, u: i / 14, x: 0, z: 0, r: 0.03, s: 1 };
    });
    this.bu.forEach((q) => this.born(q));
  }
  born(q) {
    q.u = -rnd() * 0.6;
    q.x = rr(-0.55, 0.55);
    q.z = this.z0 + rr(-0.68, 0.68);
    q.r = rr(0.018, 0.055);
    q.s = rr(0.35, 0.8);
  }
  at(x, z) {
    const e = this.e,
      t = this.t,
      d = z - this.z0;
    return clamp(
      this.y0 +
        this.ax * x +
        this.az * d +
        e * (Math.sin(d * 7.5 - t * 8) * 0.55 + Math.sin(x * 8 + t * 9.5) * 0.45 + Math.sin(d * 13 + x * 9 + t * 13) * 0.22),
      1.625,
      2.16,
    );
  }
  tick(dt, t, S) {
    this.t = t;
    const m = motion(this, dt, S),
      n = Math.max(1, Math.ceil(dt / 0.01)),
      d = dt / n;
    for (let i = 0; i < n; i++) {
      this.vz += ((-m.z * 0.03 - this.az) * 46 - this.vz * 1.5) * d;
      this.vx += ((m.x * 0.034 - this.ax) * 58 - this.vx * 1.6) * d;
      this.az = clamp(this.az + this.vz * d, -0.42, 0.42);
      this.ax = clamp(this.ax + this.vx * d, -0.4, 0.4);
    }
    this.e +=
      (clamp((Math.abs(this.vx) + Math.abs(this.vz)) * 0.045 + 0.01 + (this.kick || 0), 0, 0.075) - this.e) * Math.min(1, dt * 4);
    this.kick = (this.kick || 0) * Math.pow(0.05, dt);
    const P = this.a.position.array,
      N = this.a.normal.array,
      C = this.a.color.array,
      o = this.o,
      on = this.on,
      oc = this.oc,
      E = 0.03,
      tc = this.tc;
    for (let i = 0; i < o.length; i += 3) {
      const x = o[i],
        z = o[i + 2],
        h = o[i + 1] > 1.6 ? this.at(x, z) : 9;
      if (o[i + 1] > h) {
        P[i + 1] = h;
        const gx = (this.at(x + E, z) - this.at(x - E, z)) / (2 * E),
          gz = (this.at(x, z + E) - this.at(x, z - E)) / (2 * E),
          l = 1 / Math.hypot(gx, 1, gz);
        N[i] = -gx * l;
        N[i + 1] = l;
        N[i + 2] = -gz * l;
        C[i] = tc.r;
        C[i + 1] = tc.g;
        C[i + 2] = tc.b;
      } else {
        P[i + 1] = o[i + 1];
        N[i] = on[i];
        N[i + 1] = on[i + 1];
        N[i + 2] = on[i + 2];
        C[i] = oc[i];
        C[i + 1] = oc[i + 1];
        C[i + 2] = oc[i + 2];
      }
    }
    this.a.position.needsUpdate = this.a.normal.needsUpdate = this.a.color.needsUpdate = true;
    for (const q of this.bu) {
      q.u += dt * q.s;
      const y = 0.95 + q.u * 0.8,
        h = this.at(q.x, q.z),
        b = q.b;
      b.visible = q.u > 0;
      if (y > h + 0.02) {
        const k = (y - h) * 9;
        if (k > 0.8) {
          this.born(q);
          b.visible = false;
        }
        b.scale.setScalar(q.r * (1 + k));
        b.position.set(q.x, h, q.z);
      } else {
        b.scale.setScalar(q.r * Math.min(1, 0.3 + q.u * 2));
        b.position.set(q.x + Math.sin(t * 3 + q.r * 90) * 0.02, y, q.z);
      }
    }
  }
}
// hair: every lock is a chain of points that lags behind the car, drawn as a grooved strand with a thin tip
class Hair {
  constructor(P, locks, mat) {
    this.P = P;
    const N = (this.N = 24),
      M = (this.M = 22),
      K = locks.length,
      V = K * (N + 1) * (M + 1),
      I = [],
      c = new Float32Array(V * 3),
      A = new THREE.Color(),
      H = new THREE.Color(),
      W = new THREE.Color('#ffffff'),
      D = new THREE.Color('#5a2a6a');
    this.p = new Float32Array(V * 3);
    this.q = new Float32Array(V * 3);
    this.g = new Float32Array((M + 1) * 2);
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * 6.283185;
      this.g[j * 2] = Math.cos(a);
      this.g[j * 2 + 1] = Math.sin(a);
    }
    this.L = locks.map((l, k) => {
      const cu = new THREE.CatmullRomCurve3(
          l.p.map((q) => V3(...q)),
          false,
          'centripetal',
        ),
        n = 7,
        R = Array.from({ length: n }, (_, i) => cu.getPointAt(i / (n - 1)));
      A.set(l.c);
      for (let i = 0; i <= N; i++)
        for (let j = 0; j <= M; j++) {
          const v = Math.cos((j / M) * 6.283185 * 7 + k),
            o = (k * (N + 1) * (M + 1) + i * (M + 1) + j) * 3;
          H.copy(A).lerp(v > 0 ? W : D, v > 0 ? v * 0.2 : -v * 0.16);
          if (i > N * 0.7) H.lerp(W, (i / N - 0.7) * 0.5);
          H.toArray(c, o);
          if (i < N && j < M) {
            const a = o / 3,
              b = a + M + 1;
            I.push(a, a + 1, b, a + 1, b + 1, b);
          }
        }
      return {
        r: l.r,
        w: l.w || 1.5,
        up: V3(...(l.up || [0, 1, 0])),
        R,
        x: R.map((q) => q.clone()),
        v: R.map(() => V3()),
        s: R.map((q, i) => (i ? q.distanceTo(R[i - 1]) : 0)),
        ph: k * 1.7,
        soft: l.soft || 1,
      };
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.q, 3));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setIndex(I);
    const m = (this.mesh = new THREE.Mesh(g, mat));
    m.name = 'hair';
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.userData.skip = 1;
    P.inner.add(m);
  }
  tick(dt, t, S, out) {
    const m = motion(this, dt, S),
      v = Math.abs(S.v || 0),
      n = Math.max(1, Math.ceil(dt / 0.012)),
      d = dt / n,
      N = this.N,
      M = this.M,
      T = V3(),
      A = V3(),
      Bn = V3(),
      pt = V3(),
      f = V3(),
      G = this.g;
    for (const [k, l] of this.L.entries()) {
      const L = l.x.length;
      for (let s = 0; s < n; s++) {
        for (let i = 1; i < L; i++) {
          const u = i / (L - 1),
            x = l.x[i],
            w = l.v[i],
            K = lerp(150, 17, Math.sqrt(u)) / l.soft;
          f.copy(l.R[i]).sub(x).multiplyScalar(K);
          f.x +=
            -m.x * 1.7 * u * l.soft +
            Math.sin(t * 2.1 + l.ph + u * 2) * 0.5 * u +
            Math.sin(t * (6 + v * 0.3) + l.ph * 2 - u * 4) * v * 0.1 * u;
          f.z += -m.z * 1.2 * u * l.soft - v * 0.34 * u;
          f.y += v * 0.14 * u + Math.sin(t * (7 + v * 0.4) + l.ph - u * 5) * v * 0.11 * u + (S.jolt || 0) * u;
          w.addScaledVector(f, d).multiplyScalar(Math.pow(0.035, d));
          x.addScaledVector(w, d);
        }
        for (let i = 1; i < L; i++) {
          const a = l.x[i - 1],
            x = l.x[i];
          T.copy(x).sub(a);
          const q = T.length() || 1e-4;
          x.addScaledVector(T, ((l.s[i] - q) / q) * 0.9);
          if (out) out(x, l.r * 0.6);
        }
      }
      const X = (l.sm ||= l.x.map((q) => q.clone()));
      X.forEach((q, i) => q.copy(l.x[i]));
      for (let w = 0; w < 2; w++)
        for (let i = 1, a = X[0].clone(); i < L - 1; i++) {
          const c = X[i].clone();
          X[i]
            .multiplyScalar(2)
            .add(a)
            .add(X[i + 1])
            .multiplyScalar(0.25);
          a = c;
        }
      const cr = (a, b, c, e, u) =>
          0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (3 * b - a - 3 * c + e) * u * u * u),
        get = (u, o) => {
          const q = Math.min(L - 2, Math.floor(u * (L - 1))),
            e = u * (L - 1) - q,
            a = X[Math.max(0, q - 1)],
            b = X[q],
            c = X[q + 1],
            g = X[Math.min(L - 1, q + 2)];
          return o.set(cr(a.x, b.x, c.x, g.x, e), cr(a.y, b.y, c.y, g.y, e), cr(a.z, b.z, c.z, g.z, e));
        };
      A.copy(l.up);
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        get(u, pt);
        get(Math.min(1, u + 0.02), T);
        T.sub(get(Math.max(0, u - 0.02), f)).normalize();
        A.addScaledVector(T, -A.dot(T)).normalize();
        Bn.crossVectors(T, A);
        const r = l.r * (u < 0.16 ? 0.55 + u * 2.8 : Math.pow(Math.max(0, 1 - (u - 0.16) / 0.84), 0.62)) + 0.001,
          tw = u * 2.2 + l.ph;
        for (let j = 0; j <= M; j++) {
          const cs = G[j * 2],
            sn = G[j * 2 + 1],
            gr = 1 + 0.085 * Math.cos((j / M) * 6.283185 * 7 + tw * 0),
            a = cs * r * gr,
            b = sn * r * gr * l.w,
            o = (k * (N + 1) * (M + 1) + i * (M + 1) + j) * 3;
          this.p[o] = pt.x + A.x * a + Bn.x * b;
          this.p[o + 1] = pt.y + A.y * a + Bn.y * b;
          this.p[o + 2] = pt.z + A.z * a + Bn.z * b;
          const nx = cs,
            ny = sn / l.w,
            li = 1 / Math.hypot(nx, ny),
            ex = 0.3 * Math.sin((j / M) * 6.283185 * 7),
            c2 = nx * li - sn * ex,
            s2 = ny * li + cs * ex;
          this.q[o] = A.x * c2 + Bn.x * s2;
          this.q[o + 1] = A.y * c2 + Bn.y * s2;
          this.q[o + 2] = A.z * c2 + Bn.z * s2;
        }
      }
    }
    const a = this.mesh.geometry.attributes;
    a.position.needsUpdate = a.normal.needsUpdate = true;
  }
}
// ---- what every vehicle has
export function rig(c1, c2, tint, rims) {
  const root = new G3(),
    body = new G3(),
    inner = new G3(),
    P = root.userData;
  root.scale.setScalar(0.82);
  inner.scale.setScalar(U);
  root.add(body);
  body.add(inner);
  const glow = (em, c = '#ffffff') => {
      const m = MAT.glow.clone();
      m.emissive.set(em);
      m.color.set(c);
      return m;
    },
    car = (c) => {
      const m = MAT.car.clone();
      m.color.set(c);
      return m;
    },
    dum = () => new THREE.Object3D();
  Object.assign(P, {
    root,
    body,
    inner,
    k: 0.82,
    wheels: [],
    stT: [],
    cabMat: car(c1),
    bodyMat: car(c2),
    gateMat: car('#fff'),
    head: glow('#ffe9a8'),
    brake: glow('#ff1a10'),
    rev: glow('#ffffff'),
    beacons: [glow('#ff7a00'), glow('#ff7a00')],
    swheel: dum(),
    gate: dum(),
    heap: dum(),
    inside: dum(),
    door: dum(),
    hop: [0, 2.9, -0.8],
    exit: [2.1, 0, 2.7],
    seat: null,
    grab: [2.64, 0, 1.36],
    out: [1.45, -2.75],
    tz: 0.3,
    tail: 3.2,
    cam: [1.2, 2.1, 0.9],
    armS: 0,
    ms: MAN / 0.82,
    lift: 0,
    wr: 0.561,
    hubMats: [],
    c0: [c1, c2],
  });
  const over = { m1: P.cabMat, m2: P.bodyMat, hd: P.head, br: P.brake, rv: P.rev, bc: P.beacons[0], bd: P.beacons[1] };
  P.over = over;
  P.make = (b, par = inner, x = 0, y = 0, z = 0) => {
    const m = b.mesh(true, over);
    m.position.set(x, y, z);
    m.children.forEach((o) => {
      if (['clear', 'soft', 'lit', 'hd', 'br', 'glowr'].includes(o.name)) o.castShadow = o.receiveShadow = false;
      if (o.name === 'soft') o.renderOrder = 3;
      if (o.name === 'clear') o.renderOrder = 2;
    });
    par.add(m);
    return m;
  };
  P.cubeAt = null;
  P.shelf = (L, s, par = inner, up) => {
    P.cubeAt = L.map((q) => {
      const g = P.grp(q[0], q[1], q[2], par);
      g.userData.skip = 1;
      g.scale.setScalar(s);
      g.rotation.set(q[4] || 0, q[3] || 0, 0);
      return g;
    });
    P.cubeUp = up;
    P.nc = 0;
  };
  P.cubeK = (n, make) => {
    if (!P.cubeAt || n === P.nc) return;
    P.nc = n;
    P.cubeAt.forEach((g, i) => {
      if (i < n && !g.children.length) {
        const m = make();
        m.position.y = -0.3;
        g.add(m);
      }
      g.visible = i < n;
    });
    P.cubeUp?.(n);
  };
  P.grp = (x, y, z, par = inner) => {
    const g = new G3();
    g.position.set(x, y, z);
    par.add(g);
    return g;
  };
  P.axle = (W, x, z, front, par = root) => {
    for (const s of [1, -1]) {
      const st = new G3(),
        sp = new G3(),
        m = new G3();
      m.scale.setScalar(U);
      m.rotation.z = HP;
      W.mt ||= W.ty.mesh(true, over);
      W.mr ||= W.rim.mesh(true, over);
      const own = W.mr.clone();
      m.add(W.mt.clone(), own);
      const opt = [own];
      if (rims && !W.no)
        rims.forEach((q, i) => {
          if (!i) return;
          const c = q.clone();
          c.visible = false;
          c.scale.set((W.R0 * 1.05) / 0.35, W.w / 0.37, (W.R0 * 1.05) / 0.35);
          m.add(c);
          opt[i] = c;
        });
      sp.add(m);
      st.add(sp);
      st.userData.skip = 1;
      st.position.set(s * x * U, W.r * U, z * U);
      sp.rotation.x = z;
      par.add(st);
      P.wheels.push({ st, sp, front, r: W.r * U, hw: W.w / 2, opt, tr: 0.09 });
    }
  };
  P.setUp = (k, l) => {
    if (k === 'wheels')
      P.wheels.forEach((w) => w.opt.forEach((o, i) => (o.visible = w.opt.length < 2 || i === (l === 4 ? 0 : l > 4 ? l - 1 : l))));
  };
  // little lamps, each with a light of its own; flash(t, on) of the vehicle plays them
  P.bulbs = (L, r, par = inner) =>
    L.map(([x, y, z, c, geo]) => {
      const hl = halo(par, x, y, z, c, geo ? 1.0 : Math.max(0.55, r * 11));
      const m = glow(c, c),
        g = new Build().add(geo || ball(r, 3), '#ffffff').mesh(false, { paint: m });
      m.emissiveIntensity = 0.1;
      g.position.set(x, y, z);
      g.children.forEach((o) => (o.userData.skip = 1));
      par.add(g);
      if (geo) {
        hl.s.position.set(0, 0, 0);
        g.add(hl.s);
      }
      return { m, g, c, k: 0, hl };
    });
  P.lit = (b, k, dt = 0.016) => {
    b.k += (k - b.k) * Math.min(1, dt * 16);
    b.m.emissiveIntensity = 0.1 + b.k * 3.4;
    b.hl.set(Math.max(0, b.k - 0.06) * 0.85);
  };
  P.junk = junk;
  P.setHatch = (k) => P.hatchK?.(k);
  P.updateHyd ||= () => {};
  return P;
}
// real wheel arches: whatever is inside the space of a wheel (turned and pushed up) is cut away along a clean arc
const DARK = new THREE.Color('#1a1d25');
export function wells(P, list) {
  const seen = new Set();
  for (const w of P.wheels) {
    const xc = Math.abs(w.st.position.x) * 0.82,
      zc = w.st.position.z * 0.82,
      R = w.r * 0.82,
      hw = w.hw,
      k = zc + '';
    w.tr = 0.046;
    if (seen.has(k)) continue;
    seen.add(k);
    const xi = w.front ? Math.max(0.47, xc - hw - R * 0.44) : xc - hw - 0.035,
      Rw = R + 0.038;
    for (const m of list)
      m.traverse((o) => {
        if (!o.isMesh || ['clear', 'soft', 'lit'].includes(o.name)) return;
        const g = o.geometry,
          A = g.attributes.position,
          I = g.index ? g.index.array : null,
          n = I ? I.length : A.count,
          keepI = [],
          ins = (i) => {
            const x = Math.abs(A.getX(i)),
              y = A.getY(i) - R,
              z = A.getZ(i) - zc;
            return x > xi && x < xc + hw + 0.5 && Math.hypot(y, z) < Rw - 1e-4;
          },
          mv = new Set();
        for (let i = 0; i < n; i += 3) {
          const t = [0, 1, 2].map((j) => (I ? I[i + j] : i + j)),
            f = t.map(ins);
          if (f[0] && f[1] && f[2]) continue;
          keepI.push(...t);
          t.forEach((q, j) => f[j] && mv.add(q));
        }
        if (keepI.length === n) return;
        for (const i of mv) {
          const y = A.getY(i) - R,
            z = A.getZ(i) - zc,
            d = Math.hypot(y, z) || 1;
          A.setY(i, R + (y / d) * Rw);
          A.setZ(i, zc + (z / d) * Rw);
        }
        A.needsUpdate = true;
        g.setIndex(keepI);
      });
    const q = new Build(),
      arcG = new THREE.CylinderGeometry(Rw, Rw, xc - xi + 0.02, 48, 1, true, 0.2, Math.PI - 0.4).rotateZ(HP).toNonIndexed(),
      a = arcG.attributes;
    for (let i = 0; i < a.position.count; i += 3)
      for (let j = 0; j < 3; j++) {
        let e = a.position.array[(i + 1) * 3 + j];
        a.position.array[(i + 1) * 3 + j] = a.position.array[(i + 2) * 3 + j];
        a.position.array[(i + 2) * 3 + j] = e;
      }
    for (let i = 0; i < a.normal.array.length; i++) a.normal.array[i] *= -1;
    const top = a.position.array,
      ok = [];
    let up = 0;
    for (let i = 1; i < top.length; i += 3) up += top[i];
    if (up < 0) arcG.rotateX(Math.PI);
    for (const e of [1, -1]) {
      q.add(arcG, '#1a1d25', [(e * (xi + xc)) / 2, R, zc], 0, 1, 'matte');
      q.add(new THREE.CircleGeometry(Rw, 48, 0.2, Math.PI - 0.4).rotateY(e * HP), '#1a1d25', [e * xi, R, zc], 0, 1, 'matte');
    }
    P.make(q);
  }
}
// points on the skin for foam and mud: the outermost vertex of every cell, seen from five sides
export function skin(P) {
  P.root.updateMatrixWorld(true);
  const inv = P.body.matrixWorld.clone().invert(),
    M = new THREE.Matrix4(),
    v = V3(),
    n = V3(),
    C = {},
    D = [
      [0, 1, 2, 1],
      [0, -1, 2, 1],
      [1, 1, 0, 2],
      [2, 1, 0, 1],
      [2, -1, 0, 1],
    ];
  P.root.traverse((o) => {
    if (!o.isMesh || !o.visible || ['soft', 'lit', 'matte'].includes(o.name) || o.userData.skip) return;
    for (let q = o; q && q !== P.root; q = q.parent) if (!q.visible || q.userData.skip) return;
    M.multiplyMatrices(inv, o.matrixWorld);
    const A = o.geometry.attributes.position,
      N = o.geometry.attributes.normal;
    for (let i = 0; i < A.count; i++) {
      v.fromBufferAttribute(A, i).applyMatrix4(M);
      if (v.y < 0.62 || v.y > 3.1) continue;
      n.fromBufferAttribute(N, i).transformDirection(M);
      const q = [v.x, v.y, v.z],
        m = [n.x, n.y, n.z];
      D.forEach(([a, s, e, f], d) => {
        if (m[a] * s < 0.62) return;
        const k = d + '_' + Math.round(q[e] / 0.45) + '_' + Math.round(q[f] / 0.46),
          w = q[a] * s;
        if (!C[k] || C[k].w < w) C[k] = { w, p: v.clone(), n: n.clone() };
      });
    }
  });
  return Object.values(C);
}
export const mud = (P) => {
  const L = skin(P).filter((q) => q.p.y < 2.5 && (!P.trail || q.p.z > -0.7)),
    S = [];
  for (let i = 0; i < 40 && L.length; i++) {
    const q = L.splice(Math.floor(rnd() * L.length), 1)[0];
    S.push({ p: q.p, n: q.n, s: rr(0.1, 0.2), a: rnd() * 6.28, k: 0, t: 0 });
  }
  addDirt(P, P.body, S);
};
const junk = (n, k = 0.9) =>
  Array.from({ length: n }, (_, i) => {
    const o = LITTER[(i * 7 + 3) % LITTER.length]();
    o.scale.setScalar(k);
    o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
    return o;
  });
// ============ НЛО
export function ufo(rims) {
  const VI = '#6a3fd6',
    V2 = '#6a3fd6',
    TE = '#23d6c0',
    tn = { [VI]: 'm1', [TE]: 'm2' },
    P = rig(VI, TE, tn, rims),
    T = P.root,
    b = new B(tn);
  const ch = new Hull([
    [-2.55, 0.8, 0.3, 0.1, 4],
    [-2.4, 0.8, 0.46, 0.17, 5],
    [-1.6, 0.8, 0.48, 0.2, 5],
    [1.6, 0.8, 0.46, 0.2, 5],
    [2.15, 0.8, 0.46, 0.16, 4],
    [2.3, 0.8, 0.3, 0.08, 4],
  ]);
  b.put(ch.geo(0, 5, '#3a2a78', 6), 'car');
  const SL = [];
  // saucer cab
  const sz = 1.12,
    R = 1.17;
  b.add(
    lathe(
      [
        [0, -0.36],
        [0.45, -0.35],
        [0.8, -0.24],
        [1.02, -0.12],
        [R - 0.03, -0.035],
        [R, 0],
        [R - 0.03, 0.04],
        [1.0, 0.13],
        [0.82, 0.24],
        [0.7, 0.32],
        [0.66, 0.36],
        [0, 0.36],
      ],
      80,
    ),
    VI,
    [0, 1.4, sz],
    0,
    1,
    'car',
  );
  b.add(torus(R - 0.015, 0.045, 6.2832, 90, 12), MT, [0, 1.36, sz], [HP, 0, 0], 1, 'metal');
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * 6.2832,
      x = Math.cos(a),
      z = Math.sin(a),
      M = mtx([x * 0.925, 1.555, sz + z * 0.925], 0, 1);
    b.add(ball(0.078, 3), '#3b2590', M, 0, 1, 'car');
    SL.push([x * 0.945, 1.585, sz + z * 0.945, ['#ffe14a', '#46f0ff', '#ff5fd0', '#7dff6a'][i % 4]]);
  }
  b.add(cyl(0.6, 0.6, 0.05, 48, 0.01), '#2b2058', [0, 1.72, sz], 0, 1, 'car');
  {
    const L = P.bulbs(SL, 0.07),
      pl = pool(P.inner, 5.4, 5.4, 0.1),
      wash = SL.map(([x, y, z, c]) => halo(P.inner, x * 0.84, y + 0.05, sz + (z - sz) * 0.84, c, 0.95)),
      Cc = SL.map((q) => new THREE.Color(q[3])),
      mx = new THREE.Color();
    pl.position.z = sz;
    P.flash = (t, on, dt) => {
      mx.setRGB(0, 0, 0);
      let e = 0;
      L.forEach((q, i) => {
        const w = (((t * 13 - i) % 8) + 8) % 8,
          k = on ? Math.max(0.34, 1.25 - w * 0.3) : 0.2;
        P.lit(q, k, dt);
        wash[i].set(on ? q.k * 0.42 : 0);
        const f = q.k * q.k;
        mx.r += Cc[i].r * f;
        mx.g += Cc[i].g * f;
        mx.b += Cc[i].b * f;
        e += f;
      });
      pl.visible = !!on;
      if (on && e) {
        pl.material.color.copy(mx.multiplyScalar(1.4 / e));
        pl.material.opacity = 0.62 + 0.12 * Math.sin(t * 13);
      }
    };
  }
  // slime tank
  const tk = new Hull([
    [-2.62, 1.62, 0.3, 0.28, 2.2],
    [-2.5, 1.62, 0.6, 0.56, 2.2],
    [-2.2, 1.62, 0.84, 0.76, 2.3],
    [-1.9, 1.62, 0.9, 0.8, 2.4],
    [-1.1, 1.62, 0.92, 0.82, 2.4],
    [-0.3, 1.62, 0.9, 0.8, 2.4],
    [0, 1.62, 0.8, 0.72, 2.3],
    [0.1, 1.62, 0.66, 0.58, 2.2],
  ]);
  b.put(tk.geo(0, 3, VI, 9), 'car')
    .put(tk.geo(5, 7, VI, 9), 'car')
    .put(tk.geo(3, 5, '#b8ffe0', 9), 'clear');
  const liq = new Liquid(
    new Hull([
      [-1.88, 1.62, 0.875, 0.775, 2.4],
      [-1.5, 1.62, 0.888, 0.788, 2.4],
      [-1.1, 1.62, 0.895, 0.795, 2.4],
      [-0.7, 1.62, 0.888, 0.788, 2.4],
      [-0.32, 1.62, 0.875, 0.775, 2.4],
    ]),
    1.7,
    '#1f9c3c',
    '#a8ff4a',
    P,
  );
  P.liq = liq;
  for (const z of [-1.9, -1.1, -0.3])
    b.put(tk.ring(z, z === -1.1 ? 0.042 : 0.06, z === -1.1 ? MT : TE, 1.012), z === -1.1 ? 'metal' : 'car');
  for (const s of [1, -1]) {
    b.put(
      limb(
        [
          [s * 0.66, 2.02, -1.98],
          [s * 0.86, 2.16, -2.06],
          [s * 1.0, 2.36, -2.16],
          [s * 1.05, 2.56, -2.26],
        ],
        [0.06, 0.04, 0.03, 0.024],
        VI,
        20,
        36,
      ),
      'car',
    );
    b.put(paint(ball(0.085, 3), hot('#ff5fd0', 1.2)), 'lit', [[s * 1.055, 2.6, -2.275], 0, 1]);
  }
  // energy-ball wheels under little pods
  for (const z of [1.62, -0.42, -1.72])
    for (const s of [1, -1]) {
      const e = z > 1 ? 0.5 : 0.6;
      b.put(
        limb(
          [
            [s * 0.36, 0.74, z],
            [s * (e - 0.1), 0.58, z],
            [s * e, 0.47, z],
          ],
          [0.1, 0.075, 0.07],
          V2,
          18,
          20,
        ),
        'car',
      ).add(cyl(0.08, 0.08, 0.2, 28, 0.02), MT, [s * (z > 1 ? 0.55 : 0.62), 0.45, z], [0, 0, HP], 1, 'metal');
    }
  for (const z of [1.62, -0.42, -1.72]) fender(b, 0.88, z, 0.45, 0.6, 0.4, V2, 0.42, Math.PI - 0.42, 0.1);
  const w = new B(tn).add(new THREE.SphereGeometry(0.44, 48, 32), '#262a3a', 0, 0, [0.62, 1, 1], 'car');
  for (const x of [-0.13, 0.13])
    w.put(paint(torus(0.425, 0.024, 6.2832, 60, 10).toNonIndexed().rotateY(HP), hot(TE, 1.35)), 'lit', [
      [x, 0, 0],
      0,
      [1, 0.975, 0.975],
    ]);
  for (let i = 0; i < 18; i++)
    w.add(
      box(0.15, 0.04, 0.06, 0.015, 2),
      '#4c5270',
      new THREE.Matrix4().makeRotationX((i / 18) * 6.2832).multiply(mtx([0, 0.435, 0])),
      0,
      1,
      'car',
    );
  const w2 = new B(tn);
  for (const s of [1, -1])
    w2.add(
      lathe(
        [
          [0, 0.07],
          [0.1, 0.06],
          [0.19, 0.02],
          [0.21, -0.02],
        ].reverse(),
        36,
      ),
      V2,
      [s * 0.262, 0, 0],
      [0, 0, -s * HP],
      1,
      'car',
    ).put(paint(ball(0.06, 3), hot('#ffe14a', 1.2)), 'lit', [[s * 0.325, 0, 0], 0, [0.6, 1, 1]]);
  // eyes for headlamps
  for (const s of [1, -1]) {
    b.put(
      limb(
        [
          [s * 0.42, 0.86, 2.12],
          [s * 0.5, 0.94, 2.36],
          [s * 0.52, 1.0, 2.46],
        ],
        [0.05, 0.045],
        V2,
        14,
        14,
      ),
      'car',
    );
    lamp(b, [s * 0.53, 1.0, 2.5], 0.13, TE);
  }
  b.add(box(1.2, 0.09, 0.1, 0.04, 3), TE, [0, 0.74, 2.3], 0, 1, 'car');
  const eg = P.grp(-0.42, 0, -2.56),
    e = new B(tn);
  e.add(torus(0.4, 0.055, 6.2832, 48, 12), TE, [0, 1.62, -2.585], 0, 1, 'car').put(
    paint(ball(0.36, 4), hot('#59f2ff', 1.05)),
    'lit',
    [[0, 1.62, -2.55], 0, [1, 1, 0.32]],
  );
  for (let i = 0; i < 3; i++)
    e.add(torus(0.12 + i * 0.1, 0.014, 6.2832, 40, 8), '#ffffff', [0, 1.62, -2.675 + i * 0.012 + i * i * 0.008], 0, 1, 'lit');
  P.make(e, eg, 0.42, 0, 2.56);
  b.add(ball(0.35, 3), '#1c1440', [0, 1.62, -2.57], 0, [1, 1, 0.22], 'matte').add(
    cyl(0.035, 0.035, 0.3, 14, 0.01),
    MT,
    [-0.44, 1.62, -2.55],
    0,
    1,
    'metal',
  );
  P.gateK = (k) => (eg.rotation.y = 1.95 * k);
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat = [P.inner.children.at(-1)];
  // dome on a hinge
  const dm = P.grp(0, 1.71, sz - 0.68),
    db = new B(tn);
  db.add(new THREE.SphereGeometry(0.67, 72, 36, 0, 6.2832, 0, HP), '#c9f6ff', [0, 0.02, 0.68], 0, [1, 1.3, 1], 'clear').add(
    torus(0.69, 0.055, 6.2832, 70, 14),
    TE,
    [0, 0, 0.68],
    [HP, 0, 0],
    1,
    'car',
  );
  P.make(db, dm);
  P.doorK = (k) => (dm.rotation.x = -1.45 * k);
  dm.userData.skip = 1;
  {
    const q = P.grp(0, 1.9, sz + 0.34);
    q.rotation.x = -0.95;
    P.swheel = P.grp(0, 0, 0, q);
    P.make(
      new B(tn)
        .add(torus(0.14, 0.02, 6.2832, 34, 10), '#ffb52e', 0, 0, 1, 'car')
        .add(box(0.26, 0.022, 0.02, 0.008), '#ffb52e', 0, 0, 1, 'car'),
      P.swheel,
    );
    P.make(new B(tn).add(cyl(0.05, 0.08, 0.2, 20, 0.01), '#4d35a8', [0, 1.81, sz + 0.38], [0.4, 0, 0], 1, 'car'));
  }
  // what floats in the slime
  const J = junk(16, 0.92).map((o, i) => {
    const g = P.grp(-0.54 + (i % 4) * 0.36, 1.7, -1.72 + ((i * 7) % 5) * 0.31);
    g.add(o);
    g.visible = false;
    g.userData = { y: 1.68 + (i % 3) * 0.05, s: i };
    return g;
  });
  P.fillK = (f) => J.forEach((g, i) => (g.visible = f * 16 > i + 0.1));
  P.shelf(
    [
      [-0.42, 1.7, -1.52, 0.3],
      [0.4, 1.7, -1.14, 0.9],
      [-0.4, 1.7, -0.7, 0.2],
      [0.02, 1.7, -1.56, 1.2],
      [-0.02, 1.7, -1.05, 0.6],
      [0.36, 1.7, -0.6, 0.5],
    ],
    0.54,
  );
  // beam crane turns out from its nest over the tank
  const sl = (P.boom = P.grp(0, 2.44, -0.82)),
    a = new B(tn);
  b.add(cyl(0.19, 0.15, 0.12, 36, 0.03), TE, [0, 2.44, -0.82], 0, 1, 'car');
  a.add(cyl(0.15, 0.15, 0.1, 32, 0.03), TE, [0, 0.07, 0], 0, 1, 'car').put(
    limb(
      [
        [0, 0.06, 0],
        [0.015, 0.24, 0],
        [0.1, 0.46, 0],
        [0.34, 0.68, 0],
        [0.74, 0.8, 0],
        [1.16, 0.79, 0],
        [1.52, 0.68, 0],
        [1.73, 0.52, 0],
        [1.8, 0.34, 0],
      ],
      [0.11, 0.086, 0.074, 0.068, 0.064, 0.062, 0.062, 0.064, 0.07],
      VI,
      28,
      90,
    ),
    'car',
  );
  a.add(
    lathe(
      [
        [0.068, 0.1],
        [0.074, 0.06],
        [0.095, 0.015],
        [0.14, -0.025],
        [0.205, -0.06],
        [0.275, -0.098],
        [0.325, -0.14],
        [0.34, -0.172],
        [0.33, -0.18],
        [0.3, -0.165],
        [0.24, -0.12],
        [0.12, -0.08],
        [0, -0.07],
      ].reverse(),
      72,
    ),
    VI,
    [1.8, 0.32, 0],
    0,
    1,
    'car',
  )
    .add(torus(0.338, 0.024, 6.2832, 64, 12), TE, [1.8, 0.145, 0], [HP, 0, 0], 1, 'car')
    .put(paint(ball(0.12, 3), hot('#8dfbff', 1.4)), 'lit', [[1.8, 0.215, 0], 0, [1, 0.7, 1]]);
  P.make(a, sl);
  P.make(new B(tn).add(cyl(0.19, 0.15, 0.12, 36, 0.03), TE, [0, 2.44, -0.82], 0, 1, 'car'));
  sl.userData.skip = 1;
  const bm = (P.ray = P.grp(1.8, 0.18, 0, sl)),
    bb = new B();
  bb.add(new THREE.CylinderGeometry(0.3, 0.66, 2.56, 44, 1, true), '#58e9ff', [0, -1.28, 0], 0, 1, 'soft');
  P.make(bb, bm);
  const rings = [0, 1, 2].map(() => {
    const g = P.make(new B().add(torus(1, 0.022, 6.2832, 52, 8), '#c8fbff', 0, [HP, 0, 0], 1, 'lit'), bm);
    return g;
  });
  bm.visible = false;
  P.yaw = HP;
  P.yt = HP;
  P.tick = (dt, t, S) => {
    P.cubeAt.forEach((g, i) => {
      if (!g.visible) return;
      const x = g.position.x,
        z = g.position.z;
      g.position.y = P.liq.at(x, z) + 0.02 + Math.sin(t * 1.7 + i) * 0.015;
      g.rotation.x = P.liq.az * -1 + Math.sin(t * 1.3 + i * 2) * 0.06;
      g.rotation.z = P.liq.ax + Math.cos(t * 1.1 + i) * 0.06;
    });
    P.yaw += (P.yt - P.yaw) * Math.min(1, dt * 4.5);
    sl.rotation.y = P.yaw;
    sl.position.y = 2.44;
    liq.tick(dt, t, S);
    if (bm.visible)
      rings.forEach((g, i) => {
        const u = 1 - ((t * 0.7 + i / 3) % 1);
        g.position.y = -2.5 * u;
        const r = lerp(0.31, 0.655, u);
        g.scale.set(r, 1, r);
      });
    J.forEach((g) => {
      if (g.visible) {
        const h = liq.at(g.position.x, g.position.z);
        g.position.y = lerp(g.position.y, h - 0.03 + (P.nc ? 0.17 : 0), Math.min(1, dt * 9));
        g.rotation.set(
          liq.az * 0.8 + Math.sin(t * 1.1 + g.userData.s) * 0.12,
          t * 0.15 + g.userData.s,
          -liq.ax * 0.8 + Math.cos(t * 0.9 + g.userData.s) * 0.12,
        );
      }
    });
  };
  P.grab = [1.8 * U, 0, -0.82 * U];
  P.hop = [0, 3.0, -0.3];
  P.cam = [1.3, 2.0, -0.5];
  P.seat = [0, 1.18, sz * U - 0.1];
  P.exit = [2.1, 0, 2.6];
  P.who = 'alien';
  P.jump = 0.8;
  P.tail = 3.3;
  P.noLid = 1;
  P.out = [1.95, -3.2];
  const ty = new B(tn),
    W = { ty: w, rim: w2, r: 0.45, w: 0.67, R0: 0.26, flat: 1 };
  P.axle(W, 0.88, 1.62, 1);
  P.axle(W, 0.88, -0.42);
  P.axle(W, 0.88, -1.72);
  P.wheels.forEach((q) => {
    q.sp.children[0].rotation.z = 0;
    q.opt.forEach((o, i) => {
      if (i) o.rotation.z = HP;
    });
  });
  P.tick(0.01, 0, {});
  mud(P);
  return P;
}
// ============ Ракета
export function rocket(rims) {
  const RD = '#f0392e',
    WH = '#f7f8fb',
    OR = '#ff9a1f',
    NV = '#27407c',
    tn = { [WH]: 'm1', [RD]: 'm2' },
    P = rig(WH, RD, tn, rims),
    T = P.root,
    b = new B(tn),
    Y = 1.43;
  // rear stage
  const h = new Hull([
    [-2.3, Y, 0.56, 0.52, 2.2],
    [-2.05, Y, 0.75, 0.7, 2.2],
    [-1.5, Y, 0.9, 0.81, 2.3],
    [-0.6, Y, 0.94, 0.83, 2.3],
    [0.2, Y, 0.93, 0.82, 2.3],
    [0.5, Y, 0.86, 0.76, 2.3],
    [0.6, Y, 0.74, 0.66, 2.2],
  ]);
  b.put(h.geo(0, 1, RD), 'car').put(h.geo(1, 6, WH), 'car');
  b.put(h.ring(-2.05, 0.045, MT, 1), 'metal')
    .put(h.ring(-1.42, 0.05, RD, 1), 'car')
    .put(h.ring(-1.28, 0.022, OR, 1.004), 'car')
    .put(h.ring(0.5, 0.04, RD, 1), 'car');
  // front stage: cockpit and nose
  const f = new Hull([
    [1.44, Y, 0.7, 0.62, 2.2],
    [1.52, Y, 0.82, 0.73, 2.2],
    [1.75, Y, 0.82, 0.73, 2.2],
    [2.05, Y - 0.03, 0.66, 0.58, 2.15],
    [2.36, Y - 0.08, 0.4, 0.35, 2.1],
    [2.58, Y - 0.12, 0.16, 0.14, 2],
    [2.66, Y - 0.13, 0.03, 0.03, 2],
  ]);
  f.mid = 0.3;
  b.put(f.geo(0, 3, WH), 'car')
    .put(f.geo(3, 6, RD), 'car')
    .put(f.ring(2.05, 0.035, MT, 1), 'metal')
    .put(f.ring(1.52, 0.035, RD, 1), 'car')
    .add(ball(0.065, 3), OR, [0, Y - 0.13, 2.68], 0, 1, 'car');
  // the waist between the stages: core, struts and pipes
  b.add(cyl(0.42, 0.42, 1.0, 40, 0.02), NV, [0, Y, 1.02], [HP, 0, 0], 1, 'car');
  for (const z of [0.8, 1.02, 1.24]) b.add(torus(0.425, 0.028, 6.2832, 44, 10), MT, [0, Y, z], 0, 1, 'metal');
  for (const a of [0.75, 2.39, 3.9, 5.5])
    b.add(
      tube(
        [
          [Math.cos(a) * 0.5, Y + Math.sin(a) * 0.5, 0.55],
          [Math.cos(a) * 0.47, Y + Math.sin(a) * 0.47, 1.02],
          [Math.cos(a) * 0.5, Y + Math.sin(a) * 0.5, 1.5],
        ],
        0.035,
        10,
        14,
      ),
      OR,
      0,
      0,
      1,
      'car',
    );
  for (const z of [-0.86, -0.24])
    rim(
      b,
      h,
      'side',
      [
        [z - 0.2, 1.36],
        [z + 0.2, 1.36],
        [z + 0.2, 1.76],
        [z - 0.2, 1.76],
      ],
      OR,
      '#2a86b8',
      { n: 2, off: 0.05, hole: 0.78 },
    );
  sides(
    b,
    h,
    [
      [-1.15, 1.03],
      [0.4, 1.03],
      [0.4, 1.13],
      [-1.15, 1.13],
    ],
    NV,
    { n: 8, off: 0.012 },
  );
  rim(
    b,
    f,
    'side',
    [
      [1.56, 1.36],
      [1.88, 1.38],
      [1.86, 1.64],
      [1.56, 1.68],
    ],
    RD,
    '#1c4a73',
    { n: 4, off: 0.035 },
  );
  {
    const s = [];
    for (let i = 0; i < 10; i++) {
      const a = i * 0.6283 + HP,
        q = i % 2 ? 0.07 : 0.155;
      s.push([Math.cos(a) * q, Math.sin(a) * q]);
    }
    both(b, paint(ext(poly(s, 0.02), 0.035, 0.01, 2).rotateY(HP), OR), 'car', [[0.925, 1.56, 0.2], [0, 0, 0.12], 1]);
  }
  // hatch over the hopper
  const z0 = -0.42,
    z1 = 0.44,
    zm = (z0 + z1) / 2;
  b.put(
    h.patch(
      'top',
      [
        [z0 + 0.03, 0.36],
        [z1 - 0.03, 0.36],
        [z1 - 0.03, -0.36],
        [z0 + 0.03, -0.36],
      ],
      '#1a2136',
      { off: 0.012, n: 7 },
    ),
    'matte',
  ).put(
    h.patch(
      'top',
      [
        [z0 - 0.05, 0.44],
        [z1 + 0.05, 0.44],
        [z1 + 0.05, -0.44],
        [z0 - 0.05, -0.44],
      ],
      RD,
      { off: 0.05, n: 7, hole: 0.87 },
    ),
    'car',
  );
  const hx = -0.44,
    hy = Y + 0.76,
    ld = P.grp(hx, hy, 0),
    lid = new B(tn),
    lg = h.patch(
      'top',
      [
        [z0, 0.4],
        [z1, 0.4],
        [z1, -0.4],
        [z0, -0.4],
      ],
      WH,
      { off: 0.062, n: 7, sk: 0.02 },
    );
  lid.put(lg, 'car');
  {
    const q = lg.clone(),
      a = q.attributes,
      sw = (p) => {
        for (let i = 0; i < p.length; i += 9)
          for (let j = 0; j < 3; j++) {
            const e = p[i + 3 + j];
            p[i + 3 + j] = p[i + 6 + j];
            p[i + 6 + j] = e;
          }
      };
    sw(a.position.array);
    sw(a.normal.array);
    for (let i = 0; i < a.normal.array.length; i++) a.normal.array[i] *= -1;
    q.translate(0, -0.03, 0);
    lid.put(paint(q, OR), 'car');
  }
  P.make(lid, ld, -hx, -hy, 0);
  for (const z of [-0.24, 0.26]) b.add(cyl(0.04, 0.04, 0.14, 18, 0.01), MT, [hx, hy + 0.02, z], [HP, 0, 0], 1, 'metal');
  P.hatchK = (k) => (ld.rotation.z = 2.35 * k);
  P.stT.push(ld);
  {
    const L = [];
    for (const s of [1, -1])
      for (let i = 0; i < 7; i++) {
        const z = 0.36 - i * 0.37,
          [t, a] = h.loc('side', z, Y + 0.47),
          q = h.pt(t, a),
          n = h.nor(t, a);
        L.push([s * (q.x + n.x * 0.02), q.y + n.y * 0.02, q.z, '#ff7a1a']);
      }
    const Q = P.bulbs(L, 0.05);
    P.flash = (t, on, dt) =>
      Q.forEach((q, j) => {
        const i = j % 7,
          w = (t * 12 - i) % 7;
        P.lit(q, on ? Math.max(0.05, 1 - (w < 0 ? w + 7 : w) * 0.36) : 0, dt);
      });
  }
  // fins
  const fin = poly(
      [
        [-0.05, 0],
        [-1.02, 0.0],
        [-1.42, 0.86, 0.12],
        [-1.02, 0.9, 0.16],
        [-0.55, 0.42, 0.3],
      ],
      0.04,
    ),
    F = paint(side(fin, 0.11, 0.045, 5, 10), RD),
    F2 = paint(
      side(
        poly(
          [
            [-0.62, 0.4, 0.1],
            [-1.24, 0.4],
            [-1.42, 0.86, 0.12],
            [-1.02, 0.9, 0.16],
          ],
          0.04,
        ),
        0.125,
        0.05,
        5,
        10,
      ),
      OR,
    );
  for (const a of [0, 1.32, -1.32])
    for (const g of [F, F2])
      b.put(
        g,
        'car',
        new THREE.Matrix4()
          .makeTranslation(0, Y, -1.1)
          .multiply(new THREE.Matrix4().makeRotationZ(a))
          .multiply(new THREE.Matrix4().makeTranslation(0, 0.62, 0)),
      );
  // engine on a hinge = tailgate; the flame grows with speed
  const eg = P.grp(-0.5, 0, -2.3),
    e = new B(tn);
  e.add(
    lathe(
      [
        [0.36, 0.06],
        [0.4, 0.03],
        [0.44, -0.02],
        [0.56, -0.24],
        [0.62, -0.38],
        [0.575, -0.38],
        [0.5, -0.24],
        [0.38, -0.02],
        [0, 0.0],
      ],
      56,
    ),
    '#8c96a8',
    [0, Y, -2.34],
    [HP, 0, 0],
    1,
    'metal',
  ).add(cyl(0.52, 0.52, 0.05, 48, 0.015), RD, [0, Y, -2.33], [HP, 0, 0], 1, 'car');
  for (const [z, q] of [
    [-2.38, 0.455],
    [-2.5, 0.52],
    [-2.7, 0.612],
  ])
    e.add(torus(q, 0.024, 6.2832, 56, 10), z < -2.6 ? OR : DK, [0, Y, z], 0, 1, 'car');
  P.make(e, eg, 0.5, 0, 2.3);
  b.add(new THREE.CircleGeometry(0.5, 40), '#3a1a16', [0, Y, -2.303], [0, Math.PI, 0], 1, 'matte').add(
    cyl(0.045, 0.045, 0.5, 16, 0.01),
    MT,
    [-0.53, Y, -2.3],
    0,
    1,
    'metal',
  );
  // the jet: a white-blue core inside a soft blue plume
  const fl = P.grp(0.5, Y, -0.1, eg),
    jet = (pts, a, z, k, m) =>
      P.make(
        new B().put(
          paint(lathe(pts, 48), (p) => mixc(a, z)(clamp(-p.y / 0.95, 0, 1)).multiplyScalar(k)),
          m,
          [0, [HP, 0, 0], 1],
        ),
        fl,
      );
  const JB = [];
  for (const [C1, C2, C3, C4] of [
    ['#39a8ff', '#2b4dff', '#e9fbff', '#4fb4ff'],
    ['#ffb52e', '#ff4d1a', '#fffbe0', '#ffc93a'],
  ]) {
    const s0 = fl.children.length;
    jet(
      [
        [0, -1.25],
        [0.05, -1.1],
        [0.17, -0.8],
        [0.3, -0.46],
        [0.38, -0.16],
        [0.36, 0.03],
        [0, 0.04],
      ],
      C1,
      C2,
      1.1,
      'soft',
    );
    jet(
      [
        [0, -0.92],
        [0.03, -0.82],
        [0.11, -0.58],
        [0.2, -0.32],
        [0.25, -0.1],
        [0.23, 0.04],
        [0, 0.05],
      ],
      C3,
      C4,
      1.35,
      'lit',
    );
    JB.push(
      fl.children.slice(s0).map((g, i) => {
        const m = [];
        g.traverse((o) => {
          if (o.isMesh) {
            o.material = o.material.clone();
            o.material.transparent = true;
            o.material.depthWrite = false;
            m.push(o.material);
          }
        });
        return { g, m, o: i ? 1 : 0.42 };
      }),
    );
  }
  const dia = [0, 1, 2].map((i) => {
    const g = P.make(new B().put(paint(ball(0.1 - i * 0.022, 3), hot('#ffffff', 1.3)), 'lit', [0, 0, [1, 1, 1.5]]), fl);
    g.position.z = -0.3 - i * 0.24;
    return g;
  });
  fl.userData.skip = 1;
  P.tick = (dt, t, S) => {
    const y = clamp(0.5 + Math.sin(t * (S.boost ? 3.2 : 1.1)) * 1.1, 0, 1);
    JB.forEach((L, i) =>
      L.forEach((q) => {
        const a = i ? y : 1 - y;
        q.g.visible = a > 0.02;
        q.m.forEach((m) => (m.opacity = q.o * a));
      }),
    );
    const k = S.mode === 'garage' ? 0.75 : clamp(Math.abs(S.v || 0) / 12, 0, 1) * 0.7 + (S.boost ? 0.9 : 0) + (S.gas ? 0.2 : 0);
    P.fk = lerp(P.fk || 0, k, Math.min(1, dt * 7));
    fl.visible = P.fk > 0.06;
    const q = 1 + Math.sin(t * 47) * 0.07 + Math.sin(t * 31) * 0.05;
    fl.scale.set(Math.min(1, 0.5 + P.fk * 0.5), Math.min(1, 0.5 + P.fk * 0.5), Math.max(0.05, P.fk * q));
  };
  P.gateK = (k) => (eg.rotation.y = 1.95 * k);
  // chassis, fenders, bumper
  const ch = new Hull([
    [-2.12, 0.7, 0.5, 0.12, 5],
    [-1.95, 0.7, 0.6, 0.17, 6],
    [1.9, 0.7, 0.6, 0.17, 6],
    [2.12, 0.7, 0.48, 0.12, 5],
  ]);
  b.put(ch.geo(0, 3, DK, 6, 40), 'car');
  for (const z of [1.67, -0.38, -1.52]) fender(b, 0.9, z, 0.46, 0.575, 0.36, NV, 0.12, Math.PI - 0.12, 0.06);
  const bp = new Hull([
    [2.17, 0.72, 0.74, 0.14, 4],
    [2.27, 0.72, 0.82, 0.17, 4],
    [2.42, 0.72, 0.74, 0.14, 4],
    [2.5, 0.72, 0.5, 0.07, 3],
  ]);
  b.put(bp.geo(0, 3, NV, 8, 48), 'car');
  for (const s of [1, -1]) lamp(b, [s * 0.52, 0.74, 2.51], 0.11, MT);
  b.add(box(0.66, 0.1, 0.06, 0.03, 3), OR, [0, 0.7, 2.495], 0, 1, 'car');
  tail(b, 0.52, 0.78, -2.12);
  // deck in the waist: the arm stands on it
  b.both(box(0.46, 0.1, 0.74, 0.03, 3), DK, [0.8, 0.73, 1.03], 0, 1, 'car')
    .both(box(0.3, 0.46, 0.5, 0.05, 3), DK, [0.38, 0.84, 1.02], 0, 1, 'car')
    .both(box(0.34, 0.3, 1.6, 0.06, 3), DK, [0.34, 0.9, -0.7], 0, 1, 'car')
    .both(box(0.3, 0.3, 0.4, 0.06, 3), DK, [0.3, 0.9, 1.8], 0, 1, 'car');
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat = [P.inner.children.at(-1)];
  // glass canopy: opens forward-up, the astronaut climbs out
  const cz = 1.7,
    cy = 2.17,
    cg = P.grp(0, cy, cz - 0.53),
    cb = new B(tn);
  cb.add(new THREE.SphereGeometry(0.54, 64, 32, 0, 6.2832, 0, HP), '#d5f1ff', [0, 0, 0.53], 0, [1, 1.26, 1], 'clear').add(
    torus(0.54, 0.042, 6.2832, 72, 14),
    RD,
    [0, 0, 0.53],
    [HP, 0, 0],
    1,
    'car',
  );
  P.make(cb, cg);
  {
    const q = new B(tn);
    q.add(cyl(0.62, 0.53, 0.32, 64, 0.02), WH, [0, cy - 0.16, cz], 0, 1, 'car')
      .add(cyl(0.5, 0.5, 0.02, 56), NV, [0, cy + 0.0, cz], 0, 1, 'matte')
      .add(cyl(0.045, 0.045, 0.3, 16, 0.01), MT, [0, cy, cz - 0.57], [0, 0, HP], 1, 'metal');
    P.make(q);
  }
  P.doorK = (k) => (cg.rotation.x = -1.75 * k);
  cg.userData.skip = 1;
  addArm(T, P, P.body);
  P.armMat.color.set(OR);
  setArm(P, POSE.stow);
  P.arm.claws.forEach((c) => c.children.forEach((q, i) => (q.visible = !i)));
  P.stT.push();
  P.beam.visible = false;
  P.beam.userData.off = 1;
  P.hop = [0, 2.7, 0.02];
  P.seat = [0, 1.56, 2.06];
  P.exit = [2.0, 0, 2.3];
  P.who = 'astro';
  P.std = 1;
  P.jump = 1.1;
  const W = wheel(0.46, 0.36, { rim: RD, hub: WH }, tn);
  P.axle(W, 0.9, 1.67, 1);
  P.axle(W, 0.9, -0.38);
  P.axle(W, 0.9, -1.52);
  P.tick(0.01, 0, {});
  wells(P, P.stat || [P.stT[0]]);
  mud(P);
  return P;
}
// ============ Трактор с прицепом
export function tractor(rims) {
  const RD = '#d9372b',
    CR = '#fff0cf',
    WD = ['#c08a4e', '#b27a40', '#cc9a5e', '#a87238'],
    IR = '#59606e',
    tn = { [RD]: 'm1', [CR]: 'm2' },
    P = rig(RD, CR, tn, rims),
    T = P.root;
  let b = new B(tn);
  // bonnet
  const h = new Hull([
    [0.86, 1.22, 0.4, 0.4, 4],
    [1.0, 1.22, 0.42, 0.42, 4],
    [1.9, 1.19, 0.39, 0.39, 4],
    [2.22, 1.17, 0.37, 0.37, 4],
    [2.36, 1.16, 0.33, 0.33, 4],
    [2.4, 1.16, 0.26, 0.26, 4],
  ]);
  h.mid = 0.4;
  b.put(h.geo(0, 5, RD, 8), 'car');
  b.add(
    ext(
      poly(
        [
          [-0.255, 0.9],
          [0.255, 0.9],
          [0.255, 1.41],
          [-0.255, 1.41],
        ],
        0.12,
      ),
      0.09,
      0.03,
      5,
      14,
    ),
    CR,
    [0, 0, 2.385],
    0,
    1,
    'car',
  ).add(
    ext(
      poly(
        [
          [-0.21, 0.945],
          [0.21, 0.945],
          [0.21, 1.365],
          [-0.21, 1.365],
        ],
        0.09,
      ),
      0.02,
      0.006,
      2,
      12,
    ),
    BK,
    [0, 0, 2.428],
    0,
    1,
    'matte',
  );
  for (let i = -2; i <= 2; i++) b.add(box(0.026, 0.4, 0.03, 0.012, 3), MT, [i * 0.078, 1.155, 2.44], 0, 1, 'metal');
  sides(
    b,
    h,
    [
      [1.12, 1.02],
      [1.98, 1.02],
      [1.98, 1.3],
      [1.12, 1.3],
    ],
    CR,
    { off: 0.012, n: 6 },
  );
  for (let i = 0; i < 6; i++)
    sides(
      b,
      h,
      [
        [1.22 + i * 0.125, 1.08],
        [1.27 + i * 0.125, 1.08],
        [1.27 + i * 0.125, 1.24],
        [1.22 + i * 0.125, 1.24],
      ],
      BK,
      { off: 0.02, n: 4, sk: 0.01 },
      'matte',
    );
  b.put(
    h.patch(
      'top',
      [
        [1.0, 0.05],
        [2.25, 0.05],
        [2.25, -0.05],
        [1.0, -0.05],
      ],
      CR,
      { off: 0.012, n: 8 },
    ),
    'car',
  );
  b.add(box(0.52, 0.36, 1.5, 0.1, 4), DK, [0, 0.72, 1.45])
    .add(box(0.62, 0.5, 0.95, 0.12, 4), DK, [0, 0.78, 0.38])
    .add(cyl(0.09, 0.09, 1.44, 24, 0.01), IR, [0, 0.47, 2.02], [0, 0, HP])
    .add(box(1.0, 0.13, 0.16, 0.05, 3), DK, [0, 0.5, 2.02])
    .add(cyl(0.12, 0.12, 1.26, 32, 0.01), IR, [0, 0.82, 0.22], [0, 0, HP]);
  for (const s of [1, -1]) {
    b.add(
      tube(
        [
          [s * 0.33, 1.12, 2.1],
          [s * 0.48, 1.16, 2.14],
          [s * 0.54, 1.2, 2.2],
        ],
        0.028,
        10,
        12,
      ),
      DK,
    );
    lamp(b, [s * 0.54, 1.22, 2.27], 0.125, MT);
  }
  b.add(cyl(0.055, 0.055, 0.62, 24, 0.01), MT, [-0.24, 1.88, 1.62], 0, 1, 'metal')
    .add(cyl(0.085, 0.085, 0.36, 28, 0.03), IR, [-0.24, 1.86, 1.62], 0, 1, 'metal')
    .add(
      tube(
        [
          [-0.24, 2.16, 1.62],
          [-0.24, 2.28, 1.6],
          [-0.24, 2.34, 1.5],
        ],
        0.055,
        16,
        14,
      ),
      MT,
      0,
      0,
      1,
      'metal',
    );
  // driver's place
  b.add(box(1.02, 0.09, 0.98, 0.035, 3), RD, [0, 1.02, 0.3], 0, 1, 'car')
    .add(
      ext(
        poly(
          [
            [-0.44, 1.05],
            [0.44, 1.05],
            [0.4, 1.72, 0.1],
            [-0.4, 1.72, 0.1],
          ],
          0.06,
        ),
        0.13,
        0.04,
        4,
      ),
      RD,
      [0, 0, 0.86],
      0,
      1,
      'car',
    )
    .add(
      ext(
        poly(
          [
            [-0.27, 1.4],
            [0.27, 1.4],
            [0.25, 1.64],
            [-0.25, 1.64],
          ],
          0.05,
        ),
        0.03,
        0.01,
      ),
      BK,
      [0, 0, 0.79],
      0,
      1,
      'dark',
    );
  for (const x of [-0.15, 0.02, 0.16]) b.add(cyl(0.055, 0.055, 0.02, 24, 0.005), CR, [x, 1.53, 0.772], [HP, 0, 0], 1, 'car');
  b.add(
    tube(
      [
        [0, 1.45, 0.8],
        [0, 1.6, 0.62],
        [0, 1.64, 0.58],
      ],
      0.025,
      10,
      10,
    ),
    DK,
  );
  b.add(cyl(0.05, 0.07, 0.28, 20, 0.01), DK, [0, 1.18, 0.08])
    .add(
      lathe(
        [
          [0, 0],
          [0.17, 0.02],
          [0.25, 0.07],
          [0.24, 0.12],
          [0.12, 0.09],
          [0, 0.085],
        ],
        40,
      ),
      '#f0b33a',
      [0, 1.31, 0.06],
      0,
      [1, 1, 0.9],
      'car',
    )
    .add(
      ext(
        poly(
          [
            [-0.22, 0],
            [0.22, 0],
            [0.19, 0.26, 0.12],
            [-0.19, 0.26, 0.12],
          ],
          0.05,
        ),
        0.07,
        0.03,
        4,
      ),
      '#f0b33a',
      [0, 1.4, -0.15],
      [-0.18, 0, 0],
      1,
      'car',
    );
  // straw hat left on the seat
  // fenders, posts and roof
  fender(b, 0.86, 0.22, 0.8, 0.92, 0.46, RD, 0.25, Math.PI - 0.3, 0.06);
  for (const s of [1, -1]) {
    b.put(
      limb(
        [
          [s * 0.5, 1.1, 0.84],
          [s * 0.53, 1.8, 0.8],
          [s * 0.53, 2.4, 0.7],
        ],
        [0.032, 0.032],
        DK,
        14,
        20,
      ),
      'car',
    ).put(
      limb(
        [
          [s * 0.56, 1.7, -0.12],
          [s * 0.55, 2.05, -0.15],
          [s * 0.53, 2.42, -0.16],
        ],
        [0.032, 0.032],
        DK,
        14,
        20,
      ),
      'car',
    );
  }
  const rf = new Hull([
    [-0.46, 2.44, 0.52, 0.03, 4],
    [-0.38, 2.45, 0.68, 0.07, 4],
    [0.27, 2.49, 0.74, 0.1, 4],
    [0.92, 2.45, 0.68, 0.07, 4],
    [1.0, 2.44, 0.52, 0.03, 4],
  ]);
  b.put(rf.geo(0, 4, CR, 8), 'car');
  sides(
    b,
    rf,
    [
      [-0.3, 2.42],
      [0.84, 2.42],
      [0.84, 2.47],
      [-0.3, 2.47],
    ],
    RD,
    { off: 0.012, n: 8 },
  );
  b.add(cyl(0.1, 0.11, 0.05, 28, 0.01), BK, [0.38, 2.585, 0.27]).put(
    paint(
      lathe(
        [
          [0, 0.19],
          [0.05, 0.18],
          [0.085, 0.13],
          [0.095, 0],
        ].reverse(),
        28,
      ),
      '#ffa53a',
    ),
    'bc',
    [[0.38, 2.6, 0.27], 0, 1],
  );
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat = [P.inner.children.at(-1)];
  {
    const q = P.grp(0, 1.65, 0.57);
    q.rotation.x = HP * 0.55 - HP;
    P.swheel = P.grp(0, 0, 0, q);
    P.make(
      new B(tn)
        .add(torus(0.2, 0.024, 6.2832, 40, 10), BK)
        .add(box(0.03, 0.37, 0.03, 0.01), DK)
        .add(box(0.37, 0.03, 0.03, 0.01), DK)
        .add(cyl(0.05, 0.05, 0.04, 18, 0.01), RD, 0, [HP, 0, 0], 1, 'car'),
      P.swheel,
    );
  }
  // --- trailer: its own group on the tow hook, it trails behind in the bends
  const hz = -0.12,
    tr = new G3();
  tr.position.set(0, 0, hz * U);
  T.add(tr);
  const ti = new G3();
  ti.scale.setScalar(U);
  tr.add(ti);
  P.trail = { g: tr, z: hz * U, L: 2.0, a: 0 };
  P.bspd = 3.4;
  const zf = -0.6,
    L = 2.62,
    zc = zf - L / 2,
    zr = zf - L,
    fy = 1.0;
  b = new B(tn);
  b.both(box(0.1, 0.14, L - 0.05, 0.03, 3), IR, [0.42, 0.8, zc], 0, 1, 'car')
    .add(
      tube(
        [
          [0.38, 0.8, zf + 0.02],
          [0.14, 0.68, -0.24],
          [0, 0.6, -0.04],
        ],
        0.042,
        12,
        16,
      ),
      IR,
      0,
      0,
      1,
      'car',
    )
    .add(
      tube(
        [
          [-0.38, 0.8, zf + 0.02],
          [-0.14, 0.68, -0.24],
          [0, 0.6, -0.04],
        ],
        0.042,
        12,
        16,
      ),
      IR,
      0,
      0,
      1,
      'car',
    )
    .add(torus(0.075, 0.03, 6.2832, 28, 10), MT, [0, 0.6, 0.02], [HP, 0, 0], 1, 'metal')
    .add(cyl(0.028, 0.028, 0.24, 16, 0.006), IR, [0, 0.61, 0.02]);
  const ax = [zc - 0.02, zc - 0.94];
  for (const z of ax)
    b.add(cyl(0.055, 0.055, 1.5, 24, 0.01), IR, [0, 0.44, z], [0, 0, HP]).both(box(0.12, 0.34, 0.16, 0.03, 3), IR, [
      0.42,
      0.58,
      z,
    ]);
  tail(b, 0.62, 0.8, zr - 0.02);
  b.both(box(0.1, 0.1, 0.12, 0.02), IR, [0.62, 0.8, zr + 0.04]).add(box(1.3, 0.06, 0.06, 0.02), IR, [0, 0.8, zr + 0.05]);
  P.make(b, ti);
  // the box tips back on a hinge over the rear axle
  const bed = P.grp(0, 0.92, zr + 0.1, ti),
    by = -0.92,
    bz = -(zr + 0.1);
  b = new B(tn);
  for (let i = 0; i < 7; i++) b.add(box(0.27, 0.07, L - 0.02, 0.018, 2), WD[i % 4], [-0.84 + i * 0.28, fy, zc], 0, 1, 'matte');
  const H4 = [1.165, 1.4, 1.635, 1.87];
  H4.forEach((y, j) => {
    for (const s of [1, -1])
      b.add(
        box(0.065, 0.215, L, 0.022, 2),
        WD[(j + (s > 0 ? 0 : 2)) % 4],
        [s * (0.985 + j * 0.012), y, zc],
        [0, 0, s * -0.05],
        1,
        'matte',
      );
    b.add(box(1.86 + j * 0.024, 0.215, 0.065, 0.022, 2), WD[(j + 1) % 4], [0, y, zf - 0.045], 0, 1, 'matte');
  });
  for (const s of [1, -1])
    for (const z of [zf - 0.12, zc + 0.3, zc - 0.42, zr + 0.16]) {
      b.add(box(0.05, 1.0, 0.11, 0.02, 3), IR, [s * 1.06, 1.49, z], [0, 0, s * -0.05], 1, 'car');
      for (const y of H4) b.add(ball(0.022, 2), MT, [s * (1.073 + (y - 1.165) * 0.05), y, z], 0, 1, 'metal');
    }
  b.add(box(0.03, 0.34, 0.46, 0.012), '#8fb7c9', [1.105, 1.54, zc + 0.72], [0.04, 0, -0.05], 1, 'car');
  for (const [y, z] of [
    [1.41, 0.92],
    [1.67, 0.9],
    [1.4, 0.54],
    [1.66, 0.53],
  ])
    b.add(ball(0.016, 1), MT, [1.125, y, zc + z], 0, 1, 'metal');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832;
    b.both(
      ball(0.075, 2),
      '#fff7e6',
      [1.072, 1.53 + Math.cos(a) * 0.125, zc - 0.06 + Math.sin(a) * 0.125],
      [0, 0, -0.05],
      [0.18, 1, 1],
      'car',
    );
  }
  b.both(ball(0.075, 2), '#ffc02e', [1.082, 1.53, zc - 0.06], 0, [0.3, 1, 1], 'car');
  // a little straw on the floor, the rubbish lies on top and can be seen
  b.add(box(1.88, 0.12, L - 0.14, 0.05, 2), '#d9a93c', [0, 1.07, zc], 0, 1, 'matte');
  for (let i = 0; i < 260; i++) {
    const a = rr(0, 6.28);
    b.blade(
      [rr(-0.86, 0.86), 1.12, zc + rr(-1.2, 1.2)],
      [Math.cos(a), rr(0.1, 0.6), Math.sin(a)],
      rr(0.14, 0.3),
      0.014,
      ['#f4cf66', '#e3b448', '#ffe08a', '#cf9a36'][i % 4],
    );
  }
  const px = 0.74,
    pz = zf - 0.17;
  b.put(
    limb(
      [
        [px, 1.04, pz],
        [px + 0.01, 2.0, pz + 0.015],
        [px, 2.98, pz],
      ],
      [0.095, 0.085, 0.078],
      (p) => mixc('#8a5a2c', '#b98249')(0.5 + 0.5 * Math.sin(p.y * 3)),
      18,
      26,
    ),
    'matte',
  );
  b.add(cyl(0.075, 0.075, 0.26, 24, 0.01), '#e0bf85', [px, 1.62, pz - 0.2], [HP, 0, 0], 1, 'matte');
  for (const z of [0.075, 0.325]) b.add(cyl(0.12, 0.12, 0.03, 28, 0.01), RD, [px, 1.62, pz - z], [HP, 0, 0], 1, 'car');
  b.add(
    tube(
      [
        [px, 1.62, pz - 0.33],
        [px, 1.62, pz - 0.4],
        [px - 0.1, 1.78, pz - 0.4],
        [px - 0.1, 1.78, pz - 0.52],
      ],
      0.018,
      8,
      20,
    ),
    DK,
  );
  rope(b, [px, 2.96, pz - 0.11], [px, 1.66, pz - 0.2], 0.015);
  P.make(b, bed, 0, by, bz);
  P.stT.push(bed.children.at(-1));
  // tailboard
  const gt = P.grp(0, 1.02 + by, zr + 0.02 + bz, bed);
  b = new B(tn);
  H4.forEach((y, j) => b.add(box(1.86 + j * 0.024, 0.215, 0.065, 0.022, 2), WD[(j + 3) % 4], [0, y - 1.02, 0], 0, 1, 'matte'));
  for (const s of [1, -1]) {
    b.add(box(0.1, 0.9, 0.035, 0.012, 2), IR, [s * 0.7, 0.48, -0.045], 0, 1, 'car')
      .add(cyl(0.036, 0.036, 0.18, 16, 0.008), MT, [s * 0.7, 0.0, -0.03], [0, 0, HP], 1, 'metal')
      .add(box(0.1, 0.2, 0.05, 0.02), RD, [s * 0.86, 0.74, -0.055], 0, 1, 'car')
      .add(cyl(0.018, 0.018, 0.16, 12, 0.004), MT, [s * 0.86, 0.74, -0.09], [0, 0, HP], 1, 'metal');
    for (const y of [0.15, 0.38, 0.61, 0.84]) b.add(ball(0.02, 1), MT, [s * 0.7, y, -0.065], 0, 1, 'metal');
  }
  P.make(b, gt);
  // rubbish in the trailer
  P.ex = 0;
  const J = junk(30, 1.0);
  P.slots = J.map((o, i) => {
    const l = Math.floor(i / 12),
      k = i % 12,
      g = P.grp(
        -0.62 + (k % 4) * 0.41 + rr(-0.07, 0.07),
        1.27 + l * 0.2 + by,
        zc + bz + (Math.floor(k / 4) - 1) * 0.72 + rr(-0.16, 0.16) - (l ? 0.1 : 0),
        bed,
      );
    o.position.y = -0.05;
    g.add(o);
    g.visible = false;
    return g;
  });
  P.shelf(
    [-0.85, -0.28, 0.29, 0.86].flatMap((z, i) =>
      [-0.56, 0, 0.56].map((x, j) => [x, 1.27 + by, zc + bz + z, ((i * 3 + j) % 4) * 0.05 - 0.07]),
    ),
    0.84,
    bed,
    (n) => P.slots.forEach((g) => (g.position.y = (g.userData.y ??= g.position.y) + (n ? 0.4 : 0))),
  );
  P.shown = 0;
  P.fillK = (f) => {
    const n = Math.min(30, Math.round(f * 30) + P.ex);
    P.slots.forEach((g, i) => (g.visible = i < n));
    P.shown = n;
  };
  // crane: the boom turns on the post, the hook hangs on a rope
  const sl = (P.boom = P.grp(px, 2.98 + by, pz + bz, bed)),
    lf = P.grp(0, 0, 0, sl),
    R = (P.reach = 5.0);
  P.make(
    new B(tn)
      .add(cyl(0.11, 0.11, 0.08, 28, 0.015), IR, [0, 0.03, 0], 0, 1, 'car')
      .both(box(0.05, 0.2, 0.2, 0.02, 3), IR, [0.0, 0.14, 0.095], 0, 1, 'car')
      .add(box(0.18, 0.22, 0.045, 0.02, 3), IR, [0, 0.14, 0.1], 0, 1, 'car')
      .add(box(0.18, 0.22, 0.045, 0.02, 3), IR, [0, 0.14, -0.1], 0, 1, 'car')
      .add(cyl(0.035, 0.035, 0.28, 18, 0.008), MT, [0, 0.17, 0], [HP, 0, 0], 1, 'metal'),
    sl,
  );
  lf.position.y = 0.17;
  b = new B(tn);
  b.put(
    limb(
      [
        [-0.26, -0.01, 0],
        [0.1, 0.0, 0],
        [0.7, 0.03, 0],
        [R, 0.02, 0],
      ],
      [0.078, 0.078, 0.07, 0.058],
      '#b07a41',
      18,
      26,
    ),
    'matte',
  );
  for (let i = 0; i < 4; i++)
    b.add(torus(0.086, 0.017, 6.2832, 24, 8), '#e0bf85', [0.14 + i * 0.034, 0.004, 0], [0, HP, 0], 1, 'matte').add(
      torus(0.068, 0.016, 6.2832, 24, 8),
      '#e0bf85',
      [R - 0.26 + i * 0.03, 0.024, 0],
      [0, HP, 0],
      1,
      'matte',
    );
  b.add(cyl(0.085, 0.085, 0.05, 28, 0.012), RD, [R - 0.02, -0.05, 0], [HP, 0, 0], 1, 'car').add(
    torus(0.085, 0.016, 6.2832, 28, 8),
    MT,
    [R - 0.02, -0.05, 0],
    0,
    1,
    'metal',
  );
  rope(b, [R - 0.06, 0.035, 0.0], [0.0, 0.11, 0.0], 0.015);
  P.make(b, lf);
  const tip = (P.tip = P.grp(R, -0.05, 0, lf)),
    rp = P.make(new B().add(cyl(0.016, 0.016, 1, 10).translate(0, -0.5, 0), '#c9a56a', 0, 0, 1, 'matte'), tip),
    hk = (P.hook = P.grp(0, -0.7, 0, tip));
  P.make(
    new B(tn)
      .add(
        lathe(
          [
            [0, -0.05],
            [0.06, -0.03],
            [0.075, 0.04],
            [0.05, 0.11],
            [0, 0.12],
          ],
          28,
        ),
        RD,
        [0, -0.1, 0],
        0,
        1,
        'car',
      )
      .add(torus(0.075, 0.024, 4.4, 28, 10), MT, [0, -0.235, 0], [0, 0, 2.7], 1, 'metal'),
    hk,
  );
  const sg = (P.sling = P.make(
    (() => {
      const q = new B(tn);
      for (const s of [1, -1]) {
        q.put(
          limb(
            [
              [0, -0.29, 0],
              [0, -0.34, s * 0.1],
              [0, -0.42, s * 0.4],
              [0, -0.6, s * 0.425],
              [0, -0.87, s * 0.425],
            ],
            [0.016, 0.016],
            '#c9a56a',
            8,
            24,
          ),
          'matte',
        );
        q.add(cyl(0.06, 0.06, 0.1, 20, 0.012), RD, [0, -0.87, s * 0.39], [HP, 0, 0], 1, 'car');
      }
      return q;
    })(),
    hk,
  ));
  sg.visible = false;
  const bh = (P.bh = P.grp(0, -0.87, 0, hk));
  P.yaw = HP;
  P.ln = 0.55;
  P.lt = 0.55;
  P.yt = HP;
  P.lu = 0;
  P.lut = 0;
  P.sw = 0;
  P.sv = 0;
  sl.userData.skip = 1;
  P.tick = (dt, t, S) => {
    P.yaw += (P.yt - P.yaw) * Math.min(1, dt * 4);
    P.ln += (P.lt - P.ln) * Math.min(1, dt * 6);
    P.lu += (P.lut - P.lu) * Math.min(1, dt * 6);
    sl.rotation.y = P.yaw;
    lf.rotation.z = P.lu;
    const n = Math.max(1, Math.ceil(dt / 0.012)),
      d = dt / n;
    for (let i = 0; i < n; i++) {
      P.sv += (-P.sw * 34 - P.sv * 1.6) * d;
      P.sw += P.sv * d;
    }
    P.sv += S.kick || 0;
    P.sw = clamp(P.sw, -0.5, 0.5);
    S.kick = 0;
    tip.rotation.set(0, 0, P.sw - P.lu);
    rp.scale.y = P.ln;
    hk.position.y = -P.ln;
  };
  P.gateK = (k) => (gt.rotation.x = -1.9 * k);
  P.tipK = (k) => (bed.rotation.x = -0.42 * k);
  P.noLid = 1;
  P.back = 3.98;
  P.tail = 3.98;
  const gx = px + R;
  P.grab = [gx * U, 0, pz * U];
  P.hop = [0, 1.75, zc * U];
  P.tz = zc * U;
  P.cam = [1.2, 2.2, -1.1];
  P.out = [1.45, -4.05];
  P.seat = [0, 0.97, 0.09];
  P.exit = [2.0, 0, 1.55];
  P.who = 'farmer';
  P.pz = pz;
  const WB = wheel(0.8, 0.44, { farm: 1, lugs: 18, rim: CR, hub: RD, k: 0.58 }, tn),
    WF = wheel(0.46, 0.27, { rim: CR, hub: RD }, tn),
    WT = wheel(0.43, 0.26, { rim: CR, hub: RD }, tn);
  P.axle(WF, 0.72, 2.02, 1);
  P.axle(WB, 0.86, 0.22);
  const n0 = P.wheels.length;
  for (const z of ax) P.axle(WT, 0.88, z, 0, tr);
  P.wheels.slice(n0).forEach((w) => (w.oz = hz * U));
  P.tick(0.01, 0, {});
  mud(P);
  return P;
}
// ============ Динозавр
export function dino(rims) {
  const G = '#4fbf4a',
    G2 = '#2f9a45',
    CR = '#fff0b8',
    OR = '#ff8a2a',
    tn = { [G]: 'm1', [G2]: 'm2' },
    P = rig(G, G2, tn, rims),
    T = P.root,
    b = new B(tn);
  const h = new Hull([
    [-3.05, 1.98, 0.05, 0.05, 2],
    [-2.85, 1.8, 0.15, 0.15, 2],
    [-2.5, 1.6, 0.32, 0.3, 2.1],
    [-2.1, 1.5, 0.58, 0.54, 2.2],
    [-1.5, 1.5, 0.86, 0.76, 2.4],
    [-0.7, 1.52, 0.98, 0.86, 2.5],
    [0.2, 1.5, 0.98, 0.84, 2.6],
    [1.0, 1.44, 0.92, 0.74, 2.8],
    [1.65, 1.36, 0.8, 0.6, 2.8],
    [2.05, 1.3, 0.6, 0.44, 2.6],
    [2.2, 1.28, 0.34, 0.24, 2.3],
    [2.24, 1.28, 0.06, 0.05, 2],
  ]);
  h.mid = 0.6;
  const belly = (q, t0, t1) => {
      const g = twoTone(h.geo(t0, t1, '#ffffff', 8, 60), 1.06, CR, '#ffffff'),
        a = g.attributes,
        lo = [],
        hi = [];
      for (let i = 0; i < a.color.count; i += 3) (a.color.getZ(i) < 0.97 ? lo : hi).push(i);
      for (const [L, c] of [
        [lo, CR],
        [hi, G],
      ]) {
        if (!L.length) continue;
        const e = new THREE.BufferGeometry();
        for (const k of ['position', 'normal']) {
          const A = new Float32Array(L.length * 9);
          L.forEach((s, i) => A.set(a[k].array.subarray(s * 3, s * 3 + 9), i * 9));
          e.setAttribute(k, new THREE.BufferAttribute(A, 3));
        }
        q.put(paint(e, c), 'car');
      }
    },
    tz = -2.08,
    tt = h.tz(tz),
    tl = new B(tn);
  belly(b, tt, 11);
  belly(tl, 0, tt);
  // cab glass
  rim(
    b,
    h,
    'front',
    [
      [-0.6, 1.4],
      [0.6, 1.4],
      [0.52, 1.8],
      [-0.52, 1.8],
    ],
    G2,
    GL,
    { n: 5, off: 0.04, hole: 0.9 },
  );
  rim(
    b,
    h,
    'side',
    [
      [0.78, 1.42],
      [1.5, 1.38],
      [1.36, 1.74],
      [0.78, 1.84],
    ],
    G2,
    GL,
    { n: 5, off: 0.04, hole: 0.88 },
  );
  sides(
    b,
    h,
    [
      [0.62, 1.05],
      [0.67, 1.05],
      [0.67, 1.9],
      [0.62, 1.9],
    ],
    G2,
    { off: 0.006, n: 8, sk: 0.01 },
  );
  // spots
  for (const [z, y, r] of [
    [-0.1, 1.86, 0.17],
    [-0.62, 1.6, 0.22],
    [-1.18, 1.88, 0.15],
    [-1.32, 1.44, 0.13],
    [-1.82, 1.66, 0.11],
    [0.28, 1.5, 0.12],
  ])
    sides(
      b,
      h,
      [
        [z - r, y - r * 0.85],
        [z + r, y - r * 0.85],
        [z + r, y + r * 0.85],
        [z - r, y + r * 0.85],
      ],
      G2,
      { off: 0.01, n: 2, sk: 0.012 },
    );
  // spikes: each one is a lamp, a wave of light runs from the head to the tail
  const inner0 = P.inner,
    tg0 = P.grp(0, 0, 0);
  const SPK = [];
  const sp = (z, k) => {
    const b2 = {
      put: (g, m, M) => {
        const q = P.make(new B(tn).put(g, m, M), z < tz ? tg0 : inner0),
          c = MAT.car.clone();
        c.emissive.set('#ff6a00');
        c.emissiveIntensity = 0;
        q.children.forEach((o) => {
          o.material = c;
          o.userData.skip = 1;
        });
        SPK.push([z, c]);
      },
    };
    const t = h.tz(z),
      p = h.pt(t, HP),
      n = h.nor(t, HP);
    b2.put(
      paint(
        ext(
          poly(
            [
              [-0.17, -0.04],
              [0.17, -0.04],
              [0.0, 0.3, 0.05],
            ],
            0.03,
          ),
          0.1,
          0.042,
          5,
          8,
        ).rotateY(HP),
        OR,
      ),
      'car',
      new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), n), V3(k, k, k)),
    );
  };
  [
    [-0.05, 0.9],
    [-0.42, 1.0],
    [-0.8, 1.08],
    [-1.18, 1.1],
    [-1.54, 1.05],
    [-1.88, 0.95],
    [-2.18, 0.8],
    [-2.48, 0.64],
    [-2.72, 0.5],
  ].forEach((q) => sp(...q));
  // chassis, thighs over wheels, toes
  const ch = new Hull([
    [-2.25, 0.72, 0.46, 0.1, 5],
    [-2.1, 0.72, 0.58, 0.16, 6],
    [1.8, 0.72, 0.58, 0.16, 6],
    [2.0, 0.72, 0.46, 0.1, 5],
  ]);
  b.put(ch.geo(0, 3, DK, 6, 40), 'car');
  for (const z of [1.42, -0.42, -1.55]) fender(b, 0.92, z, 0.46, 0.6, 0.4, G2, 0.05, Math.PI - 0.05, 0.085);
  const bp = new Hull([
    [1.95, 0.62, 0.84, 0.17, 3.4],
    [2.15, 0.62, 0.92, 0.2, 3.4],
    [2.4, 0.6, 0.8, 0.17, 3.2],
    [2.5, 0.59, 0.56, 0.09, 3],
  ]);
  b.put(bp.geo(0, 3, G2, 8, 48), 'car');
  for (const s of [1, -1]) {
    for (const x of [0.34, 0.52, 0.7])
      b.put(
        limb(
          [
            [s * x, 0.6, 2.36],
            [s * (x + 0.005), 0.61, 2.5],
            [s * (x + 0.01), 0.55, 2.6],
          ],
          [0.075, 0.065, 0.02],
          CR,
          16,
          16,
        ),
        'car',
      );
    lamp(b, [s * 0.52, 0.98, 2.13], 0.115, MT);
    b.add(box(0.1, 0.2, 0.1, 0.03, 3), G2, [s * 0.52, 0.84, 2.1], 0, 1, 'car');
  }
  // tailgate seam
  b.put(h.ring(-2.08, 0.028, G2, 1.0), 'car');
  b.add(box(1.1, 0.16, 0.2, 0.06, 4), DK, [0, 0.74, -2.28]);
  tail(b, 0.42, 0.74, -2.38);
  uncap(b, tz, 1.0);
  {
    const q = new B(tn);
    hollow(P, q, h, tz + 0.01, -1.0, '#b0485a', '#7d2b3a');
    P.make(q);
  }
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat = [P.inner.children.at(-1)];
  const tg = P.grp(0, 2.02, tz),
    tq = P.make(tl, tg, 0, -2.02, -tz);
  P.stT.push(tq);
  tg0.position.set(0, -2.02, -tz);
  tg.add(tg0);
  // neck: a bendy tube, the head rides on its end
  const nR = (u) => {
      const A = [0.72, 0.37, 0.275, 0.235, 0.215, 0.2],
        x = u * 5,
        i = Math.min(4, Math.floor(x)),
        f = x - i;
      return lerp(A[i], A[i + 1], f * f * (3 - 2 * f));
    },
    neck = (P.hose = new Flex(72, 30, nR, (u, c) => c.set('#ffffff'), P.cabMat));
  P.inner.add(neck.mesh);
  neck.mesh.userData.skip = 1;
  const HD = (P.hd = P.grp(0, 0, 0)),
    jg = (P.jaw = P.grp(0, -0.19, -0.06, HD));
  HD.userData.skip = 1;
  const EY = [];
  const q = new B(tn),
    jw = new B(tn),
    u = new Hull([
      [-0.34, 0.03, 0.05, 0.05, 2],
      [-0.28, 0.03, 0.18, 0.17, 2.1],
      [-0.08, 0.06, 0.29, 0.26, 2.2],
      [0.14, 0.02, 0.28, 0.22, 2.4],
      [0.34, -0.02, 0.27, 0.175, 2.6],
      [0.5, -0.03, 0.22, 0.135, 2.5],
      [0.58, -0.04, 0.05, 0.03, 2],
    ]),
    j = new Hull([
      [-0.16, 0, 0.06, 0.03, 2],
      [-0.08, 0, 0.19, 0.065, 2.4],
      [0.2, 0, 0.225, 0.075, 2.6],
      [0.38, 0, 0.21, 0.065, 2.6],
      [0.49, 0, 0.06, 0.03, 2],
    ]);
  q.put(u.geo(0, 6, G, 10, 48), 'car');
  jw.put(j.geo(0, 4, CR, 10, 40), 'car', [[0, -0.02, 0.1], 0, 1]);
  jw.put(
    new Hull([
      [-0.05, 0, 0.05, 0.02, 2],
      [0.1, 0, 0.15, 0.04, 2.4],
      [0.34, 0, 0.15, 0.035, 2.4],
      [0.42, 0, 0.05, 0.02, 2],
    ]).geo(0, 3, '#ff6f7d', 8, 30),
    'car',
    [[0, 0.035, 0.13], 0, 1],
  );
  for (const s of [1, -1]) {
    q.add(ball(0.155, 4), '#ffffff', [s * 0.165, 0.25, 0.03], 0, 1, 'car');
    {
      const eg = P.grp(s * 0.165, 0.25, 0.03, HD),
        lg = P.grp(s * 0.165, 0.25, 0.03, HD);
      P.make(
        new B(tn)
          .add(ball(0.088, 3), '#1d2430', [s * 0.01, 0.012, 0.13], [-0.08, s * 0.08, 0], [1, 1.12, 0.42], 'dark')
          .add(ball(0.024, 2), '#ffffff', [s * 0.01 + 0.026, 0.052, 0.158], 0, 1, 'lit'),
        eg,
      );
      P.make(
        new B(tn).add(new THREE.SphereGeometry(0.166, 32, 16, 0, 6.2832, 0, 0.92), '#4fbf4a', 0, [-0.95, 0, s * -0.12], 1, 'car'),
        lg,
      );
      EY.push([eg, lg]);
    }
    q.add(ball(0.026, 2), '#2b6b35', [s * 0.09, 0.085, 0.49], 0, [1, 0.7, 0.8], 'car');
    for (let i = 0; i < 4; i++)
      q.add(
        ball(0.036, 2),
        '#ffffff',
        [s * (0.19 - i * 0.012), -0.155 + i * 0.006, 0.17 + i * 0.085],
        0,
        [0.8, 1.25, 0.8],
        'car',
      );
  }
  P.make(q, HD);
  P.make(jw, jg);
  const ns = [0.3, 0.46, 0.62, 0.78].map((u, i) => {
    const g = P.make(
      new B().put(
        paint(
          ext(
            poly(
              [
                [-0.17, -0.05],
                [0.17, -0.05],
                [0, 0.3, 0.05],
              ],
              0.03,
            ),
            0.1,
            0.042,
            5,
            8,
          ).rotateY(HP),
          OR,
        ),
        'car',
      ),
    );
    g.scale.setScalar([0.82, 0.74, 0.66, 0.58][i]);
    g.userData.skip = 1;
    const c = MAT.car.clone();
    c.emissive.set('#ff6a00');
    c.emissiveIntensity = 0;
    g.children.forEach((o) => (o.material = c));
    SPK.push([0.7 + i * 0.42, c]);
    return [u, g];
  });
  SPK.sort((a, b) => b[0] - a[0]);
  P.flash = (t, on, dt) => {
    const n = SPK.length,
      w = ((t * 11) % (n + 5)) - 2;
    SPK.forEach((q, i) => {
      const k = on ? Math.exp(-((i - w) ** 2) * (i < w ? 0.16 : 0.9)) : 0;
      q[1].emissiveIntensity += (k * 2.4 - q[1].emissiveIntensity) * Math.min(1, dt * 18);
    });
  };
  P.rest = V3(0, 2.62, 1.78);
  P.hp = P.rest.clone();
  P.ht = P.rest.clone();
  P.hv = V3(0, -0.12, 1).normalize();
  P.hvt = P.hv.clone();
  P.mouth = 0.12;
  P.mt = 0.12;
  const a0 = V3(0, 1.86, 0.7),
    up = V3(0, 0, -1),
    w0 = V3(),
    w1 = V3(),
    bk = V3(),
    Z = V3(0, 0, 1),
    Yv = V3(0, 1, 0);
  let sw = 0,
    nm = 4,
    lk = 0,
    lx = 0,
    ly = 0,
    ex = 0,
    ey = 0,
    bl = 2;
  P.tick = (dt, t, S) => {
    const e = 1 - Math.exp(-dt * (P.fast || 6));
    P.hp.lerp(P.ht, e);
    P.hv.lerp(P.hvt, e).normalize();
    P.mouth += (P.mt - P.mouth) * Math.min(1, dt * 16);
    const id = P.ht.distanceTo(P.rest) < 0.01;
    HD.position.copy(P.hp);
    if (id) {
      sw += (clamp((S.st || 0) * (0.35 + Math.min(1, Math.abs(S.v || 0) / 7)) * 1.05, -0.62, 0.62) - sw) * Math.min(1, dt * 4.5);
      HD.position.x += Math.sin(t * 1.3) * 0.06 + sw;
      HD.position.y +=
        Math.sin(t * 2.1) * 0.035 + Math.sin(t * 9) * 0.02 * Math.min(1, Math.abs(S.v || 0) / 9) - Math.abs(sw) * 0.12;
      if (t > nm) nm = t + 5 + Math.random() * 7;
      const u = nm - t;
      if (u < 0.9 && S.mode !== 'busy') P.mouth = 0.06 + 0.4 * Math.abs(Math.sin(u * 10.5));
    }
    {
      if (t > lk) {
        lk = t + 0.8 + Math.random() * 2.2;
        lx = (Math.random() - 0.5) * 1.0;
        ly = (Math.random() - 0.5) * 0.5;
      }
      const X = clamp(Math.abs(S.st || 0) > 0.08 ? S.st * 1.3 : lx, -0.55, 0.55);
      ex += (X - ex) * Math.min(1, dt * 12);
      ey += (ly - ey) * Math.min(1, dt * 12);
      if (t > bl) bl = t + 2 + Math.random() * 3.5;
      const b = Math.max(0, 1 - Math.abs(bl - t - 0.1) / 0.1);
      for (const [g, l] of EY) {
        g.rotation.set(-ey, ex, 0);
        l.rotation.x = b * 1.25;
      }
    }
    HD.quaternion.copy(qz(P.hv));
    jg.rotation.x = P.mouth;
    bk.set(0, 0.03, -0.2).applyQuaternion(HD.quaternion).add(HD.position);
    const d = bk.distanceTo(a0);
    w0.copy(a0);
    w0.y += 0.55 + Math.min(0.9, d * 0.28);
    w1.set(0, id ? 0.25 : 0.55, -1)
      .normalize()
      .applyQuaternion(HD.quaternion)
      .multiplyScalar(id ? 0.45 : 0.35 + d * 0.22)
      .add(bk);
    neck.flow(dt * 1.35);
    neck.set(a0, w0, bk, w1, up);
    for (const [u, g] of ns) {
      const f = neck.frame(u);
      g.position.copy(f[1]).addScaledVector(f[3], f[4] - 0.015);
      g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3().crossVectors(f[3], f[2]).normalize(), f[3], f[2]));
    }
  };
  P.gulp = () => neck.b.push({ u: 1, w: 0.07, k: 0.1 });
  P.gateK = (k) => {
    tg.rotation.x = 1.0 * k;
  };
  P.reach = 5.5;
  P.noLid = 1;
  P.tail = 3.0;
  P.hop = [0, 3.0, 2.4];
  P.grab = [2.55, 0, 1.75];
  P.cam = [1.2, 2.1, 1.3];
  P.out = [1.5, -2.6];
  const W = wheel(0.46, 0.36, { rim: OR, hub: CR }, tn);
  P.axle(W, 0.92, 1.42, 1);
  P.axle(W, 0.92, -0.42);
  P.axle(W, 0.92, -1.55);
  P.tick(0.01, 0, {});
  wells(P, P.stat || [P.stT[0]]);
  mud(P);
  return P;
}
// ============ Пылесос
export function vacuum(rims) {
  const TQ = '#1fb5b0',
    CR = '#fff3dc',
    CO = '#ff6a4d',
    YL = '#ffc62e',
    P = rig(TQ, CO, { [TQ]: 'm1', [CO]: 'm2' }, rims),
    T = P.root,
    b = new B({ [TQ]: 'm1', [CO]: 'm2' });
  const h = new Hull([
    [0.72, 1.4, 0.84, 0.84, 4.4],
    [0.82, 1.4, 0.93, 0.92, 4.6],
    [1.5, 1.39, 0.95, 0.93, 4.4],
    [2.0, 1.33, 0.9, 0.85, 4],
    [2.32, 1.2, 0.78, 0.68, 3.4],
    [2.48, 1.08, 0.56, 0.48, 3],
    [2.54, 1.02, 0.22, 0.18, 2.4],
    [2.55, 1.02, 0.04, 0.03, 2],
  ]);
  h.mid = 0.3;
  {
    const g = twoTone(h.geo(0, 7, CR, 10, 64), 1.36, '#000000', CR),
      a = g.attributes,
      lo = [],
      hi = [];
    for (let i = 0; i < a.color.count; i += 3) (a.color.getX(i) < 0.01 ? lo : hi).push(i);
    for (const [L, c] of [
      [lo, TQ],
      [hi, CR],
    ]) {
      const q = new THREE.BufferGeometry();
      for (const k of ['position', 'normal']) {
        const A = new Float32Array(L.length * 9);
        L.forEach((s, i) => A.set(a[k].array.subarray(s * 3, s * 3 + 9), i * 9));
        q.setAttribute(k, new THREE.BufferAttribute(A, 3));
      }
      b.put(paint(q, c), 'car');
    }
  }
  {
    let a = 1.2,
      z1 = 2.55;
    for (let i = 0; i < 30; i++) {
      const m = (a + z1) / 2,
        q = h.at(h.tz(m));
      q[1] + q[3] > 1.36 ? (a = m) : (z1 = m);
    }
    const L = [];
    for (let i = 0; i <= 44; i++) {
      const u = i / 44,
        z = lerp(0.8, a - 0.0004, 1 - (1 - u) ** 2.4),
        t = h.tz(z),
        p = h.pt(t, h.loc('side', z, 1.36)[1]);
      L.push([p.x, 1.36, p.z]);
    }
    L.push([0, 1.36, a]);
    b.put(
      limb(
        [
          ...L,
          ...L.slice(0, -1)
            .reverse()
            .map((p) => [-p[0], p[1], p[2]]),
        ],
        [0.024, 0.024],
        MT,
        12,
        260,
      ),
      'metal',
    );
  }
  rim(
    b,
    h,
    'front',
    [
      [-0.72, 1.46],
      [0.72, 1.46],
      [0.64, 1.98],
      [-0.64, 1.98],
    ],
    MT,
    GL,
    { n: 6, off: 0.035, hole: 0.93 },
  );
  rim(
    b,
    h,
    'side',
    [
      [1.02, 1.48],
      [1.78, 1.48],
      [1.64, 2.0],
      [1.02, 2.02],
    ],
    MT,
    GL,
    { n: 6, off: 0.035, hole: 0.9 },
  );
  sides(
    b,
    h,
    [
      [0.93, 0.84],
      [0.955, 0.84],
      [0.955, 2.08],
      [0.93, 2.08],
    ],
    '#168682',
    { off: 0.004, n: 8, sk: 0.008 },
  );
  for (const s of [1, -1]) b.add(box(0.04, 0.05, 0.18, 0.018, 3), MT, [s * 0.965, 1.26, 1.12], 0, 1, 'metal');
  b.put(
    h.patch(
      'front',
      [
        [-0.4, 0.84],
        [0.4, 0.84],
        [0.46, 1.1],
        [-0.46, 1.1],
      ],
      MT,
      { n: 3, off: 0.035, hole: 0.84 },
    ),
    'metal',
  ).put(
    h.patch(
      'front',
      [
        [-0.37, 0.86],
        [0.37, 0.86],
        [0.42, 1.08],
        [-0.42, 1.08],
      ],
      BK,
      { n: 3, off: 0.008 },
    ),
    'matte',
  );
  for (let i = -3; i <= 3; i++) {
    const p = h.pt(...h.loc('front', i * 0.1, 0.97));
    b.add(box(0.028, 0.19, 0.03, 0.012, 3), MT, [p.x, 0.97, p.z + 0.012], 0, 1, 'metal');
  }
  for (const s of [1, -1]) {
    const [t, a] = h.loc('front', s * 0.6, 1.17),
      p = h.pt(t, a);
    lamp(b, [p.x, p.y, p.z + 0.03], 0.135, MT);
  }
  b.add(
    tube(
      [
        [-0.86, 0.6, 2.16],
        [-0.8, 0.6, 2.4],
        [-0.4, 0.6, 2.6],
        [0, 0.6, 2.64],
        [0.4, 0.6, 2.6],
        [0.8, 0.6, 2.4],
        [0.86, 0.6, 2.16],
      ],
      0.075,
      18,
      60,
    ),
    MT,
    0,
    0,
    [1, 1, 1],
    'metal',
  );
  for (const s of [1, -1]) b.add(cap(0.045, 0.2, 16), CO, [s * 0.42, 0.64, 2.635], 0, 1, 'car');
  b.add(cyl(0.12, 0.13, 0.05, 28, 0.01), BK, [-0.35, 2.33, 1.35]).put(
    paint(
      lathe(
        [
          [0, 0.19],
          [0.06, 0.18],
          [0.1, 0.13],
          [0.11, 0],
        ].reverse(),
        28,
      ),
      '#ffa53a',
    ),
    'bc',
    [[-0.35, 2.35, 1.35], 0, 1],
  );
  // see-through drum
  const Y = 1.62,
    R = 0.84,
    dz = [-1.95, 0.36];
  b.add(
    new THREE.CylinderGeometry(R, R, dz[1] - dz[0], 72, 1, true),
    '#d9f7ff',
    [0, Y, (dz[0] + dz[1]) / 2],
    [HP, 0, 0],
    1,
    'clear',
  );
  for (const [z, r, c, m] of [
    [0.34, 0.085, TQ, 'car'],
    [-0.42, 0.035, MT, 'metal'],
    [-1.18, 0.035, MT, 'metal'],
    [-1.93, 0.085, TQ, 'car'],
  ])
    b.add(torus(R + 0.004, r, 6.2832, 80, 16), c, [0, Y, z], 0, 1, m);
  b.add(
    lathe(
      [
        [0, 0.2],
        [0.4, 0.185],
        [0.7, 0.1],
        [R, 0],
        [R, -0.02],
        [0, -0.02],
      ].reverse(),
      64,
    ),
    TQ,
    [0, Y, 0.36],
    [HP, 0, 0],
    1,
    'car',
  );
  // cradle
  const ch = new Hull([
    [-2.15, 0.72, 0.6, 0.12, 5],
    [-2.0, 0.72, 0.68, 0.16, 6],
    [1.9, 0.72, 0.68, 0.16, 6],
    [2.1, 0.72, 0.55, 0.12, 5],
  ]);
  b.put(ch.geo(0, 3, DK, 6, 40), 'car');
  for (const z of [-1.55, -0.8, -0.05])
    b.add(
      ext(
        (() => {
          const s = poly(
            [
              [-0.7, 0.8],
              [0.7, 0.8],
              [0.66, 1.3],
              [-0.66, 1.3],
            ],
            0.04,
          );
          return s;
        })(),
        0.13,
        0.03,
        3,
      ),
      DK,
      [0, -0.02, z],
      0,
      1,
      'car',
    );
  for (const z of [1.55, -0.42, -1.55]) fender(b, 0.88, z, 0.46, 0.58, 0.36, z > 1 ? CO : CO, 0.08, Math.PI - 0.08, 0.06);
  tail(b, 0.55, 0.76, -2.16);
  // turbine at the back = tailgate on a side hinge
  const gt = P.grp(-0.84, 0, -1.95),
    g = new B(b.t);
  g.add(
    lathe(
      [
        [R, 0],
        [R - 0.01, 0.12],
        [0.76, 0.3],
        [0.66, 0.38],
        [0.6, 0.38],
        [0.62, 0.28],
        [0.62, 0.1],
        [0, 0.1],
      ],
      72,
    ),
    TQ,
    [0, Y, -1.95],
    [-HP, 0, 0],
    1,
    'car',
  ).add(torus(0.63, 0.04, 6.2832, 64, 12), MT, [0, Y, -2.325], 0, 1, 'metal');
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * 6.2832 + 0.785;
    g.put(
      limb(
        [
          [Math.cos(a) * 0.1, Y + Math.sin(a) * 0.1, -2.36],
          [Math.cos(a) * 0.38, Y + Math.sin(a) * 0.38, -2.375],
          [Math.cos(a) * 0.63, Y + Math.sin(a) * 0.63, -2.33],
        ],
        [0.016, 0.016],
        MT,
        10,
        16,
      ),
      'metal',
    );
  }
  g.add(torus(0.33, 0.014, 6.2832, 48, 8), MT, [0, Y, -2.372], 0, 1, 'metal').add(
    cyl(0.1, 0.1, 0.03, 28, 0.01),
    MT,
    [0, Y, -2.37],
    [HP, 0, 0],
    1,
    'metal',
  );
  const fw = new B(b.t);
  for (let i = 0; i < 9; i++)
    fw.add(
      ext(
        poly(
          [
            [-0.05, 0.1],
            [0.05, 0.1],
            [0.15, 0.57, 0.05],
            [-0.13, 0.57, 0.05],
          ],
          0.02,
        ),
        0.03,
        0.012,
        2,
      ),
      i % 3 ? CR : YL,
      new THREE.Matrix4()
        .makeTranslation(0, 0, 0)
        .multiply(new THREE.Matrix4().makeRotationZ((i / 9) * 6.2832))
        .multiply(mtx(0, [0, 0.55, 0])),
      0,
      1,
      'car',
    );
  fw.add(
    lathe(
      [
        [0.17, 0],
        [0.16, 0.08],
        [0.09, 0.17],
        [0, 0.2],
      ],
      36,
    ),
    CO,
    [0, 0, 0.05],
    [-HP, 0, 0],
    1,
    'car',
  );
  g.add(new THREE.CircleGeometry(R - 0.005, 72), '#0e7f78', [0, Y, -1.952], 0, 1, 'car').add(
    torus(R - 0.1, 0.02, 6.2832, 64, 10),
    MT,
    [0, Y, -1.945],
    0,
    1,
    'metal',
  );
  for (const y of [Y - 0.3, Y + 0.3]) g.add(box(0.045, 0.11, 0.34, 0.018, 3), MT, [-0.875, y, -2.08], [0, 0.16, 0], 1, 'metal');
  P.make(g, gt, 0.84, 0, 1.95);
  const fan = P.grp(0.84, Y, -0.22, gt);
  P.make(fw, fan);
  for (const y of [Y - 0.3, Y + 0.3]) b.add(cyl(0.05, 0.05, 0.2, 18, 0.012), MT, [-0.87, y, -1.95], 0, 1, 'metal');
  b.add(new THREE.CircleGeometry(0.8, 48), '#15383a', [0, Y, -1.93], [0, Math.PI, 0], 1, 'matte');
  // collar for the hose and a cradle where the nozzle sleeps
  b.add(
    lathe(
      [
        [0.23, -0.12],
        [0.23, 0.02],
        [0.19, 0.07],
        [0, 0.07],
      ].reverse(),
      40,
    ),
    CO,
    [0, 2.36, -0.1],
    0,
    1,
    'car',
  )
    .add(torus(0.4, 0.035, 6.2832, 44, 10), MT, [0, 2.485, -1.38], [HP, 0, 0], 1, 'metal')
    .both(cyl(0.03, 0.03, 0.16, 12), MT, [0.38, 2.41, -1.38], 0, 1, 'metal');
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat = [P.inner.children.at(-1)];
  // rubbish whirling in the drum: six handfuls show up as it fills
  const wh = P.grp(0, Y, -0.8),
    HF = [],
    C6 = ['#ffd23d', '#ff6b57', '#48b4ee', '#ffffff', '#5fd068', '#a77be0'];
  for (let k = 0; k < 14; k++) {
    const q = new Build();
    for (let i = 0; i < 6; i++) {
      const u = rnd(),
        a = k * 1.047 + i * 2.4,
        r = 0.2 + 0.44 * Math.sqrt(rnd()),
        p = [Math.cos(a) * r, Math.sin(a) * r, lerp(-1.0, 1.0, u)];
      q.add(
        i % 3 === 0 ? box(0.17, 0.13, 0.14, 0.02, 1) : i % 3 === 1 ? ball(0.09, 2) : cyl(0.06, 0.075, 0.2, 16, 0.01),
        C6[(i + k) % 6],
        p,
        [i, i * 1.7, i * 0.6],
        1,
        'car',
      );
    }
    const m = P.make(q, wh);
    m.visible = false;
    HF.push(m);
  }
  P.shelf(
    [
      [0, 0, -0.62, 0.4],
      [0, 0.02, -0.2, 1.1],
      [0, -0.02, 0.22, 0.2],
      [0, 0, 0.64, 0.8],
    ],
    0.5,
    wh,
  );
  P.fillK = (f) => HF.forEach((m, i) => (m.visible = f * 14 > i + 0.1));
  // hose and nozzle
  const N = 118,
    hose = (P.hose = new Flex(
      N,
      18,
      (u) => 0.15 + 0.032 * Math.pow(0.5 + 0.5 * Math.cos(u * 26 * 6.2832), 0.6),
      (u, c) => c.set(Math.cos(u * 26 * 6.2832) > 0.2 ? '#f0a820' : '#ffdc6a'),
      MAT.car,
    ));
  P.inner.add(hose.mesh);
  const nz = (P.nz = P.grp(0, 0, 0)),
    nb = new B(b.t);
  nb.add(
    lathe(
      [
        [0, 0.06],
        [0.17, 0.06],
        [0.195, 0],
        [0.22, -0.12],
        [0.38, -0.32],
        [0.41, -0.42],
        [0.37, -0.42],
        [0.33, -0.32],
        [0.16, -0.12],
        [0, -0.1],
      ].reverse(),
      48,
    ),
    CO,
    0,
    0,
    1,
    'car',
  ).add(torus(0.39, 0.028, 6.2832, 52, 10), CR, [0, -0.42, 0], [HP, 0, 0], 1, 'car');
  P.make(nb, nz);
  nz.userData.skip = hose.mesh.userData.skip = 1;
  P.rest = V3(0, 2.92, -1.38);
  P.n = P.rest.clone();
  P.nt = P.rest.clone();
  P.pow = 0;
  P.gulp = () => hose.b.push({ u: 1, w: 0.06, k: 0.09 });
  P.nd = V3(0, -1, 0);
  const a0 = V3(0, 2.4, -0.1),
    up = V3(0, 0, -1),
    w0 = V3(),
    w1 = V3();
  let sp = 0;
  P.tick = (dt, t) => {
    P.n.lerp(P.nt, 1 - Math.exp(-dt * 5));
    const d = P.n.distanceTo(a0),
      far = P.n.distanceTo(P.rest) > 0.05,
      sh = P.pow * 0.012;
    nz.position.copy(P.n);
    nz.position.x += Math.sin(t * 71) * sh;
    nz.position.y += Math.sin(t * 83) * sh;
    const tilt = far ? clamp(P.n.x * 0.1, -0.35, 0.35) : 0;
    nz.rotation.set(0, 0, tilt);
    w0.copy(a0);
    w0.y += 0.55 + d * 0.32;
    w1.set(-Math.sin(tilt), Math.cos(tilt), 0)
      .multiplyScalar(0.5 + d * 0.28)
      .add(nz.position);
    hose.set(a0, w0, nz.position, w1, up);
    hose.flow(dt * 1.7);
    sp += (P.pow * 26 - sp) * Math.min(1, dt * 2.5);
    fan.rotation.z += sp * dt;
    wh.rotation.z -= (sp * 0.32 + 0.15) * dt;
  };
  {
    const rg = P.bulbs(
        Array.from({ length: 6 }, () => [0, 0, 0, '#ff9a1a', torus(0.205, 0.034, 6.2832, 36, 10)]),
        0,
      ),
      Zq = V3(0, 0, 1);
    P.flash = (t, on, dt) =>
      rg.forEach((q, i) => {
        const u = (t * 0.55 + i / 6) % 1,
          f = hose.frame(u);
        q.g.visible = !!on && !!f;
        if (!f) return;
        q.g.position.copy(f[1]);
        q.g.quaternion.setFromUnitVectors(Zq, f[2]);
        P.lit(q, on ? 0.35 + 0.65 * Math.sin(u * 3.14) : 0, 1);
      });
  }
  P.grab = [2.42, 0, 0.1];
  P.hop = [0, 2.95, -0.12];
  P.cam = [1.3, 1.9, 0.2];
  P.out = [1.9, -2.75];
  P.gateK = (k) => (gt.rotation.y = 1.95 * k);
  P.noLid = 1;
  const W = wheel(0.46, 0.34, { rim: CR, dome: MT, white: 1 }, b.t);
  P.axle(W, 0.88, 1.55, 1);
  P.axle(W, 0.88, -0.42);
  P.axle(W, 0.88, -1.55);
  P.tick(0.01, 0);
  wells(P, P.stat || [P.stT[0]]);
  mud(P);
  return P;
}
const RAIN = ['#ff5f8f', '#ff9a4a', '#ffd84a', '#6fd98a', '#55b8f5', '#a884f0'];
const puffs = (b, L, c, mat = 'car') =>
  L.forEach(([x, y, z, r, q]) => both(b, paint(ball(r, 4), c), mat, [[x, y, z], 0, [q || 0.45, 1, 1]]));
const starG = (r, d, c) => {
  const s = [];
  for (let i = 0; i < 10; i++) {
    const a = i * 0.6283 + HP,
      k = i % 2 ? r * 0.48 : r;
    s.push([Math.cos(a) * k, Math.sin(a) * k]);
  }
  return paint(ext(poly(s, r * 0.16), d, d * 0.35, 3, 8), c);
};
const heartG = (r, d, c) => {
  const s = new THREE.Shape();
  s.moveTo(0, -r);
  s.bezierCurveTo(-r * 1.5, -r * 0.05, -r * 0.95, r * 1.05, 0, r * 0.42);
  s.bezierCurveTo(r * 0.95, r * 1.05, r * 1.5, -r * 0.05, 0, -r);
  return paint(ext(s, d, d * 0.35, 3, 14), c);
};
MAT.glowr = new THREE.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.85,
  toneMapped: false,
  depthWrite: false,
});
const hairMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.42,
    clearcoat: 0.55,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.8,
    side: THREE.DoubleSide,
  }),
  HGL = { value: 0, t: { value: 0 } };
hairMat.onBeforeCompile = (s) => {
  s.uniforms.uHg = HGL;
  s.uniforms.uHt = HGL.t;
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vHp;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHp=position;');
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vHp;uniform float uHg,uHt;')
    .replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uHg*vColor.rgb*(.35+.9*pow(.5+.5*sin(vHp.y*5.+vHp.z*4.-uHt*9.),2.));',
    );
};
// a two-colour shell whose halves can be repainted separately
export const tones = (b, g, Y, lo, hi) => {
  const q = twoTone(g, Y, '#000000', '#ffffff'),
    a = q.attributes,
    A = [],
    Z = [];
  for (let i = 0; i < a.color.count; i += 3) (a.color.getX(i) < 0.5 ? A : Z).push(i);
  for (const [L, c] of [
    [A, lo],
    [Z, hi],
  ]) {
    if (!L.length) continue;
    const e = new THREE.BufferGeometry();
    for (const k of ['position', 'normal']) {
      const f = new Float32Array(L.length * 9);
      L.forEach((s, i) => f.set(a[k].array.subarray(s * 3, s * 3 + 9), i * 9));
      e.setAttribute(k, new THREE.BufferAttribute(f, 3));
    }
    b.put(paint(e, c), 'car');
  }
};
// gives a thin curved panel its inner side
export const lined = (b, g, mat, col, d = 0.025) => {
  const q = g.clone(),
    a = q.attributes;
  for (const p of [a.position.array, a.normal.array])
    for (let i = 0; i < p.length; i += 9)
      for (let j = 0; j < 3; j++) {
        const e = p[i + 3 + j];
        p[i + 3 + j] = p[i + 6 + j];
        p[i + 6 + j] = e;
      }
  for (let i = 0; i < a.normal.array.length; i++) a.normal.array[i] *= -1;
  q.translate(0, -d, 0);
  b.put(paint(q, col), mat);
};
// round or square opening at the back of a hull: dark inside and a lip
const mouthAt = (b, h, z, dark, lip) => {
  const t = h.tz(z),
    [, y, w, q, e] = h.at(t),
    s = new THREE.Shape(),
    k = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * 6.283185,
      p = h.pt(t, a);
    k.push([p.x * 0.97, y + (p.y - y) * 0.97]);
  }
  b.add(new THREE.ShapeGeometry(poly(k)).rotateY(Math.PI), dark, [0, 0, z - 0.004], 0, 1, 'matte');
  if (lip) b.put(h.ring(z, 0.028, lip, 1), 'car');
};
const cutFlat = (g, zs, ym = -9) => {
  const a = g.attributes,
    P = a.position.array,
    keep = [];
  if (g.index) return g;
  for (let i = 0; i < P.length; i += 9)
    if (
      P[i + 1] < ym ||
      !zs.some((z) => Math.abs(P[i + 2] - z) < 0.012 && Math.abs(P[i + 5] - z) < 0.012 && Math.abs(P[i + 8] - z) < 0.012)
    )
      keep.push(i);
  if (keep.length * 9 === P.length) return g;
  const o = new THREE.BufferGeometry();
  for (const k in a) {
    const s = a[k].itemSize * 3,
      A = new Float32Array(keep.length * s);
    keep.forEach((i, j) => A.set(a[k].array.subarray((i / 9) * s, (i / 9) * s + s), j * s));
    o.setAttribute(k, new THREE.BufferAttribute(A, a[k].itemSize));
  }
  return o;
};
export const uncap = (b, z, ym) => {
  for (const k of ['car', 'm1', 'm2']) if (b.g[k]) b.g[k] = b.g[k].map((g) => cutFlat(g, [z], ym));
};
export const hollow = (P, b, h, z0, z1, c0, c1, yf = -9) => {
  const t0 = h.tz(z0),
    t1 = h.tz(z1),
    g = cutFlat(h.geo(t0, t1, c0, 8, 56), [z0, z1]),
    a = g.attributes,
    cy = h.at(t0)[1];
  for (const q of [a.position.array, a.normal.array])
    for (let i = 0; i < q.length; i += 9)
      for (let j = 0; j < 3; j++) {
        const e = q[i + 3 + j];
        q[i + 3 + j] = q[i + 6 + j];
        q[i + 6 + j] = e;
      }
  for (let i = 0; i < a.normal.array.length; i++) a.normal.array[i] *= -1;
  for (let i = 0; i < a.position.count; i++) {
    a.position.setX(i, a.position.getX(i) * 0.955);
    a.position.setY(i, Math.max(yf, cy + (a.position.getY(i) - cy) * 0.955));
  }
  b.put(g, 'matte');
  const k = [];
  for (let i = 0; i < 64; i++) {
    const p = h.pt(t1, (i / 64) * 6.283185);
    k.push([p.x * 0.955, cy + (p.y - cy) * 0.955]);
  }
  if (yf > 0) {
    const L = [];
    for (let i = 0; i <= 80; i++) {
      const p = h.pt(t0, Math.PI + (i / 80) * Math.PI),
        y = cy + (p.y - cy) * 0.97;
      if (y < yf) L.push([p.x * 0.97, y]);
    }
    if (L.length > 2)
      b.add(
        new THREE.ShapeGeometry(
          new THREE.Shape([[L[0][0], yf], ...L, [L.at(-1)[0], yf]].map((q) => new THREE.Vector2(...q))),
        ).rotateY(Math.PI),
        c1,
        [0, 0, z0 - 0.004],
        0,
        1,
        'matte',
      );
  }
  b.add(new THREE.ShapeGeometry(poly(k)).rotateY(Math.PI), c1, [0, 0, z1 - 0.004], 0, 1, 'matte');
  b.put(h.ring(z0, 0.028, c1, 0.975), 'car');
  const [, y, w, q2] = h.at(t0),
    J = junk(20, 0.85).map((o, i) => {
      const l = Math.floor(i / 7),
        g2 = P.grp(
          (((i * 3) % 7) / 6 - 0.5) * w * 1.25,
          Math.max(yf, y - q2 * 0.92) + 0.04 + l * q2 * 0.5,
          lerp(z0 + 0.22, z1 - 0.15, ((i * 5) % 7) / 6),
        );
      g2.add(o);
      g2.visible = false;
      g2.userData.skip = 1;
      return g2;
    });
  {
    const y1 = Math.max(yf, y - q2 * 0.92) + 0.2,
      u = w * 0.55;
    P.shelf(
      [0.3, 0.72, 1.14]
        .flatMap((d, i) => [-u, 0, u].map((x, j) => [x, y1, z0 + d, (i + j) * 0.3]))
        .filter((q) => q[2] < z1 - 0.1),
      0.6,
      P.inner,
      (n) => J.forEach((g) => (g.position.y = (g.userData.y ??= g.position.y) + (n ? 0.34 : 0))),
    );
  }
  const f0 = P.fillK;
  P.fillK = (f) => {
    f0?.(f);
    J.forEach((g2, i) => (g2.visible = f * 20 > i + 0.1));
  };
};
// ============ Единорог
export function unicorn(rims) {
  const WH = '#fffafd',
    PK = '#ff8fc6',
    P2 = '#ffc4e0',
    GD = '#ffd06a',
    VI = '#b79bf5',
    tn = { [PK]: 'm1', [P2]: 'm2' },
    P = rig(PK, P2, tn, rims),
    T = P.root,
    b = new B(tn);
  const h = new Hull([
    [0.62, 1.42, 0.8, 0.8, 3.2],
    [0.76, 1.42, 0.94, 0.92, 3.4],
    [1.35, 1.42, 0.97, 0.95, 3.2],
    [1.85, 1.38, 0.92, 0.9, 3],
    [2.2, 1.27, 0.78, 0.74, 2.8],
    [2.4, 1.17, 0.56, 0.52, 2.5],
    [2.48, 1.12, 0.24, 0.2, 2.2],
    [2.5, 1.12, 0.04, 0.03, 2],
  ]);
  h.mid = 0.3;
  b.put(h.geo(0, 7, WH, 12, 72), 'car');
  // muzzle with nostrils and a smile
  const m = new Hull([
    [1.95, 0.94, 0.56, 0.34, 2.4],
    [2.3, 0.93, 0.64, 0.37, 2.4],
    [2.6, 0.9, 0.54, 0.31, 2.3],
    [2.76, 0.88, 0.3, 0.17, 2.2],
    [2.8, 0.88, 0.04, 0.03, 2],
  ]);
  m.mid = 0.2;
  b.put(m.geo(0, 4, P2, 12, 56), 'car');
  {
    const at = (x, y, o) => {
      const l = m.loc('front', x, y),
        p = m.pt(...l).addScaledVector(m.nor(...l), o);
      return [p.x, p.y, p.z];
    };
    for (const s of [1, -1])
      b.add(ball(0.052, 3), '#d9568f', at(s * 0.2, 1.03, -0.004), [-0.2, s * 0.5, s * -0.25], [0.75, 1.2, 0.5], 'car');
    b.put(
      limb(
        [
          [-0.27, 0.84],
          [-0.18, 0.775],
          [-0.09, 0.74],
          [0, 0.73],
          [0.09, 0.74],
          [0.18, 0.775],
          [0.27, 0.84],
        ].map((q) => at(q[0], q[1], 0.004)),
        [0.012, 0.02, 0.02, 0.012],
        '#c94f88',
        12,
        40,
      ),
      'car',
    );
  }
  rim(
    b,
    h,
    'front',
    [
      [-0.6, 1.62],
      [0.6, 1.62],
      [0.5, 2.02],
      [-0.5, 2.02],
    ],
    P2,
    GL,
    { n: 4, off: 0.035, hole: 0.9 },
  );
  rim(
    b,
    h,
    'side',
    [
      [0.95, 1.46],
      [1.62, 1.46],
      [1.48, 2.0],
      [0.95, 2.02],
    ],
    P2,
    GL,
    { n: 4, off: 0.035, hole: 0.88 },
  );
  sides(
    b,
    h,
    [
      [0.845, 0.86],
      [0.87, 0.86],
      [0.87, 2.1],
      [0.845, 2.1],
    ],
    P2,
    { off: 0.004, n: 8, sk: 0.008 },
  );
  // big eyes with lashes instead of headlamps
  for (const s of [1, -1]) {
    const [t, a] = h.loc('front', s * 0.62, 1.36),
      p = h.pt(t, a),
      e = [p.x, 1.36, p.z - 0.03],
      ry = s * 0.62;
    const M = mtx(e, [-0.08, ry, 0], 1),
      A = (g, c, q, k, mat) => b.add(g, c, M.clone().multiply(mtx(q, 0, k)), 0, 1, mat);
    A(ball(0.19, 4), '#ffffff', [0, 0, 0], [1, 1.2, 0.5], 'car');
    A(ball(0.135, 4), '#7a4fd0', [-s * 0.015, -0.015, 0.055], [1, 1.2, 0.42], 'car');
    A(ball(0.088, 3), '#1c1836', [-s * 0.015, -0.015, 0.088], [1, 1.2, 0.35], 'dark');
    A(ball(0.036, 2), '#ffffff', [0.035, 0.055, 0.118], [1, 1, 0.5], 'lit');
    A(ball(0.018, 2), '#ffffff', [-0.045, -0.065, 0.113], [1, 1, 0.5], 'lit');
    for (let i = 0; i < 3; i++) {
      const q = 1.05 - i * 0.42,
        x = Math.cos(q) * 0.19 * s,
        y = Math.sin(q) * 0.225;
      b.put(
        limb(
          [
            [x, y, 0.03],
            [x * 1.22, y * 1.16 + 0.01, 0.05],
            [x * 1.4, y * 1.3 + 0.035, 0.04],
          ],
          [0.018, 0.014, 0.004],
          '#4a3470',
          10,
          14,
        ),
        'car',
        M,
      );
    }
    b.add(ball(0.1, 3), '#ff9fc4', M.clone().multiply(mtx([s * 0.1, -0.33, 0.0], 0, [1, 0.62, 0.28])), 0, 1, 'matte');
  }
  {
    const M = mtx([0, 2.3, 1.52], [0.42, 0, 0], 1),
      L = [];
    for (let i = 0; i < 6; i++) {
      const u = 0.1 + i * 0.15,
        a = u * 6.2832 * 5 + 0.3,
        r = 0.172 * (1 - u) + 0.02,
        v = V3(Math.cos(a) * r, 0.02 + u * 0.94, Math.sin(a) * r).applyMatrix4(M);
      L.push([v.x, v.y, v.z, RAIN[i % 6]]);
    }
    const Q = P.bulbs(L, 0.042);
    P.flash = (t, on, dt) => {
      Q.forEach((q, i) => {
        const w = (t * 8 - i) % 6;
        P.lit(q, on ? Math.max(0.15, 1 - (w < 0 ? w + 6 : w) * 0.3) : 0.05, dt);
      });
      const k = on ? 0.55 + 0.45 * Math.sin(t * 5) : 0;
      HGL.value += (k * 0.9 - HGL.value) * Math.min(1, dt * 10);
      HGL.t.value = t;
    };
  }
  // ears and the golden horn
  for (const s of [1, -1]) {
    b.put(
      limb(
        [
          [s * 0.5, 2.22, 1.3],
          [s * 0.58, 2.44, 1.32],
          [s * 0.6, 2.66, 1.3],
        ],
        [0.17, 0.13, 0.015],
        WH,
        26,
        24,
      ),
      'car',
    ).put(
      limb(
        [
          [s * 0.5, 2.27, 1.4],
          [s * 0.575, 2.44, 1.425],
          [s * 0.595, 2.58, 1.36],
        ],
        [0.08, 0.075, 0.01],
        PK,
        20,
        20,
      ),
      'car',
    );
  }
  {
    const M = mtx([0, 2.3, 1.52], [0.42, 0, 0], 1);
    b.add(
      lathe(
        [
          [0.19, -0.06],
          [0.165, 0.02],
          [0.0, 0.98],
        ],
        44,
      ),
      GD,
      M,
      0,
      1,
      'car',
    );
    const P = [];
    for (let i = 0; i <= 90; i++) {
      const u = i / 90,
        a = u * 6.2832 * 5,
        r = 0.172 * (1 - u) + 0.004;
      P.push([Math.cos(a) * r, 0.02 + u * 0.94, Math.sin(a) * r]);
    }
    b.put(limb(P, [0.026, 0.018, 0.005], '#fff0b8', 10, 260), 'car', M);
    b.add(torus(0.19, 0.045, 6.2832, 44, 12), P2, M.clone().multiply(mtx([0, 0.0, 0], [HP, 0, 0])), 0, 1, 'car');
    b.put(paint(ball(0.075, 3), hot('#fff2a0', 1.35)), 'lit', M.clone().multiply(mtx([0, 1.0, 0])));
  }
  // body: pink barrel, clouds, star, gold rings
  const k = new Hull([
    [-2.42, 1.48, 0.6, 0.56, 2.4],
    [-2.28, 1.48, 0.82, 0.74, 2.6],
    [-1.8, 1.48, 0.97, 0.87, 2.8],
    [-0.9, 1.48, 1.0, 0.9, 2.8],
    [0.1, 1.48, 0.97, 0.87, 2.8],
    [0.48, 1.48, 0.82, 0.74, 2.6],
    [0.6, 1.48, 0.66, 0.6, 2.4],
  ]);
  const zd = -2.2,
    td = k.tz(zd),
    dr = new B(tn);
  b.put(k.geo(td, 6, PK, 12, 84), 'car');
  dr.put(k.geo(0, td, PK, 14, 84), 'car');
  b.put(k.ring(zd, 0.028, P2, 1), 'car');
  for (const z of [-1.95, 0.2]) b.put(k.ring(z, 0.04, GD, 1.004), 'car');
  dr.put(k.ring(-2.36, 0.05, P2, 1.0), 'car');
  puffs(
    b,
    [
      [0.985, 1.33, -1.4, 0.125, 0.5],
      [0.992, 1.385, -1.2, 0.175, 0.5],
      [0.995, 1.41, -0.95, 0.2, 0.5],
      [0.992, 1.375, -0.7, 0.165, 0.5],
      [0.985, 1.32, -0.5, 0.115, 0.5],
    ],
    WH,
  );
  both(b, starG(0.24, 0.07, GD), 'car', [[0.985, 1.83, -0.3], [0, HP, 0], 0.85]);
  both(b, heartG(0.17, 0.07, WH), 'car', [[0.985, 1.86, -0.95], [0, HP, 0], 0.85]);
  both(b, starG(0.13, 0.06, '#ffffff'), 'car', [[0.985, 1.83, -1.58], [0.3, HP, 0], 1]);
  b.put(
    k.patch(
      'top',
      [
        [-1.32, 0.42],
        [-0.52, 0.42],
        [-0.52, -0.42],
        [-1.32, -0.42],
      ],
      '#5a3f8f',
      { off: 0.01, n: 2.2 },
    ),
    'matte',
  ).put(
    k.patch(
      'top',
      [
        [-1.4, 0.5],
        [-0.44, 0.5],
        [-0.44, -0.5],
        [-1.4, -0.5],
      ],
      GD,
      { off: 0.055, n: 2.2, hole: 0.85 },
    ),
    'car',
  );
  // chassis, cloud fenders
  const ch = new Hull([
    [-2.25, 0.72, 0.5, 0.1, 5],
    [-2.1, 0.72, 0.62, 0.16, 6],
    [1.9, 0.72, 0.62, 0.16, 6],
    [2.1, 0.72, 0.5, 0.1, 5],
  ]);
  b.put(ch.geo(0, 3, VI, 6, 40), 'car');
  for (const z of [1.5, -0.42, -1.55]) fender(b, 0.9, z, 0.46, 0.6, 0.38, z > 1 ? P2 : WH, 0.1, Math.PI - 0.1, 0.08);
  tail(b, 0.5, 0.8, -2.3);
  // two petals over the hatch open outwards
  const pe = [1, -1].map((s) => {
    const g = P.grp(s * 0.43, 0, 0),
      q = new B(tn),
      W2 = k.patch(
        'top',
        [
          [-1.31, s > 0 ? 0.425 : 0.004],
          [-0.53, s > 0 ? 0.425 : 0.004],
          [-0.53, s > 0 ? 0.004 : -0.425],
          [-1.31, s > 0 ? 0.004 : -0.425],
        ],
        P2,
        { off: 0.045, n: 3.2, sk: 0.012 },
      );
    q.put(W2, 'car');
    lined(q, W2, 'car', '#fff2fa');
    const y = k.pt(k.tz(-0.92), HP - s * 0.43).y;
    g.position.y = y + 0.03;
    P.make(q, g, -s * 0.43, -y - 0.03, 0);
    g.userData.s = s;
    return g;
  });
  P.hatchK = (q) => pe.forEach((g) => (g.rotation.z = -g.userData.s * 2.5 * q));
  P.stT.push(...pe);
  uncap(b, zd);
  {
    const q = new B(tn);
    hollow(P, q, k, zd + 0.01, -0.9, '#a8578f', '#7a2f68', 1.0);
    P.make(q);
  }
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat = [P.inner.children.at(-1)];
  const dg = P.grp(0, 2.12, zd);
  dr.add(torus(0.17, 0.05, 6.2832, 40, 14), GD, [0, 1.98, -2.44], [0.7, 0, 0], 1, 'car');
  P.stT.push(P.make(dr, dg, 0, -2.12, -zd));
  P.gateK = (q) => (dg.rotation.x = 1.35 * q);
  // mane: locks lie on the skin of the head and are free at the tips
  const at = (z, a, o) => {
      const H = z > 0.61 ? h : k,
        t = H.tz(z),
        p = H.pt(t, a);
      return p.addScaledVector(H.nor(clamp(t, 0.01, H.n - 0.01), a), o).toArray();
    },
    locks = [];
  for (let i = 0; i < 22; i++) {
    const s = i % 2 ? 1 : -1,
      j = i >> 1,
      z0 = 1.24 - j * 0.06,
      e = 0.7 + ((j * 5) % 4) * 0.09,
      o = 0.04 + (10 - j) * 0.011,
      q = (u2) => HP - s * lerp(-0.1, e * 1.28, u2);
    locks.push({
      c: RAIN[j % 6],
      r: 0.07,
      w: 1.25,
      soft: 1.0,
      p: [
        at(z0 + 0.02, q(0), -0.07),
        at(z0, q(0.14), o + 0.05),
        at(z0 - 0.12, q(0.42), o + 0.035),
        at(Math.max(z0 - 0.26, -0.1), q(0.72), o + 0.03),
        at(Math.max(z0 - 0.4, -0.2), q(1), o + 0.05 + (j % 2) * 0.03),
        at(Math.max(z0 - 0.58, -0.35), q(1.13), o + 0.09 + (j % 3) * 0.03),
      ],
    });
  }
  for (const [s, i] of [
    [1, 0],
    [-1, 2],
    [1, 4],
    [-1, 5],
  ]) {
    const f = i > 3 ? 0.3 : 1.15;
    locks.push({
      c: RAIN[i],
      r: 0.054,
      w: 1.3,
      soft: 0.8,
      p: [
        at(1.27, HP - s * 0.05, -0.01),
        at(1.36, HP - s * 0.26, 0.075),
        at(1.56, HP - s * 0.4 * f - s * 0.1, 0.07),
        at(1.8, HP - s * 0.46 * f - s * 0.1, 0.055),
        at(1.98, HP - s * 0.56 * f - s * 0.1, 0.08),
      ],
    });
  }
  const mane = new Hair(P, locks, hairMat),
    out = (p, r2) => {
      const H = p.z > 0.61 ? h : k;
      if (p.z > 2.3 || p.z < -2.3) return;
      const [, y, w, q, e] = H.at(H.tz(p.z)),
        f = Math.pow(Math.pow(Math.abs(p.x / (w + r2)), e) + Math.pow(Math.abs((p.y - y) / (q + r2)), e), 1 / e);
      if (f < 1 && f > 0.2) {
        p.x /= f;
        p.y = y + (p.y - y) / f;
      }
    };
  const tl = [];
  for (let i = 0; i < 20; i++) {
    const c = ((i % 10) - 4.5) / 4.5,
      d2 = i > 9 ? 1 : 0,
      o = c * (0.17 + d2 * 0.06);
    tl.push({
      c: RAIN[Math.min(5, Math.floor(((i % 10) / 10) * 6))],
      r: 0.088 - Math.abs(c) * 0.012,
      w: 1.35,
      soft: 1.45,
      up: [1, 0, 0],
      p: [
        [o * 0.25, 1.98, -2.42],
        [o * 0.8, 2.13 + d2 * 0.05, -2.6],
        [o * 1.5, 2.08 + d2 * 0.07, -2.84 - d2 * 0.06],
        [o * 2.0, 1.78, -3.0 - d2 * 0.09],
        [o * 2.3, 1.42, -3.02 - d2 * 0.1],
        [o * 2.2 + (i % 2 ? 0.03 : -0.03), 1.06 + Math.abs(c) * 0.1, -2.95 - d2 * 0.12],
      ],
    });
  }
  const tail2 = new Hair(P, tl, hairMat);
  {
    const g = dg,
      m = tail2.mesh;
    g.attach(m);
    m.position.set(0, -2.12, -zd);
    m.rotation.set(0, 0, 0);
    m.scale.setScalar(1);
  }
  // magic: a rainbow from the horn, a bubble and stars around it
  P.tip = V3(0, 2.3 + 0.91, 1.52 + 0.41);
  const RB2 = RAIN.map((c) => {
    const f = new Flex(
      44,
      7,
      () => 0.03,
      (q, K) => K.set(c),
      MAT.glowr,
    );
    f.mesh.castShadow = false;
    f.mesh.visible = false;
    f.mesh.renderOrder = 4;
    f.mesh.userData.skip = 1;
    P.inner.add(f.mesh);
    return f;
  });
  const bb = (P.bub = P.grp(0, 0, 0));
  bb.userData.skip = 1;
  P.make(new Build().add(new THREE.SphereGeometry(1, 64, 40), '#ffd3f0', 0, 0, 1, 'clear'), bb);
  const st = P.grp(0, 0, 0, bb);
  {
    const q = new Build();
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        y = 1 - (2 * (i + 0.5)) / 26,
        r = Math.sqrt(1 - y * y),
        l = 1.06 + (i % 3) * 0.1;
      q.put(starG(0.055 + (i % 4) * 0.02, 0.03, ['#ffe27a', '#ffffff', '#ffa8d8', '#b9d8ff'][i % 4]), 'lit', [
        [Math.cos(a) * r * l, y * l, Math.sin(a) * r * l],
        [i, i * 1.3, i],
        1,
      ]);
    }
    P.make(q, st);
  }
  bb.visible = false;
  P.bk = 0;
  P.bt = 0;
  P.mg = 0;
  const w0 = V3(),
    w1 = V3(),
    a0 = V3(),
    b0 = V3(),
    up = V3(0, 1, 0),
    sd = V3();
  P.tick = (dt, t, S) => {
    mane.tick(dt, t, S, out);
    tail2.tick(dt, t, S);
    P.bk += (P.bt - P.bk) * Math.min(1, dt * 7);
    bb.visible = P.bk > 0.02;
    bb.scale.setScalar(Math.max(0.01, P.bk * (P.br || 0.9) * (1 + Math.sin(t * 5) * 0.02)));
    st.rotation.set(t * 0.5, t * 1.3, 0);
    const on = P.bt > 0 && P.mg > 0.02;
    P.mg += ((P.bt > 0 ? 1 : 0) - P.mg) * Math.min(1, dt * 5);
    RB2.forEach((f, i) => {
      f.mesh.visible = P.mg > 0.04;
      if (!f.mesh.visible) return;
      sd.set(bb.position.z - P.tip.z, 0, -(bb.position.x - P.tip.x)).normalize();
      const o = (i - 2.5) * 0.058;
      a0.copy(P.tip).addScaledVector(sd, o * 0.3);
      b0.copy(P.tip)
        .lerp(bb.position, Math.min(1, P.mg * 1.05))
        .addScaledVector(sd, o);
      b0.y += (P.br || 0.9) * 0.8 * P.mg;
      const d = a0.distanceTo(b0);
      w0.copy(a0);
      w0.y += 0.5 + d * 0.25;
      w1.copy(b0);
      w1.y += 0.45 + d * 0.3;
      f.set(a0, w0, b0, w1, up);
    });
  };
  P.hop = [0, 2.95, -1.12];
  P.grab = [2.45, 0, 0.7];
  P.cam = [1.3, 2.1, 0.6];
  P.out = [1.75, -2.85];
  P.tail = 3.0;
  P.pre = 1;
  const W = wheel(0.46, 0.34, { rim: PK, hub: GD, white: 1, holes: false }, tn);
  {
    const q = W.rim;
    for (const s of [1, -1])
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 6.2832;
        q.put(
          heartG(0.052, 0.03, WH),
          'car',
          new THREE.Matrix4()
            .makeRotationZ(HP)
            .invert()
            .multiply(new THREE.Matrix4().makeTranslation(s * 0.098, 0, 0))
            .multiply(new THREE.Matrix4().makeRotationX(a))
            .multiply(mtx([0, 0.18, 0], [0, HP, 0])),
        );
      }
  }
  P.axle(W, 0.9, 1.5, 1);
  P.axle(W, 0.9, -0.42);
  P.axle(W, 0.9, -1.55);
  P.tick(0.01, 0, {});
  wells(P, P.stat || [P.stT[0]]);
  mud(P);
  return P;
}
// ============ Мороженое
export function icecream(rims) {
  const MN = '#7fdcc4',
    CR = '#fff4dc',
    PK = '#ff8fb4',
    WF = '#e2a457',
    W2 = '#c8873c',
    CH = '#7a4a30',
    RD = '#f0405a',
    tn = { [PK]: 'm1', [MN]: 'm2' },
    P = rig(PK, MN, tn, rims),
    T = P.root,
    b = new B(tn);
  const h = new Hull([
    [-2.42, 1.46, 0.84, 0.84, 5],
    [-2.3, 1.46, 0.95, 0.93, 5.5],
    [-1, 1.46, 0.98, 0.95, 5.5],
    [1.2, 1.46, 0.98, 0.95, 5.2],
    [1.75, 1.43, 0.95, 0.91, 4.6],
    [2.12, 1.32, 0.86, 0.78, 3.8],
    [2.34, 1.2, 0.66, 0.58, 3.2],
    [2.42, 1.14, 0.3, 0.25, 2.6],
    [2.44, 1.14, 0.05, 0.04, 2],
  ]);
  h.mid = 0.45;
  const zd = -2.24,
    td = h.tz(zd),
    dr = new B(tn);
  tones(b, h.geo(td, 8, CR, 10, 88), 1.22, MN, CR);
  tones(dr, h.geo(0, td, CR, 12, 88), 1.22, MN, CR);
  {
    let a = 1.2,
      z1 = 2.44;
    for (let i = 0; i < 30; i++) {
      const m = (a + z1) / 2,
        q = h.at(h.tz(m));
      q[1] + q[3] > 1.22 ? (a = m) : (z1 = m);
    }
    const L = [[0.0, 1.22, -2.425]];
    for (let i = 0; i <= 60; i++) {
      const u = i / 60,
        z = lerp(-2.22, a - 0.0004, 1 - (1 - u) ** 2),
        t = h.tz(z),
        p = h.pt(t, h.loc('side', z, 1.22)[1]);
      L.push([p.x, 1.22, p.z]);
    }
    b.put(
      limb(
        [
          ...L.slice(1),
          ...L.slice(1, -1)
            .reverse()
            .map((p) => [-p[0], p[1], p[2]]),
        ],
        [0.028, 0.028],
        '#ffffff',
        12,
        300,
      ),
      'car',
    );
  }
  // strawberry glaze runs down from the roof
  {
    const top = new Hull(h.s.map((q, i) => [i ? q[0] : q[0] + 0.1, q[1], q[2] + 0.028, q[3] + 0.035, q[4]])),
      g = twoTone(top.geo(0, 5.45, PK, 9, 88), 2.04, '#000000', PK),
      P = g.attributes.position.array,
      N = g.attributes.normal.array,
      C2 = g.attributes.color.array,
      p = [],
      n = [],
      c = [];
    const edge = (x, z) => 2.06 - 0.0 * z;
    for (let i = 0; i < P.length; i += 9) {
      const y = Math.min(P[i + 1], P[i + 4], P[i + 7]);
      if (C2[i] > 0.01)
        for (let j = 0; j < 9; j++) {
          p.push(P[i + j]);
          n.push(N[i + j]);
          c.push(C2[i + j]);
        }
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    b.put(q, 'car');
    const L = [];
    const add = (m, u, len, r) => {
      const at = (v) => {
        const [t, a] = top.loc(m, m === 'side' ? u : u, v),
          pp = top.pt(t, a);
        return [pp.x, pp.y, pp.z];
      };
      return [at(2.12), at(2.12 - len * 0.5), at(2.12 - len)];
    };
    const len = [0.2, 0.34, 0.24, 0.42, 0.18, 0.3, 0.38, 0.22];
    for (let i = 0; i < 21; i++) {
      const z = -2.08 + i * 0.186,
        l = z > -1.75 && z < 0.1 ? 0.13 + (i % 2) * 0.04 : len[(i * 5) % 8],
        r = 0.088 + (i % 3) * 0.008,
        q2 = add('side', z, z > 1.35 ? l * 0.55 : l, r);
      both(b, limb(q2, [r, r * 0.92, r * 1.08], PK, 18, 16), 'car');
      both(b, paint(ball(r * 1.09, 3), PK), 'car', [q2[2], 0, [0.62, 1, 1]]);
    }
    const col = ['#ffffff', '#ffe05a', '#6fc8ff', '#9be36f', '#c08bff'];
    for (let i = 0; i < 90; i++) {
      const z = rr(-2.2, 1.75),
        x = rr(-0.78, 0.78),
        [t, a] = top.loc('top', z, x),
        pp = top.pt(t, a);
      if (Math.hypot(x, z + 0.55) < 0.66) continue;
      b.add(cap(0.018, 0.06, 8), col[i % 5], [pp.x, pp.y + 0.012, pp.z], [HP, rr(0, 6), rr(0, 6)], 1, 'car');
    }
  }
  rim(
    b,
    h,
    'front',
    [
      [-0.66, 1.4],
      [0.66, 1.4],
      [0.6, 1.9],
      [-0.6, 1.9],
    ],
    '#ffffff',
    GL,
    { n: 5, off: 0.035, hole: 0.92 },
  );
  rim(
    b,
    h,
    'side',
    [
      [1.12, 1.42],
      [1.74, 1.42],
      [1.62, 1.86],
      [1.12, 1.88],
    ],
    '#ffffff',
    GL,
    { n: 5, off: 0.035, hole: 0.88 },
  );
  sides(
    b,
    h,
    [
      [1.02, 0.82],
      [1.045, 0.82],
      [1.045, 1.72],
      [1.02, 1.72],
    ],
    '#5fbfa6',
    { off: 0.004, n: 8, sk: 0.008 },
  );
  b.add(
    tube(
      [
        [-0.24, 0.98, 2.33],
        [-0.12, 0.925, 2.41],
        [0, 0.91, 2.43],
        [0.12, 0.925, 2.41],
        [0.24, 0.98, 2.33],
      ],
      0.024,
      10,
      24,
    ),
    CH,
    0,
    0,
    1,
    'car',
  );
  for (const s of [1, -1]) {
    const [t, a] = h.loc('front', s * 0.56, 1.1),
      p = h.pt(t, a);
    lamp(b, [p.x, p.y, p.z + 0.02], 0.135, '#ffffff');
    b.add(ball(0.075, 3), '#ff9db8', [s * 0.335, 0.985, 2.335], 0, [1, 0.7, 0.35], 'matte');
  }
  {
    const L = [],
      C = ['#ff4d6d', '#ffd23d', '#58b8ff', '#5fe08a', '#c08bff'];
    for (const s of [1, -1])
      for (let i = 0; i < 14; i++) {
        const z = -2.12 + i * 0.285,
          [t, a] = h.loc('side', z, 2.2),
          q = h.pt(t, a),
          n = h.nor(t, a);
        L.push([s * (q.x + n.x * 0.075), q.y + n.y * 0.075, q.z, C[i % 5]]);
      }
    const Q = P.bulbs(L, 0.046);
    P.flash = (t, on, dt) => Q.forEach((q, i) => P.lit(q, on ? ((Math.floor(t * 5) + i) % 3 === 0 ? 1 : 0.12) : 0.03, dt));
  }
  // serving window: rubbish pressed into coloured scoops
  const q = [
    [-1.62, 1.3],
    [-0.02, 1.3],
    [-0.02, 1.84],
    [-1.62, 1.84],
  ];
  rim(b, h, 'side', q, '#ffffff', '#3a2a40', { n: 9, off: 0.04, hole: 0.92 });
  [
    ['#ff8fb4', -1.34],
    ['#fff0b8', -1.06],
    ['#8fe0c0', -0.78],
    ['#b79bf5', -0.5],
    ['#8a5a3c', -0.24],
  ].forEach(([c, z]) => {
    both(b, paint(ball(0.125, 3), c), 'car', [[1.0, 1.5, z], 0, [0.55, 1, 1]]);
    both(
      b,
      paint(
        lathe(
          [
            [0.0, 0.0],
            [0.05, 0.0],
            [0.105, 0.13],
            [0.12, 0.13],
            [0.1, 0.15],
            [0, 0.15],
          ],
          26,
        ),
        WF,
      ),
      'car',
      [[1.01, 1.31, z], 0, [0.6, 1, 1]],
    );
  });
  b.both(box(0.26, 0.05, 1.74, 0.022, 3), '#ffffff', [1.07, 1.265, -0.82], 0, 1, 'car');
  for (let i = 0; i < 8; i++) {
    const z = -1.6 + i * 0.223,
      g = paint(ext(arc(0.42, 0.385, 0.28, 1.5), 0.222, 0.008, 2, 14), i % 2 ? '#ffffff' : RD);
    g.rotateY(0);
    both(b, g, 'car', [[0.985, 1.52, z], 0, 1]);
    both(b, paint(cyl(0.111, 0.111, 0.03, 26, 0.008), i % 2 ? '#ffffff' : RD), 'car', [
      [1.39, 1.63, z],
      [0, 0, HP],
      [1, 1, 1],
    ]);
  }
  // waffle hopper with three scoops on the roof
  const X = 0,
    Z = -0.55;
  b.add(
    lathe(
      [
        [0.34, -0.14],
        [0.4, 0.0],
        [0.6, 0.4],
        [0.64, 0.42],
        [0.64, 0.47],
        [0.58, 0.47],
        [0.54, 0.4],
        [0, 0.34],
      ],
      56,
    ),
    WF,
    [X, 2.42, Z],
    0,
    1,
    'car',
  );
  for (let i = 0; i < 14; i++)
    for (const s of [1, -1]) {
      const a = (i / 14) * 6.2832,
        P = [];
      for (let j = 0; j <= 8; j++) {
        const u = j / 8,
          r = lerp(0.405, 0.605, u) + 0.004,
          w = a + s * u * 0.62;
        P.push([X + Math.cos(w) * r, 2.42 + u * 0.4, Z + Math.sin(w) * r]);
      }
      b.put(limb(P, [0.016, 0.016], W2, 8, 16), 'car');
    }
  // chassis
  const ch = new Hull([
    [-2.2, 0.66, 0.55, 0.1, 5],
    [-2.05, 0.66, 0.68, 0.15, 6],
    [1.9, 0.66, 0.68, 0.15, 6],
    [2.1, 0.66, 0.55, 0.1, 5],
  ]);
  b.put(ch.geo(0, 3, CH, 6, 40), 'car');
  for (const z of [1.55, -0.72, -1.7]) fender(b, 0.9, z, 0.44, 0.56, 0.36, PK, 0.08, Math.PI - 0.08, 0.07);
  b.add(
    tube(
      [
        [-0.84, 0.58, 2.14],
        [-0.76, 0.58, 2.34],
        [-0.4, 0.58, 2.52],
        [0, 0.58, 2.56],
        [0.4, 0.58, 2.52],
        [0.76, 0.58, 2.34],
        [0.84, 0.58, 2.14],
      ],
      0.075,
      18,
      60,
    ),
    '#ffffff',
    0,
    0,
    1,
    'car',
  );
  tail(b, 0.5, 0.6, -2.625);
  b.add(
    tube(
      [
        [-0.8, 0.6, -2.45],
        [-0.6, 0.6, -2.54],
        [0, 0.6, -2.56],
        [0.6, 0.6, -2.54],
        [0.8, 0.6, -2.45],
      ],
      0.07,
      16,
      40,
    ),
    '#ffffff',
    0,
    0,
    1,
    'car',
  );
  uncap(b, zd);
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat = [P.inner.children.at(-1)];
  const dg = P.grp(0, 2.16, zd);
  P.stT.push(P.make(dr, dg, 0, -2.16, -zd));
  P.gateK = (q) => (dg.rotation.x = 1.5 * q);
  // scoops grow in the waffle bowl as the van fills up
  const sc = [],
    scoop = (c2, x, y, z, r) => {
      const g = P.grp(x, y - r * 0.8, z),
        q = new B(tn);
      q.add(ball(r, 5), c2, [0, r * 0.8, 0], 0, [1, 0.93, 1], 'car');
      for (let i = 0; i < 15; i++) {
        const a = (i / 15) * 6.2832;
        q.add(
          ball(r * (0.2 + ((i * 7) % 4) * 0.018), 3),
          c2,
          [Math.cos(a) * r * 0.86, r * 0.24, Math.sin(a) * r * 0.86],
          0,
          [1, 0.75, 1],
          'car',
        );
      }
      P.make(q, g);
      g.userData = { k: 0, skip: 1 };
      sc.push(g);
    };
  scoop('#ff9dbd', -0.26, 3.05, Z + 0.1, 0.345);
  scoop('#fff2c4', 0.27, 3.04, Z + 0.14, 0.335);
  scoop('#9be8cb', 0.0, 3.05, Z - 0.3, 0.345);
  scoop('#8a5a3c', 0.01, 3.44, Z - 0.01, 0.325);
  {
    const g = P.grp(0.02, 3.68, Z),
      q = new B(tn);
    q.add(ball(0.115, 4), RD, [0, 0.14, 0], 0, 1, 'car')
      .add(
        tube(
          [
            [0, 0.22, 0],
            [0.03, 0.36, 0],
            [0.12, 0.44, 0],
          ],
          0.014,
          8,
          16,
        ),
        '#4f8f3a',
      )
      .add(cyl(0.05, 0.05, 0.62, 24, 0.012), WF, [-0.36, -0.06, -0.16], [-0.25, 0, 0.5], 1, 'car');
    P.make(q, g);
    g.userData = { k: 0, skip: 1 };
    sc.push(g);
  }
  P.fillK = (f) => sc.forEach((g, i) => (g.userData.t = f > [0.02, 0.28, 0.52, 0.74, 0.95][i] ? 1 : 0));
  {
    const q = new B(tn);
    hollow(P, q, h, zd + 0.01, -0.62, '#6b4436', '#4a2a2a', 1.02);
    P.make(q);
  }
  // turntable crane with a big spoon: boom and rod are telescopes
  const by = 3.2,
    bz = 0.98,
    yg = P.grp(0, 2.44, bz),
    nB = 4,
    nR = 4;
  {
    const q = new B(tn);
    q.add(cyl(0.24, 0.21, 0.1, 48, 0.025), '#ffffff', [0, 0.05, 0], 0, 1, 'car')
      .add(cyl(0.11, 0.09, 0.46, 36, 0.02), PK, [0, 0.32, 0], 0, 1, 'car')
      .add(ball(0.135, 4), MN, [0, by - 2.44, 0], 0, 1, 'car');
    P.make(q, yg);
  }
  yg.userData.skip = 1;
  const bm = P.grp(0, by - 2.44, 0, yg),
    seg = [],
    rod = [];
  for (let i = 0; i < nB; i++) {
    const g = P.grp(0, 0, 0, bm),
      r = 0.082 - i * 0.014;
    P.make(
      new B(tn)
        .add(cyl(r, r, 0.92, 28, 0.012).rotateX(HP), i % 2 ? '#ffffff' : PK, [0, 0, 0.46], 0, 1, 'car')
        .add(torus(r + 0.006, 0.012, 6.2832, 28, 8), MN, [0, 0, 0.9], 0, 1, 'car'),
      g,
    );
    seg.push(g);
  }
  const hd = P.grp(0, 0, 0, bm);
  P.make(new B(tn).add(ball(0.095, 4), MN, 0, 0, 1, 'car'), hd);
  for (let i = 0; i < nR; i++) {
    const g = P.grp(0, 0, 0, hd),
      r = 0.056 - i * 0.009;
    P.make(new B(tn).add(cyl(r, r, 0.6, 24, 0.01), i % 2 ? RD : '#ffffff', [0, -0.3, 0], 0, 1, 'car'), g);
    rod.push(g);
  }
  const sp = (P.spoon = P.grp(0, 0, 0, hd));
  {
    const q = new B(tn);
    q.add(cyl(0.05, 0.05, 0.08, 24, 0.015), MN, [0, 0, 0], [0, 0, HP], 1, 'car').put(
      limb(
        [
          [-0.3, -0.4, 0],
          [-0.27, -0.18, 0],
          [0, -0.02, 0],
          [0.27, -0.18, 0],
          [0.3, -0.4, 0],
        ],
        [0.026, 0.026],
        MT,
        14,
        56,
      ),
      'metal',
    );
    P.make(q, sp);
  }
  const cup = (P.cup = P.grp(0, -0.4, 0, sp));
  P.make(
    new B(tn)
      .add(
        lathe(
          [
            [0, -0.34],
            [0.14, -0.31],
            [0.26, -0.21],
            [0.325, -0.06],
            [0.335, 0.02],
            [0.31, 0.03],
            [0.295, 0.01],
            [0.285, -0.05],
            [0.23, -0.18],
            [0.12, -0.27],
            [0, -0.295],
          ],
          64,
        ),
        '#e6ebf2',
        0,
        0,
        1,
        'metal',
      )
      .both(ball(0.045, 3), MN, [0.325, 0.0, 0], 0, 1, 'car'),
    cup,
  );
  P.rest = V3(0, 2.66, 1.98);
  P.sp = P.rest.clone();
  P.spt = P.rest.clone();
  P.pr = 0;
  P.prt = 0;
  let yaw = 0;
  const pos = P.sp;
  P.tick = (dt, t, S) => {
    const e = 1 - Math.exp(-dt * 7),
      dx = P.spt.x,
      dz = P.spt.z - bz,
      yT = Math.atan2(dx, dz),
      R = Math.hypot(dx, dz);
    yaw += Math.atan2(Math.sin(yT - yaw), Math.cos(yT - yaw)) * e;
    P.R = lerp(P.R ?? 0.97, clamp(R, 0.75, 3.7), e);
    pos.y = lerp(pos.y, P.spt.y, e);
    pos.x = Math.sin(yaw) * P.R;
    pos.z = bz + Math.cos(yaw) * P.R;
    yg.rotation.y = yaw;
    const ex = Math.max(0, P.R - 0.92) / (nB - 1);
    seg.forEach((g, i) => (g.position.z = ex * i));
    hd.position.z = P.R;
    const D = Math.max(0.12, by - (pos.y + 0.4)),
      er = Math.max(0, D - 0.6) / (nR - 1),
      in0 = Math.min(0, D - 0.6);
    rod.forEach((g, i) => (g.position.y = -er * i - in0 * 1));
    const m = motion(P, dt, S),
      id = P.spt.distanceTo(P.rest) < 0.02;
    P.wx = lerp(P.wx || 0, clamp(-m.x * 0.03, -0.3, 0.3), Math.min(1, dt * 5));
    P.wz = lerp(P.wz || 0, clamp(m.z * 0.03, -0.3, 0.3), Math.min(1, dt * 5));
    sp.position.y = -D;
    sp.rotation.set(id ? P.wz : 0, 0, id ? P.wx + Math.sin(t * 2) * 0.02 : 0);
    P.pr = lerp(P.pr, P.prt, Math.min(1, dt * 9));
    cup.rotation.x = P.pr;
    sc.forEach((g) => {
      const u = g.userData;
      u.v = (u.v || 0) + (((u.t || 0) - u.k) * 120 - (u.v || 0) * 11) * Math.min(dt, 0.03);
      u.k = clamp(u.k + u.v * Math.min(dt, 0.03), 0, 1.4);
      g.visible = u.k > 0.02;
      g.scale.setScalar(Math.max(0.01, u.k));
    });
  };
  P.reach = 5.1;
  P.noLid = 1;
  P.hop = [0, 3.7, Z * U];
  P.Z = Z;
  P.grab = [2.45, 0, 1.3];
  P.cam = [1.2, 2.3, 0.8];
  P.out = [1.6, -2.95];
  P.tail = 3.05;
  const W = wheel(0.44, 0.34, { tyre: '#8a5632', rim: '#ffcfe0', hub: '#ffffff', holes: false }, tn);
  {
    const q2 = W.rim,
      col = ['#ffffff', '#ffe05a', '#6fc8ff', '#9be36f', '#ff5f8f'],
      I = new THREE.Matrix4().makeRotationZ(HP).invert();
    for (const s of [1, -1]) {
      q2.add(
        torus(0.345, 0.052, 6.2832, 64, 16),
        PK,
        I.clone().multiply(mtx([s * 0.135, 0, 0], [0, HP, 0], [1, 1, 0.7])),
        0,
        1,
        'car',
      );
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * 6.2832,
          r = 0.325 + (i % 3) * 0.02;
        q2.add(
          cap(0.012, 0.035, 8),
          col[i % 5],
          I.clone().multiply(mtx([s * 0.172, Math.cos(a) * r, Math.sin(a) * r], [i * 1.3, 0, 0])),
          0,
          1,
          'car',
        );
      }
    }
  }
  W.r = 0.45;
  P.axle(W, 0.9, 1.55, 1);
  P.axle(W, 0.9, -0.72);
  P.axle(W, 0.9, -1.7);
  P.tick(0.01, 0, {});
  wells(P, P.stat || [P.stT[0]]);
  mud(P);
  return P;
}
// ============ Робот
export function robot(rims) {
  const TQ = '#2bb7c9',
    WH = '#f4f7fb',
    OR = '#ff8a3a',
    GR = '#3a4152',
    G2 = '#566075',
    LM = '#b8f04a',
    tn = { [TQ]: 'm1', [OR]: 'm2' },
    P = rig(TQ, OR, tn, rims),
    T = P.root;
  let b = new B(tn);
  const ch = new Hull([
    [-2.42, 0.74, 0.6, 0.14, 6],
    [-2.25, 0.74, 0.72, 0.19, 7],
    [2.0, 0.74, 0.72, 0.19, 7],
    [2.2, 0.74, 0.6, 0.14, 6],
  ]);
  b.put(ch.geo(0, 3, GR, 6, 44), 'car');
  // cargo box
  const k = new Hull([
    [-2.46, 1.52, 0.84, 0.52, 6],
    [-2.34, 1.52, 0.96, 0.62, 7],
    [-1.0, 1.52, 1.0, 0.66, 7],
    [0.4, 1.52, 0.98, 0.64, 7],
    [0.52, 1.52, 0.88, 0.54, 6],
  ]);
  const zd = -2.28,
    td = k.tz(zd),
    dr = new B(tn);
  b.put(k.geo(td, 4, TQ, 12, 96), 'car');
  dr.put(k.geo(0, td, TQ, 14, 96), 'car');
  b.put(k.ring(zd, 0.028, OR, 1), 'car');
  sides(
    b,
    k,
    [
      [-2.1, 1.18],
      [-1.12, 1.18],
      [-1.12, 1.86],
      [-2.1, 1.86],
    ],
    WH,
    { n: 9, off: 0.035 },
  );
  sides(
    b,
    k,
    [
      [-0.92, 1.18],
      [0.22, 1.18],
      [0.22, 1.86],
      [-0.92, 1.86],
    ],
    WH,
    { n: 9, off: 0.035 },
  );
  sides(
    b,
    k,
    [
      [-2.02, 1.26],
      [-1.2, 1.26],
      [-1.2, 1.36],
      [-2.02, 1.36],
    ],
    OR,
    { n: 9, off: 0.055 },
  );
  for (let i = 0; i < 4; i++)
    sides(
      b,
      k,
      [
        [-0.8 + i * 0.14, 1.3],
        [-0.72 + i * 0.14, 1.3],
        [-0.72 + i * 0.14, 1.56],
        [-0.8 + i * 0.14, 1.56],
      ],
      GR,
      { n: 6, off: 0.042, sk: 0.01 },
      'car',
    );
  const GW = [];
  {
    const mk = (n, r, c) => {
      const g = [];
      for (let i = 0; i < n * 4; i++) {
        const a = (i / (n * 4)) * 6.2832,
          q = i % 4 < 2 ? r : r * 0.775;
        g.push([Math.cos(a) * q, Math.sin(a) * q]);
      }
      const s = poly(g, 0.013),
        o = new THREE.Path();
      o.absarc(0, 0, r * 0.36, 0, 6.2832, true);
      s.holes.push(o);
      return paint(ext(s, 0.05, 0.015, 3, 6).rotateY(HP), c);
    };
    for (const s of [1, -1])
      for (const [n, r1, c, y, z, w, p] of [
        [8, 0.2, OR, 1.64, -0.06, 1, 0],
        [6, 0.15, TQ, 1.7, -0.392, -8 / 6, 0.3],
        [8, 0.19, TQ, 1.63, -1.4, 1, 0],
        [6, 0.142, OR, 1.72, -1.716, -8 / 6, 0.3],
      ]) {
        const g = P.grp(s * 1.052, y, z);
        g.rotation.order = 'YXZ';
        if (s < 0) g.rotation.y = Math.PI;
        P.make(
          new B(tn)
            .put(mk(n, r1, c), 'car')
            .add(cyl(r1 * 0.2, r1 * 0.2, 0.075, 24, 0.012), MT, [0.01, 0, 0], [0, 0, HP], 1, 'metal'),
          g,
        );
        g.userData.skip = 1;
        GW.push([g, w * s, p]);
      }
  }
  b.put(
    k.patch(
      'top',
      [
        [-1.02, 0.62],
        [0.18, 0.62],
        [0.18, -0.62],
        [-1.02, -0.62],
      ],
      '#1a2030',
      { off: 0.012, n: 7 },
    ),
    'matte',
  ).put(
    k.patch(
      'top',
      [
        [-1.12, 0.72],
        [0.28, 0.72],
        [0.28, -0.72],
        [-1.12, -0.72],
      ],
      OR,
      { off: 0.06, n: 7, hole: 0.89 },
    ),
    'car',
  );
  uncap(b, zd);
  {
    const q = new B(tn);
    hollow(P, q, k, zd + 0.01, -1.0, '#2a5a68', '#1a2a38');
    P.make(q);
  }
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat = [P.inner.children.at(-1)];
  const dg = P.grp(0, 1.02, zd);
  P.stT.push(P.make(dr, dg, 0, -1.02, -zd));
  P.gateK = (q) => (dg.rotation.x = -1.75 * q);
  // two flaps over the hopper open outwards
  const hy = 2.215,
    fp = [1, -1].map((s) => {
      const g = P.grp(s * 0.66, hy, -0.42),
        q = new B(tn);
      q.add(box(0.655, 0.05, 1.26, 0.022, 3), WH, [-s * 0.33, 0.0, 0], 0, 1, 'car')
        .add(box(0.4, 0.03, 0.1, 0.013, 3), OR, [-s * 0.33, 0.032, 0.4], 0, 1, 'car')
        .add(box(0.4, 0.03, 0.1, 0.013, 3), OR, [-s * 0.33, 0.032, -0.4], 0, 1, 'car')
        .add(cyl(0.032, 0.032, 1.1, 18, 0.008), MT, [0, 0, 0], [HP, 0, 0], 1, 'metal');
      P.make(q, g);
      g.userData.s = s;
      return g;
    });
  P.hatchK = (q) => fp.forEach((g) => (g.rotation.z = -g.userData.s * 2.6 * q));
  P.stT.push(...fp);
  b = new B(tn);
  // jet pack lamps and bumper
  const bp = new Hull([
    [2.08, 0.74, 0.8, 0.17, 4.5],
    [2.24, 0.74, 0.88, 0.21, 4.6],
    [2.42, 0.74, 0.78, 0.18, 4.4],
    [2.52, 0.74, 0.56, 0.1, 3.6],
  ]);
  b.put(bp.geo(0, 3, OR, 8, 52), 'car');
  for (const s of [1, -1])
    b.put(paint(box(0.24, 0.07, 0.05, 0.03, 4), hot('#fff2c8', 1.2)), 'lit', [[s * 0.5, 0.76, 2.5], [0, s * 0.22, 0], 1]);
  b.add(box(0.52, 0.12, 0.05, 0.03, 3), GR, [0, 0.74, 2.515], 0, 1, 'car');
  for (const z of [1.52, -0.42, -1.6]) fender(b, 0.92, z, 0.47, 0.6, 0.4, TQ, 0.1, Math.PI - 0.1, 0.08);
  tail(b, 0.6, 0.72, -2.4);
  P.stat.push(P.make(b));
  // the upper body turns, rises and folds
  const TZ = 1.32,
    tg = (P.tor = P.grp(0, 0, TZ)),
    to0 = P.grp(0, 0, 0, tg),
    hdg = (P.hd = P.grp(0, 0, 0, tg));
  tg.userData.skip = 1;
  b = new B(tn);
  // hips and torso: the cab folds up into a chest
  b.add(cyl(0.4, 0.46, 0.3, 44, 0.04), G2, [0, 1.05, 1.32], 0, 1, 'car').add(
    torus(0.42, 0.035, 6.2832, 48, 10),
    OR,
    [0, 1.2, 1.32],
    [HP, 0, 0],
    1,
    'car',
  );
  const to = new Hull([
    [0.72, 1.8, 0.62, 0.46, 4],
    [0.84, 1.8, 0.82, 0.6, 4.6],
    [1.35, 1.8, 0.88, 0.64, 4.6],
    [1.8, 1.78, 0.82, 0.58, 4.4],
    [1.98, 1.76, 0.64, 0.44, 4],
    [2.02, 1.76, 0.5, 0.32, 3.6],
  ]);
  to.mid = 0.4;
  b.put(to.geo(0, 5, WH, 9, 72), 'car');
  b.add(
    ext(
      poly(
        [
          [-0.47, 1.7],
          [0.47, 1.7],
          [0.42, 2.04],
          [-0.42, 2.04],
        ],
        0.1,
      ),
      0.1,
      0.035,
      4,
      10,
    ),
    TQ,
    [0, 0, 2.02],
    0,
    1,
    'car',
  ).add(
    ext(
      poly(
        [
          [-0.41, 1.745],
          [0.41, 1.745],
          [0.37, 1.995],
          [-0.37, 1.995],
        ],
        0.07,
      ),
      0.03,
      0.01,
      3,
      10,
    ),
    GL,
    [0, 0, 2.065],
    0,
    1,
    'dark',
  );
  b.add(
    ext(
      poly(
        [
          [-0.34, 1.36],
          [0.34, 1.36],
          [0.4, 1.6],
          [-0.4, 1.6],
        ],
        0.06,
      ),
      0.08,
      0.03,
      4,
    ),
    GR,
    [0, 0, 2.0],
    0,
    1,
    'car',
  );
  for (let i = 0; i < 3; i++) b.add(box(0.6 - i * 0.03, 0.036, 0.04, 0.014, 3), OR, [0, 1.42 + i * 0.062, 2.045], 0, 1, 'car');
  for (const s of [1, -1]) lamp(b, [s * 0.6, 1.52, 1.94], 0.11, TQ);
  P.make(b, to0, 0, 0, -TZ);
  b = new B(tn);
  // head with a screen face
  b.add(cyl(0.17, 0.2, 0.22, 32, 0.02), GR, [0, 2.46, 1.32], 0, 1, 'car');
  for (const y of [2.42, 2.49]) b.add(torus(0.185, 0.016, 6.2832, 32, 8), G2, [0, y, 1.32], [HP, 0, 0], 1, 'car');
  const hd = new Hull([
    [0.92, 2.86, 0.34, 0.24, 3.4],
    [1.0, 2.86, 0.45, 0.33, 4],
    [1.35, 2.86, 0.5, 0.36, 4],
    [1.62, 2.86, 0.46, 0.33, 4],
    [1.72, 2.86, 0.36, 0.25, 3.6],
    [1.735, 2.86, 0.3, 0.2, 3.4],
  ]);
  hd.mid = 0.4;
  b.put(hd.geo(0, 5, TQ, 9, 64), 'car');
  b.add(
    ext(
      poly(
        [
          [-0.37, -0.23],
          [0.37, -0.23],
          [0.37, 0.23],
          [-0.37, 0.23],
        ],
        0.13,
      ),
      0.1,
      0.035,
      4,
      12,
    ),
    WH,
    [0, 2.86, 1.72],
    0,
    1,
    'car',
  ).add(
    ext(
      poly(
        [
          [-0.31, -0.175],
          [0.31, -0.175],
          [0.31, 0.175],
          [-0.31, 0.175],
        ],
        0.1,
      ),
      0.03,
      0.01,
      3,
      12,
    ),
    '#10182a',
    [0, 2.86, 1.768],
    0,
    1,
    'dark',
  );
  for (const s of [1, -1]) {
    b.put(
      paint(
        ext(
          poly(
            [
              [-0.05, -0.07],
              [0.05, -0.07],
              [0.05, 0.07],
              [-0.05, 0.07],
            ],
            0.045,
          ),
          0.012,
          0.003,
          2,
          10,
        ),
        hot('#6ff2ff', 1.25),
      ),
      'lit',
      [[s * 0.145, 2.895, 1.788], 0, 1],
    );
    b.add(cyl(0.12, 0.12, 0.09, 32, 0.025), OR, [s * 0.53, 2.86, 1.34], [0, 0, HP], 1, 'car').add(
      cyl(0.06, 0.06, 0.12, 24, 0.015),
      WH,
      [s * 0.56, 2.86, 1.34],
      [0, 0, HP],
      1,
      'car',
    );
  }
  b.put(
    paint(
      tube(
        [
          [-0.085, 2.795, 1.79],
          [-0.045, 2.765, 1.79],
          [0, 2.755, 1.79],
          [0.045, 2.765, 1.79],
          [0.085, 2.795, 1.79],
        ],
        0.013,
        8,
        20,
      ),
      hot('#6ff2ff', 1.25),
    ),
    'lit',
  );
  b.add(cyl(0.02, 0.02, 0.22, 12), GR, [0.0, 3.3, 1.3], 0, 1, 'car').put(paint(ball(0.062, 3), hot(LM, 1.15)), 'lit', [
    [0, 3.44, 1.3],
    0,
    1,
  ]);
  P.make(b, hdg, 0, 0, -TZ);
  {
    const Q = [
      ...P.bulbs([[0, 3.44, 1.3 - TZ, '#ff3a2a']], 0.078, hdg),
      ...P.bulbs(
        [
          [0.6, 2.86, 1.34 - TZ, '#ffb52e'],
          [-0.6, 2.86, 1.34 - TZ, '#ffb52e'],
        ],
        0.062,
        hdg,
      ),
      ...P.bulbs(
        [-2, -1, 0, 1, 2].map((i) => [i * 0.13, 0.76, 2.545, '#46e0ff']),
        0.034,
      ),
    ];
    P.flash = (t, on, dt) => {
      const s = (t * 7) % 8;
      P.lit(Q[0], on && t % 0.5 < 0.25 ? 1 : 0, dt);
      P.lit(Q[1], on && t % 0.5 < 0.25 ? 1 : 0, dt);
      P.lit(Q[2], on && t % 0.5 >= 0.25 ? 1 : 0, dt);
      for (let i = 0; i < 5; i++) P.lit(Q[3 + i], on ? Math.max(0, 1 - Math.abs((s > 4 ? 8 - s : s) - i) * 0.8) : 0, dt);
    };
  }
  // arms: shoulder, upper arm, telescopic forearm, hand with three fingers
  P.gw = 0;
  const L1 = 0.74,
    SH = (s) => V3(s * 1.02, 2.02, 0),
    arm = [1, -1].map((s) => {
      const sh = P.grp(s * 1.02, 2.02, 0, tg);
      P.make(
        new B(tn)
          .add(ball(0.235, 5), OR, 0, 0, 1, 'car')
          .add(torus(0.195, 0.028, 6.2832, 44, 12), WH, [-s * 0.13, 0, 0], [0, HP, 0], 1, 'car'),
        sh,
      );
      const up2 = P.grp(0, 0, 0, tg),
        el = P.grp(0, 0, 0, tg),
        rd = P.grp(0, 0, 0, tg),
        ha = P.grp(0, 0, 0, tg);
      P.make(
        new B(tn).put(
          limb(
            [
              [0, 0, 0.05],
              [0, 0, L1 * 0.5],
              [0, 0, L1],
            ],
            [0.125, 0.105, 0.1],
            GR,
            30,
            24,
          ),
          'car',
        ),
        up2,
      );
      P.make(
        new B(tn)
          .add(ball(0.145, 4), G2, 0, 0, 1, 'car')
          .put(
            new Hull([
              [0.0, 0, 0.1, 0.1, 3],
              [0.09, 0, 0.165, 0.165, 3.4],
              [0.34, 0, 0.19, 0.19, 3.4],
              [0.56, 0, 0.165, 0.165, 3.4],
              [0.62, 0, 0.11, 0.11, 3],
            ]).geo(0, 4, TQ, 10, 48),
            'car',
          )
          .put(
            new Hull([
              [0.3, 0, 0.196, 0.196, 3.4],
              [0.36, 0, 0.196, 0.196, 3.4],
            ]).geo(0, 1, WH, 3, 48),
            'car',
          ),
        el,
      );
      P.make(new B(tn).add(cyl(0.062, 0.062, 1, 28).rotateX(HP), MT, [0, 0, 0.5], 0, 1, 'metal'), rd);
      const h2 = new B(tn);
      h2.add(ball(0.115, 4), GR, 0, 0, 1, 'car').add(cyl(0.1, 0.085, 0.1, 32, 0.02).rotateX(HP), WH, [0, 0, -0.07], 0, 1, 'car');
      for (const [a, y] of [
        [-0.07, 0.05],
        [0.07, 0.05],
        [0, -0.07],
      ])
        h2.put(
          limb(
            [
              [a, y, 0.06],
              [a * 1.7, y * 1.9, 0.15],
              [a * 1.5, y * 1.7, 0.25],
              [a * 0.7, y * 0.8, 0.31],
            ],
            [0.046, 0.046, 0.04, 0.026],
            OR,
            18,
            22,
          ),
          'car',
        );
      P.make(h2, ha);
      return { s, up2, el, rd, ha, t: V3(), p: V3() };
    });
  P.hnd = arm.map((a) => a.ha);
  P.up = 0;
  P.ut = 0;
  P.yaw = 0;
  P.yt = 0;
  P.fast = 7;
  const dHand = [V3(0.94, 1.17, 1.86), V3(-0.94, 1.17, 1.86)];
  P.hands = arm.map((a, i) => {
    a.t.copy(dHand[i]);
    a.p.copy(dHand[i]);
    return a.t;
  });
  P.relax = () => {
    P.ut = 0;
    P.yt = 0;
    P.hands.forEach((t, i) => t.copy(dHand[i]));
  };
  const Z = V3(0, 0, 1),
    sh = V3(),
    H = V3(),
    D = V3(),
    E = V3(),
    pole = V3(),
    q0 = new THREE.Quaternion(),
    Yq = new THREE.Quaternion(),
    Yv = V3(0, 1, 0);
  P.tick = (dt, t, S) => {
    P.gw += dt * ((S.mode === 'garage' ? 0.8 : 0.35) + clamp((S.v || 0) * 0.42, -5, 9) + (P.ut ? 3 : 0));
    for (const [g, w, p] of GW) g.rotation.x = P.gw * w + p;
    if (t > (P.hn || 0)) {
      if (P.hn) {
        P.h0 = t;
        P.hk = Math.random();
        P.hd2 = Math.random() < 0.5 ? 1 : -1;
      }
      P.hn = t + 5 + Math.random() * 6;
    }
    {
      const u = t - (P.h0 ?? -9);
      P.hq =
        u < 0 || u > 2.6
          ? 0
          : P.hk < 0.38
            ? P.hd2 * 6.2832 * (((q) => q * q * (3 - 2 * q))(clamp(u / 1.5, 0, 1)) - (u > 1.5 ? 1 : 0))
            : P.hd2 * 1.05 * Math.min(1, u * 3, (2.6 - u) * 3);
    }
    const e = 1 - Math.exp(-dt * P.fast);
    P.up += (P.ut - P.up) * e;
    P.yaw += (P.yt - P.yaw) * e;
    const m = motion(P, dt, S),
      id = P.ut === 0 && P.up < 0.05;
    P.lean = lerp(P.lean || 0, clamp(m.x * 0.012, -0.1, 0.1), Math.min(1, dt * 5));
    P.nod = lerp(P.nod || 0, clamp(-m.z * 0.012, -0.09, 0.09), Math.min(1, dt * 5));
    tg.position.y = -0.2 * (1 - P.up) + (id ? 0 : Math.sin(t * 2) * 0.008);
    tg.rotation.set(0, P.yaw, 0);
    hdg.position.y = -0.17 * (1 - P.up);
    hdg.rotation.set(P.nod, id ? clamp((S.st || 0) * 0.9, -0.5, 0.5) + Math.sin(t * 0.7) * 0.06 + P.hq : 0, P.lean);
    Yq.setFromAxisAngle(Yv, -P.yaw);
    for (const a of arm) {
      a.p.lerp(a.t, 1 - Math.exp(-dt * P.fast * 1.3));
      H.copy(a.p);
      H.z -= TZ;
      H.applyQuaternion(Yq);
      H.y -= tg.position.y;
      sh.set(a.s * 1.02, 2.02, 0);
      D.copy(H).sub(sh);
      const d = Math.max(0.2, D.length()),
        L2 = clamp(d - L1 * 0.72, 0.8, 4.2);
      D.divideScalar(d);
      const c = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1),
        sn = Math.sqrt(1 - c * c);
      pole.set(a.s * 1.0, -0.25, -0.55);
      if (H.y > 2.6) pole.set(a.s, 0.1, 0.25);
      pole.addScaledVector(D, -pole.dot(D)).normalize();
      E.copy(sh)
        .addScaledVector(D, L1 * c)
        .addScaledVector(pole, L1 * sn);
      a.up2.position.copy(sh);
      a.up2.quaternion.setFromUnitVectors(Z, D.copy(E).sub(sh).normalize());
      D.copy(H).sub(E);
      const l = D.length();
      D.normalize();
      q0.setFromUnitVectors(Z, D);
      a.el.position.copy(E);
      a.el.quaternion.copy(q0);
      a.rd.position.copy(E).addScaledVector(D, 0.5);
      a.rd.quaternion.copy(q0);
      a.rd.scale.z = Math.max(0.02, l - 0.56);
      a.ha.position.copy(H);
      a.ha.quaternion.copy(q0);
    }
  };
  P.reach = 5.1;
  P.hop = [0, 2.75, -0.5];
  P.grab = [2.5, 0, 1.61];
  P.cam = [1.2, 2.4, 0.6];
  P.out = [1.55, -2.95];
  P.tail = 3.05;
  P.TZ = TZ;
  const W = wheel(0.47, 0.38, { rim: WH, hub: OR, sp: 6 }, tn);
  P.axle(W, 0.92, 1.52, 1);
  P.axle(W, 0.92, -0.42);
  P.axle(W, 0.92, -1.6);
  P.tick(0.01, 0, {});
  wells(P, P.stat || [P.stT[0]]);
  mud(P);
  return P;
}
// ============ Бульдозер с прессом
export function dozer(rims) {
  const YL = '#ffb81f',
    BL = '#2f86d6',
    DK2 = '#39404f',
    OR = '#ff7430',
    tn = { [YL]: 'm1', [BL]: 'm2' },
    P = rig(YL, BL, tn, rims),
    T = P.root,
    b = new B(tn);
  // caterpillar tracks: the plates really run round
  const R = 0.43,
    Za = 1.42,
    Zb = -1.62,
    Yc = 0.475,
    Ls = Za - Zb,
    Lt = 2 * Ls + 2 * Math.PI * R,
    NP = 36,
    pads = [],
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    v = V3(),
    one = V3(1, 1, 1);
  {
    const pb = new Build()
        .add(box(0.47, 0.055, (Lt / NP) * 0.86, 0.018, 2), '#2b2f3a', 0, 0, 1, 'matte')
        .add(box(0.47, 0.06, 0.05, 0.018, 2), '#3a4050', [0, 0.045, 0], 0, 1, 'matte'),
      g = pb.geos().matte;
    for (const s of [1, -1]) {
      const m = new THREE.InstancedMesh(g, MAT.matte, NP);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.userData.skip = 1;
      m.name = 'matte';
      P.inner.add(m);
      pads.push([m, s]);
    }
  }
  // the belt is soft: wherever a plate would sink into the ground it is pushed up, its neighbours follow and the plates turn along the line
  const py = new Float32Array(NP),
    pz = new Float32Array(NP),
    pu = new Float32Array(NP),
    W4 = (v2) => v2.applyMatrix4(P.inner.matrixWorld);
  let up = 0,
    sag = 0;
  const lay = (d, gr) => {
    let deep = 0;
    for (const [m, s] of pads) {
      for (let i = 0; i < NP; i++) {
        const u = ((((i * Lt) / NP + d) % Lt) + Lt) % Lt;
        let y,
          z,
          w = 0;
        if (u < Ls) {
          z = Zb + u;
          y = R;
        } else if (u < Ls + Math.PI * R) {
          const a = (u - Ls) / R;
          z = Za + Math.sin(a) * R;
          y = Math.cos(a) * R;
        } else if (u < 2 * Ls + Math.PI * R) {
          const q = u - Ls - Math.PI * R;
          z = Za - q;
          y = -R;
          w = Math.sin((q / Ls) * Math.PI);
        } else {
          const a = Math.PI + (u - 2 * Ls - Math.PI * R) / R;
          z = Zb + Math.sin(a) * R;
          y = Math.cos(a) * R;
        }
        y += Yc - w * sag;
        py[i] = y;
        pz[i] = z;
        pu[i] = 0;
        if (gr && y < Yc + 0.1) {
          W4(v.set(s * 0.86, y - 0.03, z));
          const n = (gr(v.x, v.z) - v.y) / (0.82 * U);
          if (n > 0) {
            pu[i] = n;
            deep = Math.max(deep, n);
          } else if (w) pu[i] = Math.max(n + 0.01, -0.2 * Math.min(1, w * 1.6));
        }
      }
      if (gr)
        for (let k = 0; k < 4; k++)
          for (let i = 0; i < NP; i++) {
            const a = pu[(i + NP - 1) % NP],
              c = pu[(i + 1) % NP];
            if (py[i] < Yc) pu[i] = Math.max(pu[i], (a + c) * 0.47);
          }
      for (let i = 0; i < NP; i++) py[i] += Math.min(pu[i], 0.3);
      for (let i = 0; i < NP; i++) {
        const a = (i + NP - 1) % NP,
          c = (i + 1) % NP;
        M.compose(v.set(s * 0.86, py[i], pz[i]), Q.setFromEuler(E.set(Math.atan2(py[a] - py[c], pz[c] - pz[a]), 0, 0)), one);
        m.setMatrixAt(i, M);
      }
      m.instanceMatrix.needsUpdate = true;
    }
    return deep;
  };
  P.hug = (gr, dt, air) => {
    P.hugs = 1;
    sag += ((air ? 0.1 : 0) - sag) * Math.min(1, dt * 9);
    P.inner.position.y = up;
    P.root.updateWorldMatrix(true, true);
    const deep = lay(P.ld || 0, gr),
      over = up + deep - 0.15;
    up = over > up ? over : Math.max(0, up + (Math.max(0, over) - up) * Math.min(1, dt * 7));
    if (deep > 0.15) {
      P.inner.position.y = up;
      P.inner.updateWorldMatrix(false, true);
      lay(P.ld || 0, gr);
    }
  };
  lay(0);
  for (const s of [1, -1]) {
    b.add(box(0.22, 0.34, 2.7, 0.1, 4), DK2, [s * 0.82, Yc, (Za + Zb) / 2], 0, 1, 'car')
      .add(box(0.6, 0.07, 3.62, 0.035, 3), YL, [s * 0.86, 1.02, -0.1], 0, 1, 'car')
      .put(
        limb(
          [
            [s * 0.86, 1.02, 1.7],
            [s * 0.86, 0.98, 1.92],
            [s * 0.86, 0.84, 2.06],
          ],
          [0.05, 0.045, 0.04],
          YL,
          14,
          16,
        ),
        'car',
      );
  }
  // chassis and bonnet
  b.add(box(1.24, 0.52, 3.9, 0.12, 4), DK2, [0, 0.8, -0.12], 0, 1, 'car');
  const h = new Hull([
    [1.0, 1.38, 0.6, 0.4, 5],
    [1.12, 1.38, 0.66, 0.47, 5],
    [1.75, 1.36, 0.65, 0.45, 4.6],
    [2.02, 1.33, 0.61, 0.4, 4],
    [2.12, 1.31, 0.5, 0.31, 3.6],
    [2.14, 1.31, 0.2, 0.12, 3],
  ]);
  h.mid = 0.4;
  b.put(h.geo(0, 5, YL, 10, 72), 'car');
  b.add(
    ext(
      poly(
        [
          [-0.42, 1.05],
          [0.42, 1.05],
          [0.42, 1.5],
          [-0.42, 1.5],
        ],
        0.12,
      ),
      0.06,
      0.025,
      5,
      12,
    ),
    DK2,
    [0, 0, 2.135],
    0,
    1,
    'car',
  );
  for (let i = 0; i < 5; i++) b.add(box(0.7, 0.035, 0.03, 0.014, 3), MT, [0, 1.12 + i * 0.078, 2.17], 0, 1, 'metal');
  for (const s of [1, -1]) {
    lamp(b, [s * 0.5, 1.62, 2.03], 0.115, MT);
    sides(
      b,
      h,
      [
        [1.22, 1.16],
        [1.88, 1.16],
        [1.88, 1.52],
        [1.22, 1.52],
      ],
      DK2,
      { off: 0.01, n: 6 },
    );
  }
  for (let i = 0; i < 4; i++)
    sides(
      b,
      h,
      [
        [1.3 + i * 0.14, 1.22],
        [1.37 + i * 0.14, 1.22],
        [1.37 + i * 0.14, 1.46],
        [1.3 + i * 0.14, 1.46],
      ],
      YL,
      { off: 0.022, n: 4, sk: 0.01 },
    );
  b.add(cyl(0.075, 0.075, 0.62, 26, 0.01), MT, [0.36, 2.06, 1.5], 0, 1, 'metal')
    .add(cyl(0.1, 0.1, 0.34, 30, 0.03), DK2, [0.36, 2.04, 1.5], 0, 1, 'car')
    .add(cyl(0.11, 0.1, 0.05, 26, 0.01), DK2, [0.36, 1.8, 1.5], 0, 1, 'car');
  // cab: posts, glass all round, a thick friendly roof
  b.add(box(1.36, 0.62, 1.08, 0.12, 4), YL, [0, 1.34, 0.42], 0, 1, 'car').add(
    box(1.12, 0.06, 0.86, 0.02),
    BK,
    [0, 1.655, 0.42],
    0,
    1,
    'matte',
  );
  for (const x of [0.61, -0.61])
    for (const z of [-0.05, 0.88])
      b.put(
        limb(
          [
            [x, 1.55, z],
            [x * 0.97, 2.1, z * 0.98 + 0.01],
            [x * 0.93, 2.66, z * 0.93 + 0.03],
          ],
          [0.055, 0.05, 0.05],
          YL,
          18,
          18,
        ),
        'car',
      );
  b.add(box(1.46, 0.17, 1.24, 0.08, 5), YL, [0, 2.74, 0.42], 0, 1, 'car').add(
    box(1.28, 0.05, 1.06, 0.02),
    DK2,
    [0, 2.635, 0.42],
    0,
    1,
    'car',
  );
  for (const s of [1, -1]) b.add(box(0.02, 0.98, 0.84, 0.008), '#c9f0ff', [s * 0.6, 2.14, 0.42], 0, 1, 'clear');
  b.add(box(1.1, 0.98, 0.02, 0.008), '#c9f0ff', [0, 2.14, 0.885], 0, 1, 'clear').add(
    box(1.1, 0.98, 0.02, 0.008),
    '#c9f0ff',
    [0, 2.14, -0.05],
    0,
    1,
    'clear',
  );
  b.add(box(0.5, 0.1, 0.42, 0.05, 4), OR, [0, 1.73, 0.22], 0, 1, 'car')
    .add(box(0.5, 0.56, 0.1, 0.05, 4), OR, [0, 2.02, 0.02], [-0.1, 0, 0], 1, 'car')
    .add(cyl(0.035, 0.04, 0.32, 16), DK2, [0, 1.82, 0.72], [-0.45, 0, 0]);
  for (const [k, x] of [
    ['bc', 0.5],
    ['bd', -0.5],
  ])
    b.add(cyl(0.11, 0.12, 0.05, 28, 0.01), BK, [x, 2.85, 0.42]).put(
      paint(
        lathe(
          [
            [0, 0.2],
            [0.06, 0.19],
            [0.1, 0.13],
            [0.11, 0],
          ].reverse(),
          30,
        ),
        '#ffa53a',
      ),
      k,
      [[x, 2.87, 0.42], 0, 1],
    );
  // the box: walls with a window, a ram inside, a funnel on top
  const z0 = -2.32,
    z1 = -0.22,
    y0 = 1.06,
    y1 = 2.46,
    W0 = 0.98;
  b.add(box(2 * W0, 0.1, z1 - z0, 0.04, 3), DK2, [0, y0 + 0.02, (z0 + z1) / 2], 0, 1, 'car').add(
    box(2 * W0, y1 - y0, 0.1, 0.04, 3),
    BL,
    [0, (y0 + y1) / 2, z1 - 0.02],
    0,
    1,
    'car',
  );
  for (const s of [1, -1]) {
    const sh = poly(
      [
        [z0, y0],
        [z1, y0],
        [z1, y1],
        [z0, y1],
      ],
      0.1,
    );
    sh.holes.push(
      poly(
        [
          [z0 + 0.3, y0 + 0.34],
          [z1 - 0.24, y0 + 0.34],
          [z1 - 0.24, y1 - 0.28],
          [z0 + 0.3, y1 - 0.28],
        ],
        0.12,
      ),
    );
    b.put(paint(side(sh, 0.09, 0.03, 4, 10), BL), 'car', [[s * (W0 - 0.03), 0, 0], 0, 1]);
    const fr = poly(
      [
        [z0 + 0.24, y0 + 0.28],
        [z1 - 0.18, y0 + 0.28],
        [z1 - 0.18, y1 - 0.22],
        [z0 + 0.24, y1 - 0.22],
      ],
      0.16,
    );
    fr.holes.push(
      poly(
        [
          [z0 + 0.32, y0 + 0.36],
          [z1 - 0.26, y0 + 0.36],
          [z1 - 0.26, y1 - 0.3],
          [z0 + 0.32, y1 - 0.3],
        ],
        0.11,
      ),
    );
    b.put(paint(side(fr, 0.05, 0.02, 3, 10), '#ffffff'), 'car', [[s * (W0 + 0.02), 0, 0], 0, 1]);
    b.add(
      box(0.02, y1 - y0 - 0.6, z1 - z0 - 0.52, 0.008),
      '#d5f3ff',
      [s * (W0 - 0.01), (y0 + y1) / 2 + 0.03, (z0 + z1) / 2 + 0.03],
      0,
      1,
      'clear',
    );
  }
  const F0 = -1.98,
    F1 = -0.62;
  b.add(box(2 * W0, 0.09, z1 - F1 + 0.02, 0.035, 3), BL, [0, y1 - 0.02, (z1 + F1) / 2], 0, 1, 'car').add(
    box(2 * W0, 0.09, F0 - z0 + 0.02, 0.035, 3),
    BL,
    [0, y1 - 0.02, (z0 + F0) / 2],
    0,
    1,
    'car',
  );
  for (const s of [1, -1])
    b.add(box(0.2, 0.09, F1 - F0 + 0.1, 0.035, 3), BL, [s * (W0 - 0.11), y1 - 0.02, (F0 + F1) / 2], 0, 1, 'car').add(
      box(0.07, 0.34, F1 - F0 + 0.18, 0.03, 3),
      YL,
      [s * (W0 - 0.1), y1 + 0.15, (F0 + F1) / 2],
      [0, 0, -s * 0.32],
      1,
      'car',
    );
  b.add(box(1.86, 0.34, 0.07, 0.03, 3), YL, [0, y1 + 0.15, F1 + 0.06], [0.32, 0, 0], 1, 'car').add(
    box(1.86, 0.34, 0.07, 0.03, 3),
    YL,
    [0, y1 + 0.15, F0 - 0.06],
    [-0.32, 0, 0],
    1,
    'car',
  );
  tail(b, 0.72, 0.84, -2.33);
  b.add(box(1.7, 0.16, 0.2, 0.06, 4), DK2, [0, 0.84, -2.24], 0, 1, 'car');
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat = [P.inner.children.at(-1)];
  const gt = P.grp(0, y1, z0),
    gb = new B(tn);
  gb.add(box(2 * W0 - 0.02, y1 - y0 - 0.02, 0.1, 0.045, 4), BL, [0, -(y1 - y0) / 2, 0], 0, 1, 'car')
    .add(box(1.5, 0.14, 0.06, 0.03, 3), YL, [0, -0.32, -0.05], 0, 1, 'car')
    .add(box(1.5, 0.14, 0.06, 0.03, 3), YL, [0, -1.06, -0.05], 0, 1, 'car');
  P.stT.push(P.make(gb, gt));
  P.gateK = (k) => (gt.rotation.x = 1.45 * k);
  // ram and load
  const rm = P.grp(0, 0, z1 - 0.16);
  P.make(
    new B(tn)
      .add(box(1.72, 1.18, 0.12, 0.04, 3), OR, [0, 1.72, 0], 0, 1, 'car')
      .add(box(1.4, 0.1, 0.05, 0.02), '#ffffff', [0, 1.98, -0.07], 0, 1, 'car')
      .add(box(1.4, 0.1, 0.05, 0.02), '#ffffff', [0, 1.46, -0.07], 0, 1, 'car'),
    rm,
  );
  const rr2 = P.grp(0, 1.72, z1 - 0.08);
  P.make(new B(tn).add(cyl(0.1, 0.1, 1, 28).rotateX(HP), MT, [0, 0, -0.5], 0, 1, 'metal'), rr2);
  rm.userData.skip = rr2.userData.skip = 1;
  const pile = P.grp(0, 0, z0 + 0.08);
  pile.userData.skip = 1;
  const J = junk(26, 0.95).map((o, i) => {
    const l = Math.floor(i / 9),
      g = P.grp((((i * 4) % 9) / 8 - 0.5) * 1.2, y0 + 0.08 + l * 0.34, 0.34 + (((i * 7) % 9) / 9) * 1.35, pile);
    g.add(o);
    g.visible = false;
    return g;
  });
  P.fillK = (f) => J.forEach((g, i) => (g.visible = f * 26 > i + 0.1));
  P.shelf(
    [1.62, 1.08, 0.54]
      .flatMap((z, i) => [-0.6, 0, 0.6].map((x, j) => [x, y0 + 0.3, z, ((i * 2 + j) % 3) * 0.06 - 0.05]))
      .concat([
        [-0.32, y0 + 0.8, 1.5, 0.2],
        [0.3, y0 + 0.8, 1.45, -0.15],
      ]),
    0.84,
    pile,
    (n) => J.forEach((g) => (g.position.y = (g.userData.y ??= g.position.y) + (n > 9 ? 0.95 : n ? 0.48 : 0))),
  );
  P.pr = 0;
  P.press = () => {
    P.pr = 1.5;
  };
  // lift arms and the bucket
  const PV = V3(0, 1.62, -0.42),
    arms = [1, -1].map((s) => {
      const g = P.grp(s * 1.16, PV.y, PV.z);
      P.make(
        new B(tn)
          .add(box(0.13, 0.24, 1.75, 0.06, 4), OR, [0, 0, 0.8], 0, 1, 'car')
          .add(cyl(0.17, 0.17, 0.2, 32, 0.03), DK2, 0, [0, 0, HP], 1, 'car')
          .add(cyl(0.09, 0.09, 0.24, 24, 0.02), MT, 0, [0, 0, HP], 1, 'metal'),
        g,
      );
      const q = P.grp(0, 0, 0, g);
      P.make(
        new B(tn)
          .add(box(0.085, 0.15, 1.5, 0.035, 3), YL, [0, 0, -0.72], 0, 1, 'car')
          .add(cyl(0.12, 0.12, 0.16, 28, 0.03), DK2, 0, [0, 0, HP], 1, 'car'),
        q,
      );
      g.userData.skip = 1;
      return [g, q];
    });
  b.add;
  {
    const ax = new B(tn);
    ax.both(cyl(0.085, 0.085, 0.24, 24, 0.01), DK2, [1.05, PV.y, PV.z], [0, 0, HP], 1, 'car');
    P.make(ax);
  }
  const bk = (P.bucket = P.grp(0, 0.5, 2.3)),
    kb = new B(tn);
  bk.userData.skip = 1;
  {
    const pr = poly(
      [
        [-0.02, 0.42],
        [-0.08, 0.02],
        [0.02, -0.32],
        [0.24, -0.4],
        [0.86, -0.4],
        [0.86, -0.34],
        [0.27, -0.32],
        [0.1, -0.26],
        [0.01, 0.02],
        [0.07, 0.42],
      ],
      0.02,
    );
    kb.put(paint(side(pr, 2.3, 0.012, 2, 12), YL), 'car');
    for (const s of [1, -1])
      kb.put(
        paint(
          side(
            poly(
              [
                [-0.03, 0.42],
                [-0.09, 0.02],
                [0.01, -0.33],
                [0.24, -0.42],
                [0.88, -0.42],
                [0.72, -0.1],
                [0.4, 0.3],
                [0.2, 0.42],
              ],
              0.06,
            ),
            0.08,
            0.03,
            3,
            8,
          ),
          YL,
        ),
        'car',
        [[s * 1.14, 0, 0], 0, 1],
      ).add(cyl(0.09, 0.09, 0.12, 24, 0.02), DK2, [s * 1.16, 0, -0.06], [0, 0, HP], 1, 'car');
    for (let i = 0; i < 7; i++) kb.add(box(0.17, 0.06, 0.18, 0.025, 2), MT, [(i - 3) * 0.345, -0.375, 0.92], 0, 1, 'metal');
    kb.add(cyl(0.05, 0.05, 2.3, 18), OR, [0, 0.43, 0.02], [0, 0, HP], 1, 'car');
    for (let i = 0; i < 6; i++)
      kb.add(
        ext(
          poly(
            [
              [-0.1, -0.16],
              [0.06, -0.16],
              [0.16, 0.16],
              [0, 0.16],
            ],
            0.01,
          ),
          0.012,
          0.004,
          1,
        ),
        i % 2 ? '#ffffff' : '#2b2f3a',
        [(i - 2.5) * 0.33, 0.1, -0.075],
        [-0.1, Math.PI, 0],
        1,
        'car',
      );
  }
  P.make(kb, bk);
  P.bu = 0.05;
  P.but = 0.05;
  P.bp = -0.3;
  P.bpt = -0.3;
  const A0 = Math.atan2(-1.1, 2.72),
    A1 = 1.74;
  {
    const Lb = P.bulbs(
      Array.from({ length: 10 }, (_, i) => [(i % 2 ? -1 : 1) * 1.045, 2.34, -0.42 - Math.floor(i / 2) * 0.42, '#ff9a1a']),
      0.05,
    );
    P.flash = (t, on, dt) =>
      Lb.forEach((q, j) => {
        const w = (t * 9 - Math.floor(j / 2)) % 5;
        P.lit(q, on ? Math.max(0.05, 1 - (w < 0 ? w + 5 : w) * 0.5) : 0, dt);
      });
  }
  P.tick = (dt, t, S) => {
    const e = 1 - Math.exp(-dt * 4.6);
    P.bu += (P.but - P.bu) * e;
    P.bp += (P.bpt - P.bp) * e;
    const a = lerp(A0, A1, P.bu),
      L = lerp(2.93, 2.3, clamp(P.bu * 1.1, 0, 1));
    arms.forEach(([g, q]) => {
      g.rotation.x = -a;
      q.position.z = L;
    });
    bk.position.set(0, PV.y + Math.sin(a) * L, PV.z + Math.cos(a) * L);
    bk.rotation.x = P.bp + (Math.abs(S.v || 0) > 0.5 && P.bu < 0.1 ? Math.sin(t * 23) * 0.012 : 0);
    P.ld = ((S.spin || 0) * 0.5) / 0.82;
    if (!P.hugs) lay(P.ld);
    if (P.pr > 0) P.pr = Math.max(0, P.pr - dt);
    const k = P.pr > 0 ? Math.sin(Math.min(1, ((1.5 - P.pr) / 1.5) * 1.0) * Math.PI) : 0,
      kk = Math.min(1, k * 1.25);
    rm.position.z = z1 - 0.16 - kk * 1.12;
    rr2.scale.z = Math.max(0.05, kk * 1.12 + 0.02);
    pile.scale.z = 1 - kk * 0.52;
  };
  P.noLid = 1;
  P.seat = [0, 1.5 * U - 0.3, 0.27 * U];
  P.exit = [2.1, 0, 1.2];
  P.hop = [0, 3.1, -1.3 * U];
  P.grab = [0, 0, 5.1];
  P.cam = [0.6, 2.3, 1.7];
  P.out = [1.45, -2.95];
  P.tail = 3.0;
  const W = wheel(0.385, 0.3, { rim: OR, hub: YL, lugs: 12 }, tn);
  P.axle(W, 0.88, Za, 1);
  P.axle(W, 0.88, (Za + Zb) / 2);
  P.axle(W, 0.88, Zb);
  P.wheels.forEach((w) => {
    w.oy = 0.09;
    w.tr = 0.02;
    w.front = false;
  });
  P.tick(0.01, 0, {});
  mud(P);
  return P;
}
export const RIGS = [
  null,
  vacuum,
  tractor,
  dino,
  rocket,
  ufo,
  unicorn,
  icecream,
  robot,
  dozer,
  crane,
  hen,
  hippo,
  cat,
  frontal,
  lateral,
  rear,
  jelly,
  bug,
  saucer,
];
