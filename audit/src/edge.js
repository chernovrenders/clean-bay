// The end of every map is something you can see: a low fence that fits the place, instead of an invisible wall.
import { THREE, Build, box, cyl, ball, torus, loft } from './kit.js';
import { SEA, S2 } from './world.js';
const HP = Math.PI / 2,
  STEP = 3.2;
const KIND = {
  town: (o) => {
    const b = new Build();
    b.add(box(0.26, 1.02, 0.26, 0.06, 2), '#fff3dc', [0, 0.46, 0]).add(ball(0.19, 2), '#ffc21f', [0, 1.1, 0]);
    if (o) return b;
    for (const y of [0.38, 0.78]) b.add(cyl(0.055, 0.055, STEP - 0.2, 12), '#2f9c8a', [STEP / 2, y, 0], [0, 0, HP]);
    for (let i = 1; i < 6; i++) b.add(cyl(0.032, 0.032, 0.46, 8), '#2f9c8a', [(i * STEP) / 6, 0.58, 0]);
    return b;
  },
  farm: (o) => {
    const b = new Build();
    b.add(
      loft(
        [
          [0, -0.3, 0, 0.13, 0.13],
          [0.01, 0.5, 0.01, 0.12, 0.12],
          [0, 1.1, 0, 0.11, 0.11],
        ],
        12,
        2,
      ),
      '#a8713f',
      [0, 0, 0],
      0,
      1,
      'matte',
    );
    if (o) return b;
    for (const [y, r] of [
      [0.42, 0.03],
      [0.84, -0.03],
    ])
      b.add(
        loft(
          [
            [-0.12, y - r, 0.09, 0.066, 0.074],
            [STEP / 2, y, 0.1, 0.072, 0.066],
            [STEP + 0.1, y + r, 0.09, 0.066, 0.072],
          ],
          10,
          3,
        ),
        '#c08a52',
        [0, 0, 0],
        0,
        1,
        'matte',
      );
    return b;
  },
  winter: (o) => {
    const b = new Build();
    b.add(box(0.26, 1.02, 0.26, 0.06, 2), '#c9564a', [0, 0.46, 0]).add(
      loft(
        [
          [0, 0.96, 0, 0.17, 0.17],
          [0, 1.04, 0, 0.19, 0.19],
          [0, 1.14, 0, 0.1, 0.1],
        ],
        14,
        3,
      ),
      '#ffffff',
      [0, 0, 0],
      0,
      1,
      'matte',
    );
    if (o) return b;
    for (const y of [0.38, 0.78])
      b.add(box(STEP - 0.2, 0.13, 0.08, 0.03, 2), '#e8d8c0', [STEP / 2, y, 0]).add(
        box(STEP - 0.24, 0.06, 0.13, 0.03, 2),
        '#ffffff',
        [STEP / 2, y + 0.085, 0],
        0,
        1,
        'matte',
      );
    return b;
  },
  mount: (o) => KIND.farm(o),
  space: (o) => {
    const b = new Build();
    b.add(
      loft(
        [
          [0, -0.2, 0, 0.2, 0.2],
          [0, 0.25, 0, 0.11, 0.11],
          [0, 0.95, 0, 0.08, 0.08],
        ],
        14,
        3,
      ),
      '#6d62c4',
    ).add(ball(0.2, 2), '#7dfff0', [0, 1.12, 0], 0, 1, 'neon');
    if (o) return b;
    for (const y of [0.45, 0.75])
      b.add(cyl(0.035, 0.035, STEP - 0.16, 10), y < 0.5 ? '#ff9be0' : '#7dfff0', [STEP / 2, y, 0], [0, 0, HP], 1, 'neon');
    return b;
  },
};
export function makeEdge(k, W, hill) {
  const g = new THREE.Group(),
    B = KIND[k](),
    post = KIND[k](1),
    ends = [],
    big = !!W.paths.bridge,
    mx = W.paths.east ? 216 : W.paths.far ? 150 : 86,
    m = 1.62,
    L = [];
  L.push([-84 - m, SEA - 5, -84 - m, -64 - m], [-84 - m, -64 - m, mx + m, -64 - m], [mx + m, -64 - m, mx + m, SEA - 5]);
  if (big) L.push([96 + m, S2 + 5, 96 + m, 258 + m], [96 + m, 258 + m, -96 - m, 258 + m], [-96 - m, 258 + m, -96 - m, S2 + 5]);
  for (const [x0, z0, x1, z1] of L) {
    const d = Math.hypot(x1 - x0, z1 - z0),
      n = Math.round(d / STEP),
      a = Math.atan2(-(z1 - z0), x1 - x0);
    for (let c = 0; c < n; c += 14) {
      const I = [];
      let gap = 1;
      for (let i = c; i < Math.min(n, c + 14); i++) {
        const x = x0 + ((x1 - x0) * i) / n,
          z = z0 + ((z1 - z0) * i) / n,
          X = x + (x1 - x0) / n / 2,
          Z = z + (z1 - z0) / n / 2;
        if (
          W.boxes.some((b) => Math.abs(b.x - X) < b.hx + 1.9 && Math.abs(b.z - Z) < b.hz + 1.9) ||
          W.circles.some((b) => Math.hypot(b.x - X, b.z - Z) < b.r + (b.r > 1.2 ? 1.7 : 1.1))
        ) {
          if (!gap) ends.push([x, z, a]);
          gap = 1;
          continue;
        }
        gap = 0;
        I.push([x, z, a]);
      }
      if (I.length) g.add(B.inst(I, true));
    }
  }
  if (ends.length) g.add(post.inst(ends, true));
  return g;
}
