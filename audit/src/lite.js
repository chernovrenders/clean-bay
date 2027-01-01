// A small screen cannot show every little facet. On phones all shapes lose the triangles nobody can see: outlines and colours stay, the graphics chip gets a third of the work.
import * as THREE from 'three';
import { MeshoptSimplifier as MS } from './meshopt_simplifier.js';
export const PHONE = matchMedia('(pointer:coarse)').matches && !/full/.test(location.hash);
await MS.ready.catch(() => 0);
const OK = PHONE && MS.supported;
const done = new WeakSet(),
  stat = { was: 0, now: 0, ms: 0 };
export { stat as liteStat };
const f32 = (a) => {
  if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) return a.array;
  const o = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) o[i * a.itemSize + j] = a.getComponent(i, j);
  return o;
};
const idx = (g) => {
  if (g.index) return g.index.array instanceof Uint32Array ? g.index.array : Uint32Array.from(g.index.array);
  const n = g.attributes.position.count - (g.attributes.position.count % 3),
    I = new Uint32Array(n);
  for (let i = 0; i < n; i++) I[i] = i;
  return I;
};
// Re-index only static meshes. No vertex welding: seams, normals, colour and UVs stay intact.
// Do this before pack/batch duplicates the vertices of each instance.
function compact(g) {
  const a = g.attributes,
    n = a.position.count;
  if (
    !g.index ||
    n < 128 ||
    g.groups.length ||
    g.drawRange.count !== Infinity ||
    Object.keys(g.morphAttributes).length ||
    a.skinIndex ||
    Object.keys(a).some(
      (k) =>
        !['position', 'normal', 'color', 'uv'].includes(k) ||
        a[k].isInterleavedBufferAttribute ||
        a[k].count !== n ||
        a[k].usage !== THREE.StaticDrawUsage ||
        a[k].isFloat16BufferAttribute,
    )
  )
    return;
  const remap = new Uint32Array(n),
    ix = g.index.array;
  let m = 0;
  for (let i = 0; i < ix.length; ++i) if (!remap[ix[i]]) remap[ix[i]] = ++m;
  if (!m || m > 0.9 * n) return;
  const ids = m > 65535 ? new Uint32Array(ix.length) : new Uint16Array(ix.length);
  for (let i = 0; i < ix.length; ++i) ids[i] = remap[ix[i]] - 1;
  for (const k in a) {
    const src = a[k],
      w = src.itemSize,
      out = new src.array.constructor(m * w);
    for (let i = 0; i < n; ++i) {
      const j = remap[i] - 1;
      if (j >= 0) for (let h = 0; h < w; ++h) out[j * w + h] = src.array[i * w + h];
    }
    g.setAttribute(k, new THREE.BufferAttribute(out, w, src.normalized));
  }
  g.setIndex(new THREE.BufferAttribute(ids, 1));
  stat.removedVertices = (stat.removedVertices || 0) + n - m;
}
// err: how far, in metres, the new surface may be from the old one
export function lighten(g, err, keep = 0.12, tiny = 0) {
  if (!OK || done.has(g)) return;
  done.add(g);
  const P = g.attributes.position,
    N = g.attributes.normal,
    C = g.attributes.color;
  if (!P || !N || P.isInterleavedBufferAttribute || g.groups.length) return;
  const I = idx(g),
    n = I.length;
  if (n < 240) return;
  const w = C ? 6 : 3,
    A = new Float32Array(P.count * w),
    nn = f32(N),
    cc = C && f32(C),
    cs = C?.itemSize;
  for (let i = 0; i < P.count; i++) {
    A[i * w] = nn[i * 3];
    A[i * w + 1] = nn[i * 3 + 1];
    A[i * w + 2] = nn[i * 3 + 2];
    if (C) {
      A[i * w + 3] = cc[i * cs];
      A[i * w + 4] = cc[i * cs + 1];
      A[i * w + 5] = cc[i * cs + 2];
    }
  }
  const t = performance.now();
  try {
    const [J] = MS.simplifyWithAttributes(
      I,
      f32(P),
      3,
      A,
      w,
      tiny
        ? C
          ? [0.004, 0.004, 0.004, 0.03, 0.03, 0.03]
          : [0.004, 0.004, 0.004]
        : C
          ? [0.02, 0.02, 0.02, 0.06, 0.06, 0.06]
          : [0.02, 0.02, 0.02],
      null,
      Math.floor((n * keep) / 3) * 3,
      err,
      ['ErrorAbsolute', 'Prune'],
    );
    stat.was += n / 3;
    stat.now += J.length / 3;
    if (J.length > 2 && J.length < n * 0.92) g.setIndex(new THREE.BufferAttribute(P.count > 65535 ? J : Uint16Array.from(J), 1));
    else if (J.length < 3) stat.bad = (stat.bad || 0) + 1;
  } catch (e) {
    stat.err = String(e);
  }
  stat.ms += performance.now() - t;
}
// the shadow of a thing needs its outline only
export function outline(P, I, err, keep = 0.06) {
  if (!OK || I.length < 300) return I;
  const t = performance.now();
  try {
    const [J] = MS.simplify(
      I instanceof Uint32Array ? I : Uint32Array.from(I),
      P,
      3,
      Math.floor((I.length * keep) / 3) * 3,
      err,
      ['ErrorAbsolute'],
    );
    stat.ms += performance.now() - t;
    return J.length > 2 ? J : I;
  } catch {
    return I;
  }
}
// heaps of leaves: every other leaf goes, nobody counts them
// only for real heaps: hundreds of loose scraps of a few triangles each
export function some(I, n, keep, P) {
  const up = new Uint32Array(n);
  for (let i = 0; i < n; i++) up[i] = i;
  const f = (i) => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  {
    const W = new Map();
    for (let i = 0; i < n; i++) {
      const k = Math.round(P.getX(i) * 2e3) + ',' + Math.round(P.getY(i) * 2e3) + ',' + Math.round(P.getZ(i) * 2e3),
        j = W.get(k);
      if (j === undefined) W.set(k, i);
      else up[f(i)] = f(j);
    }
  }
  for (let i = 0; i < I.length; i += 3) {
    const a = f(I[i]);
    up[f(I[i + 1])] = a;
    up[f(I[i + 2])] = a;
  }
  const R = new Set();
  for (let i = 0; i < I.length; i += 3) R.add(f(I[i]));
  if (R.size < 400 || I.length / 3 / R.size > 9) return I;
  const O = [];
  for (let i = 0; i < I.length; i += 3) {
    const r = f(I[i]);
    if ((Math.imul(r + 1, 2654435761) >>> 0) / 4294967296 < keep) O.push(I[i], I[i + 1], I[i + 2]);
  }
  return O;
}
function thin(g, keep) {
  const I = idx(g),
    n = g.attributes.position.count,
    O = some(I, n, keep, g.attributes.position);
  done.add(g);
  if (O.length > 300 && O.length < I.length * 0.9) {
    stat.was += I.length / 3;
    stat.now += O.length / 3;
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(O) : Uint16Array.from(O), 1));
  }
}
const _s = new THREE.Vector3();
export function lightenAll(root, hilly) {
  for (const f of plan(root, hilly)) f();
}
export async function lightenSlowly(root, hilly, tick) {
  const L = plan(root, hilly);
  let t = performance.now();
  for (let i = 0; i < L.length; i++) {
    L[i]();
    if (performance.now() - t > 70) {
      await tick((i + 1) / L.length);
      t = performance.now();
    }
  }
}
function plan(root, hilly) {
  if (!OK || !root) return [];
  const S = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.name === 'batch' || o.name === 'cast' || o.userData.pack || o.userData.noAO) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m || m.isShaderMaterial || m.map || m.isMeshBasicMaterial || !m.isMeshStandardMaterial) return;
    const g = o.geometry;
    if (done.has(g)) return;
    g.boundingSphere || g.computeBoundingSphere();
    const r = g.boundingSphere.radius;
    if (hilly && r > 5) return;
    o.getWorldScale(_s);
    const k = Math.max(0.05, Math.abs(_s.x)),
      leaf = m.side === 2;
    if (leaf) {
      const n = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
      if (n > 6000) {
        thin(g, 0.5);
        compact(g);
      }
      return;
    }
    const e = S.get(g) || 0;
    S.set(g, Math.max(e, k));
  });
  return [...S].map(([g, k]) => () => {
    const r = g.boundingSphere.radius * k;
    lighten(g, (r < 0.35 ? 0.005 : r < 1.2 ? 0.009 : r < 4 ? 0.014 : r < 20 ? 0.02 : 0.03) / k);
    const n = (g.index ? g.index.count : g.attributes.position.count) / 3;
    if (n > 9000 && r < 3 && !g.attributes.skinIndex) thin(g, 0.5);
    compact(g);
  });
}
