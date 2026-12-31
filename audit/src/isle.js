// The bridge, the little town on the other shore and the jump ground of the eastern block.
import {
  LOD,
  THREE,
  MAT,
  Build,
  poly,
  ext,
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
  rr,
  pick,
  ground,
} from './kit.js';
import { breakable } from './breaks.js';
import { deckY, deckS, BR, S2, SEA } from './world.js';
const HP = Math.PI / 2;
// a finished Build turned round Y and moved, added to another one
const put = (b, q, ang, x = 0, y = 0, z = 0) => {
  const G = q.geos(),
    m = new THREE.Matrix4().makeRotationY(ang).setPosition(x, y, z);
  for (const k in G) b.raw(G[k].index ? G[k].toNonIndexed().applyMatrix4(m) : G[k].applyMatrix4(m), k);
  return b;
};
const flatIx = (b) => {
  for (const k in b.g)
    b.g[k] = b.g[k].map((g) => {
      const q = g.index ? g.toNonIndexed() : g;
      for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(a)) q.deleteAttribute(a);
      return q;
    });
  return b;
};

// ---------- tall narrow houses with the gable to the street
const HT = [
  // width, depth, wall height, roof height, walls, trim, roof, tiles, front, door
  [6.2, 7, 7.4, 3.2, ['#3f7cc0', '#6aa5e0'], '#ffffff', '#b5472c', '#cf5a38', 'step', '#ffcf3f'],
  [6.8, 7, 5.2, 3.4, ['#7accb0', '#a9e4cd'], '#ffffff', '#41557c', '#566c96', 'plain', '#e5604d'],
  [6.0, 7, 8.8, 3.0, ['#e8604f', '#f78873'], '#fff3e2', '#41557c', '#566c96', 'step', '#2f6f92'],
  [7.2, 7, 5.4, 3.6, ['#fff0d2', '#fffaf0'], '#8a5433', '#b5472c', '#cf5a38', 'frame', '#3f8f5a'],
  [6.2, 7, 6.6, 3.2, ['#f0b02c', '#ffcf5e'], '#ffffff', '#5b4a72', '#74628c', 'bell', '#3a6fc4'],
];
const HP2 = []; // [type, x, z, rot]
function house([w, d, h, rh, wall, trim, rf, tile, kind, door], X) {
  const { win, doorG, CREAM } = X,
    b = new Build(),
    fz = d / 2;
  b.add(box(w, h, d, 0.08), wall, [0, h / 2, 0]).add(box(w + 0.14, 0.55, d + 0.14, 0.06), '#a9a7b4', [0, 0.27, 0]);
  const a = Math.atan2(rh, w / 2),
    e = 0.42,
    L = (w / 2 + e) / Math.cos(a),
    front = kind === 'step' || kind === 'bell',
    z0 = -d / 2 - 0.35,
    z1 = front ? d / 2 - 0.36 : d / 2 + 0.38,
    zl = z1 - z0,
    zc = (z0 + z1) / 2,
    wc = typeof wall === 'string' ? wall : wall[1];
  b.add(
    ext(
      poly([
        [-w / 2, 0],
        [w / 2, 0],
        [0, rh],
      ]),
      d - 0.1,
      0.02,
      1,
    ),
    wc,
    [0, h - 0.02, -0.02],
  );
  if (front) {
    // parapet that rises above the roof
    const P = [];
    if (kind === 'step') {
      const n = 4;
      for (let i = 0; i < n; i++) {
        const x = w / 2 + 0.1 - (i * (w / 2 - 0.45)) / (n - 1),
          y = ((i + 1) * (rh + 0.55)) / n;
        if (i) P.push([x, (i * (rh + 0.55)) / n]);
        else P.push([x, 0]);
        P.push([x, y]);
      }
    } else
      P.push(
        [w / 2 + 0.1, 0],
        [w / 2 + 0.1, 0.7, 0.1],
        [w / 2 - 0.5, 1.0, 0.5],
        [w / 2 - 1.1, 1.5, 0.7],
        [1.15, 2.7, 0.8],
        [0.95, rh + 0.75, 0.9],
        [0.0, rh + 0.95, 0.8],
      );
    const M = P.filter((p) => p[0] > 0.01)
        .map((p) => [-p[0], ...p.slice(1)])
        .reverse(),
      all = [...P, ...M];
    b.add(ext(poly(all, 0.02), 0.42, 0.03, 2, 10), wc, [0, h, fz - 0.19]);
    if (kind === 'step')
      for (let i = 0; i < 4; i++) {
        const x = w / 2 + 0.1 - (i * (w / 2 - 0.45)) / 3,
          y = h + ((i + 1) * (rh + 0.55)) / 4,
          x2 = i < 3 ? w / 2 + 0.1 - ((i + 1) * (w / 2 - 0.45)) / 3 : -x;
        for (const s of i < 3 ? [1, -1] : [1])
          b.add(box(x - x2 + 0.16, 0.15, 0.6, 0.04), trim, [((s * (x + x2)) / 2) * (i < 3 ? 1 : 0), y + 0.06, fz - 0.19]);
      }
    else
      b.add(ball(0.24, 3), trim, [0, h + rh + 1.1, fz - 0.19]).add(
        tube(
          [
            [w / 2 + 0.1, h + 0.72, fz - 0.19],
            [w / 2 - 0.5, h + 1.05, fz - 0.19],
            [w / 2 - 1.0, h + 1.65, fz - 0.19],
            [1.12, h + 2.75, fz - 0.19],
            [0.8, h + rh + 0.6, fz - 0.19],
            [0, h + rh + 0.95, fz - 0.19],
            [-0.8, h + rh + 0.6, fz - 0.19],
            [-1.12, h + 2.75, fz - 0.19],
            [-w / 2 + 1.0, h + 1.65, fz - 0.19],
            [-w / 2 + 0.5, h + 1.05, fz - 0.19],
            [-w / 2 - 0.1, h + 0.72, fz - 0.19],
          ],
          0.13,
          8,
          60,
        ),
        trim,
      );
  }
  for (const s of [1, -1]) {
    // roof slabs with rolled tiles running down the slope
    const cx = (s * (w / 2 + e)) / 2,
      cy = h + rh - ((w / 2 + e) / 2) * Math.tan(a) + 0.1,
      M = mtx([cx, cy, zc], [0, 0, -s * a]);
    b.add(box(L + 0.04, 0.16, zl, 0.05), rf, M.clone());
    const n = Math.round(zl / 0.42);
    for (let i = 0; i < n; i++)
      b.add(
        cyl(0.15, 0.15, L - 0.02, 8),
        i % 4 ? rf : tile,
        M.clone().multiply(mtx([0, 0.08, -zl / 2 + 0.2 + (i * (zl - 0.4)) / (n - 1)], [0, 0, HP])),
      );
  }
  b.add(cap(0.19, zl - 0.1, 10), tile, [0, h + rh + 0.2, zc], [HP, 0, 0]);
  b.add(box(0.75, 1.7, 0.75, 0.06), trim === '#8a5433' ? '#c98b6a' : trim, [w * 0.22, h + rh * 0.62 + 0.5, -d * 0.22]).add(
    box(0.95, 0.18, 0.95, 0.05),
    rf,
    [w * 0.22, h + rh * 0.62 + 1.38, -d * 0.22],
  );
  // front: door, windows, a hoist beam or timber frame
  const F = kind === 'frame',
    W2 = F ? '#8a5433' : '#ffffff';
  doorG(b, w * 0.24, fz, door);
  b.add(box(1.7, 0.22, 0.75, 0.05), '#c9c7d2', [w * 0.24, 0.11, fz + 0.42]);
  win(b, -w * 0.22, 1.9, fz, 1.25, 1.45, pick(['#ff5f9e', '#ffd93d', '#ffffff']), false, W2);
  const fl = h > 8 ? [4.4, 7.0] : h > 6.4 ? [4.6] : [4.05];
  fl.forEach((y, j) => {
    win(
      b,
      -w * 0.23,
      y,
      fz,
      0.95,
      1.2,
      j ? null : '#ff77b0',
      h > 6 && w < 6.5,
      F ? W2 : trim === '#fff3e2' ? '#2f6f92' : door === '#ffcf3f' ? '#ffffff' : door,
    );
    win(
      b,
      w * 0.23,
      y,
      fz,
      0.95,
      1.2,
      j ? '#ffd93d' : null,
      h > 6 && w < 6.5,
      F ? W2 : trim === '#fff3e2' ? '#2f6f92' : door === '#ffcf3f' ? '#ffffff' : door,
    );
  });
  const gy = h + (front ? 1.35 : 1.15);
  if (front)
    b.add(cyl(0.46, 0.46, 0.1, 28, 0.02), trim, [0, gy + 0.1, fz + 0.04], [HP, 0, 0]).add(
      cyl(0.34, 0.34, 0.06, 28),
      ['#2c7f9e', '#a9e6f5'],
      [0, gy + 0.1, fz + 0.09],
      [HP, 0, 0],
      1,
      'window',
    );
  else win(b, 0, gy, fz - 0.05, 0.85, 1.05, null, false, W2);
  if (F) {
    const Z = fz + 0.02,
      B = '#8a5433';
    for (const x of [-w / 2 + 0.1, 0, w / 2 - 0.1]) b.add(box(0.2, h - 0.5, 0.1, 0.03, 1), B, [x, h / 2 + 0.25, Z]);
    for (const y of [3.1, h - 0.08]) b.add(box(w, 0.2, 0.12, 0.03, 1), B, [0, y, Z]);
    for (const s of [1, -1])
      b.add(box(0.16, 1.7, 0.08, 0.03, 1), B, [s * (w / 2 - 0.55), 4.1, Z - 0.01], [0, 0, s * 0.42]).add(
        box(0.18, L - 0.55, 0.1, 0.03, 1),
        B,
        [s * w * 0.245, h + rh * 0.49, Z],
        [0, 0, s * (HP - a)],
      );
  }
  if (kind === 'step')
    b.add(box(0.16, 0.16, 1.1, 0.04), '#8a5433', [0, h + rh - 0.25, fz + 0.4]).add(
      cyl(0.09, 0.09, 0.1, 14),
      '#ffc21f',
      [0, h + rh - 0.42, fz + 0.8],
      [0, 0, HP],
    );
  // side and back walls are not blank
  for (const [ang, dist, xs] of [
    [HP, w / 2, [-1.7, 1.5]],
    [-HP, w / 2, [-1.5, 1.7]],
    [Math.PI, d / 2, [-1.5, 1.5]],
  ]) {
    const q = new Build();
    [1.9, ...fl].forEach((y) => {
      if (y < h - 0.7) xs.forEach((x) => win(q, x, y, dist, 0.9, 1.15, null, false, W2));
    });
    put(b, q, ang);
  }
  return flatIx(b);
}
export function isleHouses(X) {
  const { W } = X,
    H = HT.map((t) => house(t, X)),
    Hlow = ((LOD.on = true), HT.map((t) => house(t, X))),
    HL = HT.map(() => []),
    row = (t, x, z, r) => {
      HL[t].push([x, z, r]);
      const o = Math.abs(Math.sin(r)) > 0.5,
        [w, d] = HT[t];
      W.boxes.push({ x, z, hx: (o ? d : w) / 2 + 0.1, hz: (o ? w : d) / 2 + 0.1 });
      HP2.push([t, x, z, r]);
    };
  LOD.on = false;
  [2, 0, 3, 4, 1, 0, 2, 3, 1, 4, 0, 2].forEach((t, i) => row(t, -52.2 + i * 9.5, 236.6, Math.PI));
  [1, 4, 0, 3, 2].forEach((t, i) => row(t, -78.7, 177.5 + i * 9.3, HP));
  [3, 2, 1, 0, 4].forEach((t, i) => row(t, 78.7, 177.5 + i * 9.3, -HP));
  [0, 3, 4, 2, 1].forEach((t, i) => row(t, 13.4 + i * 9.7, 212.2, 0));
  [4, 1, 2, 0, 3].forEach((t, i) => row(t, 13.4 + i * 9.7, 179.8, Math.PI));
  X.houses(H, Hlow, HL);
  // room kept free for the squares and everything standing on them
  W.pads = [
    [-57, 176.5, -8, 215.5],
    [147, -21, 191.6, 21],
  ];
  W.boxes.push(
    { x: -32, z: 196, hx: 3.1, hz: 3.1 },
    { x: -14.4, z: 203, hx: 1.7, hz: 1.9 },
    { x: -14.4, z: 196.6, hx: 1.7, hz: 1.9 },
    { x: -48.8, z: 155.2, hx: 3.6, hz: 3.0 },
    { x: -67, z: 156.6, hx: 5.4, hz: 2.9 },
    { x: 146, z: 0, hx: 0.9, hz: 9 },
  );
}
export function isleTrees(tree, L) {
  for (let i = 0; i < 11; i++) tree('co'[i % 2], -47.5 + i * 9.5, 236.2, 0.9);
  for (let i = 0; i < 4; i++) {
    tree('c', -78.4, 182.2 + i * 9.3, 0.95);
    tree('c', 78.4, 182.2 + i * 9.3, 0.95);
  }
  [
    [-52, 181, 'r'],
    [-52, 211, 'o'],
    [-41, 211.5, 'r'],
    [-22, 211.5, 'o'],
    [-12.4, 211, 'r'],
    [-41, 181, 'o'],
    [-23, 181, 'r'],
    [-53, 196, 'u'],
    [18.2, 196, 'r'],
    [28, 194, 'o'],
    [38, 197.5, 'r'],
    [48, 195, 'o'],
  ].forEach(([x, z, k]) => tree(k, x, z, rr(0.95, 1.15)));
  for (const x of [12.5, 21.5, 39.5, 57, 66, 75, 84, -12.5, -21.5, -30.5, -78, -87]) tree(x % 2 ? 'c' : 'o', x, 156.6, 0.9);
  for (const [x, z] of [
    [147.6, -19.4],
    [147.6, 19.4],
    [168, -21.3],
    [168, 21.3],
  ])
    tree('o', x, z, 0.85);
}

// ---------- square with the clock tower, the harbour
export function isleTown(X) {
  const { town, W, flat, rect, win, doorG } = X;
  flat(rect(-57, 176, -8, 216, 3), '#f1d9cf', 0.0225);
  {
    const m = flat(new THREE.RingGeometry(6.2, 11.5, 64).rotateX(-HP).translate(-32, 0, 196), '#e79f86', 0.026);
    m.receiveShadow = true;
  }
  const b = new Build(),
    H = 13.5,
    WL = ['#fff2dc', '#ffffff'],
    TR = '#3a6fc4';
  b.add(box(6.2, 0.7, 6.2, 0.1), '#a9a7b4', [0, 0.35, 0])
    .add(box(5.2, H, 5.2, 0.12), WL, [0, H / 2, 0])
    .add(box(5.7, 0.34, 5.7, 0.08), TR, [0, 4.6, 0])
    .add(box(6.0, 0.45, 6.0, 0.1), TR, [0, H, 0])
    .add(box(4.4, 3.2, 4.4, 0.1), WL, [0, H + 1.7, 0])
    .add(box(5.2, 0.36, 5.2, 0.08), TR, [0, H + 3.4, 0]);
  for (const [x, z] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ]) {
    b.add(box(0.5, H - 1, 0.5, 0.08), '#ffd9c2', [x * 2.45, H / 2 + 0.2, z * 2.45]);
    b.add(ball(0.26, 3), '#ffc21f', [x * 2.6, H + 0.5, z * 2.6]);
  }
  b.add(
    lathe(
      [
        [0, 4.6],
        [0.12, 4.2],
        [0.75, 2.4],
        [1.5, 1.1],
        [2.75, 0.15],
        [2.85, 0],
        [0, 0],
      ],
      4,
    )
      .rotateY(Math.PI / 4)
      .scale(1.18, 1, 1.18),
    ['#c8503a', '#e8735c'],
    [0, H + 3.55, 0],
  )
    .add(cyl(0.05, 0.05, 1.5, 10), '#ffc21f', [0, H + 8.6, 0], 0, 1, 'metal')
    .add(ball(0.26, 3), '#ffc21f', [0, H + 8.3, 0], 0, 1, 'metal')
    .add(
      ext(
        poly(
          [
            [0, 0],
            [1.1, 0.28],
            [0, 0.56],
          ],
          0.04,
        ),
        0.04,
        0.01,
        1,
      ),
      '#e5342b',
      [0.06, H + 8.75, 0],
    );
  const hands = [];
  for (let i = 0; i < 4; i++) {
    const q = new Build(),
      a = i * HP;
    if (i === 0) {
      doorG(q, 0, 2.6, TR);
    } else win(q, 0, 2.6, 2.6, 1.1, 1.6, '#ff5f9e', false, TR);
    win(q, 0, 6.6, 2.6, 1.0, 1.5, null, false, TR);
    q.add(cyl(1.75, 1.75, 0.22, 56, 0.05), '#ffc21f', [0, 10.7, 2.66], [HP, 0, 0]).add(
      cyl(1.52, 1.52, 0.1, 56, 0.02),
      '#ffffff',
      [0, 10.7, 2.8],
      [HP, 0, 0],
    );
    for (let k = 0; k < 12; k++)
      q.add(
        box(0.1, k % 3 ? 0.2 : 0.34, 0.04, 0.015, 1),
        '#22304c',
        [Math.sin((k / 12) * 6.2832) * 1.26, 10.7 + Math.cos((k / 12) * 6.2832) * 1.26, 2.87],
        [0, 0, (-k / 12) * 6.2832],
      ); // arches with the bell behind
    const s = new THREE.Shape();
    s.moveTo(-0.85, 0);
    s.lineTo(0.85, 0);
    s.lineTo(0.85, 1.3);
    s.absarc(0, 1.3, 0.85, 0, Math.PI);
    s.closePath();
    q.add(ext(s, 0.1, 0.03, 2, 18), '#2b3a55', [0, H + 0.55, 2.19]).add(
      lathe(
        [
          [0, 1.0],
          [0.16, 0.98],
          [0.26, 0.8],
          [0.34, 0.35],
          [0.52, 0.06],
          [0.5, 0],
          [0, 0],
        ],
        30,
      ),
      '#ffc21f',
      [0, H + 1.0, 2.24],
      0,
      [1, 1, 0.22],
      'metal',
    );
    put(b, q, a);
    const g = new THREE.Group();
    g.rotation.y = a;
    g.position.set(-32, 0, 196);
    const hd = (l, w, z) => {
      const m = new Build().add(box(w, l, 0.05, 0.02, 2), '#22304c', [0, l / 2 - 0.12, 0]).mesh(false);
      m.position.set(0, 10.7, z);
      g.add(m);
      return m;
    };
    hands.push([hd(0.85, 0.13, 2.92), hd(1.22, 0.09, 2.97)]);
    g.add(
      (() => {
        const m = new Build().add(ball(0.1, 2), '#ffc21f').mesh(false);
        m.position.set(0, 10.7, 3.0);
        return m;
      })(),
    );
    town.add(g);
  }
  {
    const m = flatIx(b).mesh();
    m.position.set(-32, 0, 196);
    town.add(m);
  }
  W.update.push((t) => {
    for (const [h, m] of hands) {
      m.rotation.z = -t * 0.1;
      h.rotation.z = (-t * 0.1) / 12 - 1;
    }
  });
  // flower tubs round the tower
  {
    const f = new Build(),
      C = ['#ff5f9e', '#ffc21f', '#ffffff', '#a77be0'];
    f.add(
      lathe(
        [
          [0, 0],
          [0.62, 0],
          [0.78, 0.12],
          [0.86, 0.62],
          [0.78, 0.66],
          [0.7, 0.54],
          [0, 0.54],
        ],
        32,
      ),
      ['#c9603f', '#e8866a'],
    );
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i / 26) * 0.62;
      f.blade([Math.cos(a) * r, 0.5, Math.sin(a) * r], [Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5], 0.34, 0.05, '#4aa53a').flower(
        [Math.cos(a) * r, 0.82 + (i % 3) * 0.05, Math.sin(a) * r],
        [Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4],
        0.15,
        C[i % 4],
        '#ffe066',
        6,
        0.4,
      );
    }
    const l = [];
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * 6.2832,
        x = -32 + Math.cos(a) * 9,
        z = 196 + Math.sin(a) * 9;
      l.push([x, z, a]);
      W.circles.push({ x, z, r: 0.8 });
    }
    town.add(f.inst(l));
  }
  // two market tents of its own kind: striped domes
  for (const [z, c, g] of [
    [203, '#3a6fc4', '#ff8f1a'],
    [196.6, '#e8604f', '#8fc93a'],
  ]) {
    const q = new Build()
      .add(box(2.6, 0.9, 2.8, 0.08), '#d9a05b', [0, 0.45, 0])
      .add(box(2.9, 0.12, 3.1, 0.05), '#f3c98a', [0, 0.94, 0]);
    for (const x of [1.25, -1.25]) for (const y of [1.35, -1.35]) q.add(cyl(0.05, 0.05, 2.5, 12), '#ffffff', [x, 1.25, y]);
    const n = 16,
      R = 2.15;
    for (let i = 0; i < n; i++) {
      const G = new THREE.LatheGeometry(
        [
          [0, 1.15],
          [0.5, 1.05],
          [1.2, 0.72],
          [1.8, 0.28],
          [R, 0],
          [R, -0.32],
        ].map((p) => new THREE.Vector2(...p)),
        3,
        (i / n) * 6.2832,
        6.2832 / n,
      );
      q.add(G, i % 2 ? '#ffffff' : c, [0, 2.6, 0]);
      const G2 = G.clone(),
        ix = G2.index.array;
      for (let k = 0; k < ix.length; k += 3) {
        const t = ix[k];
        ix[k] = ix[k + 1];
        ix[k + 1] = t;
      }
      const N = G2.attributes.normal.array;
      for (let k = 0; k < N.length; k++) N[k] *= -1;
      q.add(G2, i % 2 ? '#e8e2da' : c, [0, 2.58, 0], 0, [0.99, 1, 0.99]);
    }
    q.add(ball(0.16, 3), '#ffc21f', [0, 3.8, 0]);
    for (let i = 0; i < 20; i++)
      q.add(ball(0.16, 2), [g, '#ffffff'], [-0.95 + (i % 5) * 0.47, 1.12, -1.1 + Math.floor(i / 5) * 0.7], 0, 1);
    const m = q.mesh();
    m.position.set(-14.4, 0, z);
    town.add(m);
  }
  // harbour crane on four legs
  {
    const c = new Build(),
      Y = '#ffb81f',
      D = '#3b4a66';
    for (const x of [-2.6, 2.6]) for (const z of [-2, 2]) c.add(box(0.9, 0.5, 1.1, 0.1), D, [x, 0.28, z]);
    for (const s of [1, -1])
      for (const z of [-2, 2])
        c.add(
          ext(
            poly(
              [
                [-0.28, 0],
                [0.28, 0],
                [0.2, 7.2],
                [-0.2, 7.2],
              ],
              0.02,
            ),
            0.42,
            0.05,
            2,
          ),
          Y,
          [s * 2.45, 0.5, z],
          [0, 0, s * 0.06],
        );
    for (const z of [-2, 2]) c.add(box(5.0, 0.42, 0.42, 0.08), Y, [0, 4.2, z]).add(box(4.6, 0.5, 0.5, 0.08), Y, [0, 7.7, z]);
    for (const s of [1, -1]) c.add(box(0.4, 0.4, 4, 0.08), Y, [s * 2.2, 5.9, 0]);
    c.add(box(5.0, 0.3, 4.8, 0.1), D, [0, 8.05, 0]).add(cyl(1.3, 1.3, 0.5, 40, 0.06), D, [0, 8.4, 0]);
    const m = c.mesh();
    m.position.set(-48.8, 0, 155.2);
    town.add(m);
    const t = new Build();
    t.add(box(2.6, 2.2, 3.4, 0.22, 4), ['#e8604f', '#f78873'], [0, 1.1, -0.6])
      .add(box(1.5, 1.0, 0.1, 0.06), ['#2c7f9e', '#a9e6f5'], [0, 1.35, 1.12], 0, 1, 'window')
      .both(box(0.1, 0.9, 1.4, 0.05), ['#2c7f9e', '#a9e6f5'], [1.31, 1.35, 0.1], 0, 1, 'window')
      .add(box(1.6, 1.0, 1.2, 0.16, 3), D, [0, 0.6, -2.8])
      .add(box(0.7, 4.2, 0.7, 0.1), Y, [0, 4.0, -0.8]);
    for (const s of [1, -1]) {
      t.add(cyl(0.09, 0.09, 13.6, 14), Y, [s * 0.42, 3.1, 6.6], [HP, 0, 0]);
    }
    t.add(cyl(0.09, 0.09, 13.7, 14), Y, [0, 3.85, 6.5], [HP, 0, 0]);
    for (let i = 0; i < 12; i++) {
      const z = 0.6 + i * 1.08;
      for (const s of [1, -1])
        t.add(
          tube(
            [
              [s * 0.42, 3.1, z],
              [0, 3.85, z + 0.54],
            ],
            0.04,
            8,
            1,
          ),
          Y,
        ).add(
          tube(
            [
              [0, 3.85, z + 0.54],
              [s * 0.42, 3.1, z + 1.08],
            ],
            0.04,
            8,
            1,
          ),
          Y,
        );
      t.add(cyl(0.035, 0.035, 0.84, 8), Y, [0, 3.1, z], [0, 0, HP]);
    }
    t.add(
      tube(
        [
          [0, 6.0, -0.8],
          [0, 3.95, 9.5],
        ],
        0.035,
        8,
        1,
      ),
      D,
    ).add(
      tube(
        [
          [0, 6.0, -0.8],
          [0, 1.6, -3.2],
        ],
        0.035,
        8,
        1,
      ),
      D,
    );
    const top = t.mesh();
    top.position.set(-48.8, 8.65, 155.2);
    town.add(top);
    const line = new Build().add(cyl(0.03, 0.03, 1, 8).translate(0, -0.5, 0), D).mesh(),
      load = new Build()
        .add(box(2.2, 1.15, 1.15, 0.06), ['#2f8fe0', '#57aef2'], [0, -1.25, 0])
        .add(
          tube(
            [
              [-1, -0.66, 0],
              [0, 0, 0],
              [1, -0.66, 0],
            ],
            0.03,
            8,
            8,
          ),
          D,
        )
        .add(ball(0.14, 2), '#ffc21f')
        .mesh();
    top.add(line, load);
    W.update.push((t2) => {
      top.rotation.y = Math.PI + Math.sin(t2 * 0.16) * 1.0;
      const l = 4.6 + Math.sin(t2 * 0.33) * 1.2;
      line.position.set(0, 3.05, 12.6);
      line.scale.y = l;
      load.position.set(0, 3.05 - l, 12.6);
      load.rotation.z = Math.sin(t2 * 0.9) * 0.04;
    });
  }
  // containers on the quay and a cargo boat at the wall
  const cont = (c, c2) => {
      const q = new Build().add(box(4.8, 2.1, 2.1, 0.06), [c, c2], [0, 1.05, 0]);
      for (let i = 0; i < 13; i++)
        for (const s of [1, -1]) q.add(box(0.16, 1.75, 0.08, 0.03, 1), c2, [-2.16 + i * 0.36, 1.05, s * 1.06]);
      for (const x of [-2.36, 2.36]) for (const z of [-1.0, 1.0]) q.add(box(0.16, 2.14, 0.16, 0.03, 1), c, [x, 1.05, z]);
      for (const z of [-0.5, 0.5])
        q.add(box(0.05, 1.8, 0.9, 0.02, 1), c2, [2.42, 1.05, z]).add(cyl(0.03, 0.03, 1.7, 8), '#dfe5ec', [2.48, 1.05, z * 0.6]);
      return q;
    },
    CC = [
      ['#2f8fe0', '#57aef2'],
      ['#e5533f', '#f57c66'],
      ['#3f9f5a', '#66c07a'],
      ['#f0a01f', '#ffc34d'],
    ].map((c) => cont(...c));
  {
    const q = new Build();
    [
      [0, -67, 155.4, 0, 0.03],
      [1, -67, 157.8, 0, 0.03],
      [2, -66.8, 156.5, 0.04, 2.14],
    ].forEach(([k, x, z, r, y]) => {
      const m = CC[k].mesh();
      m.position.set(x, y, z);
      m.rotation.y = r;
      town.add(m);
    });
  }
  {
    const s = new THREE.Shape();
    s.moveTo(-8.6, -2.5);
    s.lineTo(4.6, -2.5);
    s.quadraticCurveTo(8.6, -1.9, 10.6, 0);
    s.quadraticCurveTo(8.6, 1.9, 4.6, 2.5);
    s.lineTo(-8.6, 2.5);
    s.quadraticCurveTo(-9.4, 0, -8.6, -2.5);
    const up = (d, c, y, k = 1, y2 = 0.12) => [ext(s, d, y2, 4, 14).rotateX(-HP), c, [0, y, 0], 0, [k, 1, k]],
      q = new Build();
    q.add(...up(1.7, '#c9402f', 0.1, 0.95))
      .add(...up(1.5, ['#24507f', '#2f6aa6'], 1.55, 1))
      .add(...up(0.2, '#ffffff', 2.32, 1.015, 0.06))
      .add(...up(0.1, '#c98b48', 2.4, 0.95, 0.02));
    q.add(box(3.2, 2.6, 3.6, 0.18, 3), '#ffffff', [-6.2, 3.7, 0])
      .add(box(3.6, 0.24, 4.1, 0.08), '#e8604f', [-6.2, 5.1, 0])
      .add(box(2.4, 1.5, 3.0, 0.14, 3), '#ffffff', [-6.2, 5.9, 0])
      .add(box(2.8, 0.2, 3.4, 0.08), '#e8604f', [-6.2, 6.75, 0])
      .add(cyl(0.55, 0.5, 1.6, 28, 0.06), '#ffc21f', [-6.9, 7.6, 0])
      .add(cyl(0.56, 0.55, 0.35, 28, 0.04), '#24507f', [-6.9, 8.1, 0]);
    for (const z of [-1, 0, 1])
      q.add(box(0.1, 0.62, 0.78, 0.04), ['#2c7f9e', '#a9e6f5'], [-4.98, 6.0, z], 0, 1, 'window').add(
        cyl(0.28, 0.28, 0.1, 24, 0.02),
        ['#2c7f9e', '#a9e6f5'],
        [-4.56, 3.9, z * 1.1],
        [0, 0, HP],
        1,
        'window',
      );
    for (let i = 0; i < 7; i++)
      for (const z of [2.28, -2.28]) q.add(cyl(0.03, 0.03, 0.7, 8), '#ffffff', [-3.6 + i * 1.3, 2.75, z]);
    for (const z of [2.28, -2.28]) q.add(cyl(0.035, 0.035, 7.9, 8), '#ffffff', [0.3, 3.1, z], [0, 0, HP]);
    [
      [0, 0, 1.08, 0],
      [3, 0, -1.08, 0],
      [1, 0.2, 0, 2.12],
    ].forEach(([k, x, z, y]) => put(q, CC[k], 0, 0.1 + x, 2.42 + y, z));
    const m = (W.ship = q.mesh());
    town.add(m);
    W.update.push((t) => {
      const h = W.water.height(-34, 141, t);
      m.position.set(-34, h - 0.25, 142.6);
      m.rotation.set(Math.sin(t * 0.8) * 0.014, 0, Math.sin(t * 0.6 + 1) * 0.01);
    });
  }
  // bollards along the quay
  const bo = new Build().add(
    lathe(
      [
        [0, 0],
        [0.24, 0],
        [0.24, 0.08],
        [0.15, 0.16],
        [0.14, 0.42],
        [0.26, 0.5],
        [0.26, 0.62],
        [0.18, 0.7],
        [0, 0.72],
      ],
      24,
    ),
    '#3b4a66',
  );
  town.add(bo.inst([-60, -55, -43, -38].map((x) => [x, 150.9, 0])));
}

// ---------- jumps
export function stuntPark(X) {
  const { town, W, flat, rect } = X;
  flat(rect(147, -21, 192.4, 21, 2), '#8a90a2', 0.027);
  const D = new Build();
  const C = ['#ff5f6d', '#ffc21f', '#4cd07d', '#37a7f0', '#a77be0', '#ff8ac0'];
  for (const z of [-20.4, 20.4])
    for (let i = 0; i < 22; i++)
      D.add(box(1.96, 0.02, 0.5, 0.004, 1), i % 2 ? '#ffffff' : '#e5342b', [148.8 + i * 2, 0.036, z], 0, 1, 'matte');
  for (const [z, x0, d] of [
    [-12, 178, -1],
    [0, 177, -1],
    [12, 160, 1],
  ])
    for (let i = 0; i < 3; i++)
      D.add(
        ext(
          poly(
            [
              [-0.9, 0],
              [0, 0.9],
              [0.9, 0],
              [0.9, 0.6],
              [0, 1.5],
              [-0.9, 0.6],
            ],
            0.05,
          ),
          0.02,
          0.004,
          1,
        ).rotateX(HP),
        '#ffd23d',
        [x0 + d * (4 + i * 2.2), 0.036, z],
        [0, d * HP, 0],
        1.3,
        'matte',
      );
  town.add(D.mesh(false));
  // tyre walls behind the landing side
  const T = new Build(),
    col = ['#2a2d35', '#e5342b', '#ffffff'];
  for (let i = 0; i < 16; i++)
    for (let k = 0; k < 3; k++)
      T.add(
        torus(0.4, 0.19, 6.2832, 28, 12),
        col[(i + k) % 3 ? 0 : 1 + (i % 2)],
        [146, 0.2 + k * 0.37, -8.7 + i * 1.16],
        [HP, 0, 0],
        1,
        'matte',
      );
  town.add(T.mesh());
  // gate and flags
  const g = new Build();
  for (const z of [-7.4, 7.4]) {
    g.add(cyl(0.32, 0.32, 6, 28, 0.05), '#ffffff', [0, 3, z]);
    for (let i = 0; i < 4; i++) g.add(cyl(0.335, 0.335, 0.7, 28), C[i], [0, 0.9 + i * 1.4, z]);
    g.add(ball(0.45, 3), '#ffc21f', [0, 6.3, z]);
    W.circles.push({ x: 191.6, z, r: 0.45 });
  }
  g.add(
    tube(
      [
        [0, 5.7, -7.4],
        [0, 7.4, -3.8],
        [0, 7.9, 0],
        [0, 7.4, 3.8],
        [0, 5.7, 7.4],
      ],
      0.2,
      14,
      40,
    ),
    '#e5342b',
  );
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Shape();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * 6.2832 + HP,
        r = k % 2 ? 0.3 : 0.66;
      k ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(0, r);
    }
    s.closePath();
    const z = (i - 2) * 2.5;
    g.add(ext(s, 0.22, 0.05, 3).rotateY(HP), C[i + 1], [0, 7.95 - z * z * 0.042 + 0.85, z]);
  }
  const m = g.mesh();
  m.position.set(191.6, 0, 0);
  town.add(m);
  const F = new Build();
  F.add(cyl(0.06, 0.06, 5, 14), '#ffffff', [0, 2.5, 0]).add(ball(0.13, 3), '#ffc21f', [0, 5.05, 0]);
  const fl = [];
  [150, 159, 177, 186].forEach((x) => {
    for (const z of [-21.6, 21.6]) {
      const l = [x, z, 0],
        c = { x, z, r: 0.3 };
      fl.push(l);
      W.circles.push(c);
      l.b = breakable(W.breaks, 'flag', l, c);
    }
  });
  town.add(F.inst(fl));
  const G = new THREE.PlaneGeometry(1.9, 1.1, 12, 6).translate(0.95, 0, 0),
    S = { t: { value: 0 } };
  C.forEach((c, j) => {
    const L = fl.filter((_, i) => i % 6 === j);
    if (!L.length) return;
    const mt = new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.8 });
    mt.onBeforeCompile = (s) => {
      s.uniforms.fT = S.t;
      s.vertexShader =
        'uniform float fT;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n transformed.z+=sin(position.x*3.4-fT*6.)*.16*position.x;transformed.y+=sin(position.x*2.2-fT*5.)*.05*position.x;',
        );
    };
    const I = new THREE.InstancedMesh(G, mt, L.length);
    L.forEach((l, i) => {
      const M = mtx([l[0], 4.35, l[1]], [0, 0.5, 0]);
      I.setMatrixAt(i, M);
      l.refs.push([I, i, M, 1]);
      l.b.dress = (g) => {
        const q = new THREE.Mesh(G, mt);
        q.position.y = 4.35;
        q.rotation.y = 0.5;
        g.add(q);
      };
    });
    I.castShadow = true;
    I.computeBoundingSphere();
    town.add(I);
  });
  W.update.push((t) => (S.t.value = t));
}

// ---------- the bridge
// a profile carried along the deck; every edge of the profile is its own smooth strip
export function sweep(P, z0, z1, closed = false, n = 80, dx = 0) {
  const pos = [],
    nor = [];
  const E = closed ? P.length : P.length - 1;
  for (let e = 0; e < E; e++) {
    const a = P[e],
      b = P[(e + 1) % P.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      nx = -(b[1] - a[1]) / l,
      ny = (b[0] - a[0]) / l;
    for (let i = 0; i < n; i++) {
      const V = (p, u) => {
        const z = lerp(z0, z1, u),
          y = deckY(0, z),
          s = deckS(0, z),
          k = Math.hypot(1, s * ny);
        pos.push(p[0] + dx, p[1] + y, z);
        nor.push(nx / k, ny / k, (-s * ny) / k);
      };
      const u = i / n,
        v = (i + 1) / n;
      V(a, u);
      V(a, v);
      V(b, v);
      V(a, u);
      V(b, v);
      V(b, u);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
export const ringP = (x, y, r, n = 12) =>
  Array.from({ length: n }, (_, i) => {
    const a = (-i / n) * 6.2832;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
export function buildBridge(X) {
  const { town, W } = X,
    add = (g, c, k, s) => {
      const m = ground(g, c, 0, k, s);
      town.add(m);
      return m;
    };
  add(
    sweep(
      [
        [-4.62, 0.047],
        [4.62, 0.047],
      ],
      33.2,
      164.6,
      false,
      110,
    ),
    '#7d7f8a',
    'road',
    6,
  );
  for (const s of [1, -1])
    add(
      sweep(
        s > 0
          ? [
              [4.6, 0.02],
              [4.62, 0.13],
              [4.7, 0.165],
              [6.3, 0.165],
            ]
          : [
              [-6.3, 0.165],
              [-4.7, 0.165],
              [-4.62, 0.13],
              [-4.6, 0.02],
            ],
        34.7,
        155.4,
        false,
        100,
      ),
      '#f6e2c4',
      'pave',
      4.4,
    );
  const b = new Build(),
    WHT = '#ffffff',
    CO = '#ff7a5c',
    BL = '#3a6fc4',
    GO = '#ffc21f';
  const z0 = 34.7,
    z1 = 155.4;
  b.add(
    sweep(
      [
        [6.3, 0.165],
        [6.36, 0.12],
        [6.36, -0.45],
        [6.2, -0.55],
        [4.2, -1.05],
        [-4.2, -1.05],
        [-6.2, -0.55],
        [-6.36, -0.45],
        [-6.36, 0.12],
        [-6.3, 0.165],
      ],
      z0,
      z1,
      false,
      100,
    ),
    '#e9e6ef',
  );
  for (const s of [1, -1]) b.add(sweep(ringP(s * 6.37, -0.16, 0.13), z0, z1, true, 100), BL);
  for (const z of [z0, z1]) b.add(box(12.7, 0.5, 0.2, 0.04), '#e9e6ef', [0, -0.1, z]);
  for (const s of [1, -1]) {
    b.add(sweep(ringP(s * 5.98, 1.18, 0.075), z0 + 0.2, z1 - 0.2, true, 100), WHT).add(
      sweep(ringP(s * 5.98, 0.72, 0.045, 8), z0 + 0.2, z1 - 0.2, true, 100),
      WHT,
    );
  }
  const N = 58;
  for (let i = 0; i <= N; i++) {
    const z = lerp(z0 + 0.25, z1 - 0.25, i / N),
      y = deckY(0, z);
    for (const s of [1, -1]) b.add(cyl(0.055, 0.045, 1.02, 10), WHT, [s * 5.98, y + 0.66, z]);
  }
  // white dashes that follow the hump, coloured pennant lights on the posts
  const d = new Build();
  for (let z = 38; z < 154; z += 4) {
    const y = deckY(0, z);
    d.add(box(0.2, 0.02, 1.7, 0.005, 1), '#fff8e6', [0, y + 0.058, z], [-Math.atan(deckS(0, z)), 0, 0], 1, 'matte');
  }
  town.add(d.mesh(false));
  for (let i = 0; i <= 8; i++) {
    const z = lerp(41, 149, i / 8),
      y = deckY(0, z);
    if (Math.min(Math.abs(z - 75), Math.abs(z - 115)) < 2.5) continue;
    for (const s of [1, -1])
      b.add(cyl(0.075, 0.05, 2.5, 14), BL, [s * 5.98, y + 2.4, z])
        .add(cyl(0.16, 0.16, 0.12, 20, 0.03), GO, [s * 5.98, y + 3.66, z])
        .add(ball(0.27, 3), '#fff4c4', [s * 5.98, y + 3.95, z], 0, 1, 'window');
  }
  // corner posts at both shores
  for (const z of [SEA - 0.4, S2 + 0.4])
    for (const s of [1, -1]) {
      b.add(box(1.5, 1.5, 0.7, 0.09, 3), '#fff1d6', [s * 7.4, 0.75, z])
        .add(box(1.75, 0.2, 0.95, 0.06), BL, [s * 7.4, 1.55, z])
        .add(ball(0.42, 3), GO, [s * 7.4, 2.05, z]);
      W.boxes.push({ x: s * 7.4, z, hx: 0.8, hz: 0.4, rail: 1 });
    }
  // two portals: legs stand in the sea outside the deck and lean together above the road
  const LX = [
      [-3.5, 7.75],
      [2, 7.75],
      [7, 7.7],
      [10, 7.2],
      [14, 6.15],
      [18, 5.0],
      [22.5, 3.7],
    ],
    lx = (y) => {
      let i = 0;
      while (i < LX.length - 2 && LX[i + 1][0] < y) i++;
      return lerp(LX[i][1], LX[i + 1][1], clamp((y - LX[i][0]) / (LX[i + 1][0] - LX[i][0]), 0, 1));
    };
  for (const zp of [75, 115]) {
    for (const s of [1, -1]) {
      b.add(
        loft(
          LX.map(([y, x]) => [
            s * x,
            y,
            zp,
            lerp(0.72, 0.42, clamp((y + 3.5) / 26, 0, 1)),
            lerp(0.95, 0.55, clamp((y + 3.5) / 26, 0, 1)),
          ]),
          28,
          6,
        ),
        ['#ffffff', '#fff3ea'],
      );
      b.add(
        lathe(
          [
            [0, -4],
            [1.75, -4],
            [1.75, 0.1],
            [1.55, 0.35],
            [0, 0.35],
          ],
          40,
        ),
        '#c9c7d6',
        [s * 7.75, 0, zp],
      ).add(torus(1.72, 0.16, 6.2832, 44, 12), CO, [s * 7.75, -0.35, zp], [HP, 0, 0]);
      for (const y of [9.4, 16.2])
        b.add(
          torus(1, 0.13, 6.2832, 36, 12),
          CO,
          [s * lx(y), y, zp],
          [HP, 0, 0],
          [lerp(0.72, 0.42, (y + 3.5) / 26) + 0.02, lerp(0.95, 0.55, (y + 3.5) / 26) + 0.02, 1],
        );
      b.add(ball(0.62, 4), GO, [s * 3.65, 22.6, zp]);
    }
    const dy = deckY(0, zp);
    b.add(box(15.2, 0.9, 1.3, 0.2, 4), '#e9e6ef', [0, dy - 1.5, zp])
      .add(box(2 * lx(12.4) - 0.5, 0.75, 0.8, 0.16, 4), WHT, [0, 12.4, zp])
      .add(box(2 * lx(20.4) - 0.3, 0.6, 0.65, 0.14, 4), WHT, [0, 20.4, zp]);
    const st = new THREE.Shape();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * 6.2832 + HP,
        r = k % 2 ? 0.52 : 1.15;
      k ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(0, r);
    }
    st.closePath();
    b.add(ext(st, 1.0, 0.12, 4), GO, [0, 14.2, zp]).add(cyl(0.1, 0.1, 1.1, 14), WHT, [0, 13.1, zp]);
    for (const s of [1, -1])
      for (const e of [1, -1])
        for (let j = 0; j < 8; j++) {
          const y = 13.2 + j * 1.05,
            z = zp + e * (3.6 + j * 4.15),
            a = [s * (lx(y) + 0.1), y, zp + e * 0.25],
            c = [s * 6.34, deckY(0, z) - 0.05, z];
          b.add(tube([a, c], 0.042, 8, 1), WHT).add(cyl(0.1, 0.1, 0.22, 12, 0.02), BL, [c[0], c[1] + 0.1, c[2]]);
        }
    for (const s of [1, -1]) W.circles.push({ x: s * 7.75, z: zp, r: 0.9, sea: 1 });
  }
  town.add(b.mesh());
  for (const s of [1, -1]) W.boxes.push({ x: s * 6.25, z: 95, hx: 0.35, hz: 57.6, rail: 1, top: 99 });
  W.decks = true;
}
export const ISLE_SMASH = [
  ['stall', -17, 156.8, Math.PI],
  ['stall', 30.5, 157, Math.PI],
  ['stall', 24, 200.5, 0],
  ['crates', -56, 158.2],
  ['crates', 73.6, 206, HP],
  ['crates', 156, 0],
  ['crates', 184, -18.4],
  ['hydrant', 8.4, 184],
  ['hydrant', -58.6, 190],
  ['leaves', 28.4, 174.8],
  ['leaves', 47.4, 230.6],
  ['leaves', 207, 10.5],
  ['balloons', 9.0, 205],
  ['balloons', 149.8, 8.6],
  ['balloons', 206.6, -11.4],
  ['pumpkins', -30, 230.4, Math.PI],
  ['gifts', -52, 188, 0],
  ['pumpkins', 160, 35.8, Math.PI],
  ['stall', 126, -36.2, 0],
];
