// One store for everything that stands still: thousands of small things lie in a few big buffers, and the chip gets a list "from here to there" instead of an order for each.
// A thing keeps its own mesh aside (the sun still sees it). As soon as it moves it is taken out of the store and drawn by itself; when it has stood still for a while it goes back.
import * as THREE from 'three';
import { MAT } from './kit.js';
import { RL, alt, steep, put, off, rootOf } from './relief.js';
import { mix } from './pack.js';
const NV = 65000,
  NI = 400000,
  LIM = 14000,
  HID = 96,
  M = new THREE.Matrix4(),
  W = new THREE.Matrix4(),
  N3 = new THREE.Matrix3(),
  v = new THREE.Vector3(),
  n = new THREE.Vector3(),
  cc = new THREE.Color(),
  FR = new THREE.Frustum(),
  PM = new THREE.Matrix4(),
  cam = new THREE.Vector3();
const OWN = { has: (m) => m === MAT.neon || m === MAT.cry || m === MAT.jelly };
const KEY = new Map([
    [MAT.paint, 'a'],
    [MAT.matte, 'a'],
    [MAT.gloss, 'b'],
    [MAT.metal, 'b'],
  ]),
  HOUSE = new Map(),
  ss = (a, b, x) => {
    const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
const tell = (o) => {
  const m = o.material;
  if (KEY.has(m)) return [KEY.get(m), mix(KEY.get(m))];
  if (m === MAT.window) return ['w', m];
  if (o.name === 'pack' && o.geometry.attributes.aR) return [m === mix('a') ? 'a' : 'b', m];
  if (
    !m.isMeshStandardMaterial ||
    Array.isArray(m) ||
    !m.vertexColors ||
    m.transparent ||
    m.side !== 0 ||
    m.map ||
    m.alphaTest ||
    o.name === 'pack' ||
    (m.defines &&
      (m.defines.RLCAR != null || m.defines.RLSOLO != null || m.defines.LKLAMP != null || m.defines.LKGLASS != null)) ||
    !OWN.has(m)
  )
    return null;
  return [m.uuid, m];
};
const shown = (o) => {
  for (; o; o = o.parent) {
    if (!o.visible) return false;
    if (o.isScene) return true;
  }
  return false;
};
let VT = 0;
const PV = new WeakMap(),
  pv = (p) => {
    if (!p) return false;
    if (p.isScene) return true;
    let e = PV.get(p);
    if (!e) PV.set(p, (e = { t: 0, v: false }));
    if (e.t !== VT) {
      e.t = VT;
      e.v = p.visible && pv(p.parent);
    }
    return e.v;
  };
export const depStat = { owners: 0, parts: 0, tris: 0, drawn: 0, out: 0, back: 0, ms: 0, chunks: 0 };
class Chunk {
  constructor(scene, mat, nv, ni) {
    this.nv = nv;
    this.ni = ni;
    this.v = 0;
    this.i = 0;
    const g = (this.g = new THREE.BufferGeometry());
    this.P = new Float32Array(nv * 3);
    this.N = new Int8Array(nv * 4);
    this.C = new Uint16Array(nv * 4);
    this.Q = new Uint8Array(nv * 2);
    this.I = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
    this.w = this.I.BYTES_PER_ELEMENT;
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.N, 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(this.C, 4, true));
    g.setAttribute('aR', new THREE.BufferAttribute(this.Q, 2, true));
    g.setIndex(new THREE.BufferAttribute(this.I, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    g.boundingBox = new THREE.Box3(new THREE.Vector3(-1e4, -1e4, -1e4), new THREE.Vector3(1e4, 1e4, 1e4));
    this.T = [g.index, g.attributes.color, g.attributes.aR];
    for (const a of this.T)
      a.onUploadCallback = () => {
        a.up = a.version;
        if (this.shut) this.drop(a);
      };
    const m = (this.m = new THREE.Mesh(g, mat));
    m.name = 'depot';
    m.mdS = new Int32Array(256);
    m.mdC = new Int32Array(256);
    m.mdN = 0;
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.castShadow = false;
    m.raycast = () => {};
    Object.assign(m.userData, { pack: 1, lkSeen: 1, twin: 1 });
    m.matrixAutoUpdate = false;
    m.visible = false;
    scene.add(m);
    m.updateMatrixWorld(true);
  }
  // once it is full and lies on the chip, the copy in memory is not needed any more
  seal() {
    if (this.shut) return;
    this.shut = 1;
    for (const a of this.T) if (a.up === a.version) this.drop(a);
  }
  drop(a) {
    a.array = new a.array.constructor(0);
    const A = this.g.attributes;
    if (a === this.g.index) this.I = null;
    else if (a === A.color) this.C = null;
    else this.Q = null;
  }
  dirty(at, c, all) {
    const A = this.g.attributes,
      L = [
        [A.position, 3],
        [A.normal, 4],
      ];
    if (all) L.push([A.color, 4], [A.aR, 2]);
    for (const [a, w] of L) {
      a.addUpdateRange(at * w, c * w);
      a.needsUpdate = true;
    }
  }
}
export class Depot {
  constructor(scene, step) {
    this.scene = scene;
    this.step = step;
    this.H = new Map();
    this.O = new Map();
    this.L = [];
    this.t = 0;
  }
  wants(o, n) {
    if (
      o.isSkinnedMesh ||
      !o.receiveShadow ||
      o.renderOrder ||
      !o.geometry.attributes.color ||
      !tell(o) ||
      o.layers.was != null ||
      o.userData.stored ||
      o.userData.solo ||
      o.userData.bump ||
      Object.prototype.hasOwnProperty.call(o, 'onBeforeRender')
    )
      return false;
    if (this.O.has(o) || !o.parent) return false;
    if (o.name !== 'pack' && n * (o.isInstancedMesh ? o.count : 1) > LIM) return false;
    if (RL.on && o.name !== 'pack') {
      const r = rootOf(o);
      if ((r && !(o.isInstancedMesh && !r.userData.rlAt)) || r === RL.truck) return false;
    }
    return shown(o.parent) ? 1 : 2;
  }
  take(o, L) {
    const t0 = performance.now();
    if (this.O.has(o) || o.layers.was != null || !this.scene || (!o.isInstancedMesh && o.geometry !== L[0])) return;
    let top = o;
    while (top.parent) top = top.parent;
    if (top !== this.scene) return;
    const q = {
      o,
      L,
      mat: o.material,
      in: 0,
      ban: 0,
      calm: 0,
      wait: 60,
      ins: o.isInstancedMesh,
      e: new Float64Array(16),
      iv: 0,
      rl: RL.on,
    };
    if (!this.plan(q)) return;
    this.O.set(o, q);
    this.L.push(q);
    this.sign(q);
    this.bake(q, 1);
    this.enter(q);
    depStat.ms += performance.now() - t0;
    depStat.owners = this.L.length;
  }
  enter(q) {
    q.mask = q.o.layers.mask;
    q.o.layers.mask = HID;
    q.in = 1;
  }
  leave(q) {
    const o = q.o;
    if (!q.in) return;
    q.in = 0;
    if (o.layers.was != null) o.layers.was = q.mask;
    else o.layers.mask = q.mask;
    q.calm = 0;
    if (++q.ban > 1) q.wait = Math.min(1e9, q.wait * 3);
    depStat.out++;
  }
  // which points are really used, and how the copies fall into groups that are near each other
  plan(q) {
    const { o, L } = q,
      g = L[0],
      idx = g.index,
      n = g.attributes.position.count,
      I = idx ? idx.array : null,
      ni = I ? I.length : n - (n % 3),
      S = [];
    let map = new Int32Array(n).fill(-1),
      use = [];
    const X = (k) => (I ? I[k] : k);
    const G = []; // groups: {use, src: copies, lists per level}
    const lists = (f) => {
      const R = [];
      let last = null;
      for (let l = 0; l < L.length; l++) {
        const h = L[l];
        if (l && h === L[l - 1]) {
          R.push(last);
          continue;
        }
        const A = h.index ? h.index.array : null,
          c = A ? A.length : ni,
          out = [];
        for (let k = 0; k < c; k += 3) {
          const a = A ? A[k] : k;
          if (f && !f(a)) continue;
          out.push(a, A ? A[k + 1] : k + 1, A ? A[k + 2] : k + 2);
        }
        R.push((last = out));
      }
      return R;
    };
    if (o.isInstancedMesh) {
      const used = [];
      for (let k = 0; k < ni; k++) {
        const a = X(k);
        if (map[a] < 0) {
          map[a] = used.length;
          used.push(a);
        }
      }
      const B = new Map(),
        tri = ni / 3;
      let cell = 11;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, M);
        W.multiplyMatrices(o.matrixWorld, M);
        const e = W.elements,
          k = tri > 1500 ? i : Math.round(e[12] / cell) + ',' + Math.round(e[14] / cell);
        let b = B.get(k);
        if (!b) B.set(k, (b = []));
        b.push(i);
      }
      const R = lists();
      for (const c of B.values()) G.push({ used, map, c, R });
    } else {
      const rg = o.userData.rg;
      if (rg && g.boundingSphere.radius > 16) {
        const own = new Int32Array(n),
          P = g.attributes.position,
          B = new Map();
        let id = 0;
        for (const [at, c, m] of rg)
          for (let i = 0; i < m; i++) {
            const a = at + i * c;
            let x = 0,
              z = 0,
              w = 0;
            for (let k = 0; k < c; k += Math.max(1, c >> 3)) {
              x += P.getX(a + k);
              z += P.getZ(a + k);
              w++;
            }
            const k = Math.round(x / w / 18) + ',' + Math.round(z / w / 18);
            let b = B.get(k);
            if (b === undefined) B.set(k, (b = id++));
            own.fill(b, a, a + c);
          }
        const U = Array.from({ length: id }, () => []);
        for (let k = 0; k < ni; k++) {
          const a = X(k);
          if (map[a] < 0) {
            const u = U[own[a]];
            map[a] = u.length;
            u.push(a);
          }
        }
        const all = lists(),
          R = U.map(() => []);
        all.forEach((A, l) => {
          if (l && A === all[l - 1]) {
            R.forEach((r) => r.push(r[l - 1]));
            return;
          }
          const s = U.map(() => []);
          for (let k = 0; k < A.length; k += 3) s[own[A[k]]].push(A[k], A[k + 1], A[k + 2]);
          R.forEach((r, b) => r.push(s[b]));
        });
        U.forEach((used, b) => {
          if (used.length) G.push({ used, map, c: [-1], R: R[b] });
        });
      } else {
        const used = [];
        for (let k = 0; k < ni; k++) {
          const a = X(k);
          if (map[a] < 0) {
            map[a] = used.length;
            used.push(a);
          }
        }
        G.push({ used, map, c: [-1], R: lists() });
      }
    }
    let nv = 0,
      nx = 0;
    for (const p of G) {
      p.nv = p.used.length * p.c.length;
      nv += p.nv;
      let last = null;
      for (const r of p.R) {
        if (r !== last) nx += r.length * p.c.length;
        last = r;
      }
    }
    if (!nv || !nx) return false;
    const [key, mat] = tell(o);
    let H = this.H.get(key);
    if (!H) this.H.set(key, (H = []));
    let C = H.find((c) => !c.shut && c.v + nv <= c.nv && c.i + nx <= c.ni);
    if (!C) {
      H.push(
        (C = new Chunk(
          this.scene,
          mat,
          Math.max(this.late ? (NV / 5) | 0 : NV, nv),
          Math.max(this.late ? (NI / 5) | 0 : NI, nx),
        )),
      );
      depStat.chunks++;
    }
    q.C = C;
    q.parts = [];
    for (const p of G) {
      const part = { used: p.used, c: p.c, at: C.v, s: [], n: [], x: 0, y: 0, z: 0, r: 0 };
      const u = p.used.length;
      let last = null;
      for (const r of p.R) {
        if (r === last) {
          part.s.push(part.s.at(-1));
          part.n.push(part.n.at(-1));
          continue;
        }
        last = r;
        const s = C.i;
        for (let j = 0; j < p.c.length; j++) {
          const b = C.v + j * u;
          for (let k = 0; k < r.length; k++) C.I[C.i++] = b + p.map[r[k]];
        }
        part.s.push(s * C.w);
        part.n.push(C.i - s);
      }
      q.parts.push(part);
      C.v += p.nv;
      depStat.parts++;
      depStat.tris += part.n[0] / 3;
    }
    const s0 = C.i - nx;
    C.g.index.addUpdateRange(s0, nx);
    C.g.index.needsUpdate = true;
    if (o.name === 'pack') {
      q.to = new Int32Array(n).fill(-1);
      for (const p of q.parts) p.used.forEach((a, j) => (q.to[a] = p.at + j));
      o.userData.touch = (a, c) => {
        if (q.in) this.touch(q, a, c);
      };
    }
    return true;
  }
  touch(q, a, c) {
    const A = q.L[0].attributes,
      P = A.position.array,
      N = A.normal.array,
      C = q.C;
    let lo = 1e9,
      hi = -1;
    for (let i = a; i < a + c; i++) {
      const t = q.to[i];
      if (t < 0) continue;
      C.P[t * 3] = P[i * 3];
      C.P[t * 3 + 1] = P[i * 3 + 1];
      C.P[t * 3 + 2] = P[i * 3 + 2];
      C.N[t * 4] = N[i * 4];
      C.N[t * 4 + 1] = N[i * 4 + 1];
      C.N[t * 4 + 2] = N[i * 4 + 2];
      if (t < lo) lo = t;
      if (t > hi) hi = t;
    }
    if (hi >= 0) C.dirty(lo, hi - lo + 1);
  }
  bake(q, first) {
    const { o, C } = q,
      g = q.L[0],
      A = g.attributes,
      K = A.color,
      cw = K.itemSize,
      pk = o.name === 'pack',
      m = q.mat;
    let e3 = 0,
      e7 = 0;
    if (RL.on) {
      put(o);
      const e = o.matrixWorld.elements;
      e3 = e[3];
      e7 = e[7];
      off(o);
    }
    for (const p of q.parts) {
      const u = p.used.length;
      let x0 = 1e9,
        y0 = 1e9,
        z0 = 1e9,
        x1 = -1e9,
        y1 = -1e9,
        z1 = -1e9;
      for (let j = 0; j < p.c.length; j++) {
        const i = p.c[j];
        if (i < 0) W.copy(o.matrixWorld);
        else {
          o.getMatrixAt(i, M);
          W.multiplyMatrices(o.matrixWorld, M);
        }
        N3.getNormalMatrix(W);
        if (i >= 0 && o.instanceColor) o.getColorAt(i, cc);
        else cc.setRGB(1, 1, 1);
        const ox = W.elements[12],
          oy = W.elements[13],
          oz = W.elements[14];
        for (let k = 0; k < u; k++) {
          const a = p.used[k],
            t = p.at + j * u + k;
          v.fromBufferAttribute(A.position, a).applyMatrix4(W);
          n.fromBufferAttribute(A.normal, a).applyMatrix3(N3).normalize();
          if (RL.on && !pk) {
            const wx = v.x,
              wz = v.z;
            if (e7 > 0.5 && !(i >= 0 && e7 < 0.9)) v.y += e3;
            else if (i >= 0) {
              if (e7 > 0.5) v.y += alt(ox, oz);
              else {
                const s = ss(1.35, 2.3, v.y - oy);
                v.y += alt(wx, wz) * (1 - s) + alt(ox, oz) * s;
              }
            } else if (v.y < 70) v.y += alt(wx, wz);
            if (e7 <= 0.5) {
              const [sx, sz] = steep(wx, wz, 1);
              n.set(n.x - sx * n.y, n.y, n.z - sz * n.y).normalize();
            }
          }
          C.P[t * 3] = v.x;
          C.P[t * 3 + 1] = v.y;
          C.P[t * 3 + 2] = v.z;
          C.N[t * 4] = n.x * 127;
          C.N[t * 4 + 1] = n.y * 127;
          C.N[t * 4 + 2] = n.z * 127;
          if (v.x < x0) x0 = v.x;
          if (v.x > x1) x1 = v.x;
          if (v.y < y0) y0 = v.y;
          if (v.y > y1) y1 = v.y;
          if (v.z < z0) z0 = v.z;
          if (v.z > z1) z1 = v.z;
          if (!first) continue;
          C.C[t * 4] = Math.min(1, K.getX(a) * cc.r) * 65535;
          C.C[t * 4 + 1] = Math.min(1, K.getY(a) * cc.g) * 65535;
          C.C[t * 4 + 2] = Math.min(1, K.getZ(a) * cc.b) * 65535;
          C.C[t * 4 + 3] = 65535;
          if (pk) {
            C.Q[t * 2] = A.aR.array[a * 2];
            C.Q[t * 2 + 1] = A.aR.array[a * 2 + 1];
          } else {
            C.Q[t * 2] = m.roughness * 255;
            C.Q[t * 2 + 1] = m.metalness * 255;
          }
        }
      }
      p.x = (x0 + x1) / 2;
      p.y = (y0 + y1) / 2;
      p.z = (z0 + z1) / 2;
      p.r = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 0.05;
      p.hx = (x1 - x0) / 2;
      p.hy = (y1 - y0) / 2;
      p.hz = (z1 - z0) / 2;
      C.dirty(p.at, u * p.c.length, first);
    }
    let x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    for (const p of q.parts) {
      x0 = Math.min(x0, p.x - p.r);
      x1 = Math.max(x1, p.x + p.r);
      z0 = Math.min(z0, p.z - p.r);
      z1 = Math.max(z1, p.z + p.r);
      y0 = Math.min(y0, p.y - p.r);
      y1 = Math.max(y1, p.y + p.r);
    }
    q.s = new THREE.Sphere(
      new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
      Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2,
    );
  }
  // one thing of every sort is shown by its own mesh while the bar runs: the chip prepares its paint now, not at the first hit
  sample() {
    const K = new Set(),
      L = [];
    for (const q of this.L) {
      const o = q.o,
        A = o.geometry.attributes,
        k = [
          o.material.uuid,
          +!!o.isInstancedMesh,
          +!!o.instanceColor,
          Object.keys(A)
            .sort()
            .map((a) => a + A[a].array.constructor.name + A[a].itemSize)
            .join(),
        ].join('|');
      if (!q.in || K.has(k) || !shown(o)) continue;
      K.add(k);
      L.push(o);
      o.layers.mask |= 1;
    }
    return () =>
      L.forEach((o) => {
        const q = this.O.get(o);
        if (q?.in) o.layers.mask = HID;
      });
  }
  seal() {
    for (const H of this.H.values()) for (const c of H) c.seal();
    this.late = 1;
  }
  ver(o) {
    return o.isInstancedMesh
      ? o.instanceMatrix.version * 1000 + o.count + (o.instanceColor ? o.instanceColor.version * 1e7 : 0)
      : 0;
  }
  // has it moved since the last look?
  sign(q) {
    const a = q.o.matrixWorld.elements,
      b = q.e;
    let c = 0;
    for (let i = 0; i < 16; i++)
      if (a[i] !== b[i]) {
        b[i] = a[i];
        c = 1;
      }
    const w = this.ver(q.o);
    if (w !== q.iv) {
      q.iv = w;
      c = 1;
    }
    return c;
  }
  draw(camera) {
    const t = ++this.t;
    VT = t;
    cam.setFromMatrixPosition(camera.matrixWorld);
    FR.setFromProjectionMatrix(PM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const pl = FR.planes;
    for (const H of this.H.values()) for (const c of H) c.m.mdN = 0;
    let drawn = 0;
    for (let k = 0; k < this.L.length; k++) {
      const q = this.L[k],
        o = q.o,
        s = q.s,
        d = Math.hypot(s.center.x - cam.x, s.center.z - cam.z) - s.radius;
      if (q.in) {
        if (
          o.layers.was != null ||
          o.material !== q.mat ||
          ((d < 15 || (t + k) % 12 === 0) && this.sign(q)) ||
          (q.ins && q.iv !== this.ver(o))
        ) {
          this.leave(q);
          this.sign(q);
          continue;
        }
      } else {
        if ((t + k) % 4) continue;
        if (this.sign(q) || o.layers.was != null || !shown(o)) q.calm = 0;
        else if (++q.calm * 4 > q.wait && o.material === q.mat && !this.busy) {
          this.bake(q);
          this.enter(q);
          this.busy = 1;
          depStat.back++;
        }
        if (!q.in) continue;
      }
      if (!o.visible || !pv(o.parent)) continue;
      if (q.parts.length > 1 && !FR.intersectsSphere(s)) continue;
      const S = q.C.m;
      for (const p of q.parts) {
        let see = 1;
        for (let i = 0; i < 6; i++) {
          const f = pl[i],
            N = f.normal;
          if (N.x * p.x + N.y * p.y + N.z * p.z + f.constant < -p.r) {
            see = 0;
            break;
          }
        }
        if (!see) continue;
        const dx = Math.max(0, Math.abs(cam.x - p.x) - p.hx),
          dy = Math.max(0, Math.abs(cam.y - p.y) - p.hy),
          dz = Math.max(0, Math.abs(cam.z - p.z) - p.hz),
          l = p.n.length > 1 ? this.step(Math.sqrt(dx * dx + dy * dy + dz * dz), p.l || 0) : 0;
        p.l = l;
        const n = p.n[l];
        if (!n) continue;
        let j = S.mdN++;
        if (j >= S.mdS.length) {
          const a = new Int32Array(j * 2),
            b = new Int32Array(j * 2);
          a.set(S.mdS);
          b.set(S.mdC);
          S.mdS = a;
          S.mdC = b;
        }
        S.mdS[j] = p.s[l];
        S.mdC[j] = n;
        drawn++;
      }
    }
    this.busy = 0;
    depStat.drawn = drawn;
    let f = this.force || 0;
    for (const H of this.H.values())
      for (const c of H) {
        if (f > 0 && !c.m.mdN && c.i && c.g.index.up === undefined) {
          c.m.mdS[0] = 0;
          c.m.mdC[0] = 3;
          c.m.mdN = 1;
          f--;
        }
        c.m.visible = c.m.mdN > 0;
      }
  }
  // another place: everything gets its own mesh back, the store is emptied
  clear(free) {
    this.late = 0;
    for (const q of this.L) {
      this.leave(q);
      delete q.o.userData.touch;
      free?.(q.o);
    }
    for (const H of this.H.values())
      for (const c of H) {
        c.m.removeFromParent();
        c.g.dispose();
      }
    this.H.clear();
    this.O.clear();
    this.L = [];
    Object.assign(depStat, { owners: 0, parts: 0, tris: 0, chunks: 0 });
  }
}
