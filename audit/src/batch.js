// A car is made of two hundred parts that move on their own. Here they become one mesh per paint: every part keeps its own matrix, the device gets one order instead of dozens.
import * as THREE from 'three';
import { RL, alt } from './relief.js';
import { outline } from './lite.js';
export const ASIDE = 32;
const noop = () => {};
// the part is still there for rays, sizes and movements, only it is not drawn by itself any more
export function aside(o) {
  if (o.layers.was != null) return;
  const L = new THREE.Layers();
  L.was = o.layers.mask;
  L.mask = ASIDE;
  L.enable = noop;
  L.disable = noop;
  L.set = noop;
  L.toggle = noop;
  L.enableAll = noop;
  L.disableAll = noop;
  o.layers = L;
}
export function back(o) {
  if (o.layers.was == null) return;
  const L = new THREE.Layers();
  L.mask = o.layers.was;
  o.layers = L;
}
{
  const P = THREE.Raycaster.prototype;
  for (const k of ['intersectObject', 'intersectObjects']) {
    const f = P[k];
    P[k] = function (...a) {
      this.layers.mask |= ASIDE;
      return f.apply(this, a);
    };
  }
}
const SP = new THREE.Sphere(),
  FR = new THREE.Frustum(),
  FM = new THREE.Matrix4();
export const lookFrom = (cam) => {
  cam.updateMatrixWorld();
  FR.setFromProjectionMatrix(FM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
};
const SHM = new THREE.MeshBasicMaterial(); // seen by the sun only (layer 6)
export const sunOnly = (R) => {
  const f = R.shadowMap.render;
  R.shadowMap.render = function (l, s, c) {
    c.layers.enable(6);
    f.call(this, l, s, c);
    c.layers.disable(6);
  };
};
// every part is thinned on its own for the shadow, equal parts only once
const OUT = new WeakMap();
function low(C, I) {
  let a = 0,
    at = 0,
    n = 0;
  const R = [];
  for (const q of C) {
    const g = q.g,
      c = g.attributes.position.count,
      m = g.index ? g.index.count : c;
    let o = OUT.get(g);
    if (!o) {
      const P = g.attributes.position,
        p = P.array instanceof Float32Array && !P.isInterleavedBufferAttribute ? P.array : null;
      const src = g.index ? g.index.array : Uint32Array.from({ length: m - (m % 3) }, (_, i) => i);
      o = p ? outline(p, src, 0.02) : src;
      OUT.set(g, o);
    }
    R.push([o, a, q.o.matrixWorld.determinant() < 0]);
    a += c;
    n += o.length;
  }
  if (n >= I.length * 0.9) return I;
  const J = a > 65535 ? new Uint32Array(n) : new Uint16Array(n);
  for (const [o, k, f] of R)
    for (let i = 0; i < o.length; i += 3) {
      J[at++] = k + o[i];
      J[at++] = k + o[i + (f ? 2 : 1)];
      J[at++] = k + o[i + (f ? 1 : 2)];
    }
  return J;
}
export class Batch {
  constructor(parent, roots) {
    this.parent = parent;
    this.roots = roots;
    this.parts = [];
    this.out = [];
    this.n = 0;
    this.bad = new Set();
    this.wait = 0;
  }
  drop() {
    this.parts.forEach((q) => {
      if (q.cast) q.o.castShadow = true;
      if (!q.one) back(q.o);
    });
    this.parts = [];
    this.out.forEach((m) => {
      m.removeFromParent();
      m.geometry.dispose();
    });
    this.out = [];
    this.tex?.dispose();
    this.tex = null;
  }
  build() {
    this.drop();
    this.seen = 0;
    const G = {};
    const own = this.parent !== this.roots[0];
    for (const r of this.roots) {
      const go = (o) => {
        if (!o.visible) return;
        if (
          o.isMesh &&
          !o.isSkinnedMesh &&
          !o.isInstancedMesh &&
          !this.bad.has(o) &&
          !Array.isArray(o.material) &&
          !o.material.transparent &&
          o.material.visible &&
          !o.renderOrder &&
          !o.userData.pack &&
          !o.userData.solo &&
          !Object.prototype.hasOwnProperty.call(o, 'onBeforeRender') &&
          o.geometry.attributes.normal &&
          !Object.keys(o.geometry.morphAttributes).length &&
          !o.geometry.groups.length &&
          o.geometry.drawRange.count === Infinity
        ) {
          const e = o.matrixWorld,
            d = e.determinant();
          if (Math.abs(d) > 1e-12 || own) {
            const A = o.geometry.attributes,
              k = [
                o.material.uuid,
                +o.castShadow,
                +o.receiveShadow,
                +(d < 0),
                Object.keys(A)
                  .sort()
                  .map((q) => q + A[q].itemSize)
                  .join(),
              ].join('|');
            (G[k] ||= []).push([o, r]);
          }
        }
        o.children.forEach(go);
      };
      go(r);
    }
    const L = Object.values(G).filter((g) => g.length > 1),
      one = Object.values(G).filter((g) => g.length < 2 && g[0][0].castShadow),
      n = L.reduce((a, g) => a + g.length, 0) + one.length;
    if (!n) return;
    const S = Math.max(4, Math.ceil(Math.sqrt(n * 4) / 4) * 4),
      D = (this.D = new Float32Array(S * S * 4)),
      tex = (this.tex = new THREE.DataTexture(D, S, S, THREE.RGBAFormat, THREE.FloatType));
    tex.needsUpdate = true;
    const sk = {
      bones: [],
      boneMatrices: D,
      boneTexture: tex,
      update: noop,
      computeBoneTexture() {
        return this;
      },
      frame: -1,
    };
    let id = 0;
    for (const g of L) {
      let nv = 0,
        ni = 0;
      for (const [o] of g) {
        nv += o.geometry.attributes.position.count;
        ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count;
      }
      const o0 = g[0][0],
        geo = new THREE.BufferGeometry(),
        A = {},
        B = new Uint16Array(nv * 4),
        W = new Uint8Array(nv * 4),
        I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      for (const k in o0.geometry.attributes) A[k] = new Float32Array(nv * o0.geometry.attributes[k].itemSize);
      let a = 0,
        t = 0;
      const flip = o0.matrixWorld.determinant() < 0;
      for (const [o, r] of g) {
        const q = o.geometry,
          c = q.attributes.position.count;
        for (const k in A) {
          const s = q.attributes[k],
            w = s.itemSize;
          if (s.array instanceof Float32Array && !s.isInterleavedBufferAttribute && s.array.length === c * w)
            A[k].set(s.array, a * w);
          else for (let i = 0; i < c; i++) for (let j = 0; j < w; j++) A[k][(a + i) * w + j] = s.getComponent(i, j);
        }
        for (let i = 0; i < c; i++) {
          B[(a + i) * 4] = id;
          W[(a + i) * 4] = 255;
        }
        const x = q.index,
          m = x ? x.count : c;
        for (let i = 0; i < m; i += 3) for (const j of flip ? [0, 2, 1] : [0, 1, 2]) I[t++] = a + (x ? x.getX(i + j) : i + j);
        a += c;
        this.parts.push({ o, r, m: o.material, g: q, id: id++ });
      }
      for (const k in A) geo.setAttribute(k, new THREE.BufferAttribute(A[k], o0.geometry.attributes[k].itemSize));
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(B, 4));
      geo.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true));
      geo.setIndex(new THREE.BufferAttribute(I, 1));
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
      geo.boundingBox = new THREE.Box3();
      const s = new THREE.SkinnedMesh(geo, o0.material);
      s.skeleton = sk;
      s.bindMode = 'attached';
      s.boundingBox = new THREE.Box3();
      s.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
      s.computeBoundingBox = s.computeBoundingSphere = noop;
      s.raycast = noop;
      s.frustumCulled = false;
      s.castShadow = o0.castShadow;
      s.receiveShadow = o0.receiveShadow;
      s.name = 'batch';
      s.userData.lkSeen = 1;
      if (own) s.userData.pack = 1;
      else s.layers.enable(1);
      this.parent.add(s);
      s.updateMatrixWorld(true);
      this.out.push(s);
    }
    for (const [[o, r]] of one) this.parts.push({ o, r, m: o.material, g: o.geometry, id: id++, one: 1 });
    {
      const C = this.parts.filter((q) => q.o.castShadow);
      let nv = 0,
        ni = 0;
      for (const q of C) {
        q.cast = 1;
        nv += q.g.attributes.position.count;
        ni += q.g.index ? q.g.index.count : q.g.attributes.position.count;
      }
      const P = new Float32Array(nv * 3),
        B = new Uint16Array(nv * 4),
        W = new Uint8Array(nv * 4),
        I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let a = 0,
        t = 0;
      for (const q of C) {
        const s = q.g.attributes.position,
          c = s.count,
          x = q.g.index,
          m = x ? x.count : c,
          fl = q.o.matrixWorld.determinant() < 0;
        for (let i = 0; i < c; i++) {
          P[(a + i) * 3] = s.getX(i);
          P[(a + i) * 3 + 1] = s.getY(i);
          P[(a + i) * 3 + 2] = s.getZ(i);
          B[(a + i) * 4] = q.id;
          W[(a + i) * 4] = 255;
        }
        for (let i = 0; i < m; i += 3) for (const j of fl ? [0, 2, 1] : [0, 1, 2]) I[t++] = a + (x ? x.getX(i + j) : i + j);
        a += c;
        q.o.castShadow = false;
      }
      this.out.forEach((m) => (m.castShadow = false));
      if (nv) {
        const J = low(C, I);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
        geo.setAttribute('skinIndex', new THREE.BufferAttribute(B, 4));
        geo.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true));
        geo.setIndex(new THREE.BufferAttribute(J, 1));
        geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
        geo.boundingBox = new THREE.Box3();
        const s = new THREE.SkinnedMesh(geo, SHM);
        s.skeleton = sk;
        s.bindMode = 'attached';
        s.boundingBox = new THREE.Box3();
        s.boundingSphere = geo.boundingSphere;
        s.raycast = noop;
        s.frustumCulled = false;
        s.castShadow = true;
        s.userData.sun = 1;
        s.name = 'cast';
        s.userData.lkSeen = 1;
        s.layers.set(6);
        if (own) s.userData.pack = 1;
        this.parent.add(s);
        s.updateMatrixWorld(true);
        this.out.push(s);
      }
    }
    for (const q of this.parts) if (!q.one) aside(q.o);
    this.own = own;
    this.on = RL.on;
  }
  // after all the matrices are ready, before drawing
  // animals: a flock that is far away or behind the back is not sent at all
  seen_(cam, x, z) {
    let v = 0,
      u = 0;
    for (const r of this.roots) {
      const e = r.matrixWorld.elements,
        d = Math.hypot(e[12] - cam.position.x, e[14] - cam.position.z);
      if (!r.visible) continue;
      if (d < 85) {
        SP.center.set(e[12], e[13] + 1 + (RL.on ? alt(e[12], e[14]) : 0), e[14]);
        SP.radius = 3.2;
        if (FR.intersectsSphere(SP)) v = 1;
      }
      if (Math.hypot(e[12] - x, e[14] - z) < 40) u = 1;
    }
    for (const m of this.out) m.visible = m.userData.sun ? !!u : !!v;
    return v || u;
  }
  update(dt = 0.016, cam, x, z) {
    if (cam && this.tex && !this.seen_(cam, x, z)) return;
    if (this.wait > 0) this.wait -= dt;
    let re = !this.tex && this.wait <= 0;
    if (!re)
      for (const q of this.parts)
        if ((!q.one && q.o.material !== q.m) || q.o.geometry !== q.g || (q.cast && q.o.castShadow)) {
          if (this.wait > 0) {
            this.bad.add(q.o);
            this.n++;
          }
          re = true;
        }
    if (this.own && this.on !== RL.on) re = true;
    if (re) {
      this.build();
      this.wait = 1.5;
    }
    if (!this.tex) return;
    const D = this.D,
      vis = (this.vis ||= new Map());
    vis.clear();
    const see = (o) => {
      let v = vis.get(o);
      if (v === undefined) {
        v = o.visible && (o.parent ? see(o.parent) : o.isScene === true);
        vis.set(o, v);
      }
      return v;
    };
    for (const q of this.parts) {
      const i = q.id * 16;
      if (!see(q.o)) {
        for (let k = 0; k < 15; k++) D[i + k] = 0;
        D[i + 15] = 1;
        continue;
      }
      const e = q.o.matrixWorld.elements;
      for (let k = 0; k < 16; k++) D[i + k] = e[k];
      if (this.own && RL.on) {
        const p = q.r.matrixWorld.elements;
        D[i + 13] += alt(p[12], p[14]);
      }
    }
    this.tex.needsUpdate = true;
  }
}
