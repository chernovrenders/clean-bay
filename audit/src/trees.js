// Several kinds of every tree, and every single one gets its own height, thickness and tint.
import { THREE, MAT, Build, ball, cyl, lathe, tube, torus, clamp, lerp, rnd, rr } from './kit.js';
import { limb } from './hull.js';
const BK = ['#a35a28', '#c9793c'],
  bark = (a, b) => (p) => new THREE.Color(a).lerp(new THREE.Color(b), 0.5 + 0.5 * Math.sin(p.y * 5 + p.x * 9));
const trunk = (b, h, r, c = BK) =>
    b.add(
      lathe(
        [
          [0, 0],
          [r * 1.7, 0],
          [r * 1.15, h * 0.2],
          [r, h * 0.6],
          [r * 0.9, h],
          [0, h],
        ],
        12,
      ),
      c,
    ),
  br = (b, P, r, c = BK[1]) => b.add(tube(P, r, 7, 6), c);
const fruit = (b, n, R, y0, col, r = 0.13, leaf = '#3f9a35') => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      y = rr(-0.4, 0.7),
      q = Math.sqrt(1 - y * y * 0.8) * R;
    b.add(ball(r, 2), col, [Math.cos(a) * q, y0 + y, Math.sin(a) * q]).blade(
      [Math.cos(a) * q, y0 + 0.12 + y, Math.sin(a) * q],
      [Math.cos(a), 0.7, Math.sin(a)],
      0.2,
      0.05,
      leaf,
    );
  }
};
const G1 = ['#3a8a2f', '#58b83a', '#d2f05c'],
  G2 = ['#2b7a3a', '#3fa046', '#a8e055'];
const round = [
  () => {
    const b = new Build();
    trunk(b, 2.4, 0.22);
    br(
      b,
      [
        [0, 1.3, 0],
        [0.45, 1.9, 0.1],
        [0.95, 2.6, 0.15],
      ],
      0.1,
    );
    br(
      b,
      [
        [0, 1.5, 0],
        [-0.45, 2.1, -0.1],
        [-0.9, 2.7, -0.2],
      ],
      0.09,
    );
    br(
      b,
      [
        [0, 1.7, 0],
        [0.1, 2.3, 0.4],
        [0.1, 2.8, 0.8],
      ],
      0.08,
    );
    return b.foliage(
      [
        [0, 3.7, 0, 1.4],
        [1.1, 3.1, 0.3, 0.95],
        [-1.1, 3.2, -0.2, 1],
        [0.1, 3.0, 1.05, 0.95],
        [-0.2, 3.2, -1.05, 0.95],
        [0.5, 4.5, -0.3, 0.8],
      ],
      620,
      G1,
      0.36,
    );
  },
  () => {
    const b = new Build();
    b.put(
      limb(
        [
          [0, 0, 0],
          [0.1, 1.2, 0.04],
          [-0.06, 2.5, 0],
          [0.05, 4.4, 0],
        ],
        [0.2, 0.15, 0.12, 0.05],
        (p) => {
          const s = Math.sin(p.y * 9 + Math.sin(p.y * 31) * 2 + p.x * 14);
          return new THREE.Color(s > 0.86 ? '#3a3a40' : s > 0.7 ? '#a9a6a0' : '#f6f2ea');
        },
        14,
        40,
      ),
      'matte',
    );
    for (const [x, y, z] of [
      [0.7, 3.1, 0.2],
      [-0.7, 3.4, -0.1],
      [0.1, 3.8, 0.6],
      [-0.1, 3.0, -0.6],
    ])
      br(
        b,
        [
          [0, y - 0.9, 0],
          [x * 0.5, y - 0.3, z * 0.5],
          [x, y, z],
        ],
        0.045,
        '#e6e0d4',
      );
    return b.foliage(
      [
        [0, 4.7, 0, 0.85, 1.15],
        [0.55, 3.9, 0.2, 0.72, 1.1],
        [-0.55, 4.0, -0.15, 0.75, 1.1],
        [0.05, 3.5, 0.6, 0.62, 1.1],
        [0, 3.4, -0.6, 0.62, 1.1],
        [0.08, 5.5, 0, 0.48, 1.2],
      ],
      520,
      ['#6fa52e', '#9ccb3c', '#eef27a'],
      0.24,
      0.55,
    );
  }, // birch
  () => {
    const b = new Build();
    trunk(b, 1.9, 0.24);
    br(
      b,
      [
        [0, 1.1, 0],
        [0.6, 1.7, 0.1],
        [1.2, 2.3, 0.2],
      ],
      0.11,
    );
    br(
      b,
      [
        [0, 1.2, 0],
        [-0.6, 1.9, 0.1],
        [-1.2, 2.4, 0],
      ],
      0.1,
    );
    br(
      b,
      [
        [0, 1.4, 0],
        [0, 2.0, -0.6],
        [0.1, 2.5, -1.1],
      ],
      0.08,
    );
    b.foliage(
      [
        [0, 3.2, 0, 1.25, 0.8],
        [1.25, 2.7, 0.3, 0.95, 0.8],
        [-1.25, 2.8, 0.1, 1.0, 0.8],
        [0.1, 2.7, -1.2, 0.9, 0.8],
        [0, 2.6, 1.15, 0.9, 0.8],
      ],
      640,
      ['#c9628c', '#f59ac0', '#ffe3ee'],
      0.26,
      0,
    );
    return b;
  }, // cherry in blossom
  () => {
    const b = new Build();
    trunk(b, 3.0, 0.26);
    br(
      b,
      [
        [0, 1.9, 0],
        [0.5, 2.6, 0.2],
        [0.8, 3.4, 0.3],
      ],
      0.1,
    );
    br(
      b,
      [
        [0, 2.1, 0],
        [-0.5, 2.9, 0],
        [-0.8, 3.6, -0.2],
      ],
      0.1,
    );
    return b.foliage(
      [
        [0, 5.3, 0, 1.15],
        [0.75, 4.5, 0.3, 1.05],
        [-0.75, 4.6, -0.2, 1.05],
        [0, 4.2, 0.85, 0.95],
        [0, 4.3, -0.85, 0.95],
        [0.1, 6.2, 0.1, 0.75],
        [0, 3.6, 0, 0.85],
      ],
      720,
      ['#2c6b34', '#3f9142', '#97cf58'],
      0.34,
      0.1,
    );
  }, // tall lime
  () => {
    const b = new Build();
    trunk(b, 2.1, 0.21);
    br(
      b,
      [
        [0, 1.3, 0],
        [0.5, 2.0, 0.2],
        [0.95, 2.6, 0.3],
      ],
      0.09,
    );
    br(
      b,
      [
        [0, 1.4, 0],
        [-0.4, 2.1, -0.2],
        [-0.9, 2.6, -0.4],
      ],
      0.09,
    );
    return b.foliage(
      [
        [0.1, 3.6, 0, 1.2, 0.95],
        [0.95, 2.95, 0.35, 0.9],
        [-0.95, 3.0, -0.3, 0.9],
        [-0.3, 2.8, 0.95, 0.8],
        [0.4, 2.9, -0.95, 0.85],
      ],
      560,
      ['#b4501c', '#e2832a', '#ffd35a'],
      0.33,
      0.15,
    );
  }, // maple
];
const orange = [
  () => {
    const b = new Build();
    trunk(b, 1.8, 0.18);
    br(
      b,
      [
        [0, 1.1, 0],
        [0.35, 1.6, 0.1],
        [0.7, 2.1, 0.2],
      ],
      0.08,
    );
    br(
      b,
      [
        [0, 1.2, 0],
        [-0.35, 1.7, 0],
        [-0.7, 2.2, 0],
      ],
      0.08,
    );
    b.foliage(
      [
        [0, 2.95, 0, 1.2],
        [0.8, 2.55, 0.3, 0.8],
        [-0.8, 2.6, 0.1, 0.85],
        [0, 2.5, -0.8, 0.8],
        [0.1, 2.5, 0.85, 0.8],
      ],
      480,
      G2,
      0.3,
    );
    fruit(b, 18, 1.5, 2.72, ['#f57b0a', '#ffb347']);
    return b;
  },
  () => {
    const b = new Build();
    trunk(b, 1.5, 0.16);
    br(
      b,
      [
        [0, 0.9, 0],
        [-0.3, 1.5, 0.2],
        [-0.55, 2.0, 0.4],
      ],
      0.07,
    );
    br(
      b,
      [
        [0, 1.0, 0],
        [0.3, 1.6, -0.1],
        [0.6, 2.1, -0.3],
      ],
      0.07,
    );
    b.foliage(
      [
        [0, 2.9, 0, 1.0, 1.15],
        [0.5, 2.3, 0.4, 0.78],
        [-0.6, 2.35, 0.1, 0.8],
        [0.1, 2.2, -0.65, 0.75],
      ],
      430,
      ['#3f7d2a', '#62a836', '#cfe85a'],
      0.28,
    );
    fruit(b, 15, 1.2, 2.55, ['#f2c200', '#fff07a'], 0.115);
    return b;
  }, // lemon
  () => {
    const b = new Build();
    trunk(b, 1.7, 0.21);
    br(
      b,
      [
        [0, 1.0, 0],
        [0.6, 1.6, 0.1],
        [1.1, 2.0, 0.2],
      ],
      0.09,
    );
    br(
      b,
      [
        [0, 1.1, 0],
        [-0.5, 1.7, -0.3],
        [-1.0, 2.1, -0.5],
      ],
      0.09,
    );
    b.foliage(
      [
        [0, 2.75, 0, 1.25, 0.82],
        [1.05, 2.35, 0.2, 0.85, 0.85],
        [-1.05, 2.4, -0.35, 0.85, 0.85],
        [-0.1, 2.3, 1.0, 0.82, 0.85],
        [0.2, 2.35, -1.0, 0.8, 0.85],
      ],
      520,
      ['#2f7a35', '#4da63f', '#b9e25a'],
      0.31,
    );
    fruit(b, 17, 1.6, 2.45, ['#c9221c', '#ff6a50'], 0.125);
    return b;
  }, // apple
];
const column = [
  () => {
    const b = new Build();
    trunk(b, 0.8, 0.16);
    const L = [];
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      L.push([0, 0.95 + t * 4.0, 0, 0.66 * Math.sin((0.2 + t * 0.8) * Math.PI * 0.96) + 0.1, 1.3]);
    }
    return b.foliage(L, 560, ['#22663a', '#2f8a46', '#84c850'], 0.3, -0.9);
  },
  () => {
    const b = new Build();
    trunk(b, 1.1, 0.15);
    const L = [];
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      L.push([
        Math.sin(t * 5) * 0.05,
        1.15 + t * 5.2,
        Math.cos(t * 4) * 0.05,
        0.46 * Math.sin((0.16 + t * 0.84) * Math.PI * 0.95) + 0.09,
        1.5,
      ]);
    }
    return b.foliage(L, 520, ['#2f7440', '#48994a', '#a6d860'], 0.26, -0.95);
  }, // slim poplar
  () => {
    const b = new Build();
    trunk(b, 0.55, 0.17);
    return b.foliage(
      [
        [0, 1.25, 0, 0.92, 0.9],
        [0, 2.15, 0, 0.78, 0.95],
        [0, 3.0, 0, 0.6, 1],
        [0, 3.75, 0, 0.4, 1.1],
        [0, 4.3, 0, 0.2, 1.3],
      ],
      540,
      ['#1f5b3c', '#2c7f50', '#74bd63'],
      0.28,
      -0.6,
    );
  }, // plump cone
];
const umbrella = [
  () => {
    const b = new Build();
    trunk(b, 3.5, 0.24);
    for (const [x, z] of [
      [1.5, 0.3],
      [-1.4, -0.3],
      [0.3, 1.3],
      [-0.2, -1.3],
    ])
      br(
        b,
        [
          [0, 2.3, 0],
          [x * 0.5, 3.05, z * 0.5],
          [x, 3.75, z],
        ],
        0.085,
      );
    return b.foliage(
      [
        [0, 4.3, 0, 1.6, 0.5],
        [1.6, 4.0, 0.3, 1.15, 0.5],
        [-1.6, 4.0, -0.3, 1.15, 0.5],
        [0.3, 3.95, 1.5, 1.1, 0.5],
        [-0.2, 3.95, -1.5, 1.1, 0.5],
      ],
      640,
      ['#2f7d38', '#46a544', '#b8e652'],
      0.33,
      -0.1,
    );
  },
  () => {
    const b = new Build();
    b.put(
      limb(
        [
          [0, 0, 0],
          [0.28, 1.3, 0.05],
          [0.15, 2.6, -0.05],
          [0.75, 4.1, 0.1],
        ],
        [0.3, 0.2, 0.17, 0.1],
        bark('#8f4f26', '#bb7038'),
        14,
        30,
      ),
      'matte',
    );
    br(
      b,
      [
        [0.18, 2.4, 0],
        [-0.5, 3.1, 0.2],
        [-1.15, 3.55, 0.35],
      ],
      0.09,
    );
    br(
      b,
      [
        [0.3, 3.0, 0],
        [1.1, 3.6, -0.4],
        [1.8, 4.0, -0.6],
      ],
      0.08,
    );
    return b.foliage(
      [
        [0.75, 4.75, 0.1, 1.35, 0.46],
        [2.0, 4.35, -0.6, 0.95, 0.5],
        [-1.2, 3.95, 0.4, 1.05, 0.48],
        [0.5, 4.45, 1.2, 0.9, 0.48],
        [0.3, 4.5, -1.2, 0.85, 0.48],
      ],
      600,
      ['#2c7040', '#3f9450', '#a2d865'],
      0.31,
      -0.1,
    );
  }, // leaning pine
];
// fronds with a toothed edge that bow under their own weight
function frond(l, w, up, droop, twist, teeth = 9) {
  const P = [];
  for (let i = 0; i <= teeth; i++) {
    const u = i / teeth,
      h = w * Math.sin(Math.PI * Math.pow(u, 0.72)) * (1 - 0.25 * u) + 0.03;
    P.push([u * l, h]);
    if (i < teeth) P.push([(u + 0.72 / teeth) * l, h * 0.52]);
  }
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  P.forEach((p) => s.lineTo(...p));
  s.lineTo(l * 1.04, 0);
  [...P].reverse().forEach((p) => s.lineTo(p[0], -p[1]));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false, curveSegments: 1 }),
    A = g.attributes.position;
  for (let i = 0; i < A.count; i++) {
    const x = A.getX(i),
      y = A.getY(i),
      u = x / l;
    A.setXYZ(
      i,
      x * (1 - 0.16 * u * u * droop),
      y * Math.cos(twist * u),
      A.getZ(i) + up * Math.sin(u * 2.2) - droop * u * u * l * 0.62 - Math.abs(y) * 0.55,
    );
  }
  g.computeVertexNormals();
  return g;
}
function palm({ h, lean, r = 0.2, n = 9, len = 2.4, w = 0.42, up = 0.5, droop = 1, cols, co = 3, bend = 0, skirt = 0 }) {
  const b = new Build(),
    A = [
      [0, 0, 0],
      [lean * 0.12 + bend, h * 0.3, 0],
      [lean * 0.45 + bend * 0.7, h * 0.65, 0.02],
      [lean, h, 0],
    ];
  b.put(
    limb(
      [[0, -0.1, 0], ...A.slice(1)],
      [r * 1.7, r * 1.15, r * 0.95, r * 0.82],
      (p) => {
        const s = Math.sin(p.y * 12.5);
        return new THREE.Color(s > 0.72 ? '#8f5528' : '#c98848').lerp(new THREE.Color('#e0a868'), clamp(p.y / h, 0, 1) * 0.6);
      },
      14,
      44,
    ),
    'matte',
  );
  const F = [
    frond(len, w, up, droop, 0.5),
    frond(len * 0.9, w * 0.95, up * 1.5, droop * 0.55, -0.5),
    frond(len * 0.95, w, up * 0.5, droop * 1.35, 0.3),
  ];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832 + rr(-0.14, 0.14),
      q = F[i % 3];
    b.add(q, cols[i % cols.length], [lean, h - 0.04, 0], [-Math.PI / 2, 0, a], rr(0.9, 1.08));
  }
  if (skirt)
    for (let i = 0; i < 7; i++)
      b.add(
        frond(len * 0.55, w * 0.7, -0.2, 2.0, 0, 5),
        ['#b98a45', '#cfa25a'][i % 2],
        [lean, h - 0.22, 0],
        [-Math.PI / 2, 0, i * 0.9 + 0.3],
      );
  b.add(ball(r * 1.15, 3), '#7d4a22', [lean, h - 0.06, 0], 0, [1, 0.8, 1]);
  for (let i = 0; i < co; i++)
    b.add(
      ball(0.16, 3),
      ['#6f4320', '#a06a35'],
      [lean + Math.cos(i * 2.1 + 0.4) * 0.24, h - 0.26, Math.sin(i * 2.1 + 0.4) * 0.24],
    );
  return b;
}
const PALM = [
  () => palm({ h: 4.2, lean: 0.25, cols: ['#3fae3a', '#62c944', '#4fbb3e'] }),
  () =>
    palm({
      h: 5.4,
      lean: 1.15,
      bend: -0.12,
      r: 0.18,
      n: 10,
      len: 2.2,
      w: 0.36,
      up: 0.7,
      cols: ['#2f9a44', '#48b551', '#6ccc55'],
      co: 4,
    }),
  () =>
    palm({
      h: 2.9,
      lean: -0.35,
      r: 0.25,
      n: 11,
      len: 2.55,
      w: 0.5,
      up: 0.85,
      droop: 0.75,
      cols: ['#7cc93c', '#9add4b', '#5fb53a'],
      co: 0,
    }),
  () =>
    palm({
      h: 4.7,
      lean: -0.7,
      bend: 0.15,
      r: 0.2,
      n: 8,
      len: 2.75,
      w: 0.4,
      up: 0.35,
      droop: 1.3,
      cols: ['#2c8f3e', '#3da64a', '#57ba4c'],
      co: 5,
    }),
  () =>
    palm({
      h: 3.7,
      lean: 0.1,
      r: 0.28,
      n: 13,
      len: 1.9,
      w: 0.46,
      up: 0.8,
      droop: 0.6,
      cols: ['#4aa35a', '#6bbf6a', '#86d076'],
      co: 0,
      skirt: 1,
    }),
];
const spruce = [
  (g = ['#1f5f3a', '#2f8050'], s = 1) => {
    const b = new Build();
    b.add(cyl(0.22, 0.16, 1, 9), '#7a4a28', [0, 0.4, 0]);
    for (let k = 0; k < 5; k++) {
      const y = 0.7 + k * 0.82 * s,
        r = 1.55 - k * 0.28;
      b.add(new THREE.ConeGeometry(r * 0.8, 1.35 * s, 22), g, [0, y + 0.5, 0], 0, 1, 'matte');
      for (let i = 0; i < 42 - k * 6; i++) {
        const a = i * 2.4,
          q = Math.sqrt(rnd());
        b.blade(
          [Math.cos(a) * r * 0.75 * q, y + 0.55 - q * 0.55 + 0.12, Math.sin(a) * r * 0.75 * q],
          [Math.cos(a), -0.42, Math.sin(a)],
          0.55,
          0.1,
          i % 3 ? g[1] : '#4da062',
        );
      }
    }
    return b;
  },
  () => spruce[0](['#3f7f78', '#68a89a'], 1.18),
];
const oak = [
  () => {
    const b = new Build();
    b.add(
      lathe(
        [
          [0, 0],
          [0.6, 0],
          [0.4, 0.5],
          [0.32, 2.4],
          [0.28, 3.4],
          [0, 3.4],
        ],
        12,
      ),
      BK,
    );
    return b.foliage(
      [
        [0, 5, 0, 1.9],
        [1.5, 4.3, 0.4, 1.3],
        [-1.5, 4.4, -0.2, 1.35],
        [0.2, 4.2, 1.5, 1.25],
        [-0.2, 4.4, -1.5, 1.25],
        [0.4, 6.1, 0, 1.2],
      ],
      760,
      ['#2c6f2f', '#479a38', '#a9d84c'],
      0.42,
    );
  },
  () => {
    const b = new Build();
    b.put(
      limb(
        [
          [0, 0, 0],
          [-0.15, 1.2, 0.05],
          [0.12, 2.4, 0],
          [0, 3.6, 0],
        ],
        [0.62, 0.38, 0.32, 0.22],
        bark('#6f4a2c', '#9a6a40'),
        14,
        30,
      ),
      'matte',
    );
    br(
      b,
      [
        [0, 2.0, 0],
        [0.9, 2.9, 0.2],
        [1.8, 3.4, 0.3],
      ],
      0.15,
      '#8a5c36',
    );
    br(
      b,
      [
        [0, 2.2, 0],
        [-0.9, 3.0, -0.2],
        [-1.7, 3.7, -0.4],
      ],
      0.14,
      '#8a5c36',
    );
    return b.foliage(
      [
        [0, 4.6, 0, 1.7, 0.85],
        [1.8, 4.0, 0.3, 1.3, 0.85],
        [-1.7, 4.3, -0.4, 1.3, 0.85],
        [0.2, 3.9, 1.6, 1.2, 0.85],
        [0.1, 4.1, -1.6, 1.2, 0.85],
        [-0.6, 5.7, 0.3, 1.1, 0.85],
      ],
      780,
      ['#3d6f26', '#6a9a32', '#d3dc5a'],
      0.4,
    );
  },
];
export const TREES = { r: round, o: orange, c: column, u: umbrella, p: PALM, s: spruce, k: oak };
const hash = (x, z) => {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
// list of [x, z, rot, scale] -> group; `mix` = how often each kind comes up
export function plant(kind, list, mix) {
  const K = TREES[kind],
    M = mix || K.map(() => 1),
    sum = M.reduce((a, b) => a + b),
    L = K.map(() => []),
    g = new THREE.Group();
  let last = -1;
  list.forEach(([x, z, r, s = 1]) => {
    let u = hash(x, z) * sum,
      i = 0;
    while (i < K.length - 1 && u >= M[i]) u -= M[i++];
    if (i === last && K.length > 1 && hash(z, x) < 0.8) i = (i + 1) % K.length;
    while (!M[i]) i = (i + 1) % K.length;
    last = i;
    const h1 = hash(x + 3, z),
      h2 = hash(x, z + 7),
      h3 = hash(x + 11, z + 5);
    const e = [
      x,
      z,
      r,
      s * (0.88 + h3 * 0.24),
      0,
      0.86 + h1 * 0.34,
      new THREE.Color(0.9 + h2 * 0.16, 0.93 + h1 * 0.1, 0.86 + h3 * 0.16),
    ];
    L[i].push(e);
    plant.log.push({ x, z, l: e, kind });
  });
  L.forEach((l, i) => {
    if (!l.length) return;
    const q = K[i]().inst(l, true, 44);
    q.userData.palm = kind === 'p';
    g.add(q);
  });
  return g;
}

plant.log = [];
