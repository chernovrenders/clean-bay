// Hundreds of small things that stand still are glued into a few big pieces: the picture is the same, the device has far fewer orders to give.
// A thing keeps its own copy aside (out of sight), so it can still be knocked down and grow back: its piece is then rewritten in place.
import * as THREE from 'three';
import { MAT } from './kit.js';
import { alt, steep, RL } from './relief.js';
import { snowy } from './places.js';
import { aside, back } from './batch.js';
import { PHONE, outline } from './lite.js';
const SUNM = new THREE.MeshBasicMaterial();
const BIG = matchMedia('(pointer:coarse)').matches ? 1.5 : 0.7,
  dirty = new Set(),
  CELL = 30,
  LIM = 9000,
  M = new THREE.Matrix4(),
  W = new THREE.Matrix4(),
  N3 = new THREE.Matrix3(),
  v = new THREE.Vector3(),
  n = new THREE.Vector3(),
  o3 = new THREE.Vector3(),
  bx = new THREE.Box3(),
  sz = new THREE.Vector3();
const kindOf = (m) => (m === MAT.paint || m === MAT.matte ? 'a' : m === MAT.gloss || m === MAT.metal ? 'b' : ''); // painted things take snow in winter, shiny ones do not
const one = {};
export const mix = (q) =>
  (one[q] ||= (() => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 });
    m.defines = { ...(m.defines || {}), LKPACK: '' };
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aR;varying vec2 vR;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vR;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vR.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vR.y;');
    };
    if (q === 'a') snowy(m);
    else m.customProgramCacheKey = () => 'packb';
    return m;
  })());
const slim = (g) => {
  g.boundingBox || g.computeBoundingBox();
  g.boundingBox.getSize(sz);
  const a = Math.max(sz.x, sz.z),
    b = Math.min(sz.x, sz.z);
  return a < 1.9 && (a < b * 2.2 || a < 0.5);
};
function bake(R, i, first) {
  // R: one thing with its copies; i: which copy
  const { m, at, P } = R,
    g = m.geometry,
    A = g.attributes,
    c = A.position.count,
    off = at + i * c;
  m.getMatrixAt(i, M);
  const q = M.elements,
    z = R.last,
    e = i * 16;
  if (!first) {
    let same = 1;
    for (let k = 0; k < 16; k++)
      if (z[e + k] !== q[k]) {
        same = 0;
        break;
      }
    if (same) return;
  }
  for (let k = 0; k < 16; k++) z[e + k] = q[k];
  W.multiplyMatrices(R.w, M);
  N3.getNormalMatrix(W);
  const dead = Math.abs(W.determinant()) < 1e-9,
    hill = P.hill,
    s = R.slim;
  if (dead) {
    P.p.fill(0, off * 3, (off + c) * 3);
    if (!first) P.q?.userData.touch?.(off, c);
    if (!first) {
      const a = P.g.attributes.position;
      a.addUpdateRange(off * 3, c * 3);
      a.needsUpdate = true;
    }
    return;
  }
  o3.setFromMatrixPosition(W);
  const ho = hill ? alt(o3.x, o3.z) : 0;
  for (let k = 0; k < c; k++) {
    v.fromBufferAttribute(A.position, k).applyMatrix4(W);
    n.fromBufferAttribute(A.normal, k);
    if (dead) n.set(0, 1, 0);
    else n.applyMatrix3(N3).normalize();
    if (hill) {
      if (s) v.y += ho;
      else {
        const u = Math.min(1, Math.max(0, (v.y - o3.y - 1.35) / 0.95)),
          kk = u * u * (3 - 2 * u),
          [a, b] = steep(v.x, v.z, 1);
        n.set(n.x - a * n.y, n.y, n.z - b * n.y).normalize();
        v.y += alt(v.x, v.z) * (1 - kk) + ho * kk;
      }
    }
    const j = (off + k) * 3;
    P.p[j] = v.x;
    P.p[j + 1] = v.y;
    P.p[j + 2] = v.z;
    const j4 = (off + k) * 4;
    P.n[j4] = n.x * 127;
    P.n[j4 + 1] = n.y * 127;
    P.n[j4 + 2] = n.z * 127;
  }
  if (!first) P.q?.userData.touch?.(off, c);
  if (!first)
    for (const [a, w] of [
      [P.g.attributes.position, 3],
      [P.g.attributes.normal, 4],
    ]) {
      a.addUpdateRange(off * w, c * w);
      a.needsUpdate = true;
    }
}
// a pile of crates or a hay bale: glued in while it is whole, taken out if it never stays still
const TH = new Set(),
  Z = new THREE.Matrix4().makeScale(0, 0, 0);
const sign = (g) =>
  g.visible
    ? g.position.x +
      g.position.y * 3 +
      g.position.z * 7 +
      g.rotation.x * 11 +
      g.rotation.y * 13 +
      g.rotation.z * 17 +
      g.scale.x * 1e3
    : -1;
const single = (m, g) => {
  m.updateWorldMatrix(true, false);
  const e = {
    geometry: m.geometry,
    material: m.material,
    count: 1,
    castShadow: m.castShadow,
    receiveShadow: m.receiveShadow,
    matrixWorld: new THREE.Matrix4(),
    th: g,
    mesh: m,
    out: 0,
    getMatrixAt(i, M) {
      if (g.visible && !this.out) {
        m.updateWorldMatrix(true, false);
        M.copy(m.matrixWorld);
      } else M.copy(Z);
    },
  };
  return e;
};
// while a pile grows back it is shown by itself; once it stands still it is glued in again, one part a frame
function things() {
  let glue = 1;
  for (const t of TH) {
    if (!up(t.g)) continue;
    const s = sign(t.g);
    if (s !== t.s) {
      t.s = s;
      t.k = 0;
      if (!t.out) {
        for (const R of t.R) {
          if (t.g.visible) {
            R.m.out = 1;
            back(R.m.mesh);
          }
          dirty.add(R);
        }
        t.out = t.g.visible ? 1 : 0;
      }
    } else if (t.out && t.g.visible && ++t.k > 20 && glue) {
      const R = t.R.find((R) => R.m.out);
      if (R) {
        R.m.out = 0;
        aside(R.m.mesh);
        dirty.add(R);
        glue = 0;
      } else t.out = 0;
    }
  }
}
const up = (g) => {
  for (let p = g.parent; p; p = p.parent) if (!p.visible) return false;
  return true;
};
// a piece far away, and every piece in the water, is drawn from far fewer triangles
const FARS = [];
export function range(x, z) {
  for (const f of FARS) {
    const far = Math.hypot(f.x - x, f.z - z) - f.r * 0.55 > 24;
    if (far === f.on) continue;
    f.on = far;
    f.hi.layers.mask = far ? 0 : 1;
    f.lo.layers.mask = f.m | (far ? 1 : 0);
  }
}
export function flush() {
  things();
  if (!dirty.size) return;
  for (const R of dirty) for (let i = 0; i < R.m.count; i++) bake(R, i);
  dirty.clear();
}
const okNames = 'color,normal,position';
export function pack(root, piles = []) {
  if (!root) return;
  const did = root.userData.packed;
  if (did && (!piles.length || root.userData.piled)) return;
  root.userData.packed = 1;
  if (piles.length) root.userData.piled = 1;
  root.updateMatrixWorld(true);
  const L = {},
    inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const go = (o, deep) => {
    for (const c of o.children) {
      if (c.isInstancedMesh) {
        const g = c.geometry;
        if (
          !c.visible ||
          c.userData.lod ||
          Object.keys(c.userData).some((k) => k !== 'lkSeen') ||
          !c.frustumCulled ||
          c.renderOrder ||
          c.material.transparent ||
          c.material === MAT.leaf ||
          c.material === MAT.glow ||
          c.material.defines?.LKLAMP != null ||
          !c.material.vertexColors ||
          c.children.length ||
          c.count > 60 ||
          g.attributes.position.count * c.count > LIM ||
          Object.keys(g.attributes).sort().join() !== okNames
        )
          continue;
        const k = kindOf(c.material);
        if (!k && !(c.material.isMeshStandardMaterial && c.material === MAT.window)) continue;
        if (!c.boundingSphere) c.computeBoundingSphere();
        const b = c.boundingSphere;
        g.boundingSphere || g.computeBoundingSphere();
        const key = [
          k || c.material.uuid,
          +c.castShadow,
          +c.receiveShadow,
          +(b.radius >= BIG),
          Math.round(b.center.x / CELL),
          Math.round(b.center.z / CELL),
        ].join('|');
        (L[key] ||= []).push(c);
      } else if (
        c.type === 'Group' &&
        c.visible &&
        deep < 3 &&
        !Object.keys(c.userData).some((k) => k !== 'palm') &&
        c.position.lengthSq() + Math.abs(c.rotation.y) < 1e-9
      )
        go(c, deep + 1);
    }
  };
  if (!did) go(root, 0);
  for (const g of piles) {
    const t = { g, s: sign(g), k: 0, R: [], out: 0 };
    TH.add(t);
    for (const m of g.children) {
      const k = kindOf(m.material);
      if (!m.isMesh || m.isInstancedMesh || !k || Object.keys(m.geometry.attributes).sort().join() !== okNames) continue;
      const e = single(m, g);
      e.t = t;
      const b = m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere);
      (L[
        [
          k,
          +m.castShadow,
          +m.receiveShadow,
          +(b.radius >= BIG),
          Math.round(g.position.x / CELL),
          Math.round(g.position.z / CELL),
        ].join('|')
      ] ||= []).push(e);
    }
  }
  const store = new THREE.Group();
  store.visible = false;
  store.userData.store = 1;
  store.updateMatrixWorld = () => {};
  store.name = 'store';
  let was = 0,
    now = 0;
  for (const S of Object.values(L)) {
    if (S.length < 2) continue;
    let nv = 0,
      ni = 0;
    for (const m of S) {
      nv += m.geometry.attributes.position.count * m.count;
      ni += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) * m.count;
    }
    const P = { p: new Float32Array(nv * 3), n: new Int8Array(nv * 4), hill: RL.on, g: new THREE.BufferGeometry() },
      C = new Uint16Array(nv * 4),
      Q = new Uint8Array(nv * 2),
      I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let a = 0,
      t = 0;
    const isMix = kindOf(S[0].material),
      white = new THREE.Color(1, 1, 1);
    P.g.setAttribute('position', new THREE.BufferAttribute(P.p, 3));
    P.g.setAttribute('normal', new THREE.BufferAttribute(P.n, 4, true));
    P.g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
    if (isMix) P.g.setAttribute('aR', new THREE.BufferAttribute(Q, 2, true));
    P.g.setIndex(new THREE.BufferAttribute(I, 1));
    for (const m of S) {
      const g = m.geometry,
        c = g.attributes.position.count,
        K = g.attributes.color,
        R = { m, at: a, P, w: m.matrixWorld.clone(), last: new Float32Array(m.count * 16), slim: slim(g) };
      const cc = new THREE.Color();
      for (let i = 0; i < m.count; i++) {
        bake(R, i, 1);
        if (m.instanceColor) m.getColorAt(i, cc);
        else cc.copy(white);
        for (let k = 0; k < c; k++) {
          const j = (a + i * c + k) * 4;
          C[j] = Math.min(1, K.getX(k) * cc.r) * 65535;
          C[j + 1] = Math.min(1, K.getY(k) * cc.g) * 65535;
          C[j + 2] = Math.min(1, K.getZ(k) * cc.b) * 65535;
          C[j + 3] = 65535;
          const u = (a + i * c + k) * 2;
          Q[u] = m.material.roughness * 255;
          Q[u + 1] = m.material.metalness * 255;
        }
        const X = g.index,
          x = X ? X.count : c;
        for (let k = 0; k < x; k++) I[t++] = a + i * c + (X ? X.getX(k) : k);
      }
      a += c * m.count;
      if (m.th) {
        m.t.R.push(R);
        aside(m.mesh);
        continue;
      }
      Object.defineProperty(m.instanceMatrix, 'needsUpdate', {
        configurable: true,
        set(q) {
          if (q) {
            this.version++;
            dirty.add(R);
          }
        },
      });
      m.userData.stored = 1;
    }
    const q = new THREE.Mesh(P.g, isMix ? mix(isMix) : S[0].material);
    q.name = 'pack';
    q.userData.pack = 1;
    P.q = q;
    {
      let a = 0;
      q.userData.rg = S.map((m) => {
        const c = m.geometry.attributes.position.count,
          r = [a, c, m.count];
        a += c * m.count;
        return r;
      });
    }
    q.castShadow = S[0].castShadow;
    q.receiveShadow = S[0].receiveShadow;
    q.matrixAutoUpdate = false;
    P.g.computeBoundingSphere();
    P.g.boundingSphere.radius += 0.5;
    root.add(q);
    q.matrix.copy(inv);
    q.updateMatrixWorld(true);
    if (PHONE && q.castShadow && ni > 900) {
      const J = outline(P.p, I, 0.018);
      if (J.length < ni * 0.8) {
        q.castShadow = false;
        const sg = new THREE.BufferGeometry();
        sg.setAttribute('position', P.g.attributes.position);
        sg.setIndex(new THREE.BufferAttribute(nv > 65535 ? J : Uint16Array.from(J), 1));
        sg.boundingSphere = P.g.boundingSphere;
        const s = new THREE.Mesh(sg, SUNM);
        s.name = 'packsun';
        s.userData.pack = 1;
        s.userData.lkSeen = 1;
        s.castShadow = true;
        s.layers.set(6);
        s.matrixAutoUpdate = false;
        root.add(s);
        s.matrix.copy(inv);
        s.updateMatrixWorld(true);
      }
    }
    was += S.length;
    now++;
    for (const m of S) if (!m.th) store.add(m);
  }
  root.add(store);
  root.userData.packInfo = [was, now];
}
