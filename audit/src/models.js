// Shapes made and lit in Blender: bins, the hydrant, the car wash. One file, read once before the game starts.
import { THREE, MAT } from './kit.js';
const J = await fetch('./models.json').then((r) => r.json()),
  B = await fetch('./models.bin').then((r) => r.arrayBuffer());
const at = ([o, n], T) => new T(B, o, n),
  lin = (i) => {
    const v = i / 255;
    return v * v;
  },
  memo = {};
// name of the thing, name of its part; tint colours the pieces that come in different colours
// the bin is painted evenly: soft shade only in the deep corners, never brown stains
const clean = (c, i, k, t, T) => {
  const l = (q) => lin(c[i + q]);
  if (t) return T[k];
  const r = l(0),
    g = l(1),
    b = l(2),
    m = Math.max(r, g, b);
  return m > 0.06 && r > b * 2.2 && g > b * 1.3 ? T[k] : l(k);
};
export function shape(name, g, tint) {
  const G = new THREE.Group();
  for (const q of J[name])
    if (!g || q.g === g) {
      const key = name + q.g + q.m + (q.t || name === 'bin' ? tint : ''),
        geo = (memo[key] ||= (() => {
          const o = new THREE.BufferGeometry(),
            p = at(q.p, Uint16Array),
            n = at(q.n, Int8Array),
            c = at(q.c, Uint8Array),
            N = p.length / 4,
            P = new Float32Array(N * 3),
            M = new Float32Array(N * 3),
            C = new Float32Array(N * 3),
            t = (q.t || name === 'bin') && tint ? new THREE.Color(tint) : null;
          for (let i = 0; i < N; i++)
            for (let k = 0; k < 3; k++) {
              P[i * 3 + k] = q.lo[k] + (p[i * 4 + k] / 65535) * (q.hi[k] - q.lo[k]);
              M[i * 3 + k] = n[i * 4 + k] / 127;
              C[i * 3 + k] = name === 'bin' ? clean(c, i * 4, k, q.t, t.toArray()) : lin(c[i * 4 + k]) * (t ? t.toArray()[k] : 1);
            }
          o.setAttribute('position', new THREE.BufferAttribute(P, 3));
          o.setAttribute('normal', new THREE.BufferAttribute(M, 3));
          o.setAttribute('color', new THREE.BufferAttribute(C, 3));
          o.setIndex(new THREE.BufferAttribute(at(q.i, Uint32Array), 1));
          return o;
        })());
      const m = new THREE.Mesh(geo, MAT[q.m]);
      m.castShadow = m.receiveShadow = true;
      m.name = q.m;
      G.add(m);
    }
  return G;
}
