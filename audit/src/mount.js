// The mountain valley: a winding road climbs to a snowy pass, a tunnel, a waterfall, a cable car, goats on the rocks and one long way down.
// The map itself is flat; H says how high the ground is lifted (see relief.js).
import {
  LOD,
  THREE,
  MAT,
  Build,
  poly,
  ext,
  side,
  box,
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
  ground,
} from './kit.js';
import { loop, ribbon, kerbMap, nearest, leafLod, RW, DUMP, WASH, SEA } from './world.js';
import { pack, alt, RL, setRelief, solo } from './relief.js';
import { plant } from './trees.js';
import { breakable } from './breaks.js';
import { offPress } from './press.js';
import { makePen, makeCow, makeSheep, makeGoat } from './herd.js';
import { ROCK } from './space.js';
import { limb, paint } from './hull.js';
import { halo } from './fx.js';
const HP = Math.PI / 2,
  TAU = Math.PI * 2;
let sd = 47;
const rnd = () => {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  },
  rr = (a, b) => a + (b - a) * rnd(),
  pick = (a) => a[Math.floor(rnd() * a.length)];
const sm = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  },
  h2 = (a, b) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
const vn = (x, z) => {
    const i = Math.floor(x),
      j = Math.floor(z),
      f = x - i,
      g = z - j,
      u = f * f * (3 - 2 * f),
      v = g * g * (3 - 2 * g);
    return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v);
  },
  fbm = (x, z) => vn(x, z) * 0.55 + vn(x * 2.1 + 5, z * 2.1) * 0.28 + vn(x * 4.3, z * 4.3 + 9) * 0.17;
// roads with their own height: x, height, z
const way = (pts) => {
  const c = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    false,
    'centripetal',
  );
  c.arcLengthDivisions = 600;
  const n = Math.round(c.getLength()),
    o = [];
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n),
      t = c.getTangentAt(i / n),
      l = Math.hypot(t.x, t.z) || 1;
    o.push({ x: p.x, z: p.z, tx: t.x / l, tz: t.z / l, h: p.y });
  }
  return o;
};
const up = way([
  [48, 0, 0],
  [60, 0.7, 1],
  [75, 2, 8],
  [96, 4.4, 19],
  [124, 7.4, 22],
  [152, 10, 19],
  [170, 11.6, 9],
  [168, 12.8, -3],
  [150, 13.8, -6],
  [130, 14.6, -4],
  [110, 15.6, -5],
  [95, 17, -11],
  [91, 18, -20],
  [100, 19.2, -28],
  [120, 20.8, -29],
  [146, 22.6, -28],
  [172, 24.2, -28],
  [188, 25, -36],
  [186, 25, -48],
]);
const down = way([
  [186, 25, -48],
  [172, 23.6, -54],
  [150, 20.2, -54],
  [126, 15.8, -53],
  [102, 11.0, -53],
  [82, 6.8, -49],
  [66, 3.2, -39],
  [55, 0.8, -25],
  [48, 0, -14],
]);
const mid = way([
  [0, 0, -30],
  [0, 1.1, -21],
  [1, 4.4, -9],
  [1, 5.2, 0],
  [1, 4.4, 9],
  [0, 1.1, 21],
  [0, 0, 30],
]);
const hump = (i, c, w, h) => h * Math.pow(Math.max(0, Math.cos(clamp((i - c) / w, -1, 1) * HP)), 2);
const loopH = loop.map((q) => {
  let h = 0;
  if (q.z > 25)
    h =
      2.1 * Math.pow(Math.max(0, Math.cos(clamp((q.x + 3) / 12.5, -1, 1) * HP)), 2) +
      2.4 * Math.pow(Math.max(0, Math.cos(clamp((q.x - 24) / 14, -1, 1) * HP)), 2);
  if (q.z < -25) h = 2.6 * Math.pow(Math.max(0, Math.cos(clamp((q.x + 22) / 15, -1, 1) * HP)), 2);
  return h;
});
export const MOUNT_PATHS = { loop, mid, far: up, east: down };
// level places: x, z, inner radius, outer radius, height
const FLAT = [
  [DUMP.x, -46, 15, 24, 0],
  [WASH.x, WASH.z, 14, 24, 0],
  [-27, 21, 3.4, 8, 0],
  [205, -40, 5, 13, 25],
  [68, -14, 6.5, 14, 2.2],
  [201, -57, 5, 11, 25.4],
  [-38, -44, 6, 12, 1.4],
  [-20, -46, 6, 12, 2.6],
  [-2, -44, 6, 12, 1.2],
  [-66, 27, 6, 13, 1.6],
  [-64, -22, 6, 13, 2.2],
  [210, -29, 6, 11, 25],
  [197, -14.5, 6, 11, 24.4],
  [20, 12, 6.5, 14, 1.2],
  [64, 33, 3, 8, 0.4],
  [187, 12, 8.5, 13, 9],
  [-29.4, 34.6, 8.5, 12, 0.05],
  [104, 7.6, 8.6, 11, 10.5],
  [120, 4, 6.5, 9, 15.1],
  [130, 4, 6.5, 9, 14.6],
  [140, 4, 6.5, 9, 14.2],
  [159, -17, 6, 10, 19.5],
];
let cH = null;
function height() {
  if (cH) return cH;
  const R = [
    [loop.map((q, i) => ({ x: q.x, z: q.z, h: loopH[i] })), 8.4, 17],
    [mid, 7.8, 17],
    [up, 8.6, 19],
    [down, 8.4, 18],
  ].map(([p, a, b]) => [
    p
      .map((q, i) => {
        const u = p[Math.max(0, i - 1)],
          v = p[Math.min(p.length - 1, i + 1)],
          tx = v.x - u.x,
          tz = v.z - u.z,
          l = Math.hypot(tx, tz) || 1;
        return { x: q.x, z: q.z, h: q.h, tx: tx / l, tz: tz / l, g: (v.h - u.h) / l };
      })
      .filter((_, i) => i % 2 === 0),
    a,
    b,
  ]);
  const base = (x, z) => {
    const n = fbm(x / 26 + 3, z / 26),
      e = sm(54, 178, x),
      nrth = sm(-60, -88, z);
    let h = 0;
    h += e * 21 * (1 - sm(12, 37, z)) + e * 6 * (n - 0.4);
    h += sm(150, 205, x) * 5 * (1 - sm(4, 30, z));
    h += sm(186, 202, x) * 17 * sm(-30, -6, z) * 0;
    h += sm(-54, -96, x) * (9 + 9 * n) * (1 - 0.8 * sm(22, 38, z));
    h += sm(-38, -62, z) * (2 + 7 * n) * (1 - e);
    h += nrth * (10 + 16 * n);
    h +=
      7.4 * Math.exp(-Math.pow((x + 23) / 13, 2) - Math.pow(z / 9.5, 2)) +
      3.6 * Math.exp(-Math.pow((x - 27) / 10, 2) - Math.pow((z + 5) / 8, 2));
    h += (n - 0.45) * 1.6 * (1 - sm(28, 36, z));
    // the eastern wall with the waterfall
    const w = sm(192, 199, x + 3 * Math.sin(z * 0.16)) * sm(-14, -4, z) * (1 - sm(26, 37, z));
    h = lerp(h, 27 + n * 4, w);
    return h * (1 - sm(33.5, 38.6, z));
  };
  return (cH = pack((x, z) => {
    let h = base(x, z),
      W = 0,
      S = 0,
      M = 0;
    for (const [p, a, b] of R) {
      let d = 1e9,
        y = 0;
      for (const q of p) {
        const e = (q.x - x) * (q.x - x) + (q.z - z) * (q.z - z);
        if (e < d) {
          d = e;
          y = q;
        }
      }
      d = Math.sqrt(d);
      if (d >= b) continue;
      y = y.h + y.g * clamp((x - y.x) * y.tx + (z - y.z) * y.tz, -2, 2);
      const w = 1 - sm(a, b, d),
        k = Math.pow(w, 3) + 1e-5;
      S += y * k;
      W += k;
      M = Math.max(M, w);
    }
    if (W) h = lerp(h, S / W, M);
    for (const [fx, fz, a, b, y] of FLAT) {
      const d = Math.hypot(x - fx, z - fz);
      if (d < b) h = lerp(h, y, (1 - sm(a, b, d)) * (M > 0.98 ? 0 : 1));
    }
    h *= 1 - sm(37, 39.4, z);
    return Math.max(0, h) * sm(-120, -106, x) * (1 - sm(226, 239, x)) * sm(-112, -98, z);
  }));
}

export function buildMount(W, scene) {
  const H = height();
  setRelief(H);
  const F = new THREE.Group();
  F.visible = false;
  scene.add(F);
  const P = {
    root: F,
    H,
    boxes: [...W.shared.boxes],
    circles: [...W.shared.circles],
    toys: [],
    ramps: [],
    puddles: [],
    update: [],
    paths: MOUNT_PATHS,
    breaks: [],
    lamps: [],
    smash: [],
    kerb: kerbMap([]),
  };
  const flat = (g, c, y, k = 'sand', s = 7) => {
      const m = ground(g, c, y, k, s);
      F.add(m);
      return m;
    },
    circ = (x, z, r) => {
      const c = { x, z, r };
      P.circles.push(c);
      return c;
    },
    on = (m, x, z, r = 0, s = 1) => {
      m.position.set(x, 0, z);
      m.rotation.y = r;
      m.scale.setScalar(s);
      F.add(m);
      return m;
    };
  const roads = [loop, mid, up, down],
    dist = (x, z) => {
      let d = 1e9;
      for (const p of roads) for (let i = 0; i < p.length; i += 2) d = Math.min(d, (p[i].x - x) ** 2 + (p[i].z - z) ** 2);
      return Math.sqrt(d);
    };
  // ---------- ground: meadows, rock where it is steep, snow on the heights
  {
    const S = 1.5,
      x0 = -119,
      z0 = -111,
      nx = 238,
      nz = 102,
      X = [],
      Y = [],
      col = [],
      c = new THREE.Color(),
      G1 = new THREE.Color('#86c63c'),
      G2 = new THREE.Color('#b9dc55'),
      G3 = new THREE.Color('#5aa845'),
      R1 = new THREE.Color('#9b9aa0'),
      R2 = new THREE.Color('#c3beb8'),
      SN = new THREE.Color('#ffffff'),
      S2 = new THREE.Color('#dbe9f7'),
      SA = new THREE.Color('#e9d2a0');
    const kind = [];
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const x = x0 + i * S,
          z = z0 + j * S,
          h = alt(x, z),
          e = 1.6,
          sl = Math.hypot((alt(x + e, z) - alt(x - e, z)) / (2 * e), (alt(x, z + e) - alt(x, z - e)) / (2 * e)),
          n = fbm(x / 9, z / 9),
          d = dist(x, z);
        let y = d < 6.4 ? -0.14 : d < 7.6 ? lerp(-0.14, 0, (d - 6.4) / 1.2) : 0;
        if (z > 38) y -= Math.pow(z - 38, 1.3) * 0.75;
        X.push([x, y, z]);
        c.copy(G1)
          .lerp(G2, sm(0.3, 0.7, n))
          .lerp(G3, sm(8, 22, h + n * 6) * 0.7);
        const rk = sm(0.52, 0.78, sl + (n - 0.5) * 0.35),
          sn =
            sm(19.5, 23.5, h + (n - 0.5) * 7) *
            (1 - sm(0.85, 1.25, sl)) *
            (1 - sm(203, 213, x + n * 6)) *
            (1 - sm(-57, -64, z + n * 5));
        c.lerp(n > 0.5 ? R1 : R2, rk);
        c.lerp(S2.clone().lerp(SN, sm(0.35, 0.6, n)), sn);
        c.lerp(SA, sm(34.5, 37, z + n * 2));
        col.push([c.r, c.g, c.b]);
        kind.push(sn > 0.5 ? 2 : rk > 0.5 ? 1 : 0);
      }
    const T = [[], [], []],
      TC = [[], [], []],
      tri = (a, b, d) => {
        const v = [kind[a], kind[b], kind[d]].sort(),
          k = v[1];
        for (const q of [a, b, d]) {
          T[k].push(...X[q]);
          TC[k].push(...col[q]);
        }
      };
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i,
          b = a + 1,
          d = a + nx + 1,
          e = d + 1;
        if ((i + j) % 2) {
          tri(a, d, b);
          tri(b, d, e);
        } else {
          tri(a, d, e);
          tri(a, e, b);
        }
      }
    ['grass', 'road', 'sand'].forEach((k, q) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(T[q], 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(TC[q], 3));
      const N = new Float32Array(T[q].length);
      for (let i = 1; i < N.length; i += 3) N[i] = 1;
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      F.add(ground(g, '#fff', 0, k, [5, 11, 9][q]));
    });
  }
  // ---------- roads
  const SH = '#cdb58e',
    AS = '#7f818c',
    cut = (q, a, b, cl) => {
      const n = Math.max(1, Math.round((b - a) / 1.6)),
        L = [];
      for (let i = 0; i < n; i++) L.push(ribbon(q, lerp(a, b, i / n), lerp(a, b, (i + 1) / n), cl));
      return L;
    };
  for (const [q, cl, y] of [
    [loop, true, 0],
    [mid, false, 0.003],
    [up, false, 0.002],
    [down, false, 0.004],
  ]) {
    for (const g of cut(q, -6.6, 6.6, cl)) flat(g, SH, 0.012 + y, 'sand', 5);
    for (const g of cut(q, -RW, RW, cl)) flat(g, AS, 0.045 + y, 'road', 6);
  }
  const other = (x, z, q) => roads.some((o) => o !== q && o.some((p) => Math.hypot(p.x - x, p.z - z) < RW + 0.2)),
    NE = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.7,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  {
    const pos = [],
      cl = [],
      W1 = new THREE.Color('#fff8e8'),
      Y1 = new THREE.Color('#ffc93d');
    for (const [q, loopd] of [
      [loop, 1],
      [mid, 0],
      [up, 0],
      [down, 0],
    ])
      for (const [o, w, c, dash] of [
        [RW - 0.3, 0.08, W1, 0],
        [-RW + 0.3, 0.08, W1, 0],
        [0, 0.09, Y1, 1],
      ])
        for (let i = 0; i < q.length - (loopd ? 0 : 1); i++) {
          if (dash && i % 6 > 3) continue;
          const a = q[i],
            b = q[(i + 1) % q.length],
            A = (p, k) => [p.x - p.tz * k, 0.062, p.z + p.tx * k],
            m = A(a, o);
          if (other(m[0], m[2], q)) continue;
          const v = [A(a, o - w), A(b, o - w), A(b, o + w), A(a, o + w)];
          for (const k of [0, 2, 1, 0, 3, 2]) {
            pos.push(...v[k]);
            cl.push(c.r, c.g, c.b);
          }
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
    const N = new Float32Array(pos.length);
    for (let i = 1; i < N.length; i += 3) N[i] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    NE.side = THREE.DoubleSide;
    const m = new THREE.Mesh(g, NE);
    m.receiveShadow = true;
    F.add(m);
  }
  const pad = (x0, z0, x1, z1) =>
    new THREE.ShapeGeometry(
      poly(
        [
          [x0, -z0],
          [x0, -z1],
          [x1, -z1],
          [x1, -z0],
        ],
        1.5,
      ),
      8,
    ).rotateX(-HP);
  flat(pad(DUMP.x - 13, -60, DUMP.x + 13, -34), '#d9d2c4', 0.034, 'pave', 4.4);
  flat(pad(-75, WASH.z - 8, -52, WASH.z + 8), '#d9d2c4', 0.035, 'pave', 4.4);
  // ---------- what must stay clear
  const free = [
      [DUMP.x, -46, 16, 16],
      [-62, 3, 16, 11],
      [-27, 21, 3.5, 3],
      [205, -40, 4.5, 4.5],
      [68, -14, 6, 6],
      [130, -4, 17, 9],
      [192, 13, 9.5, 9],
      [197, 26, 5, 15],
      [20, 12, 8, 7],
      [-29.4, 36, 8, 5],
    ],
    houses = [];
  const ok = (x, z, r, road = 7.4) =>
      z < 37.4 - r &&
      z > -100 &&
      dist(x, z) > road + r &&
      !free.some((f) => Math.abs(x - f[0]) < f[2] + r && Math.abs(z - f[1]) < f[3] + r) &&
      !P.circles.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + r + 0.5) &&
      !P.boxes.some((c) => Math.abs(c.x - x) < c.hx + r + 0.4 && Math.abs(c.z - z) < c.hz + r + 0.4) &&
      offPress('mount', x, z, 2.7 + r),
    slope = (x, z) => Math.hypot(alt(x + 1.5, z) - alt(x - 1.5, z), alt(x, z + 1.5) - alt(x, z - 1.5)) / 3;

  // ---------- chalets: stone below, dark logs above, a wide roof with snow and stones, a balcony full of flowers
  const chalet = (v, snow) => {
    const b = new Build(),
      C = [
        ['#a4683a', '#c98a52'],
        ['#8a5230', '#b87642'],
        ['#b57a45', '#dba768'],
      ][v % 3],
      SHT = ['#d9483b', '#2f8f6a', '#3f7fc4'][v % 3],
      w = 7.2,
      d = 6.2,
      q = (x, y, z, W2, H2) => {
        b.add(box(W2 + 0.22, H2 + 0.22, 0.14, 0.04, 3), '#fff6e4', [x, y, z])
          .add(box(W2, H2, 0.1, 0.02, 2), ['#2c7f9e', '#b9ecf8'], [x, y, z + 0.04], 0, 1, 'window')
          .add(box(0.06, H2, 0.13, 0.015, 1), '#fff6e4', [x, y, z + 0.05])
          .add(box(W2, 0.06, 0.13, 0.015, 1), '#fff6e4', [x, y, z + 0.05]);
        for (const s of [1, -1]) {
          b.add(box(0.36, H2 + 0.16, 0.09, 0.03, 2), SHT, [x + s * (W2 / 2 + 0.32), y, z + 0.02]);
          b.add(
            ext(
              (() => {
                const h = new THREE.Shape();
                h.moveTo(0, -0.1);
                h.bezierCurveTo(-0.15, 0.01, -0.1, 0.12, 0, 0.05);
                h.bezierCurveTo(0.1, 0.12, 0.15, 0.01, 0, -0.1);
                return h;
              })(),
              0.03,
              0.008,
              2,
            ),
            '#fff6e4',
            [x + s * (W2 / 2 + 0.32), y + 0.1, z + 0.08],
          );
        }
      };
    b.add(box(w, 2.3, d, 0.12, 3), ['#a9a49c', '#cfc9bf'], [0, 0.95, 0], 0, 1, 'matte');
    for (let i = 0; i < 46; i++) {
      const f = i % 4,
        u = ((i * 7) % 23) / 23 - 0.5,
        y = 0.2 + (((i * 5) % 9) / 9) * 1.6;
      b.add(
        ROCK(0.24, i, 0),
        ['#8f8a84', '#bdb7ad', '#d7d1c6'][i % 3],
        f < 2 ? [u * (w - 0.6), y, (f ? 1 : -1) * (d / 2 + 0.02)] : [(f - 2.5) * 2 * (w / 2 + 0.02), y, u * (d - 0.6)],
        [i, i * 2, 0],
        f < 2 ? [1.3, 0.85, 0.35] : [0.35, 0.85, 1.3],
        'matte',
      );
    }
    for (let i = 0; i < 8; i++) {
      const y = 2.24 + i * 0.33;
      for (const s of [1, -1])
        b.add(cap(0.185, w + 0.5, 14), C, [0, y, s * (d / 2 - 0.02)], [0, 0, HP], 1, 'matte').add(
          cap(0.185, d + 0.5, 14),
          C,
          [s * (w / 2 - 0.02), y + 0.16, 0],
          [HP, 0, 0],
          1,
          'matte',
        );
    }
    b.add(box(w - 0.3, 2.7, d - 0.3, 0.05), C[0], [0, 3.4, 0], 0, 1, 'matte');
    const RH = 2.5,
      ov = 0.95,
      a = Math.atan2(RH, w / 2),
      L = Math.hypot(RH, w / 2) + ov * 1.25;
    b.add(
      ext(
        poly(
          [
            [-w / 2, 0],
            [w / 2, 0],
            [0, RH],
          ],
          0.05,
        ),
        d - 0.1,
        0.02,
        1,
      ),
      C,
      [0, 4.75, 0],
      0,
      1,
      'matte',
    );
    for (const s of [1, -1]) {
      const M = mtx([s * (w / 4 + ov * 0.36), 4.75 + RH / 2 - ov * 0.32 + 0.14, 0], [0, 0, -s * a]);
      b.add(box(L, 0.16, d + 2.0, 0.05, 3), ['#6a4028', '#8a5636'], M, 0, 1, 'matte');
      for (let i = 0; i < 7; i++)
        b.add(
          box(0.07, 0.06, d + 2.02, 0.02, 1),
          '#56331f',
          M.clone().multiply(mtx([-L / 2 + 0.3 + (i * (L - 0.5)) / 6, 0.1, 0])),
          0,
          1,
          'matte',
        );
      if (snow) {
        b.add(
          box(L * 0.96, 0.34, d + 1.8, 0.16, 5),
          ['#dcebfa', '#ffffff'],
          M.clone().multiply(mtx([0, 0.24, 0])),
          0,
          1,
          'matte',
        );
        for (let i = 0; i < 9; i++)
          b.add(
            ball(0.24, 3),
            '#ffffff',
            M.clone().multiply(mtx([s * (L * 0.47), 0.16, -d / 2 - 0.7 + (i * (d + 1.4)) / 8])),
            0,
            [1, 0.8, 1.5],
            'matte',
          );
      } else
        for (let i = 0; i < 6; i++)
          b.add(
            ROCK(0.2, i + v, 0),
            '#a9a49c',
            M.clone().multiply(mtx([rr(-0.3, 0.3) * L, 0.18, rr(-0.45, 0.45) * d])),
            0,
            [1.2, 0.7, 1],
            'matte',
          );
    }
    b.add(box(0.9, 1.9, 0.9, 0.06, 2), ['#a9a49c', '#cfc9bf'], [w * 0.24, 6.9, -d * 0.22], 0, 1, 'matte').add(
      box(1.1, 0.18, 1.1, 0.05, 2),
      '#8f8a84',
      [w * 0.24, 7.85, -d * 0.22],
      0,
      1,
      'matte',
    );
    if (snow) b.add(box(1.0, 0.22, 1.0, 0.09, 4), '#ffffff', [w * 0.24, 8.0, -d * 0.22], 0, 1, 'matte');
    const Z = d / 2;
    q(-2.1, 1.15, Z + 0.02, 0.9, 0.8);
    q(2.1, 1.15, Z + 0.02, 0.9, 0.8);
    q(-2.0, 3.45, Z + 0.1, 1.0, 1.1);
    q(2.0, 3.45, Z + 0.1, 1.0, 1.1);
    q(0, 5.85, Z + 0.02, 0.8, 0.8);
    b.add(
      ext(
        poly(
          [
            [-0.62, 0],
            [0.62, 0],
            [0.62, 1.7],
            [0, 2.05],
            [-0.62, 1.7],
          ],
          0.2,
        ),
        0.16,
        0.03,
        3,
      ),
      SHT,
      [0, 0.04, Z + 0.06],
    )
      .add(ball(0.07, 3), '#ffd45a', [0.38, 0.95, Z + 0.19])
      .add(box(1.0, 1.9, 0.1, 0.03), ['#6a4028', '#8a5636'], [0, 3.2, Z + 0.12])
      .add(box(1.8, 0.16, 0.8, 0.06, 3), '#bdb7ad', [0, 0.02, Z + 0.5], 0, 1, 'matte');
    b.add(box(w + 0.5, 0.16, 1.3, 0.05, 3), C[1], [0, 2.22, Z + 0.72], 0, 1, 'matte');
    for (let i = 0; i <= 16; i++)
      b.add(box(0.1, 0.72, 0.06, 0.02, 2), '#fff6e4', [-w / 2 - 0.1 + (i * (w + 0.2)) / 16, 2.66, Z + 1.3]);
    b.add(box(w + 0.5, 0.12, 0.14, 0.04, 3), C[0], [0, 3.06, Z + 1.31], 0, 1, 'matte');
    for (const s of [1, -1]) b.add(box(0.18, 2.2, 0.18, 0.04, 2), C[0], [s * (w / 2 + 0.05), 1.1, Z + 1.22], 0, 1, 'matte');
    for (const x of [-2.3, 0, 2.3]) {
      b.add(box(1.7, 0.24, 0.3, 0.06, 3), '#a4683a', [x, 3.0, Z + 1.5], 0, 1, 'matte');
      for (let i = 0; i < 11; i++)
        b.flower(
          [x - 0.75 + i * 0.15, 3.2 + (i % 3) * 0.07, Z + 1.52 + (i % 2) * 0.06],
          [rr(-0.4, 0.4), 0.7, 0.9],
          0.14,
          ['#ff4f6a', '#ffffff', '#ffb52e', '#ff7ac0'][(i + v) % 4],
          '#ffe066',
        );
      for (let i = 0; i < 9; i++)
        b.blade([x - 0.7 + i * 0.17, 3.1, Z + 1.55], [rr(-0.5, 0.5), -0.2, 1], 0.26, 0.07, i % 2 ? '#5fae3c' : '#3f8f35');
    }
    return b.mesh();
  };
  for (const [x, z, r, v, s] of [
    [-38, -44, 0, 0, 0],
    [-20, -46, 0, 1, 0],
    [-2, -44, 0, 2, 0],
    [-66, 27, HP * 0.72, 1, 0],
    [-64, -22, HP, 2, 0],
    [210, -29, -HP - 0.3, 0, 1],
    [201, -57, -0.9, 1, 1],
  ]) {
    on(solo(chalet(v, s)), x, z, r);
    const c = Math.abs(Math.cos(r)),
      n = Math.abs(Math.sin(r));
    P.boxes.push({ x, z, hx: 3.9 * c + 4.0 * n, hz: 4.0 * c + 3.9 * n });
    free.push([x, z, 5.6, 5.6]);
  }

  // ---------- the tunnel: a rock over the road with stone portals
  {
    const X = 130,
      Zt = -4.6,
      Lh = 12,
      b = new Build(),
      N = 40,
      M = 30,
      pos = [],
      ix = [],
      RO = 9.8,
      Wn = 6.2,
      Hn = 5.9;
    const arch = (a, w, h) => {
      const c = Math.cos(a),
        s = Math.sin(a);
      return [c * w, Math.pow(Math.max(0, s), 0.8) * h];
    };
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI,
          u = (j / M) * 2 - 1,
          e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 6)), 0.4),
          n = 1 + 0.16 * Math.sin(a * 5 + u * 4) * Math.cos(u * 7 + a) + 0.1 * Math.sin(a * 11 + u * 9),
          w = lerp(Wn + 1.3, (RO + 1.6) * n, e),
          h = lerp(Hn + 1.1, RO * n * (0.96 + 0.16 * Math.sin(u * 3 + 1)), e),
          [q, y] = arch(a, w, h);
        pos.push(X + u * (Lh + 0.8 * e * n), y - 0.3, Zt + q);
        if (i && j) {
          const p = j * (N + 1) + i,
            o = p - N - 1;
          ix.push(o - 1, p - 1, o, o, p - 1, p);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    if (g.attributes.normal.getY(15 * (N + 1) + 20) < 0) {
      g.setIndex(ix.reverse());
      g.computeVertexNormals();
    }
    b.tint(
      g,
      (x, y, z) => {
        const n = fbm(x / 4, z / 4 + y / 3),
          c = new THREE.Color('#8f8d92').lerp(new THREE.Color('#c4beb6'), sm(0.3, 0.7, n));
        return c.lerp(new THREE.Color('#7fc043'), sm(7.2, 9.4, y + n * 3));
      },
      0,
      0,
      1,
      'matte',
    );
    // inside vault
    {
      const p2 = [],
        i2 = [];
      for (let j = 0; j <= 12; j++)
        for (let i = 0; i <= N; i++) {
          const [q, y] = arch((i / N) * Math.PI, Wn, Hn);
          p2.push(X - Lh + (j / 12) * Lh * 2, y - 0.02, Zt + q);
          if (i && j) {
            const p = j * (N + 1) + i,
              o = p - N - 1;
            i2.push(o - 1, o, p - 1, o, p, p - 1);
          }
        }
      const v = new THREE.BufferGeometry();
      v.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3));
      v.setIndex(i2);
      v.computeVertexNormals();
      if (v.attributes.normal.getY(6 * (N + 1) + 20) > 0) {
        v.setIndex(i2.reverse());
        v.computeVertexNormals();
      }
      b.tint(
        v,
        (x, y, z) =>
          new THREE.Color('#a39ca4').lerp(new THREE.Color('#cbc3c4'), 0.5 + 0.5 * Math.sin(x * 2.2) * Math.sin(y * 3 + z)),
        0,
        0,
        1,
        'matte',
      );
    }
    for (const s of [1, -1]) {
      for (let i = 0; i <= 18; i++) {
        const a = (i / 18) * Math.PI,
          [q, y] = arch(a, Wn + 0.42, Hn + 0.42),
          t = Math.atan2(Math.sin(a), Math.cos(a));
        b.add(
          box(1.15, 0.92, 1.0, 0.12, 4),
          i % 2 ? ['#b8b1a6', '#d8d2c6'] : ['#a59e94', '#c9c2b6'],
          [X + s * (Lh + 0.15), y, Zt + q],
          [-(t - HP), 0, 0],
          1,
          'matte',
        );
      }
      b.add(box(0.5, 1.0, 3.6, 0.12, 4), '#2f7f6a', [X + s * (Lh + 0.75), Hn + 1.55, Zt]);
      for (let i = -2; i <= 2; i++)
        b.add(
          ext(
            poly(
              [
                [-0.22, -0.2],
                [0.22, -0.2],
                [0, 0.28],
              ],
              0.04,
            ),
            0.06,
            0.015,
            2,
          ).rotateY(HP),
          '#ffffff',
          [X + s * (Lh + 1.02), Hn + 1.55, Zt + i * 0.62],
        );
    }
    for (let i = 0; i < 5; i++)
      for (const s of [1, -1])
        b.add(cyl(0.13, 0.13, 0.1, 24, 0.03), '#8a8f9a', [X - 9 + i * 4.5, 3.9, Zt + s * 5.35], [s * 1.0, 0, 0], 1, 'metal').add(
          ball(0.17, 3),
          '#ffdf8a',
          [X - 9 + i * 4.5, 3.82, Zt + s * 5.22],
          0,
          1,
          'neon',
        );
    for (let i = 0; i < 5; i++) for (const s of [1, -1]) halo(F, X - 9 + i * 4.5, 3.8, Zt + s * 5.1, '#ffc860', 3.4).set(0.9);
    for (let i = 0; i < 26; i++) {
      const s = i % 2 ? 1 : -1,
        x = X + rr(-Lh, Lh),
        z = Zt + s * rr(10.4, 13);
      if (Math.hypot(alt(x + 1.5, z) - alt(x - 1.5, z), alt(x, z + 1.5) - alt(x, z - 1.5)) / 3 > 0.45) continue;
      b.add(
        ROCK(rr(0.5, 1.3), i, 0),
        pick(['#9b979a', '#b9b3ab', '#87848b']),
        [x, 0.1, z],
        [i, i * 2, 0],
        [1.2, 0.8, 1],
        'matte',
      );
    }
    F.add(b.mesh());
    for (const s of [1, -1]) P.boxes.push({ x: X, z: Zt + s * (Wn + 2.6), hx: Lh + 0.6, hz: 2.5 });
    P.tunnel = { x: X, z: Zt, L: Lh, W: Wn };
    const top = [];
    for (let i = 0; i < 9; i++) top.push([X + rr(-9, 9), Zt + rr(-3, 3), rnd() * 6, rr(0.5, 0.8)]);
    const tg = plant('s', top);
    tg.position.y = 8.3;
    F.add(tg);
    plant.log.splice(-9);
  }

  // ---------- waterfall, its pool and the brook
  {
    const vs =
        'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      nz =
        'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float N(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}',
      U = { t: { value: 0 } };
    const fm = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: U,
      vertexShader: vs,
      fragmentShader: `varying vec2 u;varying vec3 w;uniform float t;${nz}void main(){float y=u.y;float s=N(vec2(u.x*16.,y*3.2+t*2.6))*.55+N(vec2(u.x*38.,y*7.+t*4.4))*.45;float e=smoothstep(0.,.10,u.x)*smoothstep(1.,.90,u.x);e*=.75+.25*N(vec2(u.x*6.,y*5.+t*2.));vec3 c=mix(vec3(.36,.72,.92),vec3(.97,1.,1.),smoothstep(.34,.62,s));c=mix(c,vec3(1.),smoothstep(.16,.0,y)*.8);gl_FragColor=vec4(c,clamp(e*1.6,0.,1.)*mix(.92,.80,s));\n#include <colorspace_fragment>\n}`,
    });
    const X0 = 188.6,
      Zc = 12,
      top = 18.6,
      add = (dx, wd, y1, out) => {
        const n = 26,
          m = 16,
          g = new THREE.PlaneGeometry(1, 1, m, n),
          Q = g.attributes.position;
        for (let i = 0; i < Q.count; i++) {
          const u = Q.getX(i) + 0.5,
            v = Q.getY(i) + 0.5,
            y = v * y1,
            c = Math.sin((u - 0.5) * 3);
          Q.setXYZ(i, X0 + dx + Math.pow(v, 2.2) * out + c * c * 0.5, y, Zc + (u - 0.5) * wd * (1 + (1 - v) * 0.16));
        }
        g.computeVertexNormals();
        const q = new THREE.Mesh(g, fm);
        q.userData.noAO = true;
        q.renderOrder = 3;
        F.add(q);
      };
    add(0, 8.4, top, 1.6);
    add(-0.5, 5.6, top * 0.97, 1.7);
    // the cliff behind the water
    {
      const b = new Build();
      for (let i = 0; i < 44; i++) {
        const a = i / 44,
          y = Math.floor(i / 11) * 4.9 + 1.2,
          z = Zc + ((i % 11) - 5) * 3.0 + rr(-0.6, 0.6),
          cen = Math.abs(z - Zc) < 4.6;
        b.add(
          ROCK(rr(2.3, 3.2), i, 0),
          pick(['#8d8a90', '#a5a0a0', '#bcb5ad', '#7f7d86']),
          [X0 + 2.6 + (cen ? 1.6 : -0.4) + rr(-0.3, 0.5) + y * 0.1, y, z],
          [i, i * 3, i],
          [0.9, 1.15, 1.1],
          'matte',
        );
      }
      for (const [z, y] of [
        [-6, 19.4],
        [-3.4, 19.9],
        [3.4, 19.9],
        [6, 19.3],
      ])
        b.add(ROCK(1.6, z, 0), '#cfc9c2', [X0 + 2.2, y, Zc + z], [z, 0, 0], [1, 0.8, 1], 'matte');
      F.add(b.mesh());
      P.boxes.push({ x: X0 + 5, z: Zc, hx: 5, hz: 17 });
    }
    const wm = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: U,
      vertexShader: vs,
      fragmentShader: `varying vec2 u;varying vec3 w;uniform float t;${nz}void main(){vec2 p=w.xz;float r=length((p-vec2(${(X0 - 0.5).toFixed(1)},${Zc}.))*vec2(1.,.62));float s=N(p*1.6+vec2(-t*.8,t*.9))*.6+N(p*3.9-vec2(t*1.1,-t*.7))*.4;float f=smoothstep(4.6,.6,r);float a=.5+.5*sin(r*5.-t*6.);vec3 c=mix(vec3(.12,.56,.74),vec3(.42,.86,.93),s);c=mix(c,vec3(1.),smoothstep(.60,.72,s+f*.42+a*f*.12));float e=min(min(u.x,1.-u.x),1.)*8.;gl_FragColor=vec4(c,.90*clamp(e,0.,1.));\n#include <colorspace_fragment>\n}`,
    });
    const water = (g, y) => {
      const m = new THREE.Mesh(g, wm);
      m.position.y = y;
      m.renderOrder = 2;
      m.userData.noAO = true;
      F.add(m);
      return m;
    };
    {
      const n = 60,
        m = 10,
        g = new THREE.PlaneGeometry(1, 1, n, m),
        Q = g.attributes.position,
        Uv = g.attributes.uv;
      for (let i = 0; i < Q.count; i++) {
        const a = (Q.getX(i) + 0.5) * TAU,
          r = Q.getY(i) + 0.5;
        const R0 = 5.6 * (1 + 0.08 * Math.sin(a * 3) + 0.05 * Math.sin(a * 5 + 1));
        Q.setXYZ(i, X0 - 2.9 + Math.cos(a) * r * R0, 0, Zc + Math.sin(a) * r * R0 * 1.15);
        Uv.setXY(i, 0.5 + (1 - r) * 0.0 + (r > 0.98 ? 0.5 : 0), r);
      }
      const ix = g.index.array;
      for (let i = 0; i < ix.length; i += 3) {
        const q = ix[i];
        ix[i] = ix[i + 1];
        ix[i + 1] = q;
      }
      water(g, 0.1);
    }
    const br = way([
      [186, 0, 17],
      [187.5, 0, 22],
      [185, 0, 27],
      [188, 0, 32],
      [187, 0, 39.5],
    ]);
    {
      const g = ribbon(br, -1.5, 1.5, false),
        n = br.length,
        Uv = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        Uv[i * 4] = 0;
        Uv[i * 4 + 1] = i;
        Uv[i * 4 + 2] = 1;
        Uv[i * 4 + 3] = i;
      }
      const pos = [],
        uv = [],
        ix = [],
        K = 6;
      br.forEach((q, i) => {
        for (let k = 0; k <= K; k++) {
          const w = lerp(-1.5, 1.5, k / K) * (1 + 0.15 * Math.sin(i * 0.5));
          pos.push(q.x - q.tz * w, 0, q.z + q.tx * w);
          uv.push(k / K, i);
          if (i && k) {
            const p = i * (K + 1) + k,
              o = p - K - 1;
            ix.push(o - 1, o, p - 1, o, p, p - 1);
          }
        }
      });
      const G = new THREE.BufferGeometry();
      G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      G.setIndex(ix);
      G.computeVertexNormals();
      if (G.attributes.normal.getY(8) < 0) G.setIndex(ix.reverse());
      wm.side = THREE.DoubleSide;
      water(G, 0.09);
    }
    const L = [],
      b = [0, 1].map((k) =>
        new Build().add(ROCK(0.6, k * 3, 0), k ? '#a9a4a0' : '#c3bdb5', [0, 0.1, 0], 0, [1.2, 0.75, 1], 'matte'),
      );
    for (let i = 0; i < 40; i++) {
      const a = HP + (i / 40) * TAU,
        x = X0 - 2.9 + Math.cos(a) * 6.0,
        z = Zc + Math.sin(a) * 6.9;
      if (x > X0 - 0.3 || (Math.abs(x - 186) < 1.7 && z > Zc)) continue;
      L.push([x, z, rnd() * 6, rr(0.7, 1.5)]);
    }
    br.forEach((q, i) => {
      if (i % 2 === 0)
        for (const s of [1, -1])
          if (rnd() < 0.8) L.push([q.x - q.tz * s * rr(1.7, 2.1), q.z + q.tx * s * rr(1.7, 2.1), rnd() * 6, rr(0.45, 0.9)]);
    });
    F.add(b[0].inst(L.filter((_, i) => i % 2)), b[1].inst(L.filter((_, i) => !(i % 2))));
    circ(X0 - 2.9, Zc, 5.9);
    for (let i = 0; i < br.length; i += 3) circ(br[i].x, br[i].z, 1.5);
    // mist where the water strikes, a rainbow over it
    const mist = Array.from({ length: 9 }, (_, i) => {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT(), transparent: true, depthWrite: false, opacity: 0.3 }));
      m.userData.noAO = true;
      m.renderOrder = 4;
      F.add(m);
      return m;
    });
    P.update.push((t) => {
      U.t.value = t;
      mist.forEach((m, i) => {
        const u = (t * 0.22 + i / 9) % 1;
        m.position.set(X0 - 1.0 - u * 2.4, 0.5 + u * 3.0, Zc + Math.sin(i * 2.4) * 3.6 * (1 + u * 0.4));
        m.scale.setScalar(1.8 + u * 3.6);
        m.material.opacity = 0.34 * Math.sin(u * Math.PI);
      });
    });
    {
      const g = new THREE.TorusGeometry(8.6, 0.8, 2, 90, Math.PI),
        m = new THREE.Mesh(
          new THREE.RingGeometry(7.6, 9.4, 90, 1, 0, Math.PI),
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            vertexShader:
              'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
            fragmentShader:
              'varying vec3 w;vec3 hsv(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}void main(){float r=(length(w.xy)-7.6)/1.8;float a=sin(r*3.1416)*.34*smoothstep(0.,3.,w.y);gl_FragColor=vec4(mix(vec3(1.),hsv(.80*(1.-r)),.75),a);}',
          }),
        );
      m.position.set(X0 - 3.6, 0.4, Zc);
      m.rotation.y = -HP;
      m.userData.noAO = true;
      m.renderOrder = 5;
      F.add(m);
    }
  }

  // ---------- cable car: two stations, three towers, cabins that go up and down all day
  {
    const A = [68, -14],
      B = [197, -14.5],
      tw = [0.33, 0.62, 0.84],
      at = (u) => [lerp(A[0], B[0], u), lerp(A[1], B[1], u)],
      ang = Math.atan2(B[0] - A[0], B[1] - A[1]),
      top = (u) => {
        const K = [0, ...tw, 1],
          hy = K.map((k, i) => alt(...at(k)) + (i === 0 || i === 4 ? 5.2 : 11.5));
        let i = 0;
        while (i < 3 && u > K[i + 1]) i++;
        const f = (u - K[i]) / (K[i + 1] - K[i]);
        return lerp(hy[i], hy[i + 1], f) - Math.sin(f * Math.PI) * 1.7;
      },
      nx = Math.cos(ang),
      nz = -Math.sin(ang),
      G2 = 1.9;
    const rope = (s) => {
      const p = [];
      for (let i = 0; i <= 120; i++) {
        const u = i / 120,
          [x, z] = at(u),
          X = x + nx * s * G2,
          Z = z + nz * s * G2;
        p.push([X, top(u) - alt(X, Z), Z]);
      }
      return tube(p, 0.045, 6, 360);
    };
    {
      const b = new Build();
      for (const s of [1, -1]) b.add(rope(s), '#3a4050', 0, 0, 1, 'matte');
      F.add(b.mesh());
    }
    for (const u of tw) {
      const [x, z] = at(u),
        h = 11.5,
        b = new Build();
      for (const s of [1, -1])
        for (const q of [1, -1])
          b.add(
            tube(
              [
                [s * 1.1, 0, q * 1.1],
                [s * 0.45, h * 0.72, q * 0.45],
                [s * 0.3, h, q * 0.3],
              ],
              0.1,
              10,
              14,
            ),
            '#e5533f',
          );
      for (let i = 0; i < 6; i++) {
        const y = 0.9 + i * 1.75,
          w = lerp(1.0, 0.36, y / h);
        for (const q of [1, -1])
          b.add(
            tube(
              [
                [-w, y, q * w],
                [w, y + 1.4, q * w],
              ],
              0.045,
              8,
              4,
            ),
            '#ffffff',
          ).add(
            tube(
              [
                [q * w, y, w],
                [q * w, y + 1.4, -w],
              ],
              0.045,
              8,
              4,
            ),
            '#ffffff',
          );
      }
      b.add(box(5.0, 0.3, 0.42, 0.08, 3), '#e5533f', [0, h, 0]);
      for (const s of [1, -1])
        for (const q of [-0.34, 0, 0.34]) b.add(cyl(0.17, 0.17, 0.12, 24, 0.03), '#ffc21f', [s * G2, h - 0.05, q], [0, 0, HP]);
      b.add(ball(0.14, 3), '#ff4f5a', [0, h + 0.32, 0], 0, 1, 'neon');
      on(solo(b.mesh()), x, z, ang);
      circ(x, z, 1.5);
    }
    [
      [A, 0],
      [B, 1],
    ].forEach(([p, k]) => {
      const b = new Build(),
        w = 6.4;
      b.add(box(w, 0.3, 6.6, 0.1, 3), ['#a9a49c', '#cfc9bf'], [0, 0.1, 0], 0, 1, 'matte')
        .add(box(w - 0.4, 2.6, 2.6, 0.1, 3), k ? ['#3f7fc4', '#5b9ade'] : ['#2f9a86', '#4fc4ac'], [0, 1.5, -1.7])
        .add(box(1.1, 1.9, 0.12, 0.04, 2), '#fff6e4', [-1.7, 1.15, -0.38])
        .add(box(2.2, 1.0, 0.12, 0.04, 2), ['#2c7f9e', '#b9ecf8'], [1.0, 1.75, -0.38], 0, 1, 'window');
      for (const s of [1, -1])
        b.add(box(0.22, 5.0, 0.22, 0.05, 2), '#fff6e4', [s * 2.9, 2.6, 2.6]).add(box(0.22, 5.0, 0.22, 0.05, 2), '#fff6e4', [
          s * 2.9,
          2.6,
          -2.8,
        ]);
      for (const s of [1, -1])
        b.add(
          box(w * 0.6, 0.2, 7.6, 0.06, 3),
          k ? ['#e9f2fb', '#ffffff'] : ['#e5533f', '#ff7a62'],
          [s * 1.75, 5.75, 0],
          [0, 0, -s * 0.3],
          1,
          'matte',
        );
      b.add(cyl(1.9, 1.9, 0.26, 48, 0.06), '#ffc21f', [0, 5.0, 0.4]).add(
        cyl(0.3, 0.3, 1.0, 24, 0.05),
        '#8a8f9a',
        [0, 5.2, 0.4],
        0,
        1,
        'metal',
      );
      for (let i = 0; i < 8; i++)
        b.add(
          box(0.12, 0.28, 1.8, 0.03, 1),
          '#e59a10',
          [Math.cos((i * TAU) / 8) * 0.95, 5.0, 0.4 + Math.sin((i * TAU) / 8) * 0.95],
          [0, (-i * TAU) / 8 + HP, 0],
        );
      on(solo(b.mesh()), p[0], p[1], k ? ang + Math.PI : ang);
      const c = Math.abs(Math.cos(ang)),
        n = Math.abs(Math.sin(ang));
      P.boxes.push({ x: p[0], z: p[1], hx: 3.2 * c + 3.3 * n, hz: 3.3 * c + 3.2 * n });
      free.push([p[0], p[1], 5, 5]);
    });
    const cabin = (c0, c1) => {
        const b = new Build();
        b.add(box(1.7, 0.62, 2.1, 0.2, 5), [c0, c1], [0, -2.35, 0], 0, 1, 'gloss')
          .add(box(1.7, 0.34, 2.1, 0.16, 5), [c0, c1], [0, -0.95, 0], 0, 1, 'gloss')
          .add(box(1.6, 1.2, 2.0, 0.16, 4), '#cdf3ff', [0, -1.62, 0], 0, 1, 'glass');
        for (const x of [0.76, -0.76]) for (const z of [0.94, -0.94]) b.add(cyl(0.05, 0.05, 1.2, 14), '#ffffff', [x, -1.6, z]);
        b.add(
          tube(
            [
              [0, -0.8, 0],
              [0, -0.45, 0.22],
              [0, 0, 0.1],
            ],
            0.06,
            12,
            14,
          ),
          '#8a8f9a',
          0,
          0,
          1,
          'metal',
        )
          .add(box(0.16, 0.18, 0.7, 0.05, 3), '#3a4050', [0, 0.02, 0])
          .add(box(1.4, 0.1, 0.34, 0.04), '#fff6e4', [0, -2.02, 0.75])
          .add(box(1.4, 0.1, 0.34, 0.04), '#fff6e4', [0, -2.02, -0.75]);
        return solo(b.mesh());
      },
      K = [
        ['#e5342b', '#ff6a54'],
        ['#ffb52e', '#ffd45a'],
        ['#2f86e0', '#6ab8ff'],
        ['#3fae4a', '#7bd86a'],
        ['#8a5cf0', '#b79bff'],
        ['#ff6fae', '#ffa9cf'],
      ].map(([a, b2], i) => {
        const m = cabin(a, b2);
        F.add(m);
        return { m, i };
      });
    P.cabins = K;
    P.cable = { at, top, nx, nz, G2 };
    P.update.push((t, cam, dt = 0) => {
      for (const q of K) {
        const c = (t * 0.011 + q.i / K.length) % 1,
          s = c < 0.5 ? 1 : -1,
          u = c < 0.5 ? c * 2 : 2 - c * 2,
          e = clamp(u, 0.012, 0.988),
          [x, z] = at(e),
          X = x + nx * s * G2,
          Z = z + nz * s * G2;
        q.m.position.set(X, top(e) - alt(X, Z), Z);
        q.m.rotation.set(Math.sin(t * 1.1 + q.i) * 0.05, ang, Math.sin(t * 0.8 + q.i * 2) * 0.04);
      }
    });
  }

  // ---------- camp by the hill: two tents, a fire, logs to sit on
  {
    const X = 20,
      Z = 12,
      b = new Build();
    const tent = (x, z, r, c) => {
      const M = mtx([x, 0, z], [0, r, 0]),
        w = 1.7,
        h = 2.1,
        d = 1.9;
      for (const s of [1, -1]) {
        const g = new THREE.PlaneGeometry(1, 1, 10, 10),
          Q = g.attributes.position;
        for (let i = 0; i < Q.count; i++) {
          const u = Q.getX(i) + 0.5,
            v = Q.getY(i) + 0.5,
            sag = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.16;
          Q.setXYZ(i, s * lerp(w, 0, v) - s * sag, v * h - sag * 0.4, (u - 0.5) * 2 * d);
        }
        g.computeVertexNormals();
        const k = g.clone();
        k.setIndex([...g.index.array].reverse());
        k.computeVertexNormals();
        b.tint(g, (a, y, q) => (Math.floor(((q + d) / (d * 2)) * 7) % 2 ? c : '#fff6e4'), M, 0, 1, 'matte').tint(
          k,
          (a, y, q) => (Math.floor(((q + d) / (d * 2)) * 7) % 2 ? c : '#f0e2c8'),
          M,
          0,
          1,
          'matte',
        );
      }
      b.add(
        ext(
          poly(
            [
              [-w * 0.96, 0],
              [w * 0.96, 0],
              [0, h * 0.97],
            ],
            0.02,
          ),
          0.04,
          0.01,
          1,
        ),
        '#8a5a34',
        M.clone().multiply(mtx([0, 0, -d + 0.1])),
        0,
        1,
        'matte',
      ).add(cyl(0.05, 0.05, d * 2 + 0.5, 12), '#a4683a', M.clone().multiply(mtx([0, h + 0.02, 0], [HP, 0, 0])), 0, 1, 'matte');
      const p = new THREE.Vector3(0, 0, 0).applyMatrix4(M);
      circ(X + p.x, Z + p.z, 1.9);
    };
    tent(-3.4, -2.2, 0.7, '#ff7a3a');
    tent(3.0, -2.8, -0.5, '#2f9fd0');
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      b.add(ROCK(0.24, i, 0), '#a9a49c', [Math.cos(a) * 0.85, 0.08, 1.2 + Math.sin(a) * 0.85], 0, [1, 0.8, 1], 'matte');
    }
    for (let i = 0; i < 4; i++) b.add(cap(0.09, 0.9, 10), '#8a5230', [0, 0.24, 1.2], [HP * 0.72, i * 0.785, 0], 1, 'matte');
    for (const [x, z, r] of [
      [-2.0, 2.2, 0.6],
      [2.0, 2.3, -0.6],
      [0, 3.6, HP],
    ])
      b.add(cyl(0.26, 0.26, 1.7, 22, 0.04), ['#8a5a34', '#a9713f'], [x, 0.24, z], [HP, r, 0, 'YXZ'], 1, 'matte');
    on(b.mesh(), X, Z);
    circ(X, Z + 1.2, 1.1);
    const fl = [0, 1, 2].map((i) => {
      const g = lathe(
          [
            [0, 0],
            [0.3 - i * 0.07, 0.1],
            [0.34 - i * 0.08, 0.34],
            [0.18 - i * 0.04, 0.8 - i * 0.16],
            [0.05, 1.15 - i * 0.22],
            [0, 1.25 - i * 0.25],
          ],
          24,
        ),
        m = new THREE.Mesh(
          g,
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(['#ff6a1a', '#ffb52e', '#fff3a0'][i]).multiplyScalar(1.25),
            transparent: true,
            opacity: [0.75, 0.85, 0.95][i],
            depthWrite: false,
            toneMapped: false,
          }),
        );
      m.position.set(X, 0.16, Z + 1.2);
      m.userData.noAO = true;
      m.renderOrder = 3 + i;
      F.add(m);
      return m;
    });
    P.update.push((t) =>
      fl.forEach((m, i) => {
        m.scale.set(1 + Math.sin(t * 9 + i) * 0.1, 1 + Math.sin(t * 13 + i * 2) * 0.16, 1 + Math.cos(t * 11 + i) * 0.1);
        m.rotation.y = t * (2 + i);
      }),
    );
  }

  // ---------- trees, boulders, flowers
  const place = (n, x0, x1, z0, z1, r, s0, s1, c, f) => {
    const L = [];
    for (let i = 0; i < n * 12 && L.length < n; i++) {
      const x = rr(x0, x1),
        z = rr(z0, z1);
      if (!ok(x, z, r) || slope(x, z) > 0.95 || (f && !f(x, z))) continue;
      const l = [x, z, rnd() * 6.28, rr(s0, s1)];
      L.push(l);
      if (c) circ(x, z, c);
    }
    return L;
  };
  const wood = (x, z) => fbm(x / 21 + 4, z / 21) > 0.43;
  F.add(
    plant('s', [
      ...place(95, 56, 214, -62, 34, 1.5, 0.95, 1.7, 0.5, (x, z) => alt(x, z) < 24 && wood(x, z)),
      ...place(26, 90, 214, -62, 0, 1.5, 0.8, 1.2, 0.5, (x, z) => alt(x, z) >= 20),
      ...place(46, -84, -52, -60, 36, 1.5, 1.0, 1.7, 0.5),
      ...place(16, -50, 48, -62, -40, 1.4, 1.0, 1.5, 0.5),
      ...place(10, -40, 42, -20, 20, 1.4, 0.8, 1.2, 0.5),
    ]),
  );
  F.add(
    plant('r', [...place(20, -50, 90, -60, 36, 1.8, 0.85, 1.2, 0.5, (x, z) => alt(x, z) < 6)], [1, 1, 0.5, 1, 1]),
    plant(
      'c',
      place(10, 50, 120, -40, 34, 1.2, 0.8, 1.2, 0.4, (x, z) => alt(x, z) < 14),
    ),
  );
  {
    const mk = (k) => {
      const b = new Build();
      [
        [0, 0.35, 0, 1.0],
        [0.85, 0.15, 0.35, 0.62],
        [-0.72, 0.1, 0.42, 0.5],
      ].forEach(([x, y, z, r], i) =>
        b.tint(
          ROCK(r, k * 3 + i, 0),
          (a, q, c) => {
            const n = fbm(a * 1.6 + 5, c * 1.6 + q);
            return new THREE.Color('#8a878e')
              .lerp(new THREE.Color('#c9c3bb'), sm(0.3, 0.7, n))
              .lerp(new THREE.Color('#8fc552'), sm(0.35, 0.8, q / r) * 0.55 * (k % 2));
          },
          [x, y, z],
          [k + i, k * 2, 0],
          [1.15, 0.85, 1],
          'matte',
        ),
      );
      return b;
    };
    [0, 1, 2].forEach((k) => F.add(mk(k).inst(place(20, -80, 212, -62, 35, 1.6, 0.7, 1.7, 1.1, (x, z) => slope(x, z) < 0.34))));
  }
  {
    const ed = new Build();
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        x = Math.cos(a) * 0.22,
        z = Math.sin(a) * 0.22;
      ed.add(cyl(0.012, 0.01, 0.24 + i * 0.03, 6), '#5b9a3c', [x, 0.12, z]).flower(
        [x, 0.27 + i * 0.03, z],
        [rr(-0.2, 0.2), 1, rr(-0.2, 0.2)],
        0.11,
        ['#ffffff', '#ff7ac0', '#8a6cf0', '#ffd23d', '#58a8f5'][i],
        '#ffd23d',
        6,
      );
    }
    const al = new Build();
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      al.blade(
        [Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1],
        [Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5],
        rr(0.25, 0.55),
        0.04,
        pick(['#8fce45', '#6db63a', '#b6e060']),
      );
    }
    const low = (x, z) => alt(x, z) < 19 && z < 34;
    F.add(
      ed.inst(place(260, -82, 180, -60, 34, 0.2, 0.8, 1.4, 0, low), false),
      al.inst(place(620, -84, 205, -62, 34, 0.2, 0.8, 1.5, 0, low), false),
    );
  }
  // wooden rails on the outer side of the climb, signs with arrows at the bends
  {
    const b = new Build();
    for (const x of [-1.45]) b.add(cyl(0.11, 0.12, 1.15, 12, 0.03), '#9a6238', [x, 0.55, 0], 0, 1, 'matte');
    for (const y of [0.45, 0.88]) b.add(cap(0.075, 2.9, 12), y > 0.5 ? '#c98a52' : '#b87642', [0, y, 0], [0, 0, HP], 1, 'matte');
    const L = [];
    for (const [q, sg] of [
      [up, 0],
      [down, 0],
    ])
      for (let i = 14; i < q.length - 10; i += 3) {
        const p = q[i];
        for (const s of [1, -1]) {
          const x = p.x - p.tz * s * 7.3,
            z = p.z + p.tx * s * 7.3;
          const fx = p.x - p.tz * s * 15,
            fz = p.z + p.tx * s * 15;
          if (alt(fx, fz) > alt(p.x, p.z) - 2.2) continue;
          if (
            roads.some((o) => o !== q && o.some((e) => Math.hypot(e.x - x, e.z - z) < 7.2)) ||
            free.some((f) => Math.abs(x - f[0]) < f[2] && Math.abs(z - f[1]) < f[3])
          )
            continue;
          L.push([x, z, Math.atan2(-p.tz, p.tx), 1]);
        }
      }
    for (const l of L) {
      l.wood = ['#c98a52', '#b87642', '#9a6238'];
      breakable(P.breaks, 'fence', l, null);
    }
    F.add(b.inst(L));
    P.rail = L.map((q) => [q[0], q[1]]);
    const sg = new Build()
      .add(cyl(0.09, 0.1, 1.9, 14, 0.02), '#9a6238', [0, 0.95, 0], 0, 1, 'matte')
      .add(box(1.7, 0.62, 0.1, 0.06, 3), '#ffc21f', [0, 1.55, 0.08]);
    for (const x of [-0.45, 0, 0.45])
      sg.add(
        ext(
          poly(
            [
              [-0.14, -0.2],
              [0.02, -0.2],
              [0.18, 0],
              [0.02, 0.2],
              [-0.14, 0.2],
              [0.02, 0],
            ],
            0.01,
          ),
          0.03,
          0.006,
          1,
        ),
        '#2b2f3a',
        [x, 1.55, 0.145],
      );
    const S2 = [];
    for (const [q, i, s, f] of [[up, 0, 1, 1]]) {
    }
    for (const [x, z, h] of [
      [181, 6, -HP - 0.2],
      [82, -20, HP],
      [58, 9.5, Math.PI * 0.9],
      [196.5, -47, -HP],
    ])
      if (dist(x, z) > 6.4) {
        S2.push([x, z, h]);
        breakable(P.breaks, 'post', S2.at(-1), circ(x, z, 0.22));
      }
    F.add(sg.inst(S2));
  }
  // flags on the pass
  {
    const L = [];
    for (let i = 0; i < 5; i++) {
      const p = up[up.length - 26 + i * 5],
        x = p.x - p.tz * -7.6,
        z = p.z + p.tx * -7.6;
      if (dist(x, z) < 6.8) continue;
      L.push([x, z]);
    }
    const pole = new Build().add(cyl(0.05, 0.045, 4.4, 12), '#ffffff', [0, 2.2, 0]).add(ball(0.1, 3), '#ffc21f', [0, 4.45, 0]);
    if (L.length) F.add(pole.inst(L.map((l) => [...l, 0])));
    L.forEach(([x, z], i) => {
      const g = new THREE.PlaneGeometry(1.5, 0.9, 16, 6).translate(0.75, 0, 0),
        m = new THREE.Mesh(
          g,
          new THREE.MeshStandardMaterial({
            color: ['#e5342b', '#ffc21f', '#2f86e0', '#3fae4a', '#ff6fae'][i],
            side: THREE.DoubleSide,
            roughness: 0.7,
          }),
        );
      m.position.set(x, 3.9, z);
      m.castShadow = true;
      F.add(m);
      const B = Float32Array.from(g.attributes.position.array);
      P.update.push((t) => {
        const Q = g.attributes.position;
        for (let k = 0; k < Q.count; k++) {
          const X = B[k * 3];
          Q.setXYZ(k, X, B[k * 3 + 1] + Math.sin(X * 2.6 - t * 5 + i) * 0.05 * X, Math.sin(X * 3.2 - t * 6 + i) * 0.17 * X);
        }
        Q.needsUpdate = true;
        m.rotation.y = 0.5 + Math.sin(t * 0.4 + i) * 0.2;
      });
    });
  }

  // ---------- goats on the rocks, cows on the hill
  {
    const b = new Build(),
      G = [
        [100.4, 7.6, 1.3],
        [103.4, 4.6, 1.0],
        [106.6, 8.4, 1.3],
        [108.4, 5.6, 0.95],
        [102.6, 10.2, 0.8],
      ];
    G.forEach(([x, z, s], i) => {
      b.add(ROCK(s, i * 5, 0), pick(['#9b979a', '#b9b3ab', '#a9a49c']), [x, s * 0.18, z], [0, i, 0], [1.35, 0.62, 1.2], 'matte');
    });
    F.add(b.mesh());
    makePen(
      F,
      [97.4, 110.6, 2.4, 13.6],
      [
        [makeGoat(0), 99, 5],
        [makeGoat(1), 104, 7],
        [makeGoat(2), 107, 7],
        [makeGoat(0, true), 102, 9],
        [makeGoat(1, true), 105.6, 4.6],
      ],
    );
    free.push([104, 8, 7.4, 7]);
    makePen(
      F,
      [153.5, 164.5, -21, -13],
      [
        [makeGoat(2), 154, -17],
        [makeGoat(0), 160, -16],
        [makeGoat(2, true), 164, -18],
      ],
    );
    makePen(
      F,
      [-40, -14, -9, 9],
      [
        [makeCow(0), -34, -3],
        [makeCow(1), -24, 4],
        [makeCow(2), -18, -4],
        [makeCow(0, true), -29, 5],
        [makeSheep(0), -36, 4],
      ],
    );
  }
  // lake shore: reeds, stones, a jetty with a rowing boat
  {
    const re = new Build();
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        x = Math.cos(a) * 0.2,
        z = Math.sin(a) * 0.2;
      re.blade([x, 0, z], [Math.cos(a) * 0.15, 1, Math.sin(a) * 0.15], rr(0.8, 1.3), 0.03, pick(['#6fa53a', '#8fbf4a']));
      if (i < 3) re.add(cap(0.045, 0.22, 10), '#7a4a28', [x, 1.05 + i * 0.1, z], 0, 1, 'matte');
    }
    const L = [];
    for (let x = -90; x < 205; x += rr(1.6, 4.2))
      if (!(x > -38 && x < -20) && !(x > 5 && x < 13) && Math.abs(x - 187) > 3)
        L.push([x, 38.6 + rr(-0.3, 0.6), rnd() * 6, rr(0.8, 1.3), -0.5]);
    F.add(re.inst(L));
    const st = new Build().add(ROCK(0.7, 2, 0), ['#8f8d92', '#c4beb6'], [0, 0, 0], 0, [1.3, 0.7, 1], 'matte'),
      SL = [];
    for (let x = -100; x < 214; x += rr(2, 6))
      if (!(x > -38 && x < -20) && Math.abs(x - 187) > 2) SL.push([x, 39.4 + rr(-0.3, 0.9), rnd() * 6, rr(0.6, 1.6), -0.9]);
    F.add(st.inst(SL));
    const b = new Build();
    for (let i = 0; i < 9; i++)
      b.add(box(2.2, 0.1, 0.62, 0.03, 2), i % 2 ? '#c98f52' : '#b87e44', [0, 0.22, i * 0.68], 0, 1, 'matte');
    for (const x of [-0.95, 0.95])
      for (const z of [0, 2.7, 5.4]) b.add(cyl(0.1, 0.1, 2.4, 14, 0.03), '#8a5a34', [x, -0.55, z], 0, 1, 'matte');
    on(b.mesh(), 9, 37.4);
    const bt = new Build()
      .add(
        loft(
          [
            [0, 0.1, -1.6, 0.12, 0.1],
            [0, 0.05, -1.2, 0.52, 0.28],
            [0, 0, 0, 0.72, 0.36],
            [0, 0.05, 1.2, 0.56, 0.3],
            [0, 0.14, 1.7, 0.1, 0.12],
          ],
          26,
          6,
        ),
        ['#d9483b', '#ff7a62'],
        0,
        0,
        [1, 0.8, 1],
      )
      .add(box(1.1, 0.06, 0.34, 0.02), '#e8b06c', [0, 0.28, -0.5])
      .add(box(1.1, 0.06, 0.34, 0.02), '#e8b06c', [0, 0.28, 0.5])
      .add(
        loft(
          [
            [0, 0.24, -1.3, 0.06, 0.02],
            [0, 0.26, 0, 0.56, 0.03],
            [0, 0.28, 1.3, 0.06, 0.02],
          ],
          20,
          5,
        ),
        '#8a5a34',
        0,
        0,
        1,
        'matte',
      );
    const m = bt.mesh();
    m.position.set(11.6, -0.95, 42);
    m.rotation.y = 0.3;
    F.add(m);
    P.update.push((t) => {
      m.position.y = -0.98 + Math.sin(t * 1.1) * 0.06;
      m.rotation.z = Math.sin(t * 0.9) * 0.05;
    });
  }

  // ---------- work, ramps, things to run into
  P.ramps = [
    [128, -53, -HP - 0.02, 1.75],
    [30, 32.1, -HP, 1.15],
    [-50.1, -16, 0, 1.15],
    [138, -30.4, HP, 1.15],
  ].map(([x, z, h, H2]) => ({ x, z, h, L: 6.5, P: 2.4, D: 4.6, H: H2, w: 3.6 }));
  for (const r of P.ramps) {
    const q = W.rampMesh.clone();
    q.position.set(r.x, 0.045, r.z);
    q.rotation.y = r.h;
    q.scale.y = r.H / 1.15;
    F.add(q);
  }
  P.bins = [
    [loop, 14, -1],
    [loop, 40, 1],
    [loop, 118, 1],
    [loop, 158, -1],
    [loop, 186, 1],
    [loop, 250, 1],
    [mid, 18, 1],
    [mid, 42, -1],
    [loop, 172, 1],
    [up, 34, 1],
    [up, 66, -1],
    [up, 104, 1],
    [up, 128, -1],
    [up, 178, 1],
    [up, 212, -1],
    [up, 246, 1],
    [up, 290, -1],
    [down, 24, 1],
    [down, 66, -1],
    [down, 100, 1],
    [down, 128, -1],
  ].map((a) => W.at(...a, 5.9));
  P.litter = [
    [loop, 26, 1],
    [loop, 92, 1],
    [loop, 110, -1],
    [loop, 148, 1],
    [loop, 196, 1],
    [loop, 262, -1],
    [mid, 30, -1],
    [mid, 12, 1],
    [up, 50, -1],
    [up, 86, 1],
    [up, 118, 1],
    [up, 196, 1],
    [up, 230, -1],
    [up, 268, 1],
    [up, 304, -1],
    [down, 14, -1],
    [down, 50, 1],
    [down, 86, -1],
    [down, 116, 1],
  ].map((a) => W.at(...a, 3.6));
  P.smash = [
    ['hay', -42.4, 24.4],
    ['bales', 6.6, -23, 1.57],
    ['crates', 40, 35.2],
    ['pumpkins', -9, 24.6],
    ['balloons', -52, -20],
    ['stall', -13, -36.0, 0],
    ['leaves', 41, -24.2],
    ['crates', 176, 1.6, 1],
    ['snowman', 181.6, -38, -1.2],
    ['snowman', 194.6, -44, -1.6],
    ['snowman', 178, -45.8, 2.4],
    ['gifts', 160, -34.8],
    ['leaves', 104, 25.6],
    ['bales', 88, 21.8, 0.5],
    ['crates', 72, -48.2, 0.6],
  ].filter(([, x, z]) => dist(x, z) > 4.8);
  const L0 = [];
  leafLod(F, L0, P.update);
  setRelief(null);
  return P;
}
let PT = null;
const puffT = () =>
  (PT ||= (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d'),
      g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,.9)');
    g.addColorStop(0.5, 'rgba(245,252,255,.35)');
    g.addColorStop(1, 'rgba(240,250,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })());
