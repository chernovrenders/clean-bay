import { vp } from './view.js';
// Farm animals: cows with calves, sheep with lambs, hens. They graze, stroll inside their pens, answer when touched, each in its own way.
import { THREE, MAT, Build, box, cyl, ball, cap, tube, loft, lathe, clamp, lerp, torus } from './kit.js';
const G3 = THREE.Group,
  HP = Math.PI / 2,
  C = (h) => new THREE.Color(h),
  sm = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
const h3 = (a, b, c) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const n3 = (x, y, z) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z),
    f = x - i,
    g = y - j,
    h = z - k,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g),
    w = h * h * (3 - 2 * h),
    L = (a, b, t) => a + (b - a) * t;
  return L(
    L(L(h3(i, j, k), h3(i + 1, j, k), u), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v),
    L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v),
    w,
  );
};
const node = (par, b, x = 0, y = 0, z = 0) => {
  const q = new G3();
  q.position.set(x, y, z);
  if (b) q.add(b.mesh());
  par.add(q);
  return q;
};
const lids = (P, hb, b, c) => {
  const [x, y, z, r, tilt] = b.eye;
  P.lids = [1, -1].map((q) => {
    const o = new Build().add(ball(r * 1.09, 3), c, 0, 0, [0.66, 1.1, 1.02], 'matte').mesh(false),
      e = new G3();
    e.add(o);
    e.position.set(q * (x + r * 0.06), y, z);
    e.rotation.y = q * tilt;
    e.visible = false;
    hb.add(e);
    return e;
  });
  P.nb = 1 + Math.random() * 3;
};
const eyes = (b, x, y, z, r, tilt = 0.25) =>
  ((b.eye = [x, y, z, r, tilt]), b)
    .both(ball(r, 3), '#ffffff', [x, y, z], [0, tilt, 0], [0.62, 1.1, 1])
    .both(ball(r * 0.72, 3), '#2a1c18', [x + r * 0.24, y, z + r * 0.22], [0, tilt, 0], [0.62, 1.12, 1])
    .both(ball(r * 0.24, 2), '#ffffff', [x + r * 0.6, y + r * 0.34, z + r * 0.52]);
const COWS = [
  ['#ffffff', '#33303a', '#f7a9b5'],
  ['#fff6ea', '#a5592c', '#f5b3a4'],
  ['#fff3dd', '#e0a45a', '#f7b7a8'],
  ['#ffffff', '#6b4a3a', '#f7a9b5'],
];
export function makeCow(coat = 0, calf = false) {
  const g = new G3(),
    P = g.userData,
    [W, S, K] = COWS[coat],
    s = coat * 13.7 + (calf ? 5 : 0),
    cw = C(W),
    cs = C(S),
    ck = C(K),
    c = new THREE.Color(),
    spot = (x, y, z) => {
      const X = x * 0.8 + z * 0.6,
        Z = z * 0.8 - x * 0.6,
        Y = y * 0.85 + X * 0.4,
        n =
          n3(X * 2.0 + s, Y * 1.9 + 3, Z * 1.8 + s) * 0.66 +
          n3(X * 4.3 + s, Y * 4.1, Z * 4.2 + 7) * 0.24 +
          n3(X * 9, Y * 9, Z * 9 + s) * 0.1;
      return c.copy(cw).lerp(cs, sm(0.505, 0.525, n));
    };
  const root = (P.root = node(g)),
    B = (P.body = node(root, null, 0, 1.12, 0));
  {
    const b = new Build();
    b.tint(
      loft(
        [
          [0, 0.16, -1.02, 0.03, 0.04],
          [0, 0.15, -0.98, 0.2, 0.2],
          [0, 0.1, -0.8, 0.37, 0.37],
          [0, 0.05, -0.45, 0.43, 0.41],
          [0, 0.0, -0.05, 0.475, 0.43],
          [0, 0.02, 0.38, 0.43, 0.42],
          [0, 0.08, 0.68, 0.335, 0.38],
          [0, 0.16, 0.84, 0.2, 0.25],
          [0, 0.18, 0.9, 0.03, 0.05],
        ],
        46,
        9,
      ),
      (x, y, z) => (y < -0.3 && z < 0.3 ? c.copy(cw).lerp(ck, sm(-0.32, -0.42, y) * 0.55) : spot(x, y, z)),
    );
    if (!calf) {
      b.add(
        loft(
          [
            [0, -0.34, -0.62, 0.08, 0.05],
            [0, -0.44, -0.56, 0.2, 0.15],
            [0, -0.46, -0.4, 0.23, 0.17],
            [0, -0.4, -0.22, 0.12, 0.09],
            [0, -0.36, -0.16, 0.03, 0.03],
          ],
          24,
          5,
        ),
        K,
        0,
        0,
        1,
        'matte',
      );
      for (const x of [0.085, -0.085])
        for (const z of [-0.5, -0.36]) b.add(cap(0.026, 0.05, 12), '#ee8d9d', [x, -0.625, z], 0, 1, 'matte');
    }
    B.add(b.mesh());
  }
  P.legs = [
    [0.25, 0.62],
    [-0.25, 0.62],
    [0.25, -0.68],
    [-0.25, -0.68],
  ].map(([x, z], i) => {
    const bk = i > 1,
      b = new Build();
    b.tint(
      loft(
        [
          [0, 0.16, bk ? 0.05 : 0, 0.13, 0.15],
          [0, -0.02, bk ? 0.05 : 0, 0.15, 0.185],
          [0, -0.28, bk ? 0.02 : 0, 0.108, 0.122],
          [0, -0.5, bk ? -0.05 : 0.01, 0.082, 0.09],
          [0, -0.72, bk ? -0.03 : 0, 0.066, 0.07],
          [0, -0.84, 0, 0.083, 0.088],
          [0, -0.9, 0.01, 0.088, 0.095],
        ],
        20,
        5,
      ),
      (X, Y, Z) => (Y < -0.42 ? cw : spot(X + x, Y, Z + z)),
    );
    b.add(
      loft(
        [
          [0, -0.895, 0.012, 0.088, 0.094],
          [0, -0.94, 0.018, 0.097, 0.106],
          [0, -1.03, 0.028, 0.106, 0.12],
          [0, -1.045, 0.028, 0.09, 0.1],
        ],
        20,
        3,
      ),
      '#4a3b38',
      0,
      0,
      1,
      'paint',
    ).add(box(0.012, 0.1, 0.03, 0.004), '#2b211f', [0, -0.985, 0.145]);
    return node(root, b, x, 1.09, z);
  });
  const nk = (P.neck = node(B, null, 0, 0.22, 0.74));
  P.soft = softNeck(B, (x, y, z) => spot(x, y, z));
  {
    const b = new Build();
    b.add(torus(0.206, 0.03, 6.2832, 44, 12), '#d2362f', 0, 0, [1, 1.12, 1.5]);
    P.band = node(B);
    P.band.add(b.mesh());
    P.band.children[0].position.set(0, 0, 0);
    const bell = (P.bell = node(
      P.band,
      new Build()
        .add(
          lathe(
            [
              [0, 0.16],
              [0.05, 0.155],
              [0.07, 0.12],
              [0.078, 0.06],
              [0.108, 0],
              [0.1, -0.005],
              [0, 0.02],
            ],
            24,
          ),
          '#ffc93a',
          0,
          0,
          1,
          'metal',
        )
        .add(ball(0.028, 2), '#b9832a', [0, -0.01, 0], 0, 1, 'metal'),
      0,
      -0.36,
      0.02,
    ));
    if (calf) bell.scale.setScalar(0.8);
  }
  const hd = (P.head = node(nk, null, 0, 0.44, 0.36)),
    hb = node(hd);
  {
    const b = new Build();
    b.tint(
      loft(
        [
          [0, 0.03, -0.17, 0.05, 0.05],
          [0, 0.04, -0.12, 0.155, 0.15],
          [0, 0.05, 0.02, 0.195, 0.185],
          [0, 0.01, 0.17, 0.165, 0.155],
          [0, -0.05, 0.3, 0.15, 0.125],
          [0, -0.09, 0.42, 0.175, 0.13],
          [0, -0.1, 0.52, 0.15, 0.11],
          [0, -0.1, 0.565, 0.05, 0.04],
        ],
        32,
        7,
      ),
      (x, y, z) => (z > 0.33 ? ck : Math.abs(x) < 0.055 + z * 0.1 ? cw : spot(x * 1.3, y + 1, z + 2)),
    );
    b.both(ball(0.024, 2), '#b05f6c', [0.072, -0.055, 0.553], 0, [1, 0.8, 0.5]).add(
      tube(
        [
          [-0.105, -0.15, 0.508],
          [0, -0.182, 0.548],
          [0.105, -0.15, 0.508],
        ],
        0.008,
        6,
        14,
      ),
      '#a8525f',
    );
    eyes(b, 0.152, 0.085, 0.155, 0.058, 0.55);
    b.both(
      tube(
        [
          [0.135, 0.15, 0.2],
          [0.172, 0.162, 0.15],
          [0.182, 0.15, 0.09],
        ],
        0.011,
        6,
        8,
      ),
      S,
    );
    b.add(
      loft(
        [
          [0, 0.2, -0.09, 0.06, 0.05],
          [0, 0.245, 0.0, 0.085, 0.045],
          [0, 0.2, 0.1, 0.055, 0.035],
          [0, 0.14, 0.15, 0.02, 0.015],
        ],
        16,
        5,
      ),
      coat === 0 ? '#33303a' : S,
      0,
      0,
      1,
      'matte',
    );
    if (!calf)
      b.both(
        loft(
          [
            [0.1, 0.17, -0.06, 0.045, 0.045],
            [0.18, 0.225, -0.06, 0.04, 0.04],
            [0.245, 0.31, -0.045, 0.028, 0.028],
            [0.25, 0.395, -0.02, 0.006, 0.006],
          ],
          14,
          5,
        ),
        ['#d9c39a', '#fff7e4'],
      );
    else b.both(ball(0.03, 2), '#e9d3ab', [0.095, 0.215, -0.06]);
    hb.add(b.mesh());
    lids(P, hb, b, coat === 0 ? '#33303a' : S);
    if (calf) hb.scale.setScalar(1.22);
  }
  P.ears = [1, -1].map((q) => {
    const e = node(
      hb,
      new Build()
        .tint(
          loft(
            [
              [0.0, 0, 0, 0.025, 0.035],
              [0.09, 0.01, 0, 0.032, 0.075],
              [0.2, -0.02, 0.01, 0.026, 0.072],
              [0.28, -0.06, 0.02, 0.006, 0.012],
            ],
            16,
            5,
          ),
          (x) => cs,
        )
        .add(
          loft(
            [
              [0.03, 0.0, 0.025, 0.01, 0.02],
              [0.1, 0.008, 0.034, 0.012, 0.045],
              [0.19, -0.02, 0.038, 0.01, 0.042],
              [0.24, -0.045, 0.036, 0.004, 0.01],
            ],
            12,
            4,
          ),
          '#f7b1b9',
          0,
          0,
          1,
          'matte',
        ),
      q * 0.145,
      0.135,
      -0.06,
    );
    e.scale.x = q;
    return e;
  });
  P.tail = node(
    B,
    new Build()
      .add(
        tube(
          [
            [0, 0, 0],
            [0, -0.04, -0.1],
            [0, -0.3, -0.14],
            [0, -0.62, -0.1],
          ],
          0.026,
          10,
          18,
        ),
        W,
        0,
        0,
        1,
        'matte',
      )
      .add(
        loft(
          [
            [0, -0.58, -0.11, 0.022, 0.022],
            [0, -0.68, -0.1, 0.06, 0.056],
            [0, -0.8, -0.09, 0.045, 0.042],
            [0, -0.88, -0.09, 0.006, 0.006],
          ],
          14,
          5,
        ),
        S,
        0,
        0,
        1,
        'matte',
      ),
    0,
    0.28,
    -0.96,
  );
  g.scale.setScalar(calf ? 0.66 : 1.12);
  Object.assign(P, { kind: calf ? 'calf' : 'cow', graze: 1.18, legL: 1.09, base: calf ? 0.66 : 1.12, r: calf ? 0.75 : 1.25 });
  return g;
}
// fleece: one skin pushed out into curls, so there are no loose balls
function fleece(rx, ry, rz, N, amp, seed = 0) {
  const g = new THREE.IcosahedronGeometry(1, 26),
    P = g.attributes.position,
    L = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N,
      a = i * 2.39996 + seed,
      r = Math.sqrt(1 - y * y);
    L.push([Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  const R = 2.15 / Math.sqrt(N);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i);
    let m = 9;
    for (const q of L) {
      const d = Math.hypot(q[0] - x, q[1] - y, q[2] - z);
      if (d < m) m = d;
    }
    const k = 1 + amp * Math.sqrt(Math.max(0, 1 - (m / R) * (m / R)));
    P.setXYZ(i, x * rx * k, y * ry * k, z * rz * k);
  }
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  const o = new Build().add(new THREE.BufferGeometry().copy(g).setAttribute('normal', P.clone()), '#fff').g.paint[0];
  o.deleteAttribute('normal');
  o.deleteAttribute('color');
  return o;
}
const weld = (g) => {
  // smooth normals over the shared corners
  const P = g.attributes.position,
    M = new Map(),
    N = new Float32Array(P.count * 3),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3(),
    key = (i) => Math.round(P.getX(i) * 2e3) + ',' + Math.round(P.getY(i) * 2e3) + ',' + Math.round(P.getZ(i) * 2e3);
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i);
    b.fromBufferAttribute(P, i + 1).sub(a);
    c.fromBufferAttribute(P, i + 2).sub(a);
    b.cross(c);
    for (let k = 0; k < 3; k++) {
      const q = key(i + k),
        v = M.get(q) || M.set(q, new THREE.Vector3()).get(q);
      v.add(b);
    }
  }
  for (let i = 0; i < P.count; i++) {
    a.copy(M.get(key(i))).normalize();
    N.set([a.x, a.y, a.z], i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return g;
};
const memo = {},
  wool = (k, f) => (memo[k] ||= weld(f()));
const SHEEP = [
  ['#fffaf0', '#4a4048'],
  ['#fff1da', '#f1c9a4'],
  ['#6a5850', '#3a302f'],
  ['#fffaf0', '#f3d3b5'],
];
export function makeSheep(coat = 0, lamb = false, ram = false) {
  const g = new G3(),
    P = g.userData,
    [F, K] = SHEEP[coat],
    lo = C(F).multiplyScalar(0.8),
    hi = C(F),
    c = new THREE.Color(),
    root = (P.root = node(g)),
    B = (P.body = node(root, null, 0, 0.74, 0));
  B.add(
    new Build()
      .tint(
        wool('body', () => fleece(0.39, 0.36, 0.56, 74, 0.105)),
        (x, y, z) =>
          c.copy(lo).lerp(hi, sm(-0.34, 0.1, y) * 0.85 + sm(0, 0.12, Math.hypot(x / 0.39, y / 0.36, z / 0.56) - 1) * 0.15),
      )
      .mesh(),
  );
  P.legs = [
    [0.17, 0.3],
    [-0.17, 0.3],
    [0.17, -0.32],
    [-0.17, -0.32],
  ].map(([x, z]) =>
    node(
      root,
      new Build()
        .add(
          loft(
            [
              [0, 0.06, 0, 0.075, 0.075],
              [0, -0.1, 0, 0.068, 0.07],
              [0, -0.28, 0, 0.05, 0.052],
              [0, -0.44, 0, 0.046, 0.05],
              [0, -0.49, 0.005, 0.053, 0.058],
            ],
            16,
            4,
          ),
          K,
          0,
          0,
          1,
          'matte',
        )
        .add(
          loft(
            [
              [0, -0.485, 0.006, 0.053, 0.058],
              [0, -0.53, 0.012, 0.06, 0.068],
              [0, -0.565, 0.016, 0.06, 0.07],
              [0, -0.57, 0.016, 0.05, 0.06],
            ],
            16,
            3,
          ),
          '#2e2627',
        ),
      x,
      0.57,
      z,
    ),
  );
  const nk = (P.neck = node(B, null, 0, 0.14, 0.44)),
    hd = (P.head = node(nk, null, 0, 0.1, 0.1)),
    b = new Build();
  b.add(
    loft(
      [
        [0, 0.02, -0.1, 0.05, 0.05],
        [0, 0.03, -0.04, 0.125, 0.13],
        [0, 0.02, 0.08, 0.128, 0.128],
        [0, -0.03, 0.2, 0.098, 0.094],
        [0, -0.06, 0.28, 0.078, 0.066],
        [0, -0.065, 0.315, 0.02, 0.02],
      ],
      26,
      6,
    ),
    K,
    0,
    0,
    1,
    'matte',
  );
  eyes(b, 0.098, 0.055, 0.115, 0.04, 0.5);
  b.both(ball(0.012, 2), '#241b1c', [0.026, -0.04, 0.312]).add(
    tube(
      [
        [-0.034, -0.088, 0.3],
        [0, -0.1, 0.314],
        [0.034, -0.088, 0.3],
      ],
      0.005,
      5,
      10,
    ),
    '#241b1c',
  );
  b.tint(
    wool('top', () => fleece(0.135, 0.1, 0.13, 20, 0.2, 2)),
    (x, y) => c.copy(lo).lerp(hi, sm(-0.08, 0.03, y)),
    [0, 0.135, -0.02],
  );
  if (ram)
    for (const q of [1, -1]) {
      const L = [];
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * 5.2,
          r = 0.155 - i * 0.0062;
        L.push([
          q * (0.12 + i * 0.0085),
          0.075 + Math.cos(a) * r,
          -0.03 - Math.sin(a) * r,
          0.046 - i * 0.0026,
          0.046 - i * 0.0026,
        ]);
      }
      b.add(loft(L, 14, 2), ['#b48a55', '#ead09c']);
    }
  hd.add(b.mesh());
  if (lamb) hd.scale.setScalar(1.25);
  P.ears = [1, -1].map((q) => {
    const e = node(
      hd,
      new Build()
        .add(
          loft(
            [
              [0, 0, 0, 0.016, 0.02],
              [0.06, 0.0, 0, 0.018, 0.042],
              [0.13, -0.03, 0.01, 0.014, 0.038],
              [0.175, -0.055, 0.015, 0.003, 0.006],
            ],
            14,
            4,
          ),
          K,
          0,
          0,
          1,
          'matte',
        )
        .add(
          loft(
            [
              [0.03, 0, 0.016, 0.004, 0.01],
              [0.07, -0.005, 0.02, 0.006, 0.024],
              [0.125, -0.03, 0.024, 0.003, 0.016],
            ],
            10,
            3,
          ),
          '#f3a9ae',
          0,
          0,
          1,
          'matte',
        ),
      q * 0.112,
      0.055,
      -0.01,
    );
    e.scale.x = q;
    return e;
  });
  P.tail = node(
    B,
    new Build().tint(
      wool('tail', () => fleece(0.075, 0.1, 0.075, 14, 0.18, 1)),
      () => hi,
      [0, -0.05, 0],
    ),
    0,
    0.06,
    -0.58,
  );
  g.scale.setScalar(lamb ? 0.68 : 1.22);
  Object.assign(P, { kind: lamb ? 'lamb' : 'sheep', graze: 1.02, legL: 0.57, base: lamb ? 0.68 : 1.22, r: lamb ? 0.5 : 0.85 });
  return g;
}
const HENS = [
  ['#ffffff', '#eadfce'],
  ['#c9682e', '#8a3d1c'],
  ['#f0bd6b', '#c98835'],
];
export function makeHen(coat = 0) {
  const g = new G3(),
    P = g.userData,
    [W, D] = HENS[coat],
    root = (P.root = node(g)),
    B = (P.body = node(root, null, 0, 0.3, 0)),
    b = new Build();
  b.add(
    loft(
      [
        [0, 0.26, -0.3, 0.01, 0.03],
        [0, 0.2, -0.27, 0.035, 0.085],
        [0, 0.1, -0.18, 0.105, 0.13],
        [0, 0.03, -0.04, 0.15, 0.155],
        [0, 0.04, 0.08, 0.138, 0.15],
        [0, 0.13, 0.16, 0.088, 0.105],
        [0, 0.24, 0.18, 0.06, 0.066],
      ],
      24,
      6,
    ),
    W,
    0,
    0,
    1,
    'matte',
  );
  for (let i = 0; i < 5; i++)
    b.add(
      loft(
        [
          [0, 0, 0, 0.012, 0.03],
          [0, 0.1, -0.05, 0.014, 0.046],
          [0, 0.19, -0.08, 0.01, 0.034],
          [0, 0.23, -0.085, 0.003, 0.006],
        ],
        10,
        4,
      ),
      i % 2 ? W : D,
      [(i - 2) * 0.022, 0.17, -0.255 + Math.abs(i - 2) * 0.012],
      [-0.35 - Math.abs(i - 2) * 0.14, 0, (i - 2) * -0.2],
      1,
      'matte',
    );
  B.add(b.mesh());
  const hd = (P.head = node(
    B,
    new Build()
      .add(
        loft(
          [
            [0, -0.06, -0.02, 0.055, 0.058],
            [0, 0.0, 0.0, 0.06, 0.062],
            [0, 0.05, 0.01, 0.05, 0.05],
            [0, 0.078, 0.012, 0.012, 0.012],
          ],
          20,
          5,
        ),
        W,
        0,
        0,
        1,
        'matte',
      )
      .add(
        loft(
          [
            [0, 0.0, 0.05, 0.02, 0.015],
            [0, -0.004, 0.09, 0.013, 0.01],
            [0, -0.012, 0.125, 0.002, 0.002],
          ],
          12,
          4,
        ),
        '#ffb02e',
      )
      .add(
        loft(
          [
            [0, 0.055, -0.045, 0.008, 0.02],
            [0, 0.098, -0.03, 0.013, 0.028],
            [0, 0.085, -0.004, 0.012, 0.016],
            [0, 0.115, 0.016, 0.013, 0.03],
            [0, 0.08, 0.045, 0.008, 0.018],
            [0, 0.066, 0.055, 0.003, 0.005],
          ],
          12,
          4,
        ),
        '#e5342b',
      )
      .both(ball(0.018, 2), '#e5342b', [0.012, -0.045, 0.058], 0, [0.7, 1.5, 0.7])
      .both(ball(0.0115, 2), '#1d1512', [0.046, 0.022, 0.03])
      .both(ball(0.0038, 1), '#ffffff', [0.054, 0.027, 0.035]),
    0,
    0.27,
    0.19,
  ));
  P.neck = new G3();
  P.w = [1, -1].map((q) => {
    const w = node(
      B,
      new Build().add(
        loft(
          [
            [0, 0.02, 0.1, 0.012, 0.035],
            [0.02, 0.01, 0.03, 0.026, 0.08],
            [0.026, 0.0, -0.08, 0.024, 0.078],
            [0.012, 0.03, -0.19, 0.01, 0.03],
            [0, 0.045, -0.22, 0.002, 0.004],
          ],
          14,
          5,
        ),
        D,
        0,
        0,
        1,
        'matte',
      ),
      q * 0.135,
      0.055,
      0.0,
    );
    w.scale.x = q;
    return w;
  });
  P.legs = [1, -1].map((q) => {
    const l = new Build().add(cyl(0.011, 0.013, 0.17, 9), '#ffab2e', [0, -0.085, 0]);
    for (const a of [-0.5, 0, 0.5, Math.PI])
      l.add(cap(0.009, 0.055, 6), '#ffab2e', [Math.sin(a) * 0.032, -0.165, Math.cos(a) * 0.032], [HP, 0, -a]);
    return node(root, l, q * 0.06, 0.175, 0.01);
  });
  P.tail = new G3();
  P.ears = [];
  g.scale.setScalar(1.25);
  Object.assign(P, { kind: 'hen', graze: 1, legL: 0.17, base: 1.25, r: 0.35 });
  return g;
}
// ---------- life
const herds = [];
const R = (a, b) => a + Math.random() * (b - a),
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const HERDS = herds;
const TRICK = {
  dino: ['hop', 'sway', 'roar', 'spin'],
  cow: ['hop', 'spin', 'sway'],
  calf: ['zoom', 'buck', 'hop'],
  sheep: ['zigzag', 'lap', 'boing', 'spin'],
  lamb: ['boing', 'zoom', 'lap'],
  hen: ['flap', 'zigzag'],
};
export function makePen(root, pen, list) {
  const L = list.map(([m, x, z], i) => {
    m.position.set(x, 0.03, z);
    root.add(m);
    const P = m.userData,
      T = P.dino && P.baby ? ['boing', 'zoom', 'lap', 'spin'] : TRICK[P.kind];
    return {
      m,
      P,
      x,
      z,
      h: R(0, 6),
      v: 0,
      st: 'graze',
      t: R(1, 6),
      tx: x,
      tz: z,
      s: R(0, 9),
      ph: 0,
      trick: T[i % T.length],
      say: -9,
      id: i,
      y: 0,
      k: null,
    };
  });
  const H = { root, pen, L };
  herds.push(H);
  return H;
}
export function tapHerd(x, y, cam, now, voice) {
  let b = null,
    H = null,
    m = 80;
  const v = new THREE.Vector3();
  for (const h of herds)
    if (h.on)
      for (const a of h.L) {
        if (!a.m.visible) continue;
        v.set(a.x, a.P.legL * a.P.base * 1.35, a.z);
        if (v.distanceTo(cam.position) > 60) continue;
        v.project(cam);
        if (v.z > 1) continue;
        const r = Math.hypot(((v.x + 1) / 2) * vp.w - x, ((1 - v.y) / 2) * vp.h - y);
        if (r < m) {
          m = r;
          b = a;
          H = h;
        }
      }
  if (b) greet(H, b, now, voice);
  return b;
}
export function greet(H, a, now, voice) {
  a.say = now;
  a.k = { n: a.trick, t: 0, h: a.h };
  voice(a, 0);
}
export function tickHerds(dt, t, cam, S, far, on) {
  for (const H of herds) {
    let v = H.root,
      vis = true;
    while (v) {
      if (!v.visible) vis = false;
      v = v.parent;
    }
    const [x0, x1, z0, z1] = H.pen;
    H.on = vis && Math.hypot(cam.position.x - (x0 + x1) / 2, cam.position.z - (z0 + z1) / 2) < far + 14;
    if (!H.on) {
      if (vis) H.L.forEach((a) => (a.m.visible = false));
      continue;
    }
    if (S.toot > t - 0.1 && t > (H.tt || 0) && Math.hypot(S.x - (x0 + x1) / 2, S.z - (z0 + z1) / 2) < 30) {
      H.tt = t + 4;
      on.toot?.(H, H.L[Math.floor(Math.random() * H.L.length)]);
    }
    for (const a of H.L) {
      const P = a.P,
        m = a.m,
        hen = P.kind === 'hen';
      m.visible = true;
      a.t -= dt;
      if (a.saylater && t > a.saylater) {
        a.say = t;
        a.saylater = 0;
      }
      let sp = 0,
        want = a.h,
        hop = 0,
        spin = 0,
        flap = 0,
        pitch = 0,
        roll = 0;
      if (a.k) {
        const k = a.k,
          q = (k.t += dt);
        const end = () => {
          a.k = null;
          a.st = 'look';
          a.t = R(1.5, 3);
        };
        if (k.n === 'hop') {
          hop =
            q < 1.2 ? Math.abs(Math.sin((q / 0.4) * Math.PI)) * (P.kind === 'cow' ? 0.34 : P.dino && !P.baby ? 0.5 : 0.42) : 0;
          pitch = q < 1.2 ? -Math.cos((q / 0.4) * Math.PI) * 0.07 : 0;
          if (q > 1.4) end();
        } else if (k.n === 'boing') {
          hop = q < 1.8 ? Math.abs(Math.sin((q / 0.3) * Math.PI)) * 0.55 : 0;
          sp = 1.1;
          want = k.h + Math.sin(q * 5) * 0.7;
          if (q > 1.8) end();
        } else if (k.n === 'spin') {
          a.h = k.h + sm(0, 1.3, q) * 6.2832;
          want = a.h;
          hop = Math.abs(Math.sin((q / 0.325) * Math.PI)) * 0.16;
          if (q > 1.3) end();
        } else if (k.n === 'sway') {
          roll = Math.sin(q * 7) * 0.16 * Math.sin((q / 2) * Math.PI);
          hop = Math.abs(Math.sin(q * 7)) * 0.06;
          if (q > 2) end();
        } else if (k.n === 'zoom') {
          sp = 4.4 * (1 - sm(2, 2.6, q));
          if (!k.p || Math.hypot(k.p[0] - a.x, k.p[1] - a.z) < 0.8) k.p = [R(x0 + 1, x1 - 1), R(z0 + 1, z1 - 1)];
          want = Math.atan2(k.p[0] - a.x, k.p[1] - a.z);
          if (q > 2.6) end();
        } else if (k.n === 'buck') {
          hop = q < 1.5 ? Math.abs(Math.sin((q / 0.3) * Math.PI)) * 0.25 : 0;
          pitch = q < 1.5 ? Math.max(0, Math.sin((q / 0.3) * Math.PI)) * 0.42 : 0;
          sp = 1.2;
          if (q > 1.6) end();
        } else if (k.n === 'zigzag') {
          sp = hen ? 2.2 : 3.4;
          const X = (x0 + x1) / 2,
            Z = (z0 + z1) / 2;
          k.d ??= Math.atan2(X - a.x, Z - a.z);
          want = k.d + (Math.sin(q * 6) > 0 ? 0.8 : -0.8);
          hop = Math.abs(Math.sin(q * 9)) * 0.1;
          flap = hen ? 1 : 0;
          if (q > 1.9) end();
        } else if (k.n === 'lap') {
          const X = (x0 + x1) / 2,
            Z = (z0 + z1) / 2,
            d = Math.hypot(a.x - X, a.z - Z);
          sp = 3.6;
          want = Math.atan2(a.x - X, a.z - Z) + HP + clamp((d - Math.min(x1 - x0, z1 - z0) * 0.3) * 0.5, -0.7, 0.7);
          hop = Math.abs(Math.sin(q * 10)) * 0.09;
          if (q > 3) end();
        } else if (k.n === 'roar') {
          pitch = Math.sin(Math.min(1, q / 1.6) * Math.PI) * -0.16;
          roll = Math.sin(q * 38) * 0.012 * (q < 1.5 ? 1 : 0);
          if (q > 1.7) end();
        } else if (k.n === 'flap') {
          flap = 1;
          hop = Math.sin(Math.min(1, q / 1.2) * Math.PI) * 0.8;
          sp = 1.2;
          if (q > 1.25) end();
        }
      } else {
        if (a.t < 0) {
          const r = Math.random();
          a.st = r < 0.45 ? 'graze' : r < 0.78 ? 'walk' : 'look';
          a.t = a.st === 'walk' ? R(3, 7) : R(3, 8);
          if (a.st === 'walk') {
            a.tx = R(x0 + P.r, x1 - P.r);
            a.tz = R(z0 + P.r, z1 - P.r);
          }
        }
        if (a.st === 'walk') {
          const d = Math.hypot(a.tx - a.x, a.tz - a.z);
          sp = P.dino && !P.baby ? 0.9 : hen ? 0.55 : P.kind === 'calf' || P.kind === 'lamb' ? 0.85 : 0.62;
          want = Math.atan2(a.tx - a.x, a.tz - a.z);
          if (d < 0.4) a.t = 0;
        }
      }
      // keep apart, keep inside, and never under the wheels
      for (const e of H.L)
        if (e !== a) {
          const dx = a.x - e.x,
            dz = a.z - e.z,
            r = Math.hypot(dx, dz) || 0.01,
            k = (P.r + e.P.r) * 0.92;
          if (r < k) {
            const q = (k - r) * Math.min(1, dt * 5);
            a.x += (dx / r) * q;
            a.z += (dz / r) * q;
          }
        }
      {
        const s = Math.sin(S.h),
          c = Math.cos(S.h),
          dx = a.x - S.x,
          dz = a.z - S.z,
          f = dx * s + dz * c,
          r = dx * c - dz * s,
          W2 = 1.55 + P.r,
          L2 = 4.1 + P.r;
        if (Math.abs(f) < L2 && Math.abs(r) < W2 && S.y < 3 && !S.hov) {
          const q = W2 * (r < 0 ? -1 : 1) - r;
          a.x += c * q;
          a.z -= s * q;
          if (!a.k) a.k = { n: 'zoom', t: 0, h: a.h };
        }
      }
      a.v = lerp(a.v, sp, Math.min(1, dt * 5));
      a.h += clamp(wrap(want - a.h), -1, 1) * Math.min(1, dt * (sp > 2 ? 9 : 2.6));
      if (a.v > 0.02) {
        a.x += Math.sin(a.h) * a.v * dt;
        a.z += Math.cos(a.h) * a.v * dt;
      }
      a.x = clamp(a.x, x0 + P.r, x1 - P.r);
      a.z = clamp(a.z, z0 + P.r, z1 - P.r);
      const run = clamp((a.v - 1.4) / 1.6, 0, 1),
        L = P.legL * P.base;
      a.ph += ((a.v * dt) / L) * (1.55 - run * 0.55);
      m.position.set(a.x, 0.03 + hop + run * Math.abs(Math.sin(a.ph)) * 0.07 * P.base, a.z);
      m.rotation.y = a.h;
      const amp = clamp(a.v * 0.9, 0, 0.46) + run * 0.2,
        O = P.legs.length === 4 ? (run > 0.5 ? [0, 0.5, 3.3, 3.8] : [0, Math.PI, Math.PI, 0]) : [0, Math.PI];
      P.legs.forEach((l, i) => {
        l.rotation.x =
          Math.sin(a.ph + O[i]) * amp * (hen ? 1.5 : 1) + (hop > 0.05 ? (i < 2 ? -0.35 : 0.35) * Math.min(1, hop * 4) : 0);
      });
      P.root.rotation.x = -pitch + run * Math.sin(a.ph + 0.8) * 0.07;
      P.root.rotation.z = roll;
      P.body.rotation.z = Math.sin(a.ph) * amp * 0.06;
      P.body.position.y = P.y0 ??= P.body.position.y;
      const gz = (a.gz = lerp(a.gz || 0, a.st === 'graze' && !a.k ? 1 : 0, Math.min(1, dt * 2.2))),
        q = t - a.say,
        sing = q >= 0 && q < 0.8 ? Math.sin((q / 0.8) * Math.PI) : 0,
        near = Math.hypot(S.x - a.x, S.z - a.z),
        lk =
          a.st === 'look' && near < 24
            ? clamp(wrap(Math.atan2(S.x - a.x, S.z - a.z) - a.h), -0.8, 0.8)
            : Math.sin(t * 0.5 + a.s) * 0.22;
      if (hen) {
        const pk = gz * Math.max(0, Math.sin(t * 4.2 + a.s)) > 0.4 ? 1 : 0;
        a.pk = lerp(a.pk || 0, pk, Math.min(1, dt * 14));
        P.body.rotation.x = a.pk * 0.75;
        P.head.rotation.x = a.pk * 0.5 - sing * 0.5;
        P.head.position.z = 0.19 + Math.max(0, Math.sin(a.ph * 2)) * 0.035 * clamp(a.v * 2, 0, 1);
        P.w.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * flap * (0.7 + Math.sin(t * 30) * 0.8)));
      } else {
        const lamb = P.kind === 'sheep' || P.kind === 'lamb';
        P.neck.rotation.x = gz * (P.gr ?? (lamb ? 0.95 : 1.12)) - sing * 0.35 + Math.sin(a.ph * 2) * amp * 0.1;
        P.neck.rotation.y = lk * 0.5 * (1 - gz);
        P.head.rotation.x =
          gz * (lamb ? 0.15 : 0.12) -
          sing * 0.3 +
          (gz > 0.7 ? Math.sin(t * 6 + a.s) * 0.05 : 0) +
          (a.st === 'look' && !lamb ? Math.sin(t * 5 + a.s) * 0.02 : 0);
        P.head.rotation.y = lk * 0.6 * (1 - gz);
        P.head.rotation.z = Math.sin(t * 0.7 + a.s) * 0.05;
      }
      if (P.soft) bendNeck(P);
      if (P.lids) {
        if (t > P.nb + 0.15) P.nb = t + 1.2 + Math.random() * 3.5;
        const c = t > P.nb;
        for (const l of P.lids) l.visible = c;
      }
      P.ears.forEach((e, i) => {
        const f = Math.max(0, Math.sin(t * 1.3 + a.s + i * 2.1) - 0.86) * 5;
        e.rotation.z = (i ? -1 : 1) * (0.05 + f * 0.35 * Math.sin(t * 28) + sing * 0.25);
      });
      {
        const w = Math.sin(t * 0.37 + a.s * 3),
          k = (w > 0.15 ? 1 : 0.22) + (sing > 0 ? 0.9 : 0);
        P.tail.rotation.z = Math.sin(t * (w > 0.15 ? 5.2 : 1.7) + a.s) * 0.52 * k + run * Math.sin(t * 16) * 0.3;
      }
      P.tail.rotation.x = P.dino ? 0 : -run * 0.7;
      if (P.tail2) {
        P.tail.rotation.z = 0;
        P.tail.rotation.y = Math.sin(t * 1.5 + a.s) * 0.2;
        P.tail2.rotation.y = Math.sin(t * 1.5 + a.s - 0.9) * 0.38;
      }
      if (P.jaw) P.jaw.rotation.x = sing * 0.62 + Math.max(0, Math.sin(t * 0.9 + a.s)) * 0.06;
      if (P.arms)
        P.arms.forEach(
          (e, i) => (e.rotation.x = -0.2 + Math.sin(t * 2.2 + a.s + i) * 0.14 - sing * 0.9 * Math.abs(Math.sin(t * 12 + i))),
        );
      if (P.bell)
        P.bell.rotation.set(
          -P.neck.rotation.x * 0.8 + Math.sin(a.ph * 2) * 0.3 * clamp(a.v, 0, 1) + hop * 0.6,
          0,
          Math.sin(t * 9) * hop * 0.8,
        );
    }
  }
}

// a neck without joints: it starts deep inside the shoulders and always arrives at the head along the head's own direction
const NN = 18,
  NM = 26;
function softNeck(B, col) {
  const V = (NN + 1) * (NM + 1),
    p = new Float32Array(V * 3),
    n = new Float32Array(V * 3),
    c = new Float32Array(V * 3),
    I = [],
    g = new THREE.BufferGeometry();
  for (let i = 0; i <= NN; i++)
    for (let j = 0; j <= NM; j++) {
      const u = i / NN,
        a = (j / NM) * 6.28318;
      col(Math.cos(a) * 0.22, 0.1 + u * 0.5 + Math.sin(a) * 0.2, 0.55 + u * 0.55).toArray(c, (i * (NM + 1) + j) * 3);
      if (i < NN && j < NM) {
        const q = i * (NM + 1) + j;
        I.push(q, q + 1, q + NM + 1, q + 1, q + NM + 2, q + NM + 1);
      }
    }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setIndex(I);
  const m = new THREE.Mesh(g, MAT.matte);
  m.name = 'matte';
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  B.add(m);
  return m;
}
const _a = new THREE.Vector3(),
  _b = new THREE.Vector3(),
  _ta = new THREE.Vector3(),
  _tb = new THREE.Vector3(),
  _p = new THREE.Vector3(),
  _t = new THREE.Vector3(),
  _x = new THREE.Vector3(),
  _u = new THREE.Vector3(),
  _k = new THREE.Vector3(),
  _m4 = new THREE.Matrix4();
export function bendNeck(P) {
  const nk = P.neck,
    hd = P.head,
    G = P.soft.geometry.attributes,
    p = G.position.array,
    n = G.normal.array;
  nk.updateMatrix();
  _a.set(0, 0.015, 0.4);
  _b.copy(hd.position);
  _k.copy(_b).normalize();
  _b.addScaledVector(_k, 0.02).applyMatrix4(nk.matrix);
  _k.transformDirection(nk.matrix);
  const d = _a.distanceTo(_b);
  _ta.set(0, 0.1, d * 0.46).add(_a);
  _tb
    .copy(_k)
    .multiplyScalar(-d * 0.3)
    .add(_b);
  for (let i = 0; i <= NN; i++) {
    const u = i / NN,
      v = 1 - u;
    _p.set(0, 0, 0)
      .addScaledVector(_a, v * v * v)
      .addScaledVector(_ta, 3 * v * v * u)
      .addScaledVector(_tb, 3 * v * u * u)
      .addScaledVector(_b, u * u * u);
    _t.copy(_ta)
      .sub(_a)
      .multiplyScalar(3 * v * v)
      .addScaledVector(_x.copy(_tb).sub(_ta), 6 * v * u)
      .addScaledVector(_x.copy(_b).sub(_tb), 3 * u * u)
      .normalize();
    _x.set(1, 0, 0).addScaledVector(_t, -_t.x).normalize();
    _u.crossVectors(_t, _x);
    const s = u * u * (3 - 2 * u),
      w = 0.375 - 0.215 * s,
      h = 0.395 - 0.205 * s;
    for (let j = 0; j <= NM; j++) {
      const a = (j / NM) * 6.28318,
        C1 = Math.cos(a),
        S1 = Math.sin(a),
        o = (i * (NM + 1) + j) * 3,
        l = 1 / Math.hypot(C1 / w, S1 / h);
      for (let k = 0; k < 3; k++) {
        const X = _x.getComponent(k),
          Y = _u.getComponent(k);
        p[o + k] = _p.getComponent(k) + X * C1 * w + Y * S1 * h;
        n[o + k] = ((X * C1) / w + (Y * S1) / h) * l;
      }
    }
    if (i === 12) {
      _m4.makeBasis(_x, _u, _t);
      P.band.quaternion.setFromRotationMatrix(_m4);
      P.band.position.copy(_p);
      P.band.scale.setScalar(((w + h) / 2 / 0.206) * 1.0);
    }
  }
  G.position.needsUpdate = G.normal.needsUpdate = true;
}
// goats: short coat, a beard, horns that curve back
const GOAT = [
  ['#fffaf2', '#e2d6c6', '#8a7a6a'],
  ['#a8683a', '#7a4526', '#4a3426'],
  ['#8f8f98', '#ffffff', '#4a4a55'],
];
export function makeGoat(coat = 0, kid = false) {
  const g = new G3(),
    P = g.userData,
    [F, D, K] = GOAT[coat],
    root = (P.root = node(g)),
    B = (P.body = node(root, null, 0, 0.8, 0)),
    cA = C(F),
    cB = C(D),
    cc = new THREE.Color(),
    hide = (x, y, z) => cc.copy(cA).lerp(cB, coat === 2 ? sm(0.05, -0.1, y) : sm(0.16, 0.24, y) * 0.75);
  B.add(
    new Build()
      .tint(
        loft(
          [
            [0, 0.04, -0.62, 0.05, 0.06],
            [0, 0.05, -0.54, 0.19, 0.22],
            [0, 0.02, -0.36, 0.27, 0.29],
            [0, -0.03, -0.04, 0.295, 0.31],
            [0, 0.0, 0.26, 0.265, 0.3],
            [0, 0.06, 0.44, 0.2, 0.25],
            [0, 0.12, 0.54, 0.08, 0.1],
          ],
          30,
          7,
        ),
        hide,
        0,
        0,
        1,
        'matte',
      )
      .mesh(),
  );
  P.legs = [
    [0.155, 0.32],
    [-0.155, 0.32],
    [0.165, -0.4],
    [-0.165, -0.4],
  ].map(([x, z], i) =>
    node(
      root,
      new Build()
        .tint(
          loft(
            [
              [0, 0.12, 0, 0.1, 0.125],
              [0, -0.04, 0.0, 0.082, 0.1],
              [0, -0.24, i > 1 ? -0.035 : 0, 0.052, 0.06],
              [0, -0.44, i > 1 ? -0.01 : 0, 0.04, 0.044],
              [0, -0.6, 0.005, 0.044, 0.05],
            ],
            18,
            5,
          ),
          (x2, y) => cc.copy(cA).lerp(C(K), sm(-0.2, -0.42, y) * 0.7),
          0,
          0,
          1,
          'matte',
        )
        .add(
          loft(
            [
              [0, -0.585, 0.006, 0.046, 0.052],
              [0, -0.64, 0.014, 0.056, 0.066],
              [0, -0.685, 0.018, 0.058, 0.07],
              [0, -0.69, 0.018, 0.05, 0.06],
            ],
            16,
            3,
          ),
          '#2e2627',
        ),
      x,
      0.69,
      z,
    ),
  );
  const nk = (P.neck = node(B, null, 0, 0.14, 0.42));
  nk.add(
    new Build()
      .tint(
        loft(
          [
            [0, -0.14, -0.16, 0.1, 0.14],
            [0, -0.02, 0.0, 0.155, 0.2],
            [0, 0.16, 0.13, 0.118, 0.145],
            [0, 0.32, 0.22, 0.095, 0.11],
            [0, 0.4, 0.25, 0.05, 0.06],
          ],
          24,
          6,
        ),
        hide,
        0,
        0,
        1,
        'matte',
      )
      .mesh(),
  );
  const hd = (P.head = node(nk, null, 0, 0.36, 0.24)),
    b = new Build();
  b.tint(
    loft(
      [
        [0, 0.04, -0.1, 0.05, 0.05],
        [0, 0.05, -0.04, 0.112, 0.115],
        [0, 0.03, 0.08, 0.112, 0.11],
        [0, -0.03, 0.21, 0.08, 0.076],
        [0, -0.055, 0.3, 0.066, 0.058],
        [0, -0.06, 0.345, 0.02, 0.02],
      ],
      26,
      6,
    ),
    (x, y, z) => cc.copy(cA).lerp(C(coat === 2 ? D : K), sm(0.2, 0.3, z) * 0.6),
    0,
    0,
    1,
    'matte',
  );
  eyes(b, 0.088, 0.06, 0.105, 0.038, 0.5);
  b.both(ball(0.012, 2), '#241b1c', [0.026, -0.04, 0.335]).add(
    tube(
      [
        [-0.036, -0.085, 0.318],
        [0, -0.098, 0.336],
        [0.036, -0.085, 0.318],
      ],
      0.005,
      5,
      10,
    ),
    '#241b1c',
  );
  for (const q of [1, -1])
    b.add(
      loft(
        kid
          ? [
              [q * 0.045, 0.13, -0.02, 0.024, 0.024],
              [q * 0.055, 0.19, -0.04, 0.016, 0.016],
              [q * 0.06, 0.225, -0.055, 0.005, 0.005],
            ]
          : [
              [q * 0.045, 0.12, -0.02, 0.034, 0.04],
              [q * 0.062, 0.25, -0.05, 0.029, 0.034],
              [q * 0.085, 0.38, -0.15, 0.023, 0.026],
              [q * 0.115, 0.44, -0.29, 0.015, 0.017],
              [q * 0.14, 0.42, -0.4, 0.004, 0.005],
            ],
        14,
        5,
      ),
      ['#8a7458', '#cdb78f'],
      0,
      0,
      1,
      'matte',
    );
  if (!kid)
    b.tint(
      loft(
        [
          [0, -0.1, 0.235, 0.04, 0.03],
          [0, -0.19, 0.245, 0.036, 0.026],
          [0, -0.29, 0.235, 0.018, 0.014],
          [0, -0.34, 0.225, 0.003, 0.003],
        ],
        14,
        5,
      ),
      () => C(coat === 1 ? K : D),
      0,
      0,
      1,
      'matte',
    );
  hd.add(b.mesh());
  if (kid) hd.scale.setScalar(1.22);
  P.ears = [1, -1].map((q) => {
    const e = node(
      hd,
      new Build()
        .add(
          loft(
            [
              [0, 0, 0, 0.014, 0.02],
              [0.07, 0.012, 0, 0.018, 0.046],
              [0.16, -0.005, 0.012, 0.013, 0.038],
              [0.215, -0.03, 0.015, 0.003, 0.006],
            ],
            14,
            4,
          ),
          F,
          0,
          0,
          1,
          'matte',
        )
        .add(
          loft(
            [
              [0.03, 0.002, 0.016, 0.004, 0.01],
              [0.08, 0.01, 0.022, 0.006, 0.026],
              [0.15, -0.004, 0.026, 0.003, 0.016],
            ],
            10,
            3,
          ),
          '#f3a9ae',
          0,
          0,
          1,
          'matte',
        ),
      q * 0.1,
      0.075,
      -0.02,
    );
    e.scale.x = q;
    return e;
  });
  P.tail = node(
    B,
    new Build().add(
      loft(
        [
          [0, -0.02, 0.02, 0.035, 0.03],
          [0, 0.07, -0.05, 0.05, 0.036],
          [0, 0.17, -0.08, 0.03, 0.024],
          [0, 0.22, -0.085, 0.004, 0.004],
        ],
        14,
        4,
      ),
      D,
      0,
      0,
      1,
      'matte',
    ),
    0,
    0.13,
    -0.6,
  );
  g.scale.setScalar(kid ? 0.7 : 1.12);
  Object.assign(P, { kind: 'goat', graze: 1.05, gr: 1.35, legL: 0.69, base: kid ? 0.7 : 1.12, r: kid ? 0.5 : 0.85 });
  return g;
}
TRICK.goat = ['boing', 'buck', 'boing', 'spin', 'zigzag'];
