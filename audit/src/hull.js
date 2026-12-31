// Smooth panelled bodies: a hull is a tube of super-ellipse sections along z; windows, stripes and rims are cut to its curvature.
import { THREE, MAT, Build, mtx, clamp, lerp, lathe, cyl, ball, box, torus, ext } from './kit.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z),
  C = (h) => new THREE.Color(h);
export class Hull {
  constructor(st) {
    this.s = st;
    this.n = st.length - 1;
  } // [z, y, halfW, halfH, exponent]
  at(t) {
    const s = this.s,
      i = Math.min(this.n - 1, Math.max(0, Math.floor(t))),
      f = t - i,
      g = (k, j) => s[clamp(k, 0, this.n)][j] ?? 2.4,
      o = [];
    for (let j = 0; j < 5; j++) {
      const p0 = g(i, j),
        p1 = g(i + 1, j);
      const z0 = g(i, 0),
        z1 = g(i + 1, 0),
        h = z1 - z0 || 1e-6;
      if (!j) {
        o.push(lerp(z0, z1, f));
        continue;
      }
      const sl = (k) => {
        if (k <= 0 || k >= this.n)
          return k <= 0
            ? (g(1, j) - g(0, j)) / (g(1, 0) - g(0, 0) || 1e-6)
            : (g(this.n, j) - g(this.n - 1, j)) / (g(this.n, 0) - g(this.n - 1, 0) || 1e-6);
        const a = (g(k, j) - g(k - 1, j)) / (g(k, 0) - g(k - 1, 0) || 1e-6),
          b = (g(k + 1, j) - g(k, j)) / (g(k + 1, 0) - g(k, 0) || 1e-6);
        return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
      };
      const m0 = sl(i) * h,
        m1 = sl(i + 1) * h,
        f2 = f * f,
        f3 = f2 * f;
      o.push((2 * f3 - 3 * f2 + 1) * p0 + (f3 - 2 * f2 + f) * m0 + (3 * f2 - 2 * f3) * p1 + (f3 - f2) * m1);
    }
    o[2] = Math.max(o[2], 0.001);
    o[3] = Math.max(o[3], 0.001);
    return o;
  }
  pt(t, a) {
    const [z, y, w, h, e] = this.at(t),
      c = Math.cos(a),
      s = Math.sin(a),
      r = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e);
    return V(w * c * r, y + h * s * r, z);
  }
  nor(t, a) {
    const e = 0.004,
      t0 = Math.max(0, t - e),
      t1 = Math.min(this.n, t + e),
      A = this.pt(t1, a).sub(this.pt(t0, a)),
      B = this.pt(t, a + e).sub(this.pt(t, a - e)),
      n = B.cross(A).normalize(),
      q = this.at(t),
      p = this.pt(t, a);
    if (n.x * p.x + n.y * (p.y - q[1]) < 0) n.negate();
    return n;
  }
  tz(z) {
    let a = 0,
      b = this.n;
    const up = this.s[this.n][0] > this.s[0][0];
    for (let i = 0; i < 26; i++) {
      const m = (a + b) / 2;
      this.at(m)[0] < z === up ? (a = m) : (b = m);
    }
    return (a + b) / 2;
  }
  geo(t0 = 0, t1 = this.n, col = '#fff', sub = 9, na = 56) {
    const N = Math.ceil((t1 - t0) * sub),
      pos = [],
      nr = [],
      cl = [],
      P = [],
      K =
        typeof col === 'function'
          ? col
          : (
              (c) => () =>
                c
            )(C(col));
    for (let i = 0; i <= N; i++) {
      const t = lerp(t0, t1, i / N);
      P.push(
        Array.from({ length: na + 1 }, (_, j) => {
          const a = ((j % na) / na) * 6.283185;
          return [this.pt(t, a), this.nor(clamp(t, 0.004, this.n - 0.004), a)];
        }),
      );
    }
    const tri = (...q) =>
      q.forEach(([p, n]) => {
        pos.push(p.x, p.y, p.z);
        nr.push(n.x, n.y, n.z);
        const c = K(p, n);
        cl.push(c.r, c.g, c.b);
      });
    for (let i = 0; i < N; i++)
      for (let j = 0; j < na; j++) {
        const a = P[i][j],
          b = P[i][j + 1],
          c = P[i + 1][j + 1],
          d = P[i + 1][j];
        tri(a, b, c);
        tri(a, c, d);
      }
    for (const [r, f] of [
      [0, -1],
      [N, 1],
    ]) {
      const q = this.at(r ? t1 : t0),
        m = V(0, q[1], q[0]),
        n = V(0, 0, f);
      if (q[2] < 0.002) continue;
      for (let j = 0; j < na; j++) {
        const a = [P[r][j][0], n],
          b = [P[r][j + 1][0], n],
          o = [m, n];
        f > 0 ? tri(o, a, b) : tri(o, b, a);
      }
    }
    return mk(pos, nr, cl);
  }
  // locate a point on the skin: side by (z,y), top by (z,x), front/back by (x,y)
  loc(m, u, v) {
    if (m === 'side') {
      const t = this.tz(u),
        [, y, , h] = this.at(t),
        q = clamp((v - y) / h, -0.995, 0.995);
      let a = -1.5707,
        b = 1.5707;
      for (let i = 0; i < 24; i++) {
        const c = (a + b) / 2;
        (this.pt(t, c).y - y) / h < q ? (a = c) : (b = c);
      }
      return [t, a];
    }
    if (m === 'top') {
      const t = this.tz(u),
        w = this.at(t)[2],
        q = clamp(v / w, -0.995, 0.995);
      let a = 0,
        b = 3.14159;
      for (let i = 0; i < 24; i++) {
        const c = (a + b) / 2;
        this.pt(t, c).x / w > q ? (a = c) : (b = c);
      }
      return [t, a];
    }
    let a = m === 'front' ? this.n * (this.mid ?? 0.5) : this.n * (this.mid ?? 0.5),
      b = m === 'front' ? this.n : 0;
    const F = (t) => {
      const [, y, w, h, e] = this.at(t);
      return Math.abs(u / w) ** e + Math.abs((v - y) / h) ** e < 1;
    };
    for (let i = 0; i < 26; i++) {
      const c = (a + b) / 2;
      F(c) ? (a = c) : (b = c);
    }
    const [, y, w, h] = this.at(a);
    return [a, Math.atan2(((v - y) / h) * h, u)];
  }
  // q: four corners; o.n corner roundness (2 = oval), o.in = hollow frame
  patch(m, q, col, o = {}) {
    const { off = 0.018, n = 6, hole = 0, flip = 1, sk = 0.03, soft = 0.06 } = o,
      S = 56,
      rho = hole ? [hole, hole, lerp(hole, 1, 0.3), lerp(hole, 1, 0.7), 1, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1 - soft, 1, 1],
      of = hole ? [-sk, off * 0.6, off, off, off * 0.6, -sk] : [off, off, off, off, off, off, off * 0.55, -sk],
      P = rho.map((r, i) =>
        Array.from({ length: S + 1 }, (_, j) => {
          const a = ((j % S) / S) * 6.283185,
            c = Math.cos(a),
            s = Math.sin(a),
            R = r * Math.pow(Math.abs(c) ** n + Math.abs(s) ** n, -1 / n),
            u = (R * c + 1) / 2,
            v = (R * s + 1) / 2,
            L = (k) => lerp(lerp(q[0][k], q[1][k], u), lerp(q[3][k], q[2][k], u), v),
            [t, an] = this.loc(m, L(0), L(1)),
            p = this.pt(t, an),
            N = this.nor(clamp(t, 0.004, this.n - 0.004), an);
          return [p.addScaledVector(N, of[i]), N];
        }),
      );
    const pos = [],
      K = C(col);
    const push = (...v) => v.forEach((p) => pos.push(p.x * flip, p.y, p.z));
    for (let i = 0; i < P.length - 1; i++)
      for (let j = 0; j < S; j++) {
        const a = P[i][j],
          b = P[i][j + 1],
          c = P[i + 1][j + 1],
          d = P[i + 1][j];
        for (const T of [
          [a, b, c],
          [a, c, d],
        ]) {
          const A = T[0][0],
            B = T[1][0],
            D = T[2][0],
            nn = B.clone().sub(A).cross(D.clone().sub(A));
          if (nn.lengthSq() < 1e-14) continue;
          const skirt = hole ? i === 0 || i === P.length - 2 : i === P.length - 2;
          let ok = nn.dot(T[0][1]) > 0;
          if (skirt) {
            const c0 = P[hole ? 2 : 0][0][0];
            const mid = P[1].reduce((s, q2) => s.add(q2[0]), V(0, 0, 0)).multiplyScalar(1 / P[1].length);
            const out = A.clone().sub(mid);
            ok = nn.dot(out) > 0;
            if (hole && i === 0) ok = !ok;
          }
          ok !== flip < 0 ? push(A, B, D) : push(A, D, B);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return smooth(g, K);
  }
  ring(z, r, col, k = 1, a0 = 0, a1 = 6.283185) {
    const t = this.tz(z),
      full = a1 - a0 > 6.28,
      N = 72,
      pts = Array.from({ length: full ? N : N + 1 }, (_, i) => {
        const a = lerp(a0, a1, i / N),
          p = this.pt(t, a),
          q = this.at(t);
        p.x *= k;
        p.y = q[1] + (p.y - q[1]) * k;
        return p;
      });
    return paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, full), 96, r, 10, full), col);
  }
}
const mk = (p, n, c) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
};
// average normals of close vertices whose faces are within ~50 degrees
function smooth(g, K) {
  const P = g.attributes.position,
    N = g.attributes.normal,
    m = new Map(),
    key = (i) => `${Math.round(P.getX(i) * 2e3)},${Math.round(P.getY(i) * 2e3)},${Math.round(P.getZ(i) * 2e3)}`;
  for (let i = 0; i < P.count; i++) {
    const k = key(i);
    (m.get(k) || m.set(k, []).get(k)).push(i);
  }
  const o = new Float32Array(P.count * 3),
    a = V(),
    b = V(),
    c = V();
  for (const L of m.values())
    for (const i of L) {
      a.fromBufferAttribute(N, i);
      c.set(0, 0, 0);
      for (const j of L) {
        b.fromBufferAttribute(N, j);
        if (a.dot(b) > 0.6) c.add(b);
      }
      c.normalize().toArray(o, i * 3);
    }
  g.setAttribute('normal', new THREE.BufferAttribute(o, 3));
  return paint(g, K);
}
export function paint(g, col) {
  if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
  const n = g.attributes.position.count,
    a = new Float32Array(n * 3),
    K = typeof col === 'function' ? col : null,
    c = K ? null : C(col),
    p = V();
  for (let i = 0; i < n; i++) (K ? K(p.fromBufferAttribute(g.attributes.position, i)) : c).toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
Build.prototype.put = function (g, mat = 'paint', M) {
  if (M) {
    g = g.clone();
    g.applyMatrix4(M instanceof THREE.Matrix4 ? M : mtx(...M));
  }
  (this.g[mat] ||= []).push(g);
  return this;
};
// tapered limb through points with radius per point
export function limb(pts, rad, col, na = 28, N = 60) {
  const c = new THREE.CatmullRomCurve3(
      pts.map((p) => V(...p)),
      false,
      'centripetal',
    ),
    F = c.computeFrenetFrames(N),
    P = [],
    K =
      typeof col === 'function'
        ? col
        : (
            (q) => () =>
              q
          )(C(col)),
    R = (u) => {
      const x = u * (rad.length - 1),
        i = Math.min(rad.length - 2, Math.floor(x)),
        f = x - i,
        e = f * f * (3 - 2 * f);
      return lerp(rad[i], rad[i + 1], e);
    };
  for (let i = 0; i <= N; i++) {
    const u = i / N,
      o = c.getPointAt(u);
    P.push(
      Array.from({ length: na + 1 }, (_, j) => {
        const a = ((j % na) / na) * 6.283185,
          n = F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a));
        return [o.clone().addScaledVector(n, R(u)), n];
      }),
    );
  }
  const p = [],
    n = [],
    cl = [],
    tri = (...q) =>
      q.forEach(([a, b]) => {
        p.push(a.x, a.y, a.z);
        n.push(b.x, b.y, b.z);
        const k = K(a, b);
        cl.push(k.r, k.g, k.b);
      });
  for (let i = 0; i < N; i++)
    for (let j = 0; j < na; j++) {
      const a = P[i][j],
        b = P[i][j + 1],
        d = P[i + 1][j + 1],
        e = P[i + 1][j];
      tri(a, b, d);
      tri(a, d, e);
    }
  const g = mk(p, n, cl);
  const t = V()
    .fromArray(p, 3)
    .sub(V().fromArray(p, 0))
    .cross(V().fromArray(p, 6).sub(V().fromArray(p, 0)));
  if (t.dot(V().fromArray(n, 0)) < 0)
    for (const at of ['position', 'normal', 'color']) {
      const A = g.attributes[at].array;
      for (let i = 0; i < A.length; i += 9)
        for (let k = 0; k < 3; k++) {
          const q = A[i + 3 + k];
          A[i + 3 + k] = A[i + 6 + k];
          A[i + 6 + k] = q;
        }
    }
  return g;
}
// cut a mesh by the plane y = Y so that a two-tone seam is perfectly crisp
export function twoTone(g, Y, low, high) {
  const P = g.attributes.position.array,
    N = g.attributes.normal.array,
    p = [],
    n = [],
    c = [],
    L = C(low),
    H = C(high);
  const put = (poly, k) => {
    for (let i = 1; i < poly.length - 1; i++)
      for (const q of [poly[0], poly[i], poly[i + 1]]) {
        p.push(q[0], q[1], q[2]);
        n.push(q[3], q[4], q[5]);
        c.push(k.r, k.g, k.b);
      }
  };
  for (let i = 0; i < P.length; i += 9) {
    const T = [0, 1, 2].map((j) => [
        P[i + j * 3],
        P[i + j * 3 + 1],
        P[i + j * 3 + 2],
        N[i + j * 3],
        N[i + j * 3 + 1],
        N[i + j * 3 + 2],
      ]),
      A = [],
      B = [];
    for (let j = 0; j < 3; j++) {
      const a = T[j],
        b = T[(j + 1) % 3];
      (a[1] < Y ? A : B).push(a);
      if (a[1] < Y !== b[1] < Y) {
        const t = (Y - a[1]) / (b[1] - a[1]),
          m = a.map((v, k) => v + (b[k] - v) * t);
        A.push(m);
        B.push(m);
      }
    }
    if (A.length > 2) put(A, L);
    if (B.length > 2) put(B, H);
  }
  return mk(p, n, c);
}
export const mixc = (a, b) => {
  const A = C(a),
    B = C(b),
    o = C('#fff');
  return (t) => o.copy(A).lerp(B, clamp(t, 0, 1));
};
