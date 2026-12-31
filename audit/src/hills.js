// The land beyond the map: meadows rise into wooded hills, and far mountains with snow stand behind them. The sea stays open to the sides.
import { THREE, Build, cyl, ball, lumpy, clamp, lerp } from './kit.js';
let sd = 7;
const rnd = () => {
  sd = (sd * 16807) % 2147483647;
  return sd / 2147483647;
};
const h2 = (a, b) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  },
  sm = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
const vn = (x, z) => {
  const i = Math.floor(x),
    j = Math.floor(z),
    f = x - i,
    g = z - j,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g);
  return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v);
};
const fbm = (x, z) => vn(x, z) * 0.55 + vn(x * 2.1 + 5, z * 2.1) * 0.28 + vn(x * 4.3, z * 4.3 + 9) * 0.17,
  ridge = (x, z) => {
    let s = 0,
      a = 0.6,
      f = 1;
    for (let i = 0; i < 4; i++) {
      s += a * Math.pow(1 - Math.abs(vn(x * f + i * 7, z * f) * 2 - 1), 1.6);
      a *= 0.48;
      f *= 2.05;
    }
    return s;
  };
const LAND = [
  { x0: -84, x1: 212, z0: -64, z1: 60, shore: (z) => sm(39, -34, z), out: (z) => z < 39.4 },
  { x0: -96, x1: 208, z0: 130, z1: 262, shore: (z) => sm(150.6, 214, z), out: (z) => z > 150.4 },
];
export function land(L, x, z) {
  const dx = Math.max(L.x0 - x, 0, x - L.x1),
    dz = Math.max(L.z0 - z, 0, z - L.z1),
    d = Math.hypot(dx, dz);
  if (d <= 0) return -0.6;
  const s = L.shore(z);
  return (
    (sm(0, 60, d) * (1.5 + 21 * fbm(x / 52, z / 52)) +
      sm(30, 150, d) * 26 * Math.pow(fbm(x / 95 + 3, z / 95), 1.2) +
      sm(110, 290, d) * 118 * Math.pow(ridge(x / 150 + 1.7, z / 150), 1.35)) *
      s -
    0.6 * (1 - sm(0, 6, d))
  );
}
export function makeHills(scene, o = {}) {
  sd = 7;
  const K0 = ['#86cf48', '#63b44a', '#3f9150', '#7f8ba0', '#98a3b5', '#ffffff'];
  let K = K0.map((c) => new THREE.Color(c));
  const c = new THREE.Color(),
    G = new THREE.Group(),
    big = [],
    round = [];
  for (const [li, L] of LAND.entries()) {
    if (o.cols) K = o.cols[li].map((c) => new THREE.Color(c));
    const from = big.length + round.length,
      cap = o.n ? from + o.n[li] : L.z0 < 0 ? 1050 : 1900;
    const S = 8.5,
      X0 = -400,
      NX = 110,
      z0 = L.z0 < 0 ? 39.3 - 50 * S : 150.6,
      NZ = 50,
      P = [],
      C = [],
      ix = [];
    const H = [];
    for (let j = 0; j <= NZ; j++)
      for (let i = 0; i <= NX; i++) {
        const e = i === 0 || i === NX || j === 0 || j === NZ ? 0 : 1,
          x = X0 + i * S + e * (h2(i, j) - 0.5) * 2.6,
          z = z0 + j * S + e * (h2(j, i) - 0.5) * 2.6,
          y = land(L, x, z);
        P.push(x, y, z);
        H.push(y);
      }
    for (let j = 0; j <= NZ; j++)
      for (let i = 0; i <= NX; i++) {
        const q = j * (NX + 1) + i,
          y = H[q],
          x = P[q * 3],
          z = P[q * 3 + 2],
          sl = Math.hypot((H[q + 1] ?? y) - y, (H[q + NX + 1] ?? y) - y) / S,
          n = fbm(x / 23, z / 23);
        c.copy(K[0]).lerp(K[1], sm(0.32, 0.62, n));
        c.lerp(K[2], sm(9, 30, y + n * 12) * 0.9);
        c.lerp(K[3], sm(48, 66, y + n * 14));
        c.lerp(K[4], sm(0.6, 1.1, sl) * sm(40, 60, y));
        c.lerp(K[5], sm(76, 90, y + n * 18 - sl * 5));
        C.push(c.r, c.g, c.b);
        if (i < NX && j < NZ) {
          const a = q,
            b = q + 1,
            d = q + NX + 1,
            e = d + 1;
          if (Math.max(H[a], H[b], H[d], H[e]) < -0.3) continue;
          ix.push(a, d, b, b, d, e);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = new Build().raw(g, 'matte').mesh(false);
    G.add(m);
    for (let i = 0; i < 5200 && big.length + round.length < cap; i++) {
      const x = L.x0 - 150 + rnd() * (L.x1 - L.x0 + 300),
        z = L.z0 < 0 ? 34 - rnd() * 245 : 158 + rnd() * 250,
        y = land(L, x, z);
      if (y < 1.2 || y > 52) continue;
      const w = fbm(x / 34 + 9, z / 34);
      if (w < 0.47 && rnd() < 0.86) continue;
      (o.trees ? (li ? round : big) : y > 15 || rnd() < 0.45 ? big : round).push([
        x,
        z,
        rnd() * 6.3,
        1.15 + rnd() * 0.95,
        y - 0.35,
      ]);
    }
  }
  const cone = (r, h, y, n) => new THREE.ConeGeometry(r, h, n).translate(0, y, 0),
    T1 = new Build().add(cyl(0.22, 0.16, 1.4, 5), '#7a4e2c', [0, 0.6, 0]),
    T2 = new Build()
      .add(cyl(0.24, 0.18, 2.2, 5), '#80532f', [0, 1, 0])
      .add(lumpy(1.75, 1), ['#3d8f3e', '#7cc957'], [0, 3.2, 0], 0, [1, 0.92, 1], 'matte')
      .add(lumpy(1.15, 1), ['#4a9c42', '#8ed463'], [1.0, 2.6, 0.5], 0, 1, 'matte')
      .add(lumpy(1.1, 1), ['#46973f', '#86cf5e'], [-1.0, 2.7, -0.4], 0, 1, 'matte');
  [
    [1.75, 2.4, 2.0],
    [1.4, 2.2, 3.3],
    [0.98, 2.1, 4.6],
  ].forEach(([r, h, y], i) =>
    T1.add(
      cone(r, h, y, 8),
      [
        ['#246b45', '#38905a'],
        ['#2b7a4c', '#46a166'],
        ['#348754', '#58b374'],
      ][i],
      0,
      0,
      1,
      'matte',
    ),
  );
  if (o.trees)
    [
      [big, 0],
      [round, 2],
    ].forEach(([L, k]) => {
      G.add(
        o.trees[k].inst(
          L.filter((_, i) => i % 2),
          false,
          90,
        ),
        o.trees[k + 1].inst(
          L.filter((_, i) => !(i % 2)),
          false,
          90,
        ),
      );
    });
  else G.add(T1.inst(big, false, 130), T2.inst(round, false, 130));
  G.traverse((o) => {
    if (o.isMesh) o.castShadow = false;
  });
  scene.add(G);
  return G;
}
