// Seven more machines: a tower crane, a hen, a hippo, a cat and three real rubbish trucks (front, side and rear loader).
// Every one of them has a gripping tip: reach(k) goes to the bin, pose(u, k, q) lifts it by u, tips it by k and shakes it by q.
import { THREE, MAT, Build, poly, ext, side, box, cyl, lathe, ball, cap, tube, torus, mtx, clamp, lerp, rnd, rr } from './kit.js';
import { Hull, limb, paint, mixc, twoTone } from './hull.js';
import {
  B,
  Flex,
  qz,
  motion,
  rig,
  wells,
  mud,
  wheel,
  fender,
  lamp,
  tail,
  sides,
  rim,
  both,
  hot,
  joint,
  beam,
  hollow,
  uncap,
  rope,
  tones,
} from './rigs.js';
import { halo } from './fx.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  HP = Math.PI / 2,
  U = 1 / 0.82,
  sm = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
const DK = '#343946',
  BK = '#1b1e25',
  GL = '#16324a',
  MT = '#d8dde5';

// ---- a friendly modern cab over the front axle, its right door really opens
function cab(P, tn, A, o = {}) {
  const b = new B(tn),
    fr = o.frame || DK,
    h = new Hull([
      [0.98, 1.56, 0.8, 0.74, 5],
      [1.06, 1.56, 0.93, 0.86, 6],
      [1.3, 1.56, 0.97, 0.9, 6.5],
      [2.02, 1.55, 0.97, 0.895, 6.5],
      [2.32, 1.54, 0.965, 0.885, 6.5],
      [2.47, 1.53, 0.93, 0.85, 6],
      [2.545, 1.52, 0.84, 0.77, 5.5],
      [2.57, 1.52, 0.66, 0.6, 5],
      [2.575, 1.52, 0.06, 0.05, 3],
    ]);
  h.mid = 0.8;
  b.put(h.geo(0, 8, A, 9, 88), 'car');
  {
    const W1 = poly(
        [
          [-0.8, 1.6],
          [0.8, 1.6],
          [0.74, 2.24],
          [-0.74, 2.24],
        ],
        0.13,
      ),
      W2 = poly(
        [
          [-0.745, 1.655],
          [0.745, 1.655],
          [0.69, 2.185],
          [-0.69, 2.185],
        ],
        0.09,
      ),
      bend = (g, k) => {
        const a = g.attributes.position;
        for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) - Math.pow(Math.abs(a.getX(i)) / 0.86, 5) * k);
        g.computeVertexNormals();
        return g;
      };
    b.put(paint(ext(W1, 0.05, 0.022, 5, 22), fr), 'car', [[0, 0, 2.562], 0, 1]).put(
      paint(ext(W2, 0.03, 0.01, 3, 22), GL),
      'dark',
      [[0, 0, 2.588], 0, 1],
    );
    for (const s of [1, -1])
      b.put(
        limb(
          [
            [s * 0.1, 1.63, 2.625],
            [s * 0.34, 1.73, 2.628],
            [s * 0.62, 1.8, 2.622],
          ],
          [0.012, 0.009],
          fr,
          8,
          14,
        ),
        'car',
      );
  }
  b.add(
    ext(
      poly(
        [
          [-0.54, 1.0],
          [0.54, 1.0],
          [0.6, 1.36],
          [-0.6, 1.36],
        ],
        0.09,
      ),
      0.06,
      0.022,
      5,
      16,
    ),
    fr,
    [0, 0, 2.565],
    0,
    1,
    'car',
  );
  for (let i = 0; i < 3; i++)
    b.add(box(0.92 + i * 0.035, 0.042, 0.045, 0.018, 4), o.trim || MT, [0, 1.085 + i * 0.095, 2.605], 0, 1, 'car');
  for (const s of [1, -1]) {
    b.add(cyl(0.165, 0.165, 0.07, 40, 0.025), fr, [s * 0.745, 1.17, 2.525], [HP, 0, 0], 1, 'car');
    lamp(b, [s * 0.745, 1.17, 2.565], 0.115, MT, [HP, 0, 0]);
    b.add(ball(0.05, 3), '#ff9a2e', [s * 0.8, 0.97, 2.535], 0, [1.3, 0.8, 0.7], 'car');
  }
  // mirrors like two ears
  for (const s of [1, -1])
    b.put(
      limb(
        [
          [s * 0.9, 2.12, 2.2],
          [s * 1.06, 2.16, 2.3],
          [s * 1.13, 2.06, 2.34],
        ],
        [0.026, 0.024, 0.024],
        fr,
        14,
        24,
      ),
      'car',
    )
      .add(box(0.16, 0.36, 0.11, 0.05, 4), fr, [s * 1.14, 1.88, 2.34], 0, 1, 'car')
      .add(box(0.12, 0.3, 0.02, 0.008, 2), '#bfe3f0', [s * 1.14, 1.88, 2.282], 0, 1, 'dark');
  // sun visor and roof lamps
  b.put(
    limb(
      [
        [-0.8, 2.3, 2.46],
        [-0.6, 2.34, 2.585],
        [0, 2.355, 2.62],
        [0.6, 2.34, 2.585],
        [0.8, 2.3, 2.46],
      ],
      [0.05, 0.062, 0.05],
      o.trim || MT,
      20,
      44,
    ),
    'car',
  );
  // bumper, step
  const bp = new Hull([
    [2.34, 0.7, 0.92, 0.15, 5],
    [2.44, 0.7, 0.99, 0.185, 5],
    [2.61, 0.7, 0.95, 0.175, 5],
    [2.655, 0.7, 0.86, 0.13, 4.5],
    [2.665, 0.7, 0.6, 0.08, 4],
    [2.668, 0.7, 0.05, 0.02, 3],
  ]);
  b.put(bp.geo(0, 5, o.bump || fr, 8, 56), 'car');
  for (let i = 0; i < 6; i++)
    b.add(
      ext(
        poly(
          [
            [-0.07, -0.055],
            [0.02, -0.055],
            [0.07, 0.055],
            [-0.02, 0.055],
          ],
          0.01,
        ),
        0.03,
        0.008,
        2,
      ),
      '#ffffff',
      [-0.5 + i * 0.2, 0.7, 2.655],
      0,
      1,
      'car',
    );
  sides(
    b,
    h,
    [
      [1.3, 0.8],
      [1.98, 0.8],
      [1.98, 0.9],
      [1.3, 0.9],
    ],
    fr,
    { n: 5, off: 0.05 },
  );
  const D = [
      [1.27, 0.95],
      [2.08, 0.95],
      [2.08, 2.24],
      [1.27, 2.24],
    ],
    W = [
      [1.36, 1.6],
      [1.99, 1.6],
      [1.97, 2.15],
      [1.36, 2.15],
    ],
    put = (q, f, mat = 'car', col, w, opt) => q.put(h.patch('side', w, col, { flip: f, ...opt }), mat);
  const door = (q, f) => {
    put(q, f, 'car', A, D, { n: 9, off: 0.02 });
    put(q, f, 'car', fr, W, { n: 7, off: 0.034, hole: 0.88 });
    put(
      q,
      f,
      'dark',
      GL,
      [
        [1.385, 1.625],
        [1.965, 1.625],
        [1.945, 2.125],
        [1.385, 2.125],
      ],
      { n: 7, off: 0.028 },
    );
    put(
      q,
      f,
      'car',
      MT,
      [
        [1.34, 1.46],
        [1.52, 1.46],
        [1.52, 1.5],
        [1.34, 1.5],
      ],
      { n: 3, off: 0.045, sk: 0.01 },
    );
    if (o.stripeC)
      put(
        q,
        f,
        'car',
        o.stripeC,
        [
          [1.29, 1.18],
          [2.06, 1.18],
          [2.06, 1.3],
          [1.29, 1.3],
        ],
        { n: 9, off: 0.03, sk: 0.015 },
      );
  };
  door(b, -1);
  put(b, 1, 'matte', '#20242e', D, { n: 9, off: 0.01 });
  const dg = P.grp(0.985, 0, 2.08),
    dq = new B(tn);
  door(dq, 1);
  P.make(dq, dg, -0.985, 0, -2.08);
  P.doorK = (k) => (dg.rotation.y = -1.15 * k);
  P.stT.push(dg);
  P.exit = [2.1, 0, 2.05];
  P.seat = [0.3, 1.02, 2.0];
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat = [...(P.stat || []), P.inner.children.at(-1)];
  return h;
}
const frame = (b, z0, z1, col = DK) => {
  const ch = new Hull([
    [z0 - 0.12, 0.74, 0.46, 0.1, 5],
    [z0, 0.74, 0.58, 0.16, 6],
    [z1, 0.74, 0.58, 0.16, 6],
    [z1 + 0.12, 0.74, 0.46, 0.1, 5],
  ]);
  b.put(ch.geo(0, 3, col, 6, 40), 'car');
};
// a closed box with a tailgate that opens; returns the hull. z grows forward, cut at zd
function boxBody(P, tn, h, zd, col, gateCol, ringCol, c0, c1, b, o = {}) {
  const td = h.tz(zd),
    dr = new B(tn);
  b.put(h.geo(td, h.n, col, 11, 96), 'car');
  dr.put(h.geo(0, td, gateCol, 14, 96), 'car');
  b.put(h.ring(zd, 0.03, ringCol, 1), 'car');
  uncap(b, zd);
  const q = new B(tn);
  hollow(P, q, h, zd + 0.01, o.z1 ?? -1.0, c0, c1, o.yf);
  P.make(q);
  const y = h.at(td)[1] + h.at(td)[3] * (o.low ? -1 : 1),
    dg = P.grp(0, y, zd);
  P.gateK = (k) => (dg.rotation.x = (o.low ? -1.6 : 1.45) * k);
  return {
    dr,
    dg,
    y,
    done() {
      P.stT.push(P.make(dr, dg, 0, -y, -zd));
    },
  };
}
// round lamp rows that run when the beacon is on
export const chase = (P, L, r, sp = 9, n = 6) => {
  const Q = P.bulbs(
    L.map((q) => q.slice(0, 4)),
    r,
  );
  P.flash = (t, on, dt) =>
    Q.forEach((q, i) => {
      const w = (((t * sp - (q.i ??= L[i][4] ?? i)) % n) + n) % n;
      P.lit(q, on ? Math.max(0.08, 1.1 - w * 0.42) : 0, dt);
    });
  return Q;
};
export const ends = (P, W, front, zs, x = 0.92) => {
  P.axle(W, x, front, 1);
  for (const z of zs) P.axle(W, x, z);
  P.tick(0.01, 0, {});
  wells(P, P.stat);
  mud(P);
  return P;
};
// a tip that is moved by hand of the program: tt is where it goes, tp where it is
export function mover(P, rest, fast = 9) {
  P.grip = 1;
  const tip = (P.tip = P.grp(...rest));
  tip.userData.skip = 1;
  P.rest = V3(...rest);
  P.tt = P.rest.clone();
  P.tp = P.rest.clone();
  P.tr = 0;
  P.tq = 0;
  P.fast = fast;
  P.go = (dt) => {
    P.tp.lerp(P.tt, 1 - Math.exp(-dt * P.fast));
    tip.position.copy(P.tp);
  };
  P.snap = () => {
    P.tp.copy(P.tt);
    tip.position.copy(P.tp);
  };
  return tip;
}

// three arrows chasing each other round a circle: the recycling sign, flat in the XY plane, facing +Z
export const cycle = (R, w, d = 0.03) =>
  [0, 1, 2].map((i) => {
    const s = new THREE.Shape(),
      a0 = HP - 0.1 - i * 2.0944,
      L = 1.3,
      h = 0.42,
      a1 = a0 - L,
      N = 14;
    for (let k = 0; k <= N; k++) {
      const a = a0 - (L * k) / N;
      k ? s.lineTo(Math.cos(a) * (R + w), Math.sin(a) * (R + w)) : s.moveTo(Math.cos(a) * (R + w), Math.sin(a) * (R + w));
    }
    s.lineTo(Math.cos(a1) * (R + w * 2.1), Math.sin(a1) * (R + w * 2.1));
    s.lineTo(Math.cos(a1 - h) * R, Math.sin(a1 - h) * R);
    s.lineTo(Math.cos(a1) * (R - w * 2.1), Math.sin(a1) * (R - w * 2.1));
    for (let k = N; k >= 0; k--) {
      const a = a0 - (L * k) / N;
      s.lineTo(Math.cos(a) * (R - w), Math.sin(a) * (R - w));
    }
    s.closePath();
    return ext(s, d, 0.01, 3, 8);
  });
// a rounded end for a hull: from (zc) to (ze) the section shrinks like a ball
export const nose = (zc, ze, y0, y1, w, h, e, n = 11, q = 2.25) =>
  Array.from({ length: n }, (_, i) => {
    const u = Math.sin(((i + 1) / n) * HP * 0.985),
      s = Math.pow(1 - Math.pow(u, q), 1 / q);
    return [lerp(zc, ze, u), lerp(y0, y1, u), Math.max(0.012, w * s), Math.max(0.008, h * s), lerp(e, 2.1, u)];
  });

// ============ Tower crane
export function crane(rims) {
  const YE = '#ffc21f',
    OR = '#ff7a2a',
    tn = { [YE]: 'm1', [OR]: 'm2' },
    P = rig(YE, OR, tn, rims);
  cab(P, tn, YE, { trim: '#ffffff', stripeC: DK });
  const b = new B(tn);
  frame(b, -2.45, 1.9);
  // skip for the rubbish: an open box with ribs, the back wall opens
  const z0 = -2.55,
    z1 = -0.78,
    y0 = 0.98,
    y1 = 1.98,
    W0 = 0.97;
  b.add(box(2 * W0, 0.1, z1 - z0, 0.04, 3), DK, [0, y0, (z0 + z1) / 2], 0, 1, 'car');
  for (const s of [1, -1]) {
    b.add(box(0.09, y1 - y0, z1 - z0, 0.035, 4), OR, [s * W0, (y0 + y1) / 2, (z0 + z1) / 2], 0, 1, 'car').add(
      box(0.15, 0.1, z1 - z0 + 0.06, 0.045, 4),
      YE,
      [s * W0, y1 + 0.02, (z0 + z1) / 2],
      0,
      1,
      'car',
    );
    for (let i = 0; i < 4; i++)
      b.add(box(0.07, y1 - y0 - 0.08, 0.1, 0.03, 3), YE, [s * (W0 + 0.055), (y0 + y1) / 2, z0 + 0.16 + i * 0.49], 0, 1, 'car');
  }
  b.add(box(2 * W0, y1 - y0, 0.09, 0.035, 4), OR, [0, (y0 + y1) / 2, z1], 0, 1, 'car').add(
    box(2 * W0 + 0.15, 0.1, 0.15, 0.045, 4),
    YE,
    [0, y1 + 0.02, z1],
    0,
    1,
    'car',
  );
  const gt = P.grp(0, y1 - 0.02, z0),
    g2 = new B(tn);
  g2.add(box(2 * W0 - 0.06, y1 - y0 - 0.04, 0.08, 0.035, 4), OR, [0, -(y1 - y0) / 2, 0], 0, 1, 'car');
  for (const x of [-0.5, 0, 0.5]) g2.add(box(0.1, y1 - y0 - 0.12, 0.07, 0.03, 3), YE, [x, -(y1 - y0) / 2, -0.055], 0, 1, 'car');
  g2.add(box(2 * W0 + 0.12, 0.1, 0.14, 0.045, 4), YE, [0, 0.03, 0], 0, 1, 'car');
  P.stT.push(P.make(g2, gt));
  P.gateK = (k) => (gt.rotation.x = 1.5 * k);
  const pile = P.grp(0, 0, z0 + 0.05);
  pile.userData.skip = 1;
  const J = P.junk(24, 0.95).map((o, i) => {
    const l = Math.floor(i / 9),
      g = P.grp((((i * 4) % 9) / 8 - 0.5) * 1.35, y0 + 0.1 + l * 0.3, 0.28 + (((i * 7) % 9) / 9) * 1.25, pile);
    g.add(o);
    g.visible = false;
    return g;
  });
  P.fillK = (f) => J.forEach((g, i) => (g.visible = f * 24 > i + 0.1));
  P.shelf(
    [1.38, 0.86, 0.34].flatMap((z, i) => [-0.6, 0, 0.6].map((x, j) => [x, y0 + 0.29, z, ((i + j) % 3) * 0.06 - 0.05])),
    0.8,
    pile,
    (n) => J.forEach((g) => (g.position.y = (g.userData.y ??= g.position.y) + (n ? 0.46 : 0))),
  );
  // turntable, lattice tower: four posts, cross braces, ladder
  const MZ = -0.24,
    H = 4.3;
  b.add(cyl(0.5, 0.56, 0.16, 56, 0.04), DK, [0, 0.98, MZ], 0, 1, 'car').add(
    cyl(0.42, 0.42, 0.1, 48, 0.03),
    MT,
    [0, 1.09, MZ],
    0,
    1,
    'metal',
  );
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat.push(P.inner.children.at(-1));
  const sl = P.grp(0, 0, MZ),
    t = new B(tn),
    hw = 0.24;
  for (const x of [hw, -hw])
    for (const z of [hw, -hw])
      t.put(
        limb(
          [
            [x, 1.1, z],
            [x, 2.6, z],
            [x, H, z],
          ],
          [0.046, 0.042, 0.042],
          YE,
          16,
          30,
        ),
        'car',
      );
  const st = 6,
    dy = (H - 1.25) / st;
  for (let i = 0; i <= st; i++) {
    const y = 1.22 + i * dy;
    for (const s of [1, -1]) {
      t.add(cyl(0.024, 0.024, 2 * hw, 12), YE, [0, y, s * hw], [0, 0, HP], 1, 'car').add(
        cyl(0.024, 0.024, 2 * hw, 12),
        YE,
        [s * hw, y, 0],
        [HP, 0, 0],
        1,
        'car',
      );
      if (i < st) {
        const L = Math.hypot(2 * hw, dy),
          a = Math.atan2(2 * hw, dy) * (i % 2 ? 1 : -1);
        t.add(cyl(0.02, 0.02, L, 12), YE, [0, y + dy / 2, s * hw], [0, 0, a], 1, 'car').add(
          cyl(0.02, 0.02, L, 12),
          YE,
          [s * hw, y + dy / 2, 0],
          [a, 0, 0],
          1,
          'car',
        );
      }
    }
  }
  t.add(cyl(0.34, 0.3, 0.14, 44, 0.03), DK, [0, H + 0.06, 0], 0, 1, 'car').add(
    cyl(0.3, 0.34, 0.1, 44, 0.025),
    OR,
    [0, H + 0.17, 0],
    0,
    1,
    'car',
  );
  P.make(t, sl);
  // the head turns: jib with a trolley, short arm with a weight, a peak with two stays, a small cabin
  const hd = P.grp(0, H + 0.22, 0, sl),
    j = new B(tn),
    JL = 3.15,
    BL = 1.25;
  for (const [x, y] of [
    [-0.15, 0.06],
    [0.15, 0.06],
    [0, 0.34],
  ])
    j.put(
      limb(
        [
          [x, y, -BL],
          [x, y, 0],
          [x, y * (y > 0.2 ? 0.92 : 1), JL - 0.1],
          [x * 0.4, y * 0.7 + 0.03, JL],
        ],
        [0.034, 0.034, 0.028, 0.024],
        YE,
        14,
        40,
      ),
      'car',
    );
  for (let i = 0; i < 13; i++) {
    const z = -BL + 0.12 + i * 0.33;
    for (const s of [1, -1])
      j.add(cyl(0.015, 0.015, 0.36, 10), YE, [s * 0.075, 0.2, z + 0.08], [i % 2 ? 0.55 : -0.55, 0, s * 0.48], 1, 'car');
    j.add(cyl(0.016, 0.016, 0.3, 10), YE, [0, 0.06, z], [0, 0, HP], 1, 'car');
  }
  j.put(
    limb(
      [
        [0, 0.28, 0],
        [0, 0.62, 0],
        [0, 0.86, 0],
      ],
      [0.055, 0.045, 0.035],
      YE,
      16,
      20,
    ),
    'car',
  )
    .add(ball(0.055, 3), OR, [0, 0.9, 0], 0, 1, 'car')
    .put(
      limb(
        [
          [0, 0.86, 0],
          [0, 0.6, 1.2],
          [0, 0.36, 2.3],
        ],
        [0.013, 0.013],
        DK,
        10,
        14,
      ),
      'car',
    )
    .put(
      limb(
        [
          [0, 0.86, 0],
          [0, 0.36, -1.0],
        ],
        [0.013, 0.013],
        DK,
        10,
        10,
      ),
      'car',
    );
  j.add(box(0.46, 0.4, 0.42, 0.07, 4), OR, [0, -0.05, -BL + 0.1], 0, 1, 'car')
    .add(box(0.48, 0.06, 0.3, 0.02, 3), '#ffffff', [0, 0.02, -BL + 0.1], 0, 1, 'car')
    .add(box(0.42, 0.46, 0.46, 0.11, 5), '#ffffff', [0.3, -0.16, 0.3], 0, 1, 'car')
    .add(box(0.36, 0.26, 0.02, 0.008, 2), GL, [0.3, -0.1, 0.535], 0, 1, 'dark')
    .add(box(0.02, 0.26, 0.3, 0.008, 2), GL, [0.515, -0.1, 0.32], 0, 1, 'dark');
  P.make(j, hd);
  const tr = P.grp(0, 0, 1.6, hd),
    tb = new B(tn);
  tb.add(box(0.44, 0.09, 0.34, 0.035, 3), DK, [0, -0.02, 0], 0, 1, 'car');
  for (const s of [1, -1])
    for (const z of [0.1, -0.1]) tb.add(cyl(0.05, 0.05, 0.04, 24, 0.01), OR, [s * 0.19, 0.045, z], [0, 0, HP], 1, 'car');
  P.make(tb, tr);
  const rp = new Build().add(cyl(0.014, 0.014, 1, 12).translate(0, 0.5, 0), '#3a4050').mesh(false);
  P.inner.add(rp);
  rp.userData.skip = 1;
  const tip = mover(P, [0, 3.2, 1.36], 7),
    hk = P.grp(0, 0, 0, tip);
  {
    const q = new B(tn);
    q.add(box(0.24, 0.2, 0.15, 0.05, 4), OR, [0, 0.3, 0], 0, 1, 'car')
      .add(cyl(0.075, 0.075, 0.19, 28, 0.015), YE, [0, 0.3, 0], [HP, 0, 0], 1, 'car')
      .put(
        limb(
          [
            [0, 0.2, 0],
            [0, 0.06, 0],
            [0.075, -0.02, 0],
            [0.05, -0.11, 0],
            [-0.03, -0.12, 0],
            [-0.075, -0.05, 0],
          ],
          [0.028, 0.03, 0.032, 0.028, 0.012],
          MT,
          16,
          40,
        ),
        'metal',
      );
    P.make(q, hk);
  }
  const sg = (P.sling = P.grp(0, 0, 0, tip));
  {
    const q = new B(tn);
    for (const s of [1, -1])
      q.put(
        limb(
          [
            [0, -0.04, 0],
            [s * 0.3, -0.34, 0],
            [s * 0.45, -0.6, 0],
            [s * 0.46, -0.95, 0],
          ],
          [0.016, 0.016],
          '#c9a56a',
          12,
          26,
        ),
        'matte',
      ).add(cyl(0.06, 0.06, 0.05, 24, 0.012), OR, [s * 0.45, -0.95, 0], [0, 0, HP], 1, 'car');
    P.make(q, sg);
    sg.visible = false;
  }
  P.hang = P.grp(0, -0.95, 0, tip);
  chase(
    P,
    [
      [0, H + 1.2, MZ, '#ff3a2a', 0],
      [0.93, 2.06, -0.86, '#ffae2a', 1],
      [0.93, 2.06, -1.66, '#ffae2a', 2],
      [0.93, 2.06, -2.46, '#ffae2a', 3],
      [-0.93, 2.06, -0.86, '#ffae2a', 1],
      [-0.93, 2.06, -1.66, '#ffae2a', 2],
      [-0.93, 2.06, -2.46, '#ffae2a', 3],
      [0.45, 2.47, 1.6, '#ffae2a', 4],
      [-0.45, 2.47, 1.6, '#ffae2a', 4],
    ],
    0.055,
    9,
    5,
  );
  const A = V3(1.98, 1.52, 0.2),
    Hy = V3(1.98, 3.42, 0.2),
    O = V3(0, 3.55, -1.62),
    bin = V3(0, -0.52, 0);
  P.grab = [A.x * U, 0, A.z * U];
  P.tipA = 0;
  let sx = 0,
    sv = 0,
    sz = 0,
    szv = 0;
  P.reachK = (k) => {
    P.tt.copy(P.rest).lerp(A, k);
    P.tt.y += Math.sin(k * Math.PI) * 0.5;
    sg.visible = k > 0.98;
    if (!k) P.tt.copy(P.rest);
  };
  P.pose = (u, k, q) => {
    P.tt.copy(A).lerp(Hy, u);
    if (k) {
      const a0 = Math.atan2(A.x, A.z - MZ),
        a1 = Math.PI,
        a = lerp(a0, a1, sm(0, 0.72, k)),
        r = lerp(Math.hypot(A.x, A.z - MZ), O.z * -1 + MZ, sm(0, 0.72, k));
      P.tt.set(Math.sin(a) * r, lerp(Hy.y, O.y, k) + q * 0.24, MZ + Math.cos(a) * r);
    }
    P.tipA = 2.5 * sm(0.7, 1, k);
  };
  P.tick = (dt, t2, S) => {
    P.go(dt);
    const m = motion(P, dt, S),
      n = Math.max(1, Math.ceil(dt / 0.012)),
      d = dt / n;
    for (let i = 0; i < n; i++) {
      sv += ((-m.x * 0.016 - sx) * 34 - sv * 2.2) * d;
      sx += sv * d;
      szv += ((-m.z * 0.02 - sz) * 34 - szv * 2.2) * d;
      sz += szv * d;
    }
    sx = clamp(sx, -0.5, 0.5);
    sz = clamp(sz, -0.5, 0.5);
    const x = P.tp.x,
      z = P.tp.z - MZ,
      a = Math.atan2(x, z),
      r = clamp(Math.hypot(x, z), 0.5, JL - 0.15);
    hd.rotation.y = a;
    tr.position.z = r;
    const T0 = V3(x, H + 0.16, P.tp.z),
      L = Math.max(0.1, T0.y - P.tp.y - 0.4),
      D = V3(Math.sin(sx), -1, Math.sin(sz)).normalize();
    P.hang.rotation.x = P.tipA;
    tip.position.copy(T0).addScaledVector(D, L + 0.4);
    tip.rotation.set(0, S.mode === 'busy' || S.mode === 'arm' ? a - Math.atan2(A.x, A.z - MZ) : a, 0);
    rp.position.copy(T0).addScaledVector(D, L);
    rp.quaternion.setFromUnitVectors(V3(0, 1, 0), D.clone().negate());
    rp.scale.y = L;
  };
  P.hop = [0, 2.1 * U, -1.62 * U];
  P.cam = [1.2, 2.6, -0.1];
  P.out = [1.5, -2.95];
  P.tail = 3.0;
  P.noLid = 1;
  {
    const e = new B(tn);
    for (const z of [1.62, -0.92, -1.98]) fender(e, 0.92, z, 0.46, 0.58, 0.36, DK, 0.12, Math.PI - 0.12, 0.06);
    tail(e, 0.6, 0.72, -2.6);
    e.add(box(1.7, 0.14, 0.16, 0.05, 3), DK, [0, 0.74, -2.56], 0, 1, 'car');
    P.make(e);
  }
  return ends(P, wheel(0.46, 0.36, { rim: '#ffffff', hub: OR, sp: 6 }, tn), 1.62, [-0.92, -1.98]);
}

// ---- parts the animals share: an eye that looks about and blinks, on any group
export function eye(P, tn, par, p, r, o = {}) {
  const g = P.grp(...p, par),
    e = P.grp(0, 0, 0, g),
    l = P.grp(0, 0, 0, g);
  g.rotation.set(o.rx || 0, o.ry || 0, 0);
  {
    const S1 = [1, o.tall || 1.08, 0.94],
      cp = (k, a, x = 0, y = 0) => new THREE.SphereGeometry(r * k, 72, 22, 0, 6.28319, 0, a).rotateX(HP).rotateY(x).rotateX(y),
      q = new B(tn).add(new THREE.SphereGeometry(r, 64, 48), '#ffffff', 0, 0, S1, 'car');
    if (o.iris)
      q.add(cp(1.012, 0.7), o.iris2 || '#1f5c38', 0, 0, S1, 'dark')
        .add(cp(1.018, 0.62), o.iris, 0, 0, S1, 'dark')
        .add(cp(1.024, 0.36), '#14201a', 0, 0, S1, 'dark');
    else q.add(cp(1.012, 0.64), o.c || '#2a2f3a', 0, 0, S1, 'dark');
    q.add(cp(1.034, 0.155, 0.27, -0.3), '#ffffff', 0, 0, S1, 'lit').add(cp(1.034, 0.08, -0.24, 0.24), '#ffffff', 0, 0, S1, 'lit');
    P.make(q, e);
  }
  P.make(
    new B(tn).add(
      new THREE.SphereGeometry(r * 1.075, 56, 24, 0, 6.2832, 0, 0.95),
      o.lid || '#fff',
      0,
      [-0.95, 0, 0],
      [1, o.tall || 1.08, 0.97],
      'car',
    ),
    l,
  );
  (P.eyes ||= []).push([e, l]);
  return g;
}
export function look(P, dt, t, S) {
  const q = (P.lk ||= { n: 0, x: 0, y: 0, X: 0, Y: 0, b: 2 });
  if (t > q.n) {
    q.n = t + 0.8 + Math.random() * 2.2;
    q.X = (Math.random() - 0.5) * 0.9;
    q.Y = (Math.random() - 0.5) * 0.4;
  }
  const X = clamp(Math.abs(S.st || 0) > 0.08 ? S.st * 1.2 : q.X, -0.5, 0.5),
    k = Math.min(1, dt * 12);
  q.x += (X - q.x) * k;
  q.y += (q.Y - q.y) * k;
  if (t > q.b) q.b = t + 2 + Math.random() * 3.5;
  const b = Math.max(0, 1 - Math.abs(q.b - t - 0.1) / 0.1);
  for (const [g, l] of P.eyes) {
    g.rotation.set(-q.y, q.x, 0);
    l.rotation.x = b * 1.25 - (P.wide || 0) * 0.35;
  }
}
// a bendy limb that carries the tip: from the root to the tip, leaving the root along d0 and coming to the tip along d1
export const legs = (b, zs, C, foot) => {
  for (const z of zs) fender(b, 0.92, z, 0.46, 0.6, 0.4, C, 0.05, Math.PI - 0.05, 0.085);
};

// ============ Hen with a nest on her back
export function hen(rims) {
  const WH = '#fff8ea',
    RD = '#f0503c',
    OR = '#ff9d2e',
    CR = '#ffe3b0',
    tn = { [WH]: 'm1', [RD]: 'm2' },
    P = rig(WH, RD, tn, rims),
    b = new B(tn);
  P.stat = [];
  const h = new Hull([
    [-2.655, 2.03, 0.02, 0.02, 2.2],
    [-2.63, 2.02, 0.16, 0.18, 2.2],
    [-2.45, 1.92, 0.46, 0.46, 2.3],
    [-2.0, 1.72, 0.8, 0.72, 2.4],
    [-1.3, 1.62, 1.0, 0.84, 2.5],
    [-0.4, 1.58, 1.06, 0.86, 2.6],
    [0.5, 1.56, 1.02, 0.82, 2.6],
    [1.3, 1.56, 0.9, 0.76, 2.5],
    [1.85, 1.6, 0.66, 0.62, 2.4],
    [2.16, 1.62, 0.36, 0.36, 2.2],
    [2.24, 1.62, 0.06, 0.06, 2],
  ]);
  const zd = -1.92,
    W = boxBody(P, tn, h, zd, WH, WH, CR, '#8a4a3a', '#5a2c24', b, { z1: -0.9, yf: 1.06 });
  h.mid = 0.8;
  // a big windscreen in the breast, wings, feathers on the breast
  rim(
    b,
    h,
    'front',
    [
      [-0.52, 1.44],
      [0.52, 1.44],
      [0.44, 1.92],
      [-0.44, 1.92],
    ],
    RD,
    GL,
    { n: 4.5, off: 0.035, hole: 0.9 },
  );
  rim(
    b,
    h,
    'side',
    [
      [0.86, 1.5],
      [1.46, 1.5],
      [1.36, 1.92],
      [0.86, 1.96],
    ],
    RD,
    GL,
    { n: 5, off: 0.035, hole: 0.88 },
  );
  const fe = (q, s, z, y, L, w, c, r, off = 0.05) => {
    const [t, a] = h.loc('side', z, y),
      p = h.pt(t, a),
      n = h.nor(t, a);
    const S2 = new THREE.Shape();
    S2.moveTo(-w, 0);
    S2.bezierCurveTo(-w * 1.05, -L * 0.55, -w * 0.55, -L, 0, -L);
    S2.bezierCurveTo(w * 0.55, -L, w * 1.05, -L * 0.55, w, 0);
    S2.bezierCurveTo(w * 0.6, 0.1, -w * 0.6, 0.1, -w, 0);
    q.put(paint(ext(S2, 0.045, 0.02, 4, 18).rotateY(HP).rotateX(r), c), 'car', [
      [s * (p.x + n.x * off), p.y + n.y * off, p.z],
      [0, 0, s * 0.16],
      1,
    ]);
  };
  const wing = [1, -1].map((s) => {
    const g = P.grp(s * 1.0, 2.0, 0.3),
      q = new B(tn),
      fth = (L, w, c, x, y, z, r, t = 0.05) => {
        const S3 = new THREE.Shape();
        S3.moveTo(0.06, -w * 0.7);
        S3.bezierCurveTo(-L * 0.4, -w * 1.15, -L * 0.95, -w, -L, 0);
        S3.bezierCurveTo(-L * 0.95, w, -L * 0.4, w * 1.15, 0.06, w * 0.7);
        S3.bezierCurveTo(0.12, w * 0.3, 0.12, -w * 0.3, 0.06, -w * 0.7);
        q.put(paint(ext(S3, t, 0.022, 5, 24).rotateY(-HP), c), 'car', [[s * x, y, z], [r, 0, 0], 1]);
      };
    for (let i = 0; i < 4; i++)
      fth(1.1 - i * 0.13, 0.135, i % 2 ? '#ffffff' : CR, 0.035 + i * 0.004, -0.62 + i * 0.145, -0.18, 0.3 - i * 0.06);
    for (let i = 0; i < 3; i++)
      fth(0.78 - i * 0.08, 0.135, i % 2 ? CR : '#ffffff', 0.085, -0.46 + i * 0.15, -0.08, 0.26 - i * 0.06);
    const S1 = new THREE.Shape();
    S1.moveTo(0.3, -0.1);
    S1.bezierCurveTo(0.3, -0.42, -0.1, -0.58, -0.38, -0.4);
    S1.bezierCurveTo(-0.62, -0.24, -0.6, 0.06, -0.34, 0.14);
    S1.bezierCurveTo(-0.05, 0.22, 0.3, 0.16, 0.3, -0.1);
    q.put(paint(ext(S1, 0.11, 0.05, 7, 30).rotateY(-HP), RD), 'car', [[s * 0.125, 0, 0], 0, 1]);
    P.make(q, g);
    g.userData.skip = 1;
    return [g, s];
  });
  // tail feathers sit on the tailgate
  const tf = P.grp(0, 0, 0, W.dg);
  {
    const q = new B(tn);
    [
      [0, 0, 1.15],
      [0.26, 0.1, 1.05],
      [-0.26, 0.1, 1.05],
      [0.5, 0.24, 0.9],
      [-0.5, 0.24, 0.9],
    ].forEach(([a, z, k], i) => {
      const S3 = new THREE.Shape();
      S3.moveTo(-0.1, 0);
      S3.bezierCurveTo(-0.24, 0.5, -0.2, 0.92, 0, 1.0);
      S3.bezierCurveTo(0.2, 0.92, 0.24, 0.5, 0.1, 0);
      q.put(
        paint(ext(S3, 0.09, 0.04, 5, 20), [RD, CR, CR, WH, WH][i]),
        'car',
        new THREE.Matrix4().compose(
          V3(a * 0.55, -0.24 - Math.abs(a) * 0.16, -0.42 + z * 0.3),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.62, 0, -a * 1.1, 'ZXY')),
          V3(k, k, k),
        ),
      );
    });
    P.make(q, tf);
  }
  tf.userData.skip = 1;
  W.done();
  // nest: a basket on the back, straw inside
  const Z = -0.62;
  b.add(
    lathe(
      [
        [0.6, 2.26],
        [0.74, 2.3],
        [0.86, 2.46],
        [0.9, 2.66],
        [0.84, 2.7],
        [0.76, 2.62],
        [0.66, 2.44],
        [0.4, 2.38],
        [0, 2.38],
      ],
      64,
    ),
    '#c98f4a',
    [0, 0, Z],
    0,
    1,
    'matte',
  );
  for (let i = 0; i < 5; i++)
    b.add(
      torus(0.7 + i * 0.046, 0.046, 6.2832, 64, 10),
      ['#d9a45e', '#b87c3a'][i % 2],
      [0, 2.32 + i * 0.085, Z],
      [HP, 0, 0],
      1,
      'matte',
    );
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.2832;
    b.put(
      limb(
        [
          [Math.cos(a) * 0.7, 2.28, Z + Math.sin(a) * 0.7],
          [Math.cos(a) * 0.86, 2.46, Z + Math.sin(a) * 0.86],
          [Math.cos(a) * 0.9, 2.68, Z + Math.sin(a) * 0.9],
        ],
        [0.028, 0.026],
        '#e6b872',
        8,
        10,
      ),
      'matte',
    );
  }
  for (let i = 0; i < 220; i++) {
    const a = rnd() * 6.28,
      r = Math.sqrt(rnd()) * 0.74,
      c = rnd() * 6.28;
    b.blade(
      [Math.cos(a) * r, 2.4, Z + Math.sin(a) * r],
      [Math.cos(c), rr(0.15, 0.7), Math.sin(c)],
      rr(0.14, 0.3),
      0.016,
      ['#f4cf66', '#e3b448', '#ffe08a'][i % 3],
    );
  }
  const egg = [0, 1, 2].map((i) => {
    const g = P.grp(Math.cos(i * 2.1 + 0.5) * 0.3, 2.46, Z + Math.sin(i * 2.1 + 0.5) * 0.3),
      q = new B(tn);
    q.add(
      lathe(
        [
          [0, -0.17],
          [0.08, -0.16],
          [0.135, -0.08],
          [0.145, 0],
          [0.115, 0.1],
          [0.06, 0.18],
          [0, 0.2],
        ].reverse(),
        40,
      ),
      ['#fff6e2', '#ffe0c0', '#e9f7ff'][i],
      0,
      [0.5 - i * 0.4, 0, 0.4 - i * 0.3],
      1,
      'car',
    );
    P.make(q, g);
    g.userData.skip = 1;
    return g;
  });
  P.fillK = ((f0) => (f) => {
    f0?.(f);
    egg.forEach((g, i) => {
      const k = f > [0.1, 0.42, 0.75][i] ? 1 : 0;
      g.userData.k = k;
    });
  })(P.fillK);
  // chassis, orange thighs and toes
  frame(b, -2.2, 1.9, '#a8622a');
  legs(b, [1.42, -0.42, -1.55], OR);
  const bp = new Hull([
    [1.95, 0.62, 0.84, 0.17, 3.4],
    [2.15, 0.62, 0.92, 0.2, 3.4],
    [2.4, 0.6, 0.8, 0.17, 3.2],
    [2.5, 0.59, 0.56, 0.09, 3],
  ]);
  b.put(bp.geo(0, 3, OR, 8, 48), 'car');
  for (const s of [1, -1]) {
    for (const x of [0.36, 0.54, 0.72])
      b.put(
        limb(
          [
            [s * x, 0.6, 2.36],
            [s * (x + 0.005), 0.6, 2.54],
            [s * (x + 0.01), 0.54, 2.66],
          ],
          [0.07, 0.06, 0.02],
          '#ffc36a',
          16,
          16,
        ),
        'car',
      );
    lamp(b, [s * 0.6, 0.98, 2.06], 0.125, MT);
    b.add(box(0.1, 0.2, 0.16, 0.03, 3), OR, [s * 0.6, 0.84, 2.02], 0, 1, 'car');
  }
  tail(b, 0.46, 0.72, -2.34);
  b.add(box(1.2, 0.14, 0.16, 0.05, 3), '#a8622a', [0, 0.74, -2.26], 0, 1, 'car');
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat.push(P.inner.children.at(-1));
  // neck and head
  const nR = (u) => {
      const A = [0.6, 0.4, 0.3, 0.26, 0.245, 0.23],
        x = u * 5,
        i = Math.min(4, Math.floor(x)),
        f = x - i;
      return lerp(A[i], A[i + 1], f * f * (3 - 2 * f));
    },
    neck = (P.hose = new Flex(64, 30, nR, (u, c) => c.set('#ffffff'), P.cabMat));
  P.inner.add(neck.mesh);
  neck.mesh.userData.skip = 1;
  const HD = mover(P, [0, 2.72, 1.72], 8),
    q = new B(tn),
    hh = new Hull([
      [-0.34, 0.02, 0.05, 0.05, 2],
      [-0.27, 0.02, 0.19, 0.18, 2.1],
      [-0.05, 0.04, 0.3, 0.29, 2.2],
      [0.16, 0.02, 0.27, 0.26, 2.2],
      [0.3, 0, 0.16, 0.15, 2.1],
      [0.35, 0, 0.05, 0.05, 2],
    ]);
  q.put(hh.geo(0, 5, WH, 10, 52), 'car');
  for (const [z, y, r] of [
    [0.16, 0.3, 0.11],
    [0.02, 0.4, 0.14],
    [-0.14, 0.37, 0.125],
    [-0.27, 0.27, 0.1],
  ])
    q.add(ball(r, 4), RD, [0, y, z], 0, [0.52, 1.15, 1], 'car');
  q.put(
    new Hull([
      [0.24, 0.02, 0.115, 0.075, 2.4],
      [0.38, 0.015, 0.095, 0.062, 2.3],
      [0.52, -0.02, 0.05, 0.036, 2.2],
      [0.6, -0.05, 0.012, 0.01, 2],
    ]).geo(0, 3, OR, 10, 40),
    'car',
  );
  for (const s of [1, -1])
    q.add(ball(0.018, 2), '#a85a12', [s * 0.042, 0.07, 0.4], 0, [1, 0.6, 1.4], 'car').add(
      ball(0.075, 3),
      '#ffb7a0',
      [s * 0.235, -0.045, 0.125],
      0,
      [0.35, 0.8, 1],
      'car',
    );
  P.make(q, HD);
  const jw = P.grp(0, -0.05, 0.22, HD);
  P.make(
    new B(tn)
      .put(
        new Hull([
          [0.0, 0, 0.095, 0.03, 2.4],
          [0.16, -0.004, 0.078, 0.028, 2.3],
          [0.28, -0.006, 0.035, 0.018, 2.2],
          [0.32, -0.006, 0.01, 0.008, 2],
        ]).geo(0, 3, '#f08a1a', 10, 36),
        'car',
      )
      .add(ball(0.075, 3), RD, [0.045, -0.135, 0.02], 0, [0.62, 1.35, 0.8], 'car')
      .add(ball(0.075, 3), RD, [-0.045, -0.135, 0.02], 0, [0.62, 1.35, 0.8], 'car'),
    jw,
  );
  for (const s of [1, -1]) eye(P, tn, HD, [s * 0.185, 0.115, 0.155], 0.105, { ry: s * 0.42, lid: WH });
  P.hang = P.grp(0, -0.08, 0.46, HD);
  P.mouthAt = V3(0, -0.03, 0.5);
  P.mt = 0.06;
  P.mo2 = 0.06;
  P.hv = V3(0, -0.1, 1).normalize();
  P.hvt = P.hv.clone();
  {
    const R1 = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.2832;
      R1.push([Math.cos(a) * 0.92, 2.62, Z + Math.sin(a) * 0.92, ['#ffd23d', '#ff7a5a', '#ffffff'][i % 3], i]);
    }
    chase(P, R1, 0.05, 10, 12);
  }
  const A = V3(1.62, 1.18, 0.62),
    O = V3(0.12, 3.62, -0.3),
    a0 = V3(0, 1.92, 1.02),
    up = V3(0, 0, -1),
    bk = V3(),
    w0 = V3(),
    w1 = V3();
  P.grab = [2.08 * U, 0, 0.62 * U];
  P.binRot = 0;
  let cl = 3,
    sw = 0,
    bob = 0,
    lv = 0;
  P.reachK = (k) => {
    const p = V3().copy(P.rest).lerp(A, k);
    p.y += Math.sin(k * Math.PI) * 0.7;
    P.tt.copy(k ? p : P.rest);
    P.hvt.set(lerp(0, 1, k), lerp(-0.1, -0.12, k), lerp(1, 0, k)).normalize();
    P.mt = k > 0 && k < 1 ? 0.5 : k === 1 ? 0.16 : 0.06;
  };
  P.pose = (u, k, w) => {
    P.tt.lerpVectors(A, V3(1.42, 2.95, 0.55), u);
    if (k) {
      P.tt.lerp(O, k);
      P.tt.y += Math.sin(k * Math.PI) * 0.35 + w * 0.22;
    }
    P.hvt.set(lerp(1, 0.62, k), lerp(-0.12, -0.12, k), lerp(0, -0.78, k)).normalize();
    P.mt = 0.16;
    P.hang.rotation.z = -2.35 * sm(0.45, 1, k);
  };
  P.aim = (p) => {
    if (!p) {
      P.reachK(0);
      return;
    }
    const d = V3(p.x - a0.x, 0, p.z - a0.z).normalize();
    P.hvt.copy(d.multiplyScalar(0.55).setY(-1)).normalize();
    P.tt.copy(p).addScaledVector(P.hvt, -0.5);
  };
  P.overHop = () => {
    P.tt.set(0.1, 3.35, -0.05);
    P.hvt.set(0.05, -0.75, -0.66).normalize();
  };
  P.tick = (dt, t, S) => {
    P.go(dt);
    const e = 1 - Math.exp(-dt * P.fast);
    P.hv.lerp(P.hvt, e).normalize();
    P.mo2 += (P.mt - P.mo2) * Math.min(1, dt * 18);
    const id = P.tt.distanceTo(P.rest) < 0.01,
      v = Math.min(1, Math.abs(S.v || 0) / 8);
    bob += dt * (2 + v * 7);
    if (id) {
      sw += (clamp((S.st || 0) * 1.1, -0.5, 0.5) - sw) * Math.min(1, dt * 4.5);
      HD.position.x += sw;
      HD.position.z += Math.sin(bob) * (0.02 + v * 0.1);
      HD.position.y += Math.cos(bob * 1.0) * 0.02;
      if (t > cl) cl = t + 5 + Math.random() * 6;
      const u = cl - t;
      if (u < 0.7 && S.mode !== 'busy') P.mo2 = 0.05 + 0.34 * Math.abs(Math.sin(u * 13));
    }
    look(P, dt, t, S);
    HD.quaternion.copy(qz(P.hv));
    jw.rotation.x = P.mo2;
    bk.set(0, -0.02, -0.12).applyQuaternion(HD.quaternion).add(HD.position);
    const d = bk.distanceTo(a0);
    w0.copy(a0);
    w0.y += 0.42 + Math.min(1.2, d * 0.3);
    w1.set(0, id ? -0.55 : 0.35, -1)
      .normalize()
      .applyQuaternion(HD.quaternion)
      .multiplyScalar(id ? 0.34 : 0.28 + d * 0.2)
      .add(bk);
    neck.set(a0, w0, bk, w1, up);
    lv += ((S.y > 0.4 || S.boost ? 1 : 0) - lv) * Math.min(1, dt * 8);
    wing.forEach(([g, s]) => {
      g.rotation.z = s * (0.06 + lv * (0.62 + Math.sin(t * 26) * 0.55) + Math.sin(t * 2.1) * 0.02);
    });
    egg.forEach((g) => {
      const k = g.userData.k || 0,
        z = g.scale.x + (k - g.scale.x) * Math.min(1, dt * 6);
      g.scale.setScalar(Math.max(0.001, z));
      g.visible = z > 0.02;
    });
  };
  P.hop = [0, 2.62 * U, Z * U];
  P.cam = [1.2, 2.3, 0.6];
  P.out = [1.5, -2.6];
  P.tail = 2.95;
  P.noLid = 1;
  P.reach = 5.0;
  P.fast = 8;
  return ends(P, wheel(0.46, 0.36, { rim: '#fff1cf', hub: RD }, tn), 1.42, [-0.42, -1.55]);
}

// ============ Hippo: swallows everything with his huge mouth, the tongue brings it
export function hippo(rims) {
  const LI = '#8f8ee0',
    L2 = '#6f6cc9',
    PK = '#ff9fb8',
    CR = '#ffd9e2',
    tn = { [LI]: 'm1', [L2]: 'm2' },
    P = rig(LI, L2, tn, rims),
    b = new B(tn);
  P.stat = [];
  const h = new Hull([
    [-2.655, 1.62, 0.03, 0.03, 2.2],
    [-2.62, 1.62, 0.28, 0.27, 2.2],
    [-2.46, 1.62, 0.62, 0.58, 2.4],
    [-2.0, 1.62, 0.92, 0.8, 2.5],
    [-1.2, 1.62, 1.06, 0.92, 2.6],
    [-0.2, 1.62, 1.1, 0.94, 2.7],
    [0.55, 1.62, 1.04, 0.92, 2.7],
    [1.05, 1.66, 0.94, 0.84, 2.6],
    [1.42, 1.72, 0.8, 0.7, 2.5],
    [1.62, 1.74, 0.52, 0.46, 2.3],
    [1.68, 1.74, 0.1, 0.1, 2],
  ]);
  const zd = -2.02,
    W = boxBody(P, tn, h, zd, LI, LI, L2, '#a8506a', '#702f48', b, { z1: -1.0, yf: 1.02 });
  {
    const q = W.dr;
    q.put(
      limb(
        [
          [0, 1.92, -2.52],
          [0, 1.86, -2.7],
          [0.05, 1.72, -2.78],
          [0.1, 1.62, -2.74],
        ],
        [0.055, 0.04, 0.032, 0.05],
        L2,
        16,
        26,
      ),
      'car',
    );
  }
  W.done();
  sides(
    b,
    h,
    [
      [-1.62, 1.02],
      [0.2, 1.02],
      [0.2, 1.62],
      [-1.62, 1.62],
    ],
    CR,
    { n: 2.4, off: 0.012, sk: 0.02 },
  );
  rim(
    b,
    h,
    'side',
    [
      [0.3, 1.68],
      [0.92, 1.68],
      [0.88, 2.1],
      [0.3, 2.16],
    ],
    L2,
    GL,
    { n: 5, off: 0.035, hole: 0.88 },
  );
  // a water tap hat: little sprout and duck pond on the back
  for (const s of [1, -1]) {
    const e = P.grp(s * 0.6, 2.4, 0.98);
    (P.ears ||= []).push([e, s]);
    e.userData.skip = 1;
    P.make(
      new B(tn)
        .add(ball(0.17, 4), LI, [s * 0.06, 0.09, 0], [0, 0, -s * 0.5], [0.62, 1.05, 0.48], 'car')
        .add(ball(0.115, 4), PK, [s * 0.07, 0.09, 0.045], [0, 0, -s * 0.5], [0.62, 1.05, 0.4], 'car'),
      e,
    );
  }
  // the upper jaw belongs to the head, the lower one drops
  const X0 = P.grp(0, 2.2, 1.35),
    X = P.grp(0, -2.2, -1.35, X0),
    q = new B(tn),
    up = new Hull([
      [1.1, 1.96, 0.52, 0.34, 2.6],
      [1.4, 1.96, 0.8, 0.44, 2.7],
      [1.76, 1.98, 0.93, 0.47, 2.7],
      [2.1, 1.965, 1.03, 0.535, 2.6],
      [2.36, 1.945, 1.07, 0.56, 2.5],
      ...nose(2.36, 3.02, 1.945, 1.9, 1.07, 0.56, 2.5),
    ]);
  q.put(up.geo(0, up.n, LI, 7, 96), 'car').add(ball(1, 5), PK, [0, 1.5, 2.02], 0, [0.8, 0.13, 0.74], 'car');
  const nz = (s) => {
    const [t, a] = up.loc('top', 2.6, s * 0.4);
    return [up.pt(t, a), up.nor(t, a)];
  };
  for (const s of [1, -1]) {
    {
      const [p, n] = nz(s);
      q.add(ball(0.155, 4), L2, [p.x, p.y - 0.035, p.z - 0.01], 0, [1.05, 0.66, 1.0], 'car').add(
        ball(0.08, 4),
        '#3c3970',
        [p.x + n.x * 0.035, p.y + n.y * 0.042, p.z + n.z * 0.05 + 0.02],
        [0.7, 0, 0],
        [1, 0.62, 0.8],
        'matte',
      );
      const [t, a] = up.loc('side', 2.42, 1.86),
        c = up.pt(t, a),
        m = up.nor(t, a);
      q.add(
        ball(0.13, 4),
        PK,
        [s * (c.x - m.x * 0.035), c.y, c.z - m.z * 0.035],
        [0, s * Math.atan2(m.x, m.z), 0],
        [1.1, 0.85, 0.38],
        'car',
      );
    }
    q.add(ball(0.1, 4), '#ffffff', [s * 0.42, 1.43, 2.58], 0, [1, 1.45, 0.9], 'car').add(
      ball(0.19, 4),
      LI,
      [s * 0.44, 2.4, 1.55],
      0,
      [1, 0.9, 0.95],
      'car',
    );
  }
  P.make(q, X);
  X0.userData.skip = 1;
  for (const s of [1, -1]) eye(P, tn, X, [s * 0.44, 2.5, 1.62], 0.165, { ry: s * 0.14, lid: LI });
  b.add(new THREE.SphereGeometry(1, 40, 24), '#c9405f', [0, 1.74, 1.32], 0, [0.8, 0.62, 0.6], 'matte');
  const JW = P.grp(0, 1.36, 1.22),
    j = new B(tn),
    lo = new Hull([
      [-0.2, 0, 0.2, 0.05, 2.4],
      [-0.1, 0, 0.56, 0.16, 2.5],
      [0.25, -0.05, 0.88, 0.25, 2.5],
      [0.7, -0.07, 0.99, 0.285, 2.5],
      [1.04, -0.07, 1.0, 0.285, 2.4],
      ...nose(1.04, 1.66, -0.07, -0.03, 1.0, 0.285, 2.4),
    ]);
  j.put(lo.geo(0, lo.n, LI, 7, 96), 'car');
  j.add(ball(1, 5), PK, [0, 0.125, 0.74], 0, [0.84, 0.125, 0.72], 'car');
  for (const s of [1, -1]) j.add(ball(0.1, 4), '#ffffff', [s * 0.6, 0.2, 1.24], 0, [1, 1.35, 0.9], 'car');
  P.make(j, JW);
  JW.userData.skip = 1;
  P.jaw = JW;
  P.jt = 0.02;
  P.jk = 0.02;
  frame(b, -2.35, 1.9, '#4a478f');
  legs(b, [1.45, -0.42, -1.55], L2);
  const bp = new Hull([
    [1.9, 0.58, 0.82, 0.16, 3],
    [2.06, 0.58, 0.9, 0.185, 3],
    [2.16, 0.575, 0.915, 0.19, 2.9],
    ...nose(2.16, 2.58, 0.575, 0.56, 0.915, 0.19, 2.9),
  ]);
  b.put(bp.geo(0, bp.n, L2, 7, 72), 'car');
  for (const s of [1, -1]) {
    for (const x of [0.34, 0.53, 0.71]) {
      const [t, a] = bp.loc('top', 2.16, 0),
        z = 2.16 + 0.42 * Math.pow(1 - Math.pow(x / 0.915, 2.6), 1 / 2.4);
      b.add(ball(0.095, 4), CR, [s * x, 0.54, z - 0.045], 0, [0.85, 0.85, 0.9], 'car');
    }
    lamp(b, [s * 0.86, 1.06, 1.98], 0.115, MT);
    b.add(box(0.1, 0.26, 0.16, 0.03, 3), L2, [s * 0.86, 0.9, 1.94], 0, 1, 'car');
  }
  tail(b, 0.5, 0.72, -2.52);
  b.add(box(1.3, 0.14, 0.16, 0.05, 3), '#4a478f', [0, 0.74, -2.44], 0, 1, 'car');
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat.push(P.inner.children.at(-1));
  // tongue: hidden inside until something tasty is near
  const tg = (P.hose = new Flex(
    48,
    24,
    (u) => 0.15 - 0.02 * u + 0.035 * Math.exp(-(((u - 0.96) / 0.08) ** 2)),
    (u, c) => c.set('#ff6f93'),
    MAT.car,
  ));
  P.inner.add(tg.mesh);
  tg.mesh.userData.skip = 1;
  const tip = mover(P, [0, 1.46, 2.1], 9);
  P.make(new B(tn).add(ball(0.185, 4), '#ff6f93', [0, 0, 0], 0, [1.0, 0.9, 1.0], 'car'), tip);
  P.hang = P.grp(0, 0, 0, tip);
  P.mouthAt = V3(0, 0, 0.1);
  chase(
    P,
    [-3, -2, -1, 0, 1, 2, 3]
      .map((i) => {
        const t = h.tz(-0.35 - Math.abs(i) * 0.0),
          a = HP - i * 0.34,
          p = h.pt(t, a),
          n = h.nor(t, a);
        return [p.x + n.x * 0.03, p.y + n.y * 0.03, p.z, ['#58d8ff', '#ffffff', '#ffd23d'][Math.abs(i) % 3], i + 3];
      })
      .concat(
        [-2, -1, 0, 1, 2].map((i) => {
          const t = h.tz(-1.35),
            a = HP - i * 0.4,
            p = h.pt(t, a),
            n = h.nor(t, a);
          return [p.x + n.x * 0.03, p.y + n.y * 0.03, p.z, ['#58d8ff', '#ffffff', '#ffd23d'][Math.abs(i) % 3], i + 3];
        }),
      ),
    0.058,
    9,
    7,
  );
  const A = V3(0, 0.74, 3.3),
    a0 = V3(0, 1.5, 1.45),
    w0 = V3(),
    w1 = V3(),
    upv = V3(0, 1, 0);
  P.grab = [0, 0, 3.78 * U];
  P.binRot = Math.PI / 2;
  let ch = 6,
    ea = 0;
  P.reachK = (k) => {
    P.tt.copy(P.rest).lerp(A, k);
    if (k) P.tt.y += Math.sin(k * Math.PI) * 0.25;
    P.jt = k ? 0.72 + 0.8 * k : 0.02;
    P.wide = k ? 1 : 0;
  };
  // the bin rises in front of the open mouth and tips over the lower lip like a mug, it never enters the jaws
  P.pose = (u, k, w) => {
    P.tt.lerpVectors(A, V3(0, 2.02, 3.4), u);
    P.tt.lerp(V3(0, 2.06, 3.3), k);
    P.tt.y += w * 0.1;
    P.hang.rotation.x = -2.0 * k - w * 0.1 * k;
    P.jt = 1.52;
  };
  P.aim = (p) => {
    if (!p) {
      P.reachK(0);
      return;
    }
    P.jt = 0.95;
    P.wide = 1;
    P.tt.copy(p);
    P.tt.y += 0.1;
  };
  P.overHop = () => {
    P.tt.set(0, 1.52, 1.95);
  };
  P.gulp = () => {
    ea = 0.5;
  };
  P.tick = (dt, t, S) => {
    P.go(dt);
    look(P, dt, t, S);
    if (ea > 0) ea -= dt;
    const id = P.tt.distanceTo(P.rest) < 0.01;
    if (id && S.mode !== 'busy' && S.mode !== 'arm') {
      if (P.burp) {
        P.burp = 0;
        P.bt = t + 0.5;
      }
      if (t > ch) {
        ch = t + 8 + Math.random() * 8;
        P.yw = 0;
      }
      const u = ch - t;
      if (u < 1.7 && !P.yw) {
        P.yw = 1;
        P.say = 'yawn';
      }
      P.jt =
        t < (P.bt || 0)
          ? 0.45
          : u < 1.7
            ? 0.02 + 0.95 * Math.pow(Math.sin((u / 1.7) * Math.PI), 0.7)
            : 0.02 + Math.min(1, Math.abs(S.v || 0) / 9) * 0.03 * (1 + Math.sin(t * 15));
    }
    P.jk += ((ea > 0 ? 0.3 * Math.abs(Math.sin(ea * 19)) : P.jt) - P.jk) * Math.min(1, dt * 13);
    JW.rotation.x = Math.min(0.21, P.jk * 0.3);
    X0.rotation.x = -P.jk * 0.62;
    P.ears.forEach(([g, s], i) => {
      const f = Math.max(0, Math.sin(t * 1.4 + i * 2) - 0.82) * 5;
      g.rotation.z = -s * f * 0.3 * Math.abs(Math.sin(t * 24));
    });
    const d = tip.position.distanceTo(a0);
    w0.copy(a0);
    w0.z += 0.35 + d * 0.2;
    w1.copy(tip.position);
    w1.z -= 0.2 + d * 0.22;
    w1.y += 0.1 + d * 0.05;
    tg.mesh.visible = tip.visible = P.jk > 0.05 || !id;
    tg.set(a0, w0, tip.position, w1, upv);
  };
  P.hop = [0, 1.55 * U, 1.95 * U];
  P.cam = [0.8, 1.9, 2.6];
  P.out = [1.5, -2.65];
  P.tail = 3.0;
  P.noLid = 1;
  P.reach = 4.7;
  P.binFar = 5.2;
  return ends(P, wheel(0.46, 0.36, { rim: CR, hub: L2 }, tn), 1.45, [-0.42, -1.55]);
}

// ============ Cat: the striped tail does all the work
export function cat(rims) {
  const OR = '#ff9d42',
    DO = '#e8742a',
    CR = '#fff1dc',
    PK = '#ff9fb0',
    tn = { [OR]: 'm1', [DO]: 'm2' },
    P = rig(OR, DO, tn, rims),
    b = new B(tn);
  P.stat = [];
  const h = new Hull([
    [-2.6, 1.56, 0.03, 0.03, 2.4],
    [-2.57, 1.56, 0.34, 0.32, 2.6],
    [-2.42, 1.56, 0.7, 0.62, 3],
    [-2.0, 1.56, 0.92, 0.8, 3.2],
    [-1.0, 1.58, 1.0, 0.88, 3.3],
    [0.2, 1.58, 1.0, 0.88, 3.3],
    [0.95, 1.58, 0.94, 0.84, 3.2],
    [1.25, 1.58, 0.8, 0.7, 3],
    [1.34, 1.58, 0.4, 0.36, 2.6],
  ]);
  const zd = -2.12,
    W = boxBody(P, tn, h, zd, OR, OR, DO, '#a85a3a', '#6a3222', b, { z1: -1.0, yf: 1.0 });
  W.done();
  sides(
    b,
    h,
    [
      [-1.8, 0.92],
      [0.8, 0.92],
      [0.8, 1.34],
      [-1.8, 1.34],
    ],
    CR,
    { n: 3, off: 0.012, sk: 0.02 },
  );
  for (const [z, w, y0] of [
    [-1.72, 0.16, 1.62],
    [-1.22, 0.18, 1.52],
    [-0.72, 0.18, 1.56],
    [0.36, 0.17, 1.6],
    [0.82, 0.14, 1.68],
  ]) {
    sides(
      b,
      h,
      [
        [z - w * 0.5, y0],
        [z + w * 0.5, y0],
        [z + w * 0.8, 2.34],
        [z - w * 0.8, 2.34],
      ],
      DO,
      { n: 2.6, off: 0.014, sk: 0.015 },
    );
  }
  // hopper: a round cat door in the roof
  const Z = -0.4;
  b.add(
    lathe(
      [
        [0.52, 2.4],
        [0.6, 2.42],
        [0.66, 2.52],
        [0.62, 2.6],
        [0.54, 2.58],
        [0.5, 2.46],
      ],
      64,
    ),
    DO,
    [0, 0, Z],
    0,
    1,
    'car',
  ).add(cyl(0.53, 0.53, 0.02, 48, 0.005), '#4a2018', [0, 2.462, Z], 0, 1, 'matte');
  // head = cab
  const hd = new Hull([
    [1.02, 1.66, 0.6, 0.56, 2.6],
    [1.14, 1.66, 0.92, 0.8, 2.8],
    [1.5, 1.66, 1.08, 0.92, 2.9],
    [1.92, 1.62, 1.08, 0.9, 2.8],
    [2.28, 1.56, 0.94, 0.78, 2.6],
    [2.5, 1.5, 0.66, 0.54, 2.4],
    [2.58, 1.48, 0.3, 0.24, 2.2],
    [2.6, 1.48, 0.06, 0.05, 2],
  ]);
  hd.mid = 0.6;
  b.put(hd.geo(0, 7, OR, 10, 84), 'car');
  rim(
    b,
    hd,
    'side',
    [
      [1.24, 1.56],
      [1.72, 1.56],
      [1.68, 2.02],
      [1.24, 2.06],
    ],
    DO,
    GL,
    { n: 5, off: 0.035, hole: 0.88 },
  );
  for (const x of [0, 0.24, -0.24])
    b.put(
      hd.patch(
        'front',
        [
          [x - 0.055, 2.24],
          [x + 0.055, 2.24],
          [x * 0.8 + 0.035, 2.46],
          [x * 0.8 - 0.035, 2.46],
        ],
        DO,
        { n: 2.4, off: 0.014 },
      ),
      'car',
    );
  // cheeks, nose, mouth, whiskers
  for (const s of [1, -1]) {
    b.add(ball(0.3, 4), CR, [s * 0.2, 1.33, 2.455], 0, [0.98, 0.78, 0.74], 'car').add(
      ball(0.12, 3),
      PK,
      [s * 0.64, 1.42, 2.475],
      [-0.1, s * 0.62, 0],
      [1, 0.72, 0.35],
      'car',
    );
    for (const [y, a] of [
      [1.4, 0.14],
      [1.3, 0],
      [1.2, -0.14],
    ])
      b.put(
        limb(
          [
            [s * 0.34, y + 0.03, 2.62],
            [s * 0.72, y + 0.03 + a * 0.5, 2.66],
            [s * 1.06, y + 0.03 + a * 1.4, 2.56],
          ],
          [0.013, 0.011, 0.005],
          '#ffffff',
          8,
          16,
        ),
        'car',
      );
    for (const [x, y] of [
      [0.16, 1.34],
      [0.27, 1.3],
      [0.17, 1.24],
    ])
      b.add(ball(0.014, 1), '#c98a5a', [s * x, y + 0.03, 2.672 - (x - 0.16) * 0.12], 0, 1, 'car');
  }
  b.put(
    paint(
      ext(
        poly(
          [
            [-0.095, 0.05],
            [0.095, 0.05],
            [0, -0.075],
          ],
          0.035,
        ),
        0.07,
        0.03,
        5,
        10,
      ),
      PK,
    ),
    'car',
    [[0, 1.515, 2.635], 0, 1.15],
  ).put(
    paint(
      tube(
        [
          [-0.19, 1.275, 2.655],
          [-0.11, 1.235, 2.685],
          [-0.02, 1.285, 2.69],
          [0, 1.43, 2.665],
          [0.02, 1.285, 2.69],
          [0.11, 1.235, 2.685],
          [0.19, 1.275, 2.655],
        ],
        0.013,
        8,
        50,
      ),
      '#7a3a1e',
    ),
    'car',
  );
  const X = P.grp(0, 0, 0);
  X.userData.skip = 1;
  for (const s of [1, -1])
    eye(P, tn, X, [s * 0.37, 1.9, 2.385], 0.24, {
      ry: s * 0.2,
      rx: -0.12,
      lid: OR,
      tall: 1.14,
      iris: '#49c46c',
      iris2: '#1f6b3e',
    });
  P.ears = [1, -1].map((s) => {
    const e = P.grp(s * 0.6, 2.4, 1.6),
      q = new B(tn);
    for (const [k, c, z, w, ds] of [
      [1, OR, 0, 0.13, 0.055],
      [0.6, PK, 0.062, 0.05, 0.022],
    ]) {
      const S1 = poly(
        [
          [-0.33, -0.08, 0.05],
          [0.33, -0.08, 0.05],
          [s * 0.1, 0.6, 0.12],
        ],
        0.05,
      );
      q.put(paint(ext(S1, w, ds, 7, 18), c), 'car', [
        [0, (1 - k) * 0.1, z],
        [-0.12, 0, -s * 0.26],
        [k, k, 1],
      ]);
    }
    P.make(q, e);
    e.userData.skip = 1;
    return [e, s];
  });
  // a collar with a bell
  b.put(hd.ring(1.16, 0.055, '#3f8fe0', 1.02), 'car');
  frame(b, -2.35, 1.9, '#8a4a22');
  legs(b, [1.45, -0.42, -1.55], DO);
  const bp = new Hull([
    [1.98, 0.6, 0.84, 0.17, 3.4],
    [2.18, 0.6, 0.92, 0.2, 3.4],
    [2.46, 0.58, 0.8, 0.17, 3.2],
    [2.56, 0.57, 0.56, 0.09, 3],
  ]);
  b.put(bp.geo(0, 3, CR, 8, 48), 'car');
  for (const s of [1, -1]) {
    for (const x of [0.42, 0.56]) b.add(cyl(0.012, 0.012, 0.12, 10), '#c98a5a', [s * x, 0.6, 2.575], [0, 0, 0], 1, 'car');
    lamp(b, [s * 0.8, 0.94, 2.32], 0.12, MT);
    b.add(box(0.1, 0.2, 0.14, 0.03, 3), DO, [s * 0.8, 0.8, 2.26], 0, 1, 'car');
  }
  b.add(ball(0.13, 4), '#ffd23d', [0, 0.92, 2.44], 0, 1, 'metal')
    .add(torus(0.13, 0.016, 6.2832, 32, 8), '#e0a51a', [0, 0.92, 2.44], [HP, 0, 0], 1, 'metal')
    .add(ball(0.03, 2), '#5a3a10', [0, 0.85, 2.555], 0, 1, 'car')
    .put(
      limb(
        [
          [-0.6, 0.9, 2.3],
          [-0.3, 1.0, 2.4],
          [0, 1.04, 2.43],
          [0.3, 1.0, 2.4],
          [0.6, 0.9, 2.3],
        ],
        [0.032, 0.032],
        '#3f8fe0',
        12,
        30,
      ),
      'car',
    );
  tail(b, 0.52, 0.72, -2.5);
  b.add(box(1.3, 0.14, 0.16, 0.05, 3), '#8a4a22', [0, 0.74, -2.42], 0, 1, 'car');
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat.push(P.inner.children.at(-1));
  const stripes = (u) => (u * 7.5) % 1 < 0.4 || u > 0.93,
    tlx = (P.hose = new Flex(
      110,
      26,
      (u) => (u < 0.05 ? lerp(0.17, 0.15, u / 0.05) : 0.15 - 0.012 * u),
      (u, c) => c.set(u > 0.94 ? CR : stripes(u) ? DO : OR),
      MAT.car,
    ));
  P.inner.add(tlx.mesh);
  tlx.mesh.userData.skip = 1;
  const tip = mover(P, [0.1, 3.25, -2.62], 8);
  P.make(new B(tn).add(ball(0.146, 4), CR, 0, 0, [1, 1.12, 1], 'car'), tip);
  P.hang = P.grp(0, 0, 0, tip);
  P.mouthAt = V3(0, 0, 0);
  chase(
    P,
    Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * 6.2832;
      return [Math.cos(a) * 0.655, 2.57, Z + Math.sin(a) * 0.655, ['#ffd23d', '#ff6f91', '#58c8ff'][i % 3], i];
    }),
    0.046,
    10,
    12,
  );
  const A = V3(1.66, 0.98, -1.02),
    O = V3(0.3, 3.6, -0.7),
    a0 = V3(0, 2.08, -2.26),
    w0 = V3(),
    w1 = V3(),
    upv = V3(1, 0, 0);
  P.grab = [2.08 * U, 0, -1.02 * U];
  let sw = 0,
    front = 0;
  P.reachK = (k) => {
    P.tt.copy(P.rest).lerp(A, k);
    if (k) {
      P.tt.x += Math.sin(k * Math.PI) * 0.5;
      P.tt.y += Math.sin(k * Math.PI) * 0.2;
    }
    front = 0;
  };
  P.pose = (u, k, w) => {
    P.tt.lerpVectors(A, V3(1.45, 2.85, -1.02), u);
    if (k) {
      P.tt.lerp(O, k);
      P.tt.y += Math.sin(k * Math.PI) * 0.35 + w * 0.22;
    }
    P.hang.rotation.z = 2.35 * sm(0.4, 1, k);
  };
  P.aim = (p) => {
    if (!p) {
      P.reachK(0);
      return;
    }
    front = 1;
    P.tt.copy(p);
    P.tt.y += 0.16;
  };
  P.overHop = () => {
    P.tt.set(0, 2.95, Z);
    front = 0.4;
  };
  P.fr = 0;
  P.tick = (dt, t, S) => {
    P.go(dt);
    look(P, dt, t, S);
    P.fr += (front - P.fr) * Math.min(1, dt * 6);
    const id = P.tt.distanceTo(P.rest) < 0.01;
    if (id) {
      sw += (clamp(-(S.st || 0) * 1.6, -0.8, 0.8) - sw) * Math.min(1, dt * 4);
      tip.position.x += Math.sin(t * 1.5) * 0.34 + sw;
      tip.position.y += Math.sin(t * 2.3) * 0.1;
      tip.position.z += Math.cos(t * 1.1) * 0.12;
    }
    P.ears.forEach(([g, s], i) => {
      const f = Math.max(0, Math.sin(t * 1.2 + i * 2.4) - 0.86) * 6;
      g.rotation.set(0, 0, -s * f * 0.22 * Math.abs(Math.sin(t * 22)));
    });
    const d = tip.position.distanceTo(a0);
    w0.copy(a0);
    w0.z -= 0.75 - P.fr * 0.35;
    w0.y += 0.3 + d * 0.16 + P.fr * 1.9;
    w1.copy(tip.position);
    if (id) {
      w1.y -= 0.72;
      w1.z -= 0.18;
    } else {
      w1.y += 0.55 + d * 0.1 + P.fr * 1.2;
      w1.x += (tip.position.x - a0.x) * 0.22 * (1 - P.fr);
      w1.z -= 0.1;
    }
    tlx.set(a0, w0, tip.position, w1, upv);
  };
  P.hop = [0, 2.5 * U, Z * U];
  P.cam = [1.2, 2.3, -0.3];
  P.out = [1.5, -2.65];
  P.tail = 3.0;
  P.noLid = 1;
  P.reach = 4.9;
  return ends(P, wheel(0.46, 0.36, { rim: CR, hub: DO }, tn), 1.45, [-0.42, -1.55]);
}

// ============ Front loader: two arms carry the bin over the cab
export function frontal(rims) {
  const BL = '#2f86e0',
    WH = '#f4f7fb',
    LM = '#9be04a',
    tn = { [WH]: 'm1', [BL]: 'm2' },
    P = rig(WH, BL, tn, rims);
  cab(P, tn, WH, { trim: BL, stripeC: BL });
  const b = new B(tn);
  frame(b, -2.55, 1.9);
  const h = new Hull([
      [-2.78, 1.72, 0.84, 0.72, 5],
      [-2.66, 1.72, 0.98, 0.88, 6],
      [-2.0, 1.74, 1.04, 0.93, 6.5],
      [-0.6, 1.76, 1.06, 0.95, 6.5],
      [0.5, 1.76, 1.04, 0.94, 6.5],
      [0.66, 1.76, 0.98, 0.88, 6],
      [0.72, 1.76, 0.8, 0.7, 5],
    ]),
    W = boxBody(P, tn, h, -2.42, BL, BL, WH, '#24406a', '#152844', b, { z1: -1.2, yf: 0.98 });
  // tailgate with two locks and a recycling sign, ribs on the sides
  for (const s of [1, -1]) W.dr.add(box(0.1, 1.2, 0.08, 0.035, 3), WH, [s * 0.62, 1.72, -2.8], 0, 1, 'car');
  {
    const q = W.dr;
    for (let i = 0; i < 3; i++) {
      const a = i * 2.0944 + HP,
        M = mtx([0, 1.78, -2.785], [0, Math.PI, 0]).multiply(mtx([Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0], [0, 0, a - HP]));
      q.put(
        paint(
          ext(
            poly(
              [
                [-0.17, -0.045],
                [0.05, -0.045],
                [0.05, -0.1],
                [0.19, 0],
                [0.05, 0.1],
                [0.05, 0.045],
                [-0.17, 0.045],
              ],
              0.015,
            ),
            0.03,
            0.01,
            3,
          ),
          LM,
        ),
        'car',
        M,
      );
    }
  }
  W.done();
  for (const z of [-2.05, -1.55, -1.05])
    sides(
      b,
      h,
      [
        [z - 0.06, 1.0],
        [z + 0.06, 1.0],
        [z + 0.06, 2.52],
        [z - 0.06, 2.52],
      ],
      WH,
      { n: 7, off: 0.04 },
    );
  sides(
    b,
    h,
    [
      [-2.28, 0.98],
      [0.1, 0.98],
      [0.1, 1.14],
      [-2.28, 1.14],
    ],
    LM,
    { n: 8, off: 0.022, sk: 0.02 },
  );
  // hopper mouth on top behind the cab
  b.put(
    h.patch(
      'top',
      [
        [-0.62, 0.72],
        [0.38, 0.72],
        [0.38, -0.72],
        [-0.62, -0.72],
      ],
      '#101a2a',
      { off: 0.012, n: 7 },
    ),
    'matte',
  ).put(
    h.patch(
      'top',
      [
        [-0.74, 0.84],
        [0.5, 0.84],
        [0.5, -0.84],
        [-0.74, -0.84],
      ],
      LM,
      { off: 0.07, n: 7, hole: 0.87 },
    ),
    'car',
  );
  {
    const y = h.at(h.tz(-0.12))[1] + h.at(h.tz(-0.12))[3] + 0.055,
      fl = [1, -1].map((s) => {
        const g = P.grp(s * 0.735, y, -0.12),
          q = new B(tn);
        q.add(box(0.725, 0.055, 1.1, 0.024, 4), BL, [-s * 0.368, 0.01, 0], 0, 1, 'car')
          .add(box(0.46, 0.035, 0.12, 0.015, 3), WH, [-s * 0.36, 0.045, 0.28], 0, 1, 'car')
          .add(box(0.46, 0.035, 0.12, 0.015, 3), WH, [-s * 0.36, 0.045, -0.28], 0, 1, 'car')
          .add(cyl(0.036, 0.036, 1.0, 20, 0.01), MT, [0, 0, 0], [HP, 0, 0], 1, 'metal');
        P.make(q, g);
        return [g, s];
      });
    P.hatchK = (k) => fl.forEach(([g, s]) => (g.rotation.z = -s * 2.2 * k));
    P.stT.push(...fl.map((q) => q[0]));
  }
  // arms: a pair of curved beams on a shaft, forks in front
  const PV = V3(0, 1.3, 0.84),
    ar = P.grp(PV.x, PV.y, PV.z),
    a = new B(tn),
    FX = 1.17;
  ar.userData.skip = 1;
  for (const s of [1, -1]) {
    const sh = (() => {
      const o = [
        [-0.2, -0.13],
        [0.55, 0.86],
        [1.7, 1.02],
        [2.22, 0.62],
        [2.46, -0.42],
        [2.22, -0.46],
        [2.04, 0.42],
        [1.56, 0.74],
        [0.72, 0.6],
        [0.12, -0.16],
      ];
      return poly(o, 0.13);
    })();
    a.put(paint(side(sh, 0.13, 0.035, 4, 10), LM), 'car', [[s * FX, 0, 0], 0, 1]);
    a.add(cyl(0.17, 0.17, 0.2, 40, 0.03), DK, [s * FX, 0, 0], [0, 0, HP], 1, 'car')
      .add(cyl(0.09, 0.09, 0.24, 28, 0.02), MT, [s * FX, 0, 0], [0, 0, HP], 1, 'metal')
      .add(cyl(0.1, 0.1, 0.18, 32, 0.02), DK, [s * FX, -0.42, 2.34], [0, 0, HP], 1, 'car');
  }
  a.add(cyl(0.055, 0.055, 2 * FX, 24), MT, [0, -0.42, 2.34], [0, 0, HP], 1, 'metal');
  P.make(a, ar);
  for (const s of [1, -1]) b.add(cyl(0.12, 0.12, 0.24, 32, 0.02), DK, [s * 1.02, PV.y, PV.z], [0, 0, HP], 1, 'car');
  const fk = P.grp(0, -0.42, 2.34, ar),
    f = new B(tn);
  for (const s of [1, -1])
    f.put(
      limb(
        [
          [s * 0.47, 0.02, 0.02],
          [s * 0.47, -0.1, 0.1],
          [s * 0.47, -0.13, 0.3],
          [s * 0.47, -0.13, 0.86],
        ],
        [0.052, 0.05, 0.046, 0.022],
        MT,
        16,
        34,
      ),
      'metal',
    ).add(cyl(0.09, 0.09, 0.16, 28, 0.02), BL, [s * 0.47, 0, 0], [0, 0, HP], 1, 'car');
  P.make(f, fk);
  P.grip = 1;
  P.tip = fk;
  P.hang = P.grp(0, 0, 0, fk);
  chase(
    P,
    [
      [0.5, 2.5, 1.66, '#ffae2a', 0],
      [-0.5, 2.5, 1.66, '#ffae2a', 2],
      ...[-2.0, -1.4, -0.8].flatMap((z, i) => [
        [1.0, 2.62, z, '#ffae2a', i],
        [-1.0, 2.62, z, '#ffae2a', i + 2],
      ]),
    ],
    0.055,
    9,
    5,
  );
  P.a = 0;
  P.at = 0;
  P.f = 0;
  P.ft = 0;
  P.grab = [0, 0, 3.62 * U];
  P.binRot = 0;
  P.binFar = 5.2;
  const R0 = 0.1;
  P.reachK = (k) => {
    P.at = -R0 + R0 * k;
    P.ft = 0;
    if (!k) P.at = -R0;
  };
  P.at = P.a = -R0;
  P.pose = (u, k, q) => {
    P.at = 1.66 * u + 0.1 * k + q * 0.055;
    P.ft = -0.35 * u * 0 + 0.92 * k + q * 0.16;
  };
  P.tick = (dt, t, S) => {
    const e = 1 - Math.exp(-dt * 9);
    P.a += (P.at - P.a) * e;
    P.f += (P.ft - P.f) * e;
    ar.rotation.x = -P.a;
    fk.rotation.x = -P.f + (Math.abs(S.v || 0) > 0.5 && P.a < 0 ? Math.sin(t * 21) * 0.008 : 0);
  };
  P.hop = [0, 2.55 * U, -0.12 * U];
  P.cam = [0.7, 2.3, 1.7];
  P.out = [1.5, -3.2];
  P.tail = 3.1;
  {
    const e = new B(tn);
    for (const z of [1.62, -0.86, -1.98]) fender(e, 0.92, z, 0.46, 0.58, 0.36, DK, 0.12, Math.PI - 0.12, 0.06);
    tail(e, 0.64, 0.72, -2.72);
    e.add(box(1.8, 0.14, 0.16, 0.05, 3), DK, [0, 0.74, -2.66], 0, 1, 'car');
    P.make(b);
    P.stT.push(P.inner.children.at(-1));
    P.stat.push(P.inner.children.at(-1));
    P.make(e);
  }
  return ends(P, wheel(0.46, 0.36, { rim: '#dfe7f0', hub: BL, sp: 6 }, tn), 1.62, [-0.86, -1.98]);
}

// ============ Side loader: a telescopic hand on a rail
export function lateral(rims) {
  const OR = '#ff7a2f',
    WH = '#f6f1e6',
    GR = '#3b4354',
    TE = '#1fb5a5',
    tn = { [OR]: 'm1', [WH]: 'm2' },
    P = rig(OR, WH, tn, rims);
  cab(P, tn, OR, { trim: WH, stripeC: WH, frame: GR });
  const b = new B(tn);
  frame(b, -2.55, 1.9, GR);
  const h = new Hull([
      [-2.76, 1.7, 0.8, 0.72, 5],
      [-2.64, 1.7, 0.96, 0.88, 6],
      [-2.0, 1.72, 1.02, 0.92, 6.5],
      [-0.6, 1.72, 1.02, 0.92, 6.5],
      [-0.02, 1.72, 1.0, 0.9, 6],
      [0.05, 1.72, 0.84, 0.74, 5],
    ]),
    W = boxBody(P, tn, h, -2.4, WH, WH, OR, '#5a5348', '#38332b', b, { z1: -1.2, yf: 0.98 });
  for (const s of [1, -1]) W.dr.add(box(0.1, 1.2, 0.08, 0.035, 3), OR, [s * 0.62, 1.7, -2.78], 0, 1, 'car');
  W.done();
  // a wave along the side with leaves
  for (const z of [-2.1, -1.65, -1.2, -0.75, -0.3])
    sides(
      b,
      h,
      [
        [z - 0.16, 1.02],
        [z + 0.16, 1.02],
        [z + 0.28, 1.4],
        [z - 0.04, 1.4],
      ],
      TE,
      { n: 5, off: 0.02, sk: 0.02 },
    );
  for (const s of [1, -1]) {
    const p = h.pt(h.tz(-1.36), 0.16),
      M = mtx([s * (p.x + 0.004), 1.98, -1.36], [0, s * HP, 0]);
    for (const g of cycle(0.27, 0.062)) b.put(paint(g, '#2fae5a'), 'car', M);
  }
  // open hopper between the cab and the body
  const z0 = 0.1,
    z1 = 0.92,
    y0 = 1.02,
    y1 = 2.3;
  for (const s of [1, -1])
    b.add(
      box(0.09, y1 - y0 - (s > 0 ? 0.34 : 0), z1 - z0, 0.035, 4),
      GR,
      [s * 0.94, (y0 + y1 - (s > 0 ? 0.34 : 0)) / 2, (z0 + z1) / 2],
      0,
      1,
      'car',
    ).add(box(0.15, 0.1, z1 - z0 + 0.05, 0.045, 4), OR, [s * 0.94, y1 - (s > 0 ? 0.34 : 0), (z0 + z1) / 2], 0, 1, 'car');
  b.add(box(1.9, y1 - y0, 0.09, 0.035, 4), GR, [0, (y0 + y1) / 2, z1], 0, 1, 'car')
    .add(box(1.98, 0.1, 0.13, 0.045, 4), OR, [0, y1, z1], 0, 1, 'car')
    .add(box(1.86, 0.08, z1 - z0, 0.03, 3), '#242a36', [0, y0 + 0.02, (z0 + z1) / 2], 0, 1, 'matte');
  const hp = P.grp(0, y0 + 0.1, (z0 + z1) / 2);
  hp.userData.skip = 1;
  const J = P.junk(12, 0.9).map((o, i) => {
    const g = P.grp(((i % 4) / 3 - 0.5) * 1.4, 0.08 + Math.floor(i / 4) * 0.24, (((i * 5) % 3) / 2 - 0.5) * 0.44, hp);
    g.add(o);
    g.visible = false;
    return g;
  });
  {
    const f0 = P.fillK;
    P.fillK = (f) => {
      f0?.(f);
      J.forEach((g, i) => (g.visible = f * 14 > i + 0.1));
    };
  }
  // rail bends over the edge of the hopper; the carriage runs along it, the hand slides out
  const RZ = 0.51,
    path = new THREE.CatmullRomCurve3(
      [
        [1.12, 0.62],
        [1.12, 1.2],
        [1.12, 1.8],
        [1.08, 2.3],
        [0.86, 2.66],
        [0.52, 2.8],
      ].map(([x, y]) => V3(x, y, RZ)),
      false,
      'centripetal',
    );
  for (const z of [-0.17, 0.17])
    b.put(
      limb(
        path.getPoints(5).map((p) => [p.x, p.y, RZ + z]),
        [0.05, 0.046],
        MT,
        16,
        70,
      ),
      'metal',
    );
  for (const u of [0.04, 0.28, 0.52]) {
    const p = path.getPointAt(u);
    b.add(box(0.18, 0.07, 0.44, 0.025, 3), GR, [p.x - 0.08, p.y, RZ], 0, 1, 'car');
  }
  const car = P.grp(1.12, 0.72, RZ),
    c = new B(tn);
  car.userData.skip = 1;
  c.add(box(0.16, 0.3, 0.48, 0.05, 4), TE, [0.07, 0, 0], 0, 1, 'car');
  for (const y of [0.09, -0.09])
    for (const z of [0.17, -0.17]) c.add(cyl(0.045, 0.045, 0.06, 20, 0.01), DK, [0, y, z], [HP, 0, 0], 1, 'car');
  P.make(c, car);
  const rod = P.grp(0.13, 0, 0, car);
  P.make(
    new B(tn)
      .add(cyl(0.05, 0.05, 1, 24).rotateZ(HP), MT, [0.5, 0, 0.1], 0, 1, 'metal')
      .add(cyl(0.05, 0.05, 1, 24).rotateZ(HP), MT, [0.5, 0, -0.1], 0, 1, 'metal'),
    rod,
  );
  const hand = P.grp(0.2, 0, 0, car),
    hq = new B(tn);
  hq.add(box(0.13, 0.26, 0.62, 0.05, 4), OR, [0, 0, 0], 0, 1, 'car');
  P.make(hq, hand);
  const fg = [1, -1].map((s) => {
    const g = P.grp(0.05, 0, s * 0.29, hand),
      q = new B(tn);
    for (const y of [0.075, -0.075])
      q.put(
        limb(
          [
            [0, y, 0],
            [0.22, y, s * 0.15],
            [0.52, y, s * 0.15],
            [0.78, y, -s * 0.02],
          ],
          [0.05, 0.048, 0.044, 0.03],
          TE,
          16,
          34,
        ),
        'car',
      );
    q.add(cyl(0.065, 0.065, 0.26, 26, 0.015), DK, 0, 0, 1, 'car');
    for (const y of [0.075, -0.075]) q.add(ball(0.05, 3), DK, [0.77, y, -s * 0.015], 0, 1, 'car');
    P.make(q, g);
    return [g, s];
  });
  P.grip = 1;
  P.tip = hand;
  P.hang = P.grp(0, 0, 0, hand);
  chase(
    P,
    [
      [0.5, 2.5, 1.66, '#ffae2a', 0],
      [-0.5, 2.5, 1.66, '#ffae2a', 2],
      ...[-2.0, -1.4, -0.8].flatMap((z, i) => [
        [0.96, 2.57, z, '#ffae2a', i],
        [-0.96, 2.57, z, '#ffae2a', i + 2],
      ]),
    ],
    0.055,
    9,
    5,
  );
  Object.assign(P, { r: 0.04, rt: 0.04, s: 0.055, stt: 0.055, o: 0.02, ot: 0.02, sh: 0, sht: 0 });
  P.grab = [2.12 * U, 0, RZ * U];
  P.binRot = 0;
  P.reachK = (k) => {
    P.rt = lerp(0.04, 0.36, sm(0.15, 0.75, k));
    P.stt = 0.055;
    P.ot = k < 0.05 ? 0.02 : k < 0.8 ? 0.62 : 0.1;
    P.sht = 0;
  };
  P.pose = (u, k, q) => {
    P.stt = lerp(0.055, 0.62, u) + 0.36 * k + q * 0.016;
    P.rt = lerp(0.36, 0.06, sm(0.05, 0.5, u));
    P.ot = 0.1;
    P.sht = 0.55 * k + q * 0.16;
  };
  const tan = V3();
  P.tick = (dt, t) => {
    const e = 1 - Math.exp(-dt * 10);
    P.r += (P.rt - P.r) * e;
    P.s += (P.stt - P.s) * e;
    P.o += (P.ot - P.o) * e;
    P.sh += (P.sht - P.sh) * e;
    const u = clamp(P.s, 0, 1),
      p = path.getPointAt(u);
    path.getTangentAt(u, tan);
    car.position.copy(p);
    car.rotation.z = Math.atan2(tan.y, tan.x) - HP + P.sh;
    rod.scale.x = Math.max(0.05, P.r);
    hand.position.x = 0.15 + P.r;
    fg.forEach(([g, s]) => (g.rotation.y = -s * P.o));
  };
  P.hop = [0, 2.35 * U, RZ * U];
  P.cam = [1.2, 2.2, 0.5];
  P.out = [1.5, -3.15];
  P.tail = 3.1;
  P.noLid = 1;
  {
    const e = new B(tn);
    for (const z of [1.62, -0.86, -1.98]) fender(e, 0.92, z, 0.46, 0.58, 0.36, GR, 0.12, Math.PI - 0.12, 0.06);
    tail(e, 0.64, 0.72, -2.7);
    e.add(box(1.8, 0.14, 0.16, 0.05, 3), GR, [0, 0.74, -2.64], 0, 1, 'car');
    P.make(b);
    P.stT.push(P.inner.children.at(-1));
    P.stat.push(P.inner.children.at(-1));
    P.make(e);
  }
  return ends(P, wheel(0.46, 0.36, { rim: '#fff3e0', hub: TE, sp: 6 }, tn), 1.62, [-0.86, -1.98]);
}

// ============ Rear loader: the bin rides up at the back and the scoop takes everything inside
export function rear(rims) {
  const GN = '#3fb35a',
    YE = '#ffd23d',
    WH = '#f4f7f2',
    GR = '#38424e',
    tn = { [GN]: 'm1', [YE]: 'm2' },
    P = rig(GN, YE, tn, rims);
  cab(P, tn, GN, { trim: YE, stripeC: YE, frame: GR });
  const b = new B(tn);
  frame(b, -2.35, 1.9, GR);
  const h = new Hull([
    [-1.98, 1.76, 0.94, 0.86, 6],
    [-1.9, 1.76, 1.02, 0.93, 6.5],
    [-1.0, 1.78, 1.06, 0.96, 6.8],
    [0.4, 1.78, 1.06, 0.96, 6.8],
    [0.66, 1.78, 1.0, 0.9, 6],
    [0.74, 1.78, 0.82, 0.72, 5],
  ]);
  b.put(h.geo(0, 5, WH, 10, 96), 'car');
  for (const z of [-1.62, -1.12, -0.62, -0.12, 0.38])
    sides(
      b,
      h,
      [
        [z - 0.055, 1.0],
        [z + 0.055, 1.0],
        [z + 0.055, 2.56],
        [z - 0.055, 2.56],
      ],
      GN,
      { n: 7, off: 0.042 },
    );
  sides(
    b,
    h,
    [
      [-1.8, 1.62],
      [0.56, 1.62],
      [0.56, 1.94],
      [-1.8, 1.94],
    ],
    YE,
    { n: 8, off: 0.024, sk: 0.02 },
  );
  uncap(b, -1.98);
  {
    const q = new B(tn);
    hollow(P, q, h, -1.97, -1.0, '#3a4652', '#1a222b', 0.98);
    P.make(q);
  }
  b.put(h.ring(-1.96, 0.03, GN, 1), 'car');
  // tail part: a hopper with an open mouth, hinged at the top
  const HY = 2.6,
    HZ = -1.9,
    tg = P.grp(0, HY, HZ),
    q = new B(tn),
    T = (x, y, z) => [x, y - HY, z - HZ],
    pr = poly(
      [
        [-1.98, 2.66, 0.1],
        [-2.4, 2.62, 0.16],
        [-2.56, 2.3, 0.16],
        [-2.6, 1.66, 0.25],
        [-3.02, 1.34, 0.1],
        [-3.08, 1.1, 0.12],
        [-3.02, 0.84, 0.16],
        [-2.7, 0.7, 0.2],
        [-2.02, 0.74, 0.05],
      ].map(([z, y, r]) => [z - HZ, y - HY, r]),
      0.08,
    );
  for (const s of [1, -1]) q.put(paint(side(pr, 0.11, 0.035, 4, 14), GN), 'car', [[s * 0.98, 0, 0], 0, 1]);
  // floor of the hopper, sill, roof edge; the inside is dark
  q.add(box(1.9, 0.1, 0.46, 0.04, 3), GN, T(0, 2.61, -2.18), 0, 1, 'car')
    .add(box(1.92, 0.46, 0.11, 0.045, 4), GN, T(0, 1.04, -3.02), 0, 1, 'car')
    .add(box(1.94, 0.13, 0.17, 0.055, 4), YE, T(0, 1.29, -3.01), 0, 1, 'car')
    .add(box(1.86, 0.07, 1.0, 0.03, 3), GR, T(0, 0.8, -2.5), 0, 1, 'car')
    .add(box(1.84, 0.05, 1.0, 0.02, 2), '#1c242d', T(0, 0.9, -2.48), [-0.1, 0, 0], 1, 'matte');
  for (let i = 0; i < 6; i++)
    q.add(box(0.16, 0.1, 0.02, 0.008, 2), i % 2 ? '#ffffff' : '#e5342b', T((i - 2.5) * 0.3, 1.29, -3.098), 0, 1, 'car');
  for (const s of [1, -1])
    q.put(
      paint(
        lathe(
          [
            [0, 0.04],
            [0.05, 0.034],
            [0.085, 0.012],
            [0.09, 0],
          ].reverse(),
          24,
        ),
        '#ff5a4a',
      ),
      'br',
      [T(s * 0.8, 1.0, -3.095), [-HP, 0, 0], 1],
    ).add(cyl(0.105, 0.105, 0.05, 28, 0.012), BK, T(s * 0.8, 1.0, -3.08), [HP, 0, 0]);
  P.make(q, tg);
  P.gateK = (k) => (tg.rotation.x = 1.15 * k);
  P.stT.push(tg);
  // the lid: hinged at the roof edge, swings right up out of the way before anything is thrown in
  const LL = 1.4,
    la = Math.atan2(0.4, 1.24),
    ld = P.grp(0, 2.6 - HY, -2.44 - HZ, tg),
    lq = new B(tn),
    LM2 = mtx([0, 0, 0], [la, 0, 0]);
  {
    const at = (y, z) => LM2.clone().multiply(mtx([0, y, z])),
      sh = poly(
        [
          [-0.9, -0.02, 0.05],
          [0.9, -0.02, 0.05],
          [0.9, -1.24, 0.12],
          [-0.9, -1.24, 0.12],
        ],
        0.06,
      );
    lq.put(paint(ext(sh, 0.075, 0.03, 5, 14), GN), 'car', at(0, -0.055));
    for (const s of [1, -1])
      lq.put(paint(box(0.07, 1.02, 0.05, 0.02, 3), YE), 'car', at(-0.62, -0.11).multiply(mtx([s * 0.72, 0, 0])));
    for (const g of cycle(0.285, 0.066, 0.028))
      lq.put(paint(g, '#ffffff'), 'car', at(-0.6, -0.1).multiply(mtx([0, 0, 0], [0, Math.PI, 0])));
    lq.add(cyl(0.05, 0.05, 1.7, 24, 0.012), GR, 0, [0, 0, HP], 1, 'car').put(
      paint(box(0.5, 0.05, 0.07, 0.02, 3), YE),
      'car',
      at(-1.17, -0.13),
    );
  }
  P.make(lq, ld);
  P.hatchK = (k) => (ld.rotation.x = 1.72 * k);
  P.stT.push(ld);
  // scoop inside that sweeps the rubbish up
  const sc = P.grp(0, 2.06 - HY, -2.16 - HZ, tg),
    sq = new B(tn);
  sq.put(
    paint(
      side(
        poly(
          [
            [0.06, 0.05],
            [-0.06, 0.05],
            [-0.16, -0.42],
            [-0.02, -0.86],
            [0.16, -0.92],
            [0.06, -0.72],
            [0.02, -0.42],
          ],
          0.03,
        ),
        1.74,
        0.012,
        3,
        10,
      ),
      YE,
    ),
    'car',
  ).add(cyl(0.07, 0.07, 1.8, 28, 0.01), GR, 0, [0, 0, HP], 1, 'car');
  P.make(sq, sc);
  sc.userData.skip = 1;
  const J = P.junk(12, 0.9).map((o, i) => {
    const g = P.grp(((i % 4) / 3 - 0.5) * 1.05, 0.95 - HY + Math.floor(i / 4) * 0.11, -2.78 - HZ + ((i * 5) % 3) * 0.16, tg);
    g.add(o);
    g.visible = false;
    g.userData.skip = 1;
    return g;
  });
  {
    const f0 = P.fillK;
    P.fillK = (f) => {
      f0?.(f);
      J.forEach((g, i) => (g.visible = f * 14 > i + 0.1));
    };
  }
  // lift at the back: a comb on two arms
  const PV = [0, 1.3, -3.06],
    lf = P.grp(PV[0], PV[1] - HY, PV[2] - HZ, tg),
    l = new B(tn);
  lf.userData.skip = 1;
  for (const s of [1, -1])
    l.put(
      limb(
        [
          [s * 0.62, 0, 0],
          [s * 0.62, -0.1, -0.14],
          [s * 0.56, -0.24, -0.2],
        ],
        [0.052, 0.048, 0.044],
        GR,
        14,
        20,
      ),
      'car',
    ).add(cyl(0.08, 0.08, 0.12, 26, 0.015), YE, [s * 0.62, 0, 0], [0, 0, HP], 1, 'car');
  l.add(box(1.24, 0.16, 0.09, 0.035, 3), GR, [0, -0.28, -0.2], 0, 1, 'car');
  for (let i = 0; i < 7; i++) l.add(box(0.07, 0.12, 0.05, 0.015, 2), YE, [(i - 3) * 0.155, -0.17, -0.225], 0, 1, 'car');
  P.make(l, lf);
  P.grip = 1;
  P.tip = lf;
  P.hang = P.grp(0, 0, 0, lf);
  chase(
    P,
    [
      [0.5, 2.5, 1.66, '#ffae2a', 0],
      [-0.5, 2.5, 1.66, '#ffae2a', 2],
      [0.8, 2.7, -2.1, '#ffae2a', 1],
      [-0.8, 2.7, -2.1, '#ffae2a', 3],
      ...[-1.4, -0.6, 0.2].flatMap((z, i) => [
        [1.0, 2.68, z, '#ffae2a', i],
        [-1.0, 2.68, z, '#ffae2a', i + 2],
      ]),
    ],
    0.055,
    9,
    5,
  );
  Object.assign(P, { a: 0, at: 0, w: 0 });
  P.grab = [0, 0, -3.72 * U];
  P.binRot = Math.PI / 2;
  P.binFar = 1;
  P.reachK = (k) => {
    P.at = -0.1 * (1 - k);
  };
  P.at = -0.1;
  P.pose = (u, k, q) => {
    P.at = 1.05 * u + 1.02 * k + q * 0.11;
  };
  P.press = () => {
    P.pr = 1.6;
  };
  P.tick = (dt, t, S) => {
    const e = 1 - Math.exp(-dt * 9);
    P.a += (P.at - P.a) * e;
    lf.rotation.x = P.a;
    if (P.pr > 0) P.pr = Math.max(0, P.pr - dt);
    const u = P.pr > 0 ? 1 - P.pr / 1.6 : 0;
    sc.rotation.x = -0.12 + (u ? Math.sin(u * Math.PI) * 0.95 : 0);
  };
  P.hop = [0, 1.2 * U, -2.58 * U];
  P.cam = [0.8, 1.9, -2.5];
  P.out = [1.2, -3.0];
  P.tail = 3.4;
  P.back = 3.95;
  P.throwAt = [0, -3.3 * U - 0.62];
  P.throwH = 0.35;
  {
    const e = new B(tn);
    for (const z of [1.62, -0.62, -1.5]) fender(e, 0.92, z, 0.46, 0.58, 0.36, GR, 0.12, Math.PI - 0.12, 0.06);
    P.make(b);
    P.stT.push(P.inner.children.at(-1));
    P.stat.push(P.inner.children.at(-1));
    P.make(e);
  }
  return ends(P, wheel(0.46, 0.36, { rim: '#fdf4c9', hub: GN, sp: 6 }, tn), 1.62, [-0.62, -1.5]);
}
