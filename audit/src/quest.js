// Everything here is about rubbish: litter lying along the road, big old things in a press, a raccoon in the bin, and toys made of what was collected.
import { THREE, Build, poly, ext, box, cyl, lathe, ball, tube, torus, mtx, clamp, lerp } from './kit.js';
import { makePet } from './critters.js';
import { makeEdge } from './edge.js';
const HP = Math.PI / 2,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  R = (a, b) => a + Math.random() * (b - a),
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const STAR = (r, q = 0.45) => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.2832 + HP,
      k = i % 2 ? r * q : r;
    i ? s.lineTo(Math.cos(a) * k, Math.sin(a) * k) : s.moveTo(0, k);
  }
  s.closePath();
  return s;
};
const RB = ['#ff5a5f', '#ff9a3c', '#ffd93d', '#5fd068', '#45b8f0', '#4f7be8', '#a26be8', '#ff7fc0'];
const SKIN = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
const tyre = (b, m, R = 0.55, w = 0.3) => {
  b.add(
    lathe(
      [
        [R * 0.52, -w / 2],
        [R * 0.85, -w / 2 - 0.015],
        [R, -w * 0.32],
        [R, w * 0.32],
        [R * 0.85, w / 2 + 0.015],
        [R * 0.52, w / 2],
        [R * 0.46, 0],
        [R * 0.52, -w / 2],
      ],
      40,
    ),
    '#343944',
    m,
    0,
    1,
    'matte',
  );
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * 6.2832;
    b.add(
      box(0.05, w * 0.72, 0.07, 0.012, 1),
      '#282c35',
      m.clone().multiply(mtx([Math.cos(a) * R, 0, Math.sin(a) * R], [0, -a, 0])),
      0,
      1,
      'matte',
    );
  }
  return b;
};
const LOAD = {
  sofa: () =>
    new Build()
      .add(box(1.9, 0.34, 0.92, 0.1, 4), '#c94a64', [0, 0.34, 0], 0, 1, 'matte')
      .add(box(1.9, 0.78, 0.3, 0.12, 4), '#b23f56', [0, 0.74, -0.36], [-0.1, 0, 0], 1, 'matte')
      .both(box(0.3, 0.62, 0.96, 0.13, 4), '#b23f56', [0.94, 0.46, 0], 0, 1, 'matte')
      .both(box(0.74, 0.2, 0.66, 0.08, 4), '#e0708a', [0.4, 0.58, 0.1], 0, 1, 'matte')
      .both(cyl(0.05, 0.04, 0.16, 14), '#6b4a2a', [0.8, 0.08, 0.34])
      .both(cyl(0.05, 0.04, 0.16, 14), '#6b4a2a', [0.8, 0.08, -0.34])
      .add(box(0.3, 0.012, 0.26, 0.004, 1), '#ffc21f', [0.42, 0.688, 0.16], [0, 0.5, 0], 1, 'matte'),
  tyres: () => {
    const b = new Build();
    for (const s of [1, -1])
      for (let i = 0; i < 3; i++)
        tyre(b, mtx([s * 0.58 + (i % 2 ? 0.03 : -0.02), 0.16 + i * 0.315, i % 2 ? 0.04 : -0.03], [0, i, 0]), 0.55);
    tyre(b, mtx([0, 1.12, 0], [0, 0.4, 0]), 0.55);
    return b;
  },
  fridge: () =>
    new Build()
      .add(box(1.0, 1.95, 0.9, 0.11, 5), '#eaf3f8', [0, 1.03, 0], 0, 1, 'paint')
      .add(box(0.94, 1.12, 0.07, 0.03, 3), '#f7fbfd', [0, 0.66, 0.46])
      .add(box(0.94, 0.6, 0.07, 0.03, 3), '#f7fbfd', [0, 1.62, 0.46])
      .add(
        tube(
          [
            [-0.34, 0.86, 0.5],
            [-0.34, 0.86, 0.57],
            [-0.34, 1.14, 0.57],
            [-0.34, 1.14, 0.5],
          ],
          0.025,
          10,
          16,
        ),
        '#8a93a6',
        0,
        0,
        1,
        'metal',
      )
      .add(
        tube(
          [
            [-0.34, 1.42, 0.5],
            [-0.34, 1.42, 0.57],
            [-0.34, 1.62, 0.57],
            [-0.34, 1.62, 0.5],
          ],
          0.025,
          10,
          16,
        ),
        '#8a93a6',
        0,
        0,
        1,
        'metal',
      )
      .add(ext(STAR(0.1), 0.02, 0.006, 2), '#ff6f61', [0.18, 1.66, 0.5])
      .add(box(0.13, 0.13, 0.02, 0.02, 2), '#4fce5d', [0.22, 0.92, 0.505], [0, 0, 0.2])
      .both(cyl(0.05, 0.05, 0.07, 14), '#4a5068', [0.36, 0.035, 0.28])
      .both(cyl(0.05, 0.05, 0.07, 14), '#4a5068', [0.36, 0.035, -0.28]),
  motor: () => {
    const b = new Build()
      .add(
        lathe(
          [
            [0, 0],
            [0.62, 0],
            [0.66, 0.05],
            [0.4, 0.62],
            [0.26, 0.84],
            [0, 0.84],
          ],
          44,
        ),
        ['#4a5068', '#8a93a6'],
        [0, 0.0, 0],
        0,
        1,
        'metal',
      )
      .add(
        lathe(
          [
            [0, 0.84],
            [0.44, 0.86],
            [0.5, 0.94],
            [0.5, 1.42],
            [0.42, 1.52],
            [0, 1.54],
          ],
          40,
        ),
        '#d5dce8',
        0,
        0,
        1,
        'metal',
      )
      .add(torus(0.505, 0.045, 6.2832, 40, 10), '#ffc21f', [0, 1.18, 0], [HP, 0, 0]);
    for (let i = 0; i < 4; i++) {
      const a = i * HP + 0.5;
      b.add(
        tube(
          [
            [Math.cos(a) * 0.47, 1.36, Math.sin(a) * 0.47],
            [Math.cos(a) * 0.66, 1.15, Math.sin(a) * 0.66],
            [Math.cos(a) * 0.52, 0.72, Math.sin(a) * 0.52],
            [Math.cos(a) * 0.36, 0.66, Math.sin(a) * 0.36],
          ],
          0.042,
          12,
          18,
        ),
        i % 2 ? '#e5533f' : '#37a7f0',
      );
    }
    return b;
  },
};
LOAD.washer = () =>
  new Build()
    .add(box(1.14, 1.3, 1.0, 0.1, 5), '#f4f8fb', [0, 0.7, 0], 0, 1, 'paint')
    .add(torus(0.36, 0.06, 6.2832, 44, 12), '#c9d2de', [0, 0.62, 0.5], 0, 1, 'metal')
    .add(cyl(0.33, 0.33, 0.05, 40, 0.02), ['#2f6f9a', '#a9e6ff'], [0, 0.62, 0.505], [HP, 0, 0], 1, 'window')
    .add(box(1.02, 0.2, 0.04, 0.03, 3), '#dfe7ee', [0, 1.19, 0.49])
    .add(cyl(0.075, 0.075, 0.06, 24, 0.015), '#ff8a3c', [0.34, 1.19, 0.52], [HP, 0, 0])
    .add(box(0.26, 0.09, 0.03, 0.02, 2), '#37a7f0', [-0.3, 1.19, 0.515])
    .both(cyl(0.05, 0.05, 0.07, 14), '#4a5068', [0.42, 0.035, 0.36])
    .both(cyl(0.05, 0.05, 0.07, 14), '#4a5068', [0.42, 0.035, -0.36]);
// what stands where, and what the collected rubbish turns into on each map
const BIG = {
  town: ['sofa', 'washer', 'fridge', 'tyres'],
  farm: ['tyres', 'washer', 'sofa', 'fridge'],
  winter: ['fridge', 'sofa', 'tyres', 'washer'],
  mount: ['tyres', 'fridge', 'sofa', 'washer'],
  space: ['motor', 'fridge', 'tyres', 'washer'],
};
const MADE = {
  town: [
    ['tramp', 91, -5],
    ['xylo', 'far', 70],
    ['arch', 'isle', 60],
    ['salute', 108, 5],
  ],
  farm: [
    ['tramp', -58, 21],
    ['xylo', 'loop', 60],
    ['salute', 60, -34],
    ['arch', 'vil', 300],
  ],
  winter: [
    ['tramp', 91, -5],
    ['xylo', 'far', 74],
    ['salute', 108, 5],
    ['arch', 'isle', 60],
  ],
  mount: [
    ['tramp', 41, 21],
    ['xylo', 'far', 60],
    ['arch', 'east', 40],
    ['salute', 57, 14],
  ],
  space: [
    ['tramp', -20, 21.2],
    ['xylo', 'far', 72],
    ['salute', 58, 36],
    ['arch', 'isle', 60],
  ],
};
const SAYS = {
  tramp: 'Old tires became a trampoline! Jump!',
  xylo: 'Old boards became a musical road!',
  arch: 'Plastic caps became a rainbow!',
  salute: 'Old pipes became a confetti cannon!',
};
export const MADE_N = 4;

// the press: a yellow frame that squeezes a big old thing into a small cube
function pressM() {
  const g = new THREE.Group(),
    b = new Build(),
    Y = '#ffc21f',
    D = '#37415a';
  b.add(box(3.3, 0.2, 2.2, 0.07, 3), D, [0, 0.1, 0]).add(box(2.7, 0.06, 1.8, 0.02, 2), '#8a93a6', [0, 0.22, 0], 0, 1, 'metal');
  for (const s of [1, -1]) {
    b.add(box(0.3, 3.5, 0.52, 0.07, 4), Y, [s * 1.46, 1.85, 0]).add(
      box(0.1, 3.1, 0.2, 0.03, 2),
      D,
      [s * 1.29, 1.85, 0],
      0,
      1,
      'metal',
    );
    for (const z of [0.5, -0.5])
      b.add(
        tube(
          [
            [s * 1.46, 0.22, z * 1.7],
            [s * 1.46, 0.8, z * 0.7],
            [s * 1.46, 1.25, z * 0.45],
          ],
          0.07,
          12,
          14,
        ),
        Y,
      );
    b.add(cyl(0.1, 0.1, 0.13, 24, 0.03), '#ff5f5a', [s * 1.46, 3.05, 0.28], [HP, 0, 0]);
  }
  b.add(box(3.4, 0.52, 0.74, 0.12, 4), Y, [0, 3.62, 0]).add(
    lathe(
      [
        [0, 0],
        [0.3, 0],
        [0.32, 0.05],
        [0.32, 0.58],
        [0.24, 0.68],
        [0, 0.68],
      ],
      36,
    ),
    '#ff8a3c',
    [0, 3.84, 0],
  );
  for (let i = 0; i < 7; i++)
    b.add(
      ext(
        poly(
          [
            [-0.12, -0.13],
            [0.02, -0.13],
            [0.14, 0.13],
            [0, 0.13],
          ],
          0.01,
        ),
        0.02,
        0.005,
        1,
      ),
      D,
      [-1.05 + i * 0.35, 3.62, 0.372],
    );
  g.add(b.mesh());
  const h = new THREE.Group(),
    q = new Build()
      .add(box(2.3, 0.22, 1.62, 0.06, 3), '#ff5f5a', [0, 0.11, 0])
      .add(box(2.1, 0.12, 1.4, 0.05, 3), Y, [0, 0.28, 0])
      .add(cyl(0.17, 0.17, 2.6, 28), '#e8edf3', [0, 1.6, 0], 0, 1, 'metal');
  for (let i = 0; i < 8; i++) q.add(box(0.12, 0.05, 1.5, 0.02, 2), '#ffd9d6', [-0.98 + i * 0.28, -0.005, 0]);
  h.add(q.mesh());
  h.position.y = 2.72;
  g.add(h);
  g.userData.h = h;
  return g;
}
const BALE = {
  sofa: ['#c94a64', '#e0708a', '#ffc21f'],
  washer: ['#e6eef4', '#9fd0ea', '#ff8a3c'],
  fridge: ['#dcebf3', '#ff6f61', '#4fce5d'],
  tyres: ['#343944', '#4a5160', '#262a33'],
  motor: ['#8a93a6', '#ffc21f', '#e5533f'],
};
const baleM = (k) => {
  const C = BALE[k],
    b = new Build().add(
      box(0.98, 0.84, 0.98, 0.1, 5),
      C[0],
      [0, 0.42, 0],
      0,
      1,
      k === 'tyres' || k === 'sofa' ? 'matte' : 'paint',
    );
  for (const [x, y, z, w, h, r, c] of [
    [0.2, 0.56, 0.492, 0.36, 0.22, 0.3, 1],
    [-0.22, 0.3, 0.492, 0.3, 0.26, -0.25, 2],
    [0.1, 0.18, 0.492, 0.22, 0.12, 0.1, 1],
  ])
    for (let s = 0; s < 4; s++)
      b.add(
        box(w, h, 0.03, 0.012, 2),
        C[c],
        mtx([0, 0, 0], [0, s * HP, 0]).multiply(mtx([x * (s % 2 ? -1 : 1), y, z], [0, 0, r])),
      );
  for (const x of [-0.26, 0.26]) b.add(box(0.06, 0.86, 1.0, 0.02, 2), '#ffd23d', [x, 0.42, 0]);
  return b.mesh();
};

export function makeAdventure(c) {
  const {
    scene,
    cam,
    S,
    W,
    save,
    keep,
    sound,
    say,
    pop,
    earn,
    confetti,
    flake,
    puff,
    wait,
    tween,
    nearest,
    hill,
    toss,
    hopper,
    lid,
  } = c;
  save.made ||= {};
  const A = { k: null, used: [], shot: null },
    sets = {};
  const pens = () =>
    c.HERDS.filter((H) => {
      let v = H.root;
      while (v) {
        if (!v.visible) return false;
        v = v.parent;
      }
      return true;
    }).map((H) => H.pen);
  const clear = (x, z, r, road = r + 5.1) => {
    if (z > 39.2 - r && z < 151 + r) return false;
    if (nearest(x, z).dist < road) return false;
    if (W.circles.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + r)) return false;
    if (W.boxes.some((b) => Math.abs(b.x - x) < b.hx + r && Math.abs(b.z - z) < b.hz + r)) return false;
    if ((W.things || []).some((t) => Math.hypot(t.x - x, t.z - z) < t.r + r + 0.3)) return false;
    if (c.place().rail?.some((q) => Math.hypot(q[0] - x, q[1] - z) < r + 1.5)) return false;
    if (pens().some((p) => x > p[0] - r && x < p[1] + r && z > p[2] - r && z < p[3] + r)) return false;
    if (Math.abs(x - 26) < 14 + r && z < -31 + r && z > -62) return false;
    if (Math.abs(z - 3) < 8.4 + r && x < -44 && x > -76) return false;
    for (const k in c.MG) {
      const g = c.MG[k];
      if (g.k && g.place.includes(A.k)) {
        const w = k === 'cubes' ? 9.6 : 4;
        if (Math.abs(g.x - x) < w + r && Math.abs(g.z + (g.z > 100 ? 0 : Math.sign(g.z) * 2) - z) < 4.4 + r) return false;
      }
    }
    if (
      W.ramps.some((q) => {
        const X = q.x + (Math.sin(q.h) * (q.L + q.P + q.D)) / 2,
          Z = q.z + (Math.cos(q.h) * (q.L + q.P + q.D)) / 2;
        return Math.hypot(X - x, Z - z) < (q.L + q.P + q.D) / 2 + r + 1.5;
      })
    )
      return false;
    if ([...(W.bins || []), ...(W.litter || [])].some((q) => Math.hypot(q.x - x, q.z - z) < r + 1.0)) return false;
    return !A.used.some((u) => Math.hypot(u[0] - x, u[1] - z) < u[2] + r + 0.4);
  };
  const along = (P, i, o = 0) => {
    const L = W.paths[P],
      n = L.length,
      q = L[((Math.round(i) % n) + n) % n];
    return { x: q.x - q.tz * o, z: q.z + q.tx * o, h: Math.atan2(q.tx, q.tz), tx: q.tx, tz: q.tz };
  };
  const open2 = (P) => ['far', 'east', 'mid', 'imid', 'vmid', 'bridge'].includes(P);
  const mow = (x, z, r) => {
    const M = new THREE.Matrix4(),
      P = V(),
      root = c.place().root;
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (!o.isInstancedMesh) return;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, M);
        P.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld);
        if (Math.hypot(P.x - x, P.z - z) < r + 0.55 && P.y < 1.2) {
          M.makeScale(0, 0, 0);
          M.setPosition(P.x, -5, P.z);
          o.setMatrixAt(i, M);
          o.instanceMatrix.needsUpdate = true;
        }
      }
    });
  };
  const side = (P, i, o) => {
    for (let e = 0; e < 18; e++)
      for (const s of [1, -1]) {
        const w = along(P, i + (e % 2 ? -1 : 1) * Math.ceil(e / 2) * 1.5, s * (o + 0.9));
        if (
          !W.circles.some((q) => Math.hypot(q.x - w.x, q.z - w.z) < q.r + 0.95) &&
          !W.boxes.some((q) => Math.abs(q.x - w.x) < q.hx + 0.9 && Math.abs(q.z - w.z) < q.hz + 0.9) &&
          !(W.things || []).some((q) => Math.hypot(q.x - w.x, q.z - w.z) < q.r + 0.9) &&
          ![...W.bins, ...W.litter].some((q) => Math.hypot(q.x - w.x, q.z - w.z) < 2) &&
          nearest(w.x, w.z).dist > o + 0.2
        ) {
          const n = nearest(w.x, w.z).q;
          return { x: w.x, z: w.z, f: Math.atan2(n.x - w.x, n.z - w.z) };
        }
      }
    const w = along(P, i, o + 0.9),
      n = nearest(w.x, w.z).q;
    return { x: w.x, z: w.z, f: Math.atan2(n.x - w.x, n.z - w.z) };
  };
  const GIFT = {
    tramp(root, x, z) {
      const g = new THREE.Group();
      root.add(g);
      g.position.set(x, 0, z);
      const sp = A.k === 'space',
        b = new Build().add(
          lathe(
            [
              [2.18, 0.16],
              [2.44, 0.13],
              [2.58, 0.22],
              [2.58, 0.42],
              [2.44, 0.52],
              [2.18, 0.49],
              [2.14, 0.32],
              [2.18, 0.16],
            ],
            72,
          ),
          sp ? '#5a4a86' : '#343944',
          0,
          0,
          1,
          'matte',
        );
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.2832;
        b.add(cyl(0.1, 0.08, 0.3, 14), '#8a93a6', [Math.cos(a) * 2.35, 0.1, Math.sin(a) * 2.35], 0, 1, 'metal');
      }
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * 6.2832;
        b.add(
          box(0.07, 0.26, 0.13, 0.02, 1),
          sp ? '#483a70' : '#282c35',
          [Math.cos(a) * 2.585, 0.32, Math.sin(a) * 2.585],
          [0, -a, 0],
          1,
          'matte',
        );
      }
      g.add(b.mesh());
      const sk = new Build();
      for (let i = 0; i < 8; i++) {
        sk.add(
          new THREE.CircleGeometry(2.24, 12, (i / 8) * 6.2832, 0.7854).rotateX(-HP),
          i % 2 ? '#fffaf0' : RB[i],
          [0, 0, 0],
          0,
          1,
          'soft',
        );
      }
      sk.add(new THREE.CircleGeometry(0.5, 30).rotateX(-HP), '#ffc21f', [0, 0.012, 0], 0, 1, 'soft');
      const m = sk.mesh(false);
      m.traverse((o) => {
        if (o.isMesh) o.material = SKIN;
      });
      m.position.y = 0.3;
      g.add(m);
      let u = 9;
      return {
        g,
        x,
        z,
        r: 2.6,
        tick(dt, t) {
          u += dt;
          m.position.y = 0.3 + (u < 1.2 ? -Math.cos(u * 18) * 0.22 * Math.exp(-u * 3.4) : 0);
          if (S.mode === 'drive' && S.y < 0.08 && Math.hypot(S.x - x, S.z - z) < 2.5) {
            u = 0;
            S.y = 0.12;
            S.vy = 8.6;
            S.fl = 0.01;
            sound.boing();
            sound.sparkle();
            for (let i = 0; i < 26; i++)
              flake(V(x + R(-2, 2), 0.5, z + R(-2, 2)), RB[i % 8], { up: 7, sp: 5, life: 1.4, w: 0.16, h: 0.16 });
          }
        },
      };
    },
    xylo(root, P, i) {
      const q = along(P, i),
        g = new THREE.Group();
      root.add(g);
      g.position.set(q.x, 0, q.z);
      g.rotation.y = q.h;
      const N = 8,
        B = [];
      for (let k = 0; k < N; k++) {
        const m = new THREE.Mesh(
          box(8.7 - k * 0.28, 0.05, 1.28, 0.024, 3),
          new THREE.MeshStandardMaterial({ color: RB[k], roughness: 0.35, emissive: RB[k], emissiveIntensity: 0.12 }),
        );
        m.position.set(0, 0.075, (k - 3.5) * 1.75);
        m.receiveShadow = true;
        g.add(m);
        B.push({ m, z: m.position.z, e: 0 });
      }
      const b = new Build();
      for (const s of [1, -1]) {
        b.add(cyl(0.05, 0.05, 1.0, 12), '#f3f0fb', [s * 5.6, 0.5, -7.6])
          .add(
            tube(
              [
                [s * 5.6, 1.0, -7.6],
                [s * 5.6, 1.9, -7.6],
              ],
              0.06,
              10,
              4,
            ),
            '#3b2f3a',
          )
          .add(ball(0.24, 3), '#3b2f3a', [s * 5.6 - 0.18, 1.02, -7.6], 0, [1.25, 0.9, 1])
          .add(
            ext(
              poly(
                [
                  [0, 0],
                  [0.42, -0.22],
                  [0.42, -0.42],
                  [0, -0.22],
                ],
                0.02,
              ),
              0.07,
              0.02,
              2,
            ),
            '#3b2f3a',
            [s * 5.6, 1.92, -7.6],
          );
      }
      g.add(b.mesh());
      let p1 = null,
        p2 = null;
      return {
        g,
        x: q.x,
        z: q.z,
        r: 0,
        tick(dt) {
          const dx = S.x - q.x,
            dz = S.z - q.z,
            u = dx * q.tx + dz * q.tz,
            l = dx * q.tz - dz * q.tx,
            dir = Math.sin(S.h) * q.tx + Math.cos(S.h) * q.tz,
            a1 = u + 2.1 * dir,
            a2 = u - 1.7 * dir;
          if (p1 != null && Math.abs(l) < 5 && Math.abs(u) < 16 && S.y < 0.3)
            B.forEach((o, k) => {
              if (((p1 - o.z) * (a1 - o.z) <= 0 && p1 !== a1) || ((p2 - o.z) * (a2 - o.z) <= 0 && p2 !== a2)) {
                if (o.e < 0.75) {
                  o.e = 1;
                  sound.bell(k);
                  for (let i = 0; i < 5; i++)
                    flake(V(q.x + q.tx * o.z + R(-2, 2), 0.3, q.z + q.tz * o.z + R(-2, 2)), RB[k], {
                      up: 5,
                      sp: 3,
                      life: 1.1,
                      w: 0.15,
                      h: 0.15,
                    });
                }
              }
            });
          p1 = a1;
          p2 = a2;
          for (const o of B)
            if (o.e > 0) {
              o.e = Math.max(0, o.e - dt * 1.8);
              o.m.material.emissiveIntensity = 0.12 + o.e * 1.1;
              o.m.position.y = 0.075 - Math.sin(o.e * Math.PI) * 0.022;
            }
        },
      };
    },
    arch(root, P, i) {
      const q = along(P, i),
        g = new THREE.Group();
      root.add(g);
      g.position.set(q.x, 0, q.z);
      g.rotation.y = q.h;
      const b = new Build();
      for (let k = 0; k < 7; k++) {
        const r = 7.7 - k * 0.3,
          n = Math.floor((Math.PI * r) / 0.315);
        for (let i = 0; i <= n; i++) {
          const a = (i / n) * Math.PI;
          b.add(cyl(0.142, 0.142, 0.17, 14, 0.035), RB[k], [Math.cos(a) * r, 0.1 + Math.sin(a) * r, 0], [HP, 0, 0], 1, 'soft');
        }
      }
      for (const s of [1, -1])
        for (let i = 0; i < 3; i++)
          tyre(b, mtx([s * 6.8 + (i % 2 ? 0.06 : -0.05), 0.27 + i * 0.53, 0], [0, i * 0.7, 0]), 1.18 - i * 0.06, 0.5);
      g.add(b.mesh());
      let p = null,
        cd = 0;
      return {
        g,
        x: q.x,
        z: q.z,
        r: 0,
        col: [1, -1].map((s) => ({ x: q.x + q.tz * 6.95 * s, z: q.z - q.tx * 6.95 * s, r: 1.45 })),
        tick(dt) {
          cd -= dt;
          const u = (S.x - q.x) * q.tx + (S.z - q.z) * q.tz,
            l = Math.abs((S.x - q.x) * q.tz - (S.z - q.z) * q.tx);
          if (p != null && p * u <= 0 && p !== u && l < 6 && cd < 0 && S.mode === 'drive') {
            cd = 1.5;
            sound.chord();
            S.v *= 1.12;
            for (let i = 0; i < 90; i++)
              flake(V(q.x + R(-3, 3), R(1, 6), q.z + R(-3, 3)), RB[i % 7], { up: 4, sp: 9, life: 2, w: 0.2, h: 0.2 });
          }
          p = u;
        },
      };
    },
    salute(root, x, z) {
      const g = new THREE.Group();
      root.add(g);
      g.position.set(x, 0, z);
      const b = new Build().add(
        lathe(
          [
            [0, 0],
            [1.15, 0],
            [1.1, 0.24],
            [0.86, 0.34],
            [0, 0.34],
          ],
          44,
        ),
        '#8a5cf0',
      );
      [
        [0, 0, 2.3, 0.34, 0],
        [0.58, 0.1, 1.7, 0.25, -0.16],
        [-0.56, 0.12, 1.8, 0.25, 0.16],
        [0.05, 0.56, 1.45, 0.22, 0],
      ].forEach(([X, Z, h, r, t], i) => {
        b.add(
          lathe(
            [
              [r * 0.62, 0],
              [r, 0],
              [r, h],
              [r * 0.82, h],
              [r * 0.82, h * 0.4],
              [0, h * 0.4],
            ],
            32,
          ),
          RB[[0, 3, 4, 2][i]],
          [X, 0.3, Z],
          [0, 0, t],
        );
        for (let k = 0; k < 3; k++)
          b.add(
            torus(r * 1.01, 0.035, 6.2832, 32, 8),
            '#fffaf0',
            mtx([X, 0.3, Z], [0, 0, t]).multiply(mtx([0, h * (0.28 + k * 0.25), 0], [HP, 0, 0])),
          );
      });
      b.add(ext(STAR(0.36), 0.12, 0.04, 3), '#ffc21f', [0, 0.85, 0.42], [-0.1, 0, 0]);
      g.add(b.mesh());
      let cd = 0;
      const fire = (n) => {
        for (let i = 0; i < n; i++)
          wait(i * 0.42).then(() => {
            sound.launch();
            const X = x + R(-3, 3),
              Z = z + R(-3, 3),
              Y = R(9, 14);
            for (let k = 0; k < 7; k++)
              wait(k * 0.05).then(() =>
                flake(V(lerp(x, X, k / 7), 2.5 + ((Y - 2.5) * k) / 7, lerp(z, Z, k / 7)), '#ffe88a', {
                  up: 1,
                  sp: 1,
                  life: 0.4,
                  w: 0.2,
                  h: 0.2,
                }),
              );
            wait(0.42).then(() => {
              sound.firework();
              const a = RB[Math.floor(R(0, 8))],
                d = RB[Math.floor(R(0, 8))];
              for (let k = 0; k < 54; k++) {
                const y = 1 - (2 * (k + 0.5)) / 54,
                  r = Math.sqrt(1 - y * y),
                  q = k * 2.4;
                flake(V(X, Y, Z), k % 3 ? a : d, {
                  v: V(Math.cos(q) * r * 11, y * 11 + 1, Math.sin(q) * r * 11),
                  sp: 0.5,
                  up: 0.1,
                  life: 1.7,
                  w: 0.34,
                  h: 0.34,
                });
              }
            });
          });
      };
      return {
        g,
        x,
        z,
        r: 1.2,
        fire,
        tick(dt) {
          cd -= dt;
          if (S.mode === 'drive' && cd < 0 && Math.hypot(S.x - x, S.z - z) < 10.5) {
            cd = 9;
            fire(5);
          }
        },
      };
    },
  };

  const spot = (x, z, r, road, ok) => {
    for (let d = 0; d < 46; d += 1.1) {
      const n = d ? Math.ceil(d * 3) : 1;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.2832 + d,
          X = x + Math.cos(a) * d,
          Z = z + Math.sin(a) * d;
        if (Z > 95 === z > 95 && clear(X, Z, r, road) && (!ok || ok(X, Z))) {
          A.used.push([X, Z, r]);
          return [X, Z];
        }
      }
    }
    return [x, z];
  };
  const roadSpot = (G0, a, b) => {
    let j = b;
    for (let q = 0; q < 60; q++) {
      j = b + (q % 2 ? -1 : 1) * Math.ceil(q / 2) * 2;
      const L = W.paths[a],
        n = L.length;
      if (open2(a) && (j < 14 || j > n - 14)) continue;
      const p = along(a, j),
        R0 = G0 === 'xylo' ? 8 : 3;
      if (
        [-7, 7].some((e) => {
          const w = along(a, j + e);
          return Math.abs(wrap(w.h - p.h)) > 0.12;
        })
      )
        continue;
      if (
        W.ramps.some(
          (r) =>
            Math.hypot(r.x + (Math.sin(r.h) * (r.L + r.P + r.D)) / 2 - p.x, r.z + (Math.cos(r.h) * (r.L + r.P + r.D)) / 2 - p.z) <
            (r.L + r.P + r.D) / 2 + R0 + 4,
        )
      )
        continue;
      if (
        Object.entries(W.paths).some(
          ([kk, LL]) =>
            kk !== a && LL.some((w) => Math.hypot(w.x - p.x, w.z - p.z) < R0 + 5.5) && !(kk === 'far' && a === 'east'),
        )
      )
        continue;
      if (
        (W.things || []).some((w) =>
          G0 === 'xylo'
            ? Math.abs((w.x - p.x) * p.tx + (w.z - p.z) * p.tz) < 8.4 && Math.abs((w.x - p.x) * p.tz - (w.z - p.z) * p.tx) < 5.2
            : Math.hypot(w.x - p.x, w.z - p.z) < 3,
        )
      )
        continue;
      if (W.puddles.some((w) => Math.hypot(w.x - p.x, w.z - p.z) < R0 + 1)) continue;
      if (
        G0 === 'arch' &&
        [1, -1].some(
          (s) =>
            W.circles.some((w) => Math.hypot(w.x - (p.x + p.tz * 6.95 * s), w.z - (p.z - p.tx * 6.95 * s)) < w.r + 1.6) ||
            W.boxes.some(
              (w) => Math.abs(w.x - (p.x + p.tz * 6.95 * s)) < w.hx + 1.6 && Math.abs(w.z - (p.z - p.tx * 6.95 * s)) < w.hz + 1.6,
            ) ||
            (W.things || []).some((w) => Math.hypot(w.x - (p.x + p.tz * 6.95 * s), w.z - (p.z - p.tx * 6.95 * s)) < w.r + 1.6) ||
            [...W.bins, ...W.litter].some((w) => Math.hypot(w.x - (p.x + p.tz * 6.95 * s), w.z - (p.z - p.tx * 6.95 * s)) < 2.4),
        )
      )
        continue;
      return j;
    }
    return b;
  };

  // ---------- one map
  function build(k, root) {
    const g = new THREE.Group();
    root.add(g);
    g.add(makeEdge(k, W, hill));
    const st = (sets[k] = { g, L: [], on: [] });
    A.used = [];
    A.k = k;
    for (const [G0, a, b] of MADE[k]) {
      const p = G0 === 'tramp' ? spot(a, b, 2.9, 8.1) : G0 === 'salute' ? spot(a, b, 1.7, 7.4) : null;
      st.L.push({ G0, a, p, q: p ? null : roadSpot(G0, a, b) });
    }
    for (let i = 0; i < (save.made[k] || 0); i++) place(i);
  }
  function place(i) {
    const st = sets[A.k],
      o = st.L[i],
      P0 = c.place();
    if (o.p) mow(...o.p, o.G0 === 'tramp' ? 2.7 : 1.3);
    const q = o.p ? GIFT[o.G0](st.g, ...o.p) : GIFT[o.G0](st.g, o.a, o.q);
    st.on.push(q);
    if (q.r > 1.1 && o.G0 === 'salute') P0.circles.push({ x: q.x, z: q.z, r: q.r });
    q.col?.forEach((w) => P0.circles.push(w));
    if (P0.circles !== W.circles && !P0.shared) W.circles = P0.circles;
    return q;
  }
  // the plant hands over something new: the camera flies there for a moment
  async function make() {
    const k = A.k,
      n = save.made[k] || 0;
    if (n >= MADE_N) return false;
    const o = sets[k].L[n];
    save.made[k] = n + 1;
    keep();
    const pt = o.p
      ? { x: o.p[0], z: o.p[1], h: Math.atan2(nearest(...o.p).q.x - o.p[0], nearest(...o.p).q.z - o.p[1]) + 0.35 }
      : (() => {
          const w = along(o.a, o.q);
          return { x: w.x, z: w.z, h: w.h + 0.45 };
        })();
    A.shot = { ...pt, big: !o.p };
    await c.cut(() => c.view('talk'));
    await wait(0.35);
    const q = place(n);
    q.g.scale.setScalar(0.001);
    sound.magic(1);
    await tween(
      0.75,
      (u) => {
        const b = 1 + 1.9 * (u - 1) ** 3 + 0.9 * (u - 1) ** 2;
        q.g.scale.setScalar(Math.max(0.001, b));
      },
      (u) => u,
    );
    q.g.scale.setScalar(1);
    sound.yay();
    confetti(V(pt.x, 2, pt.z), 70);
    say(SAYS[o.G0], 3.4);
    if (q.fire) q.fire(3);
    await wait(3.3);
    await c.cut(() => {
      c.view('dump');
      A.shot = null;
    });
    return true;
  }

  // ---------- litter lying along the road: just drive over it
  const KN = 5,
    CAP = 90,
    crowd = {},
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    P1 = V(),
    S1 = V(1, 1, 1);
  let trails = [],
    swept = 0,
    sweepT = 0;
  const packOf = (k) =>
    (crowd[k === 'space' ? 's' : 'e'] ||= (() => {
      const L = c.litter(),
        g = new THREE.Group();
      scene.add(g);
      const kinds = (k === 'space' ? [0, 1, 2, 3, 4] : [2, 3, 4, 0, 1]).map((i) => {
        const o = L[i % L.length](),
          out = [];
        o.updateMatrixWorld(true);
        o.traverse((m) => {
          if (m.isMesh) {
            const q = new THREE.InstancedMesh(m.geometry, m.material, CAP);
            q.userData.m = m.matrixWorld.clone();
            q.count = 0;
            q.castShadow = true;
            q.frustumCulled = false;
            g.add(q);
            out.push(q);
          }
        });
        return { i: i % L.length, out };
      });
      return { g, kinds };
    })());
  const starts = () => {
    const out = [];
    for (const [P, n] of [
      ['loop', 5],
      ['far', 3],
      ['east', 2],
      ['isle', 4],
      ['vil', 4],
      ['mid', 1],
      ['imid', 1],
      ['vmid', 1],
    ]) {
      const L = W.paths[P];
      if (L)
        for (let i = 0; i < n; i++)
          out.push([P, Math.floor(((i + R(0.15, 0.85)) / n) * (open2(P) ? L.length - 24 : L.length)) + (open2(P) ? 8 : 0)]);
    }
    return out;
  };
  function lay(P, i) {
    const L = W.paths[P],
      n = L.length,
      o = [];
    let s = i,
      w = R(0, 6),
      side1 = R(-1.6, 1.6);
    for (let k = 0; k < 8; k++) {
      const q = along(P, s, side1 + Math.sin(w + k * 0.55) * 0.85);
      if (
        W.ramps.some((r) => {
          const dx = q.x - r.x,
            dz = q.z - r.z,
            u = dx * Math.sin(r.h) + dz * Math.cos(r.h),
            l = dx * Math.cos(r.h) - dz * Math.sin(r.h);
          return u > -4 && u < r.L + r.P + r.D + 10 && Math.abs(l) < r.w / 2 + 1.4;
        }) ||
        W.puddles.some((p) => Math.hypot(p.x - q.x, p.z - q.z) < p.r + 0.6) ||
        W.circles.some((p) => Math.hypot(p.x - q.x, p.z - q.z) < p.r + 0.5) ||
        c.coins().some((p) => p.on && Math.hypot(p.x - q.x, p.z - q.z) < 1.3) ||
        (W.things || []).some((t) => Math.hypot(t.x - q.x, t.z - q.z) < t.r + 0.6)
      )
        return null;
      o.push({ x: q.x, z: q.z, y: hill(q.x, q.z) + 0.06, a: R(0, 6.28), t: (k + (i | 0)) % KN, on: 1 });
      let d = 0;
      while (d < 2.0) {
        const a = L[Math.floor(s) % n],
          b = L[(Math.floor(s) + 1) % n];
        d += Math.max(0.05, Math.hypot(b.x - a.x, b.z - a.z));
        s++;
        if (open2(P) && s > n - 6) return null;
      }
    }
    return { P, o, n: o.length, t: 0 };
  }
  function relay() {
    trails = [];
    for (const [P, i] of starts())
      for (let k = 0; k < 8; k++) {
        const t = lay(P, (i + k * 5) % W.paths[P].length);
        if (
          t &&
          Math.hypot(t.o[0].x - S.x, t.o[0].z - S.z) > 14 &&
          !trails.some((q) => Math.hypot(q.o[0].x - t.o[0].x, q.o[0].z - t.o[0].z) < 24)
        ) {
          trails.push(t);
          break;
        }
      }
  }
  function tickTrails(dt, time) {
    if (!A.k) return;
    const pk = packOf(A.k);
    for (const q in crowd) crowd[q].g.visible = crowd[q] === pk;
    for (const q of pk.kinds) for (const m of q.out) m.count = 0;
    sweepT = Math.max(0, sweepT - dt);
    if (!sweepT) swept = 0;
    const live = S.mode === 'drive' && S.y < 0.5,
      s = Math.sin(S.h),
      z0 = Math.cos(S.h);
    for (const t of trails) {
      if (!t.n) {
        t.t += dt;
        if (t.t > 45 && Math.hypot(t.o[0].x - S.x, t.o[0].z - S.z) > 45) {
          t.n = t.o.length;
          t.t = 0;
          t.o.forEach((q) => (q.on = 1));
        }
        continue;
      }
      for (const q of t.o) {
        if (!q.on) continue;
        const dx = q.x - S.x,
          dz = q.z - S.z;
        if (dx * dx + dz * dz > 14400) continue;
        const K = pk.kinds[q.t];
        if (live && Math.abs(dx * s + dz * z0) < 3.4 && Math.abs(dx * z0 - dz * s) < 1.75) {
          q.on = 0;
          t.n--;
          suck(q, K.i, t);
          continue;
        }
        P1.set(q.x, q.y, q.z);
        Q.setFromEuler(E.set(0, q.a, 0));
        M.compose(P1, Q, S1.setScalar(1.55));
        for (const m of K.out)
          if (m.count < CAP) {
            m.setMatrixAt(m.count, M.clone().multiply(m.userData.m));
            m.count++;
          }
      }
    }
    for (const q of pk.kinds)
      for (const m of q.out) {
        m.visible = m.count > 0;
        m.instanceMatrix.needsUpdate = true;
      }
  }
  function suck(q, i, t) {
    const o = c.litter()[i](),
      k = swept++;
    sweepT = 1.6;
    o.scale.setScalar(1.55);
    lid(1.3);
    sound.pop(2 + (k % 12));
    toss(o, V(q.x, q.y, q.z), hopper(), 0.48, 1.5, 9).then(() => {
      scene.remove(o);
      sound.coin(k % 14);
      earn(1);
    });
    if (!t.n)
      wait(0.55).then(() => {
        earn(5);
        pop('All clean! +5');
        sound.sparkle();
        confetti(V(S.x, 3.4, S.z), 26);
      });
  }

  // a direction from which nothing stands between the camera and the thing
  const seeAt = (x, z, h, r, self) => {
    let bh = h,
      bs = -9;
    for (const o of [0.42, -0.42, 0.1, -0.1, 0.75, -0.75, 1.05, -1.05]) {
      const a = h + o;
      let m = 2;
      for (let u = 1.9; u < r + 1; u += 0.4) {
        const X = x + Math.sin(a) * u,
          Z = z + Math.cos(a) * u,
          fx = X - S.x,
          fz = Z - S.z,
          f = fx * Math.sin(S.h) + fz * Math.cos(S.h),
          l = fx * Math.cos(S.h) - fz * Math.sin(S.h);
        m = Math.min(m, Math.hypot(Math.max(0, Math.abs(f) - 3.6), Math.max(0, Math.abs(l) - 1.3)) - 0.5);
        for (const q of W.circles) if (!self?.includes(q)) m = Math.min(m, Math.hypot(q.x - X, q.z - Z) - q.r - 0.45);
        for (const q of W.things || []) if (!q.st) m = Math.min(m, Math.hypot(q.x - X, q.z - Z) - q.r - 0.7);
        for (const q of W.boxes)
          m = Math.min(m, Math.hypot(Math.max(0, Math.abs(q.x - X) - q.hx), Math.max(0, Math.abs(q.z - Z) - q.hz)) - 0.5);
      }
      const v = m - Math.abs(o) * 0.25;
      if (v > bs) {
        bs = v;
        bh = a;
      }
    }
    return bh;
  };

  // ---------- big old things
  const tasks = [];
  function big(n) {
    tasks.splice(0).forEach((t) => {
      t.g.removeFromParent();
      for (const L of [W.circles, c.place().circles]) {
        t.col.forEach((q) => {
          const i = L.indexOf(q);
          if (i >= 0) L.splice(i, 1);
        });
      }
    });
    const N = [
        ['loop', 5],
        ['far', 2],
        ['isle', 3],
        ['vil', 3],
        ['loop', 5],
      ].filter((q) => W.paths[q[0]]),
      out = [];
    let e = 0;
    while (out.length < n && e++ < 60) {
      const [P] = N[(out.length + save.level + (e >> 3)) % N.length],
        L = W.paths[P],
        w = side(P, Math.floor(R(open2(P) ? 10 : 0, L.length - (open2(P) ? 14 : 0))), 6.4),
        d = Math.hypot(w.x - S.x, w.z - S.z);
      if (
        d < 26 ||
        nearest(w.x, w.z).dist < 6.2 ||
        nearest(w.x, w.z).dist > 9.6 ||
        !free(w.x, w.z) ||
        out.some((q) => Math.hypot(q.x - w.x, q.z - w.z) < 40)
      )
        continue;
      const kd = BIG[A.k][(save.level + out.length) % 4],
        g = c.dry(pressM()),
        it = c.dry(LOAD[kd]().mesh()),
        k = kd === 'sofa' ? 0.98 : kd === 'tyres' ? 0.92 : 1;
      it.scale.setScalar(k);
      it.position.y = 0.24;
      g.add(it);
      g.position.set(w.x, 0.03, w.z);
      g.rotation.y = w.f;
      sets[A.k].g.add(g);
      mow(w.x, w.z, 1.9);
      const col = [-1.1, 0, 1.1].map((q) => ({ x: w.x + Math.cos(w.f) * q, z: w.z - Math.sin(w.f) * q, r: 0.95 }));
      W.circles.push(...col);
      const t = { type: 'big', x: w.x, z: w.z, f0: w.f, g, it, kd, k, col, R: 13.5 };
      out.push(t);
      tasks.push(t);
    }
    return out;
  }
  const free = (x, z) => {
    if (z > 37 && z < 153) return false;
    if (
      W.circles.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 2.0) ||
      W.boxes.some((b) => Math.abs(b.x - x) < b.hx + 2.0 && Math.abs(b.z - z) < b.hz + 2.0) ||
      (W.things || []).some((t) => Math.hypot(t.x - x, t.z - z) < t.r + 5.5) ||
      [...W.bins, ...W.litter].some((q) => Math.hypot(q.x - x, q.z - z) < 4) ||
      pens().some((p) => x > p[0] - 2 && x < p[1] + 2 && z > p[2] - 2 && z < p[3] + 2) ||
      A.used.some((u) => Math.hypot(u[0] - x, u[1] - z) < u[2] + 2.6) ||
      W.ramps.some(
        (r) =>
          Math.hypot(r.x + (Math.sin(r.h) * (r.L + r.P + r.D)) / 2 - x, r.z + (Math.cos(r.h) * (r.L + r.P + r.D)) / 2 - z) <
          (r.L + r.P + r.D) / 2 + 5,
      )
    )
      return false;
    for (const k in c.MG) {
      const g = c.MG[k];
      if (g.k && g.place.includes(A.k) && Math.hypot(g.x - x, g.z - z) < 15) return false;
    }
    return true;
  };
  async function doBig(t) {
    const h = t.g.userData.h,
      H0 = { sofa: 1.12, tyres: 1.42, fridge: 2.02, washer: 1.36, motor: 1.56 }[t.kd] * t.k,
      top = 0.24;
    A.shot = { x: t.x, z: t.z, h: seeAt(t.x, t.z, t.f0, 8.8, t.col), press: 1 };
    c.view('talk');
    await wait(0.8);
    let lvl = H0;
    for (let i = 0; i < 3; i++) {
      await c.lever(['Pull the lever! Squeeze it into a cube!', 'Once more!', 'And again!'][i]);
      const y0 = h.position.y,
        y1 = top + lvl + 0.01,
        to = [H0 * 0.66, H0 * 0.42, 0.8][i],
        tgt = Math.min(lvl, to);
      await tween(
        0.26,
        (u) => (h.position.y = lerp(y0, y1, u * u)),
        (u) => u,
      );
      sound.press(i);
      S.shake = 0.12;
      await tween(
        0.42,
        (u) => {
          const k = 1 - (1 - u) ** 2,
            H1 = lerp(lvl, tgt, k);
          h.position.y = top + H1 + 0.01;
          const f = H1 / H0;
          t.it.scale.set(t.k * (1 + (1 - f) * 0.1) + Math.sin(u * 40) * 0.012, t.k * f, t.k * (1 + (1 - f) * 0.08));
        },
        (u) => u,
      );
      for (let q = 0; q < 10; q++)
        puff(V(t.x + R(-0.9, 0.9), 0.5, t.z + R(-0.7, 0.7)), BALE[t.kd][q % 3], { up: 3.2, sp: 5, size: 0.075, life: 0.6 });
      lvl = tgt;
      if (i < 2) await tween(0.3, (u) => (h.position.y = lerp(top + lvl + 0.01, Math.min(2.72, top + lvl + 1.0), u)));
    }
    t.it.removeFromParent();
    const b = baleM(t.kd);
    b.position.set(0, 0.24, 0);
    t.g.add(b);
    sound.thud(0.5);
    await tween(0.55, (u) => {
      h.position.y = lerp(1.05, 2.72, u);
      b.scale.set(
        1 + Math.sin(u * 9) * 0.07 * (1 - u),
        1 - Math.sin(u * 9) * 0.1 * (1 - u),
        1 + Math.sin(u * 9) * 0.07 * (1 - u),
      );
    });
    sound.sparkle();
    await wait(0.25);
    const p = V();
    b.getWorldPosition(p);
    b.removeFromParent();
    b.rotation.set(0, t.f0, 0);
    lid(1.6);
    sound.boing();
    const u0 = V(Math.sin(t.f0), 0, Math.cos(t.f0)),
      mid = p.clone().addScaledVector(u0, 1.9).setY(0.35);
    await tween(
      0.42,
      (u) => {
        b.position.lerpVectors(p, mid, u);
        b.position.y += Math.sin(u * Math.PI) * 0.7;
        if (b.parent !== scene) scene.add(b);
      },
      (u) => u,
    );
    sound.thud(0.4);
    await toss(b, mid, hopper(), 0.62, 2.3, 6);
    scene.remove(b);
    sound.gulp();
    sound.thud(0.7);
  }

  // ---------- somebody lives in the bin
  let rac = null;
  async function raccoon(t) {
    rac ||= c.dry(makePet('raccoon'));
    const g = rac,
      P = g.userData,
      e = t.g.userData.lid,
      K = 1.75,
      nq = nearest(t.x, t.z).q,
      dt0 = seeAt(t.x, t.z, Math.atan2(nq.x - t.x, nq.z - t.z), 5.4);
    scene.add(g);
    g.visible = true;
    g.scale.setScalar(K);
    P.state = 'sit';
    P.spd = 0;
    P.look = 0;
    const drive = (u) =>
        c.live.push((dt) => {
          P.anim(dt, c.time());
          return u.stop;
        }),
      ctl = {};
    drive(ctl);
    c.view('talk');
    A.shot = { x: t.x, z: t.z, h: dt0, rac: 1 };
    g.rotation.y = dt0;
    g.position.set(t.x, 0.05, t.z);
    g.visible = false;
    for (let i = 0; i < 2; i++) {
      sound.clatter();
      await tween(0.42, (u) => {
        t.g.rotation.z = Math.sin(u * 19) * 0.09 * (1 - u);
        t.g.position.y = 0.03 + Math.abs(Math.sin(u * 9.42)) * 0.07 * (1 - u);
      });
      await wait(0.12);
    }
    t.g.rotation.z = 0;
    if (e) await tween(0.18, (u) => (e.rotation.z = -1.9 * u));
    g.visible = true;
    sound.boing();
    sound.racc(7);
    await tween(0.34, (u) => (g.position.y = lerp(0.05, 0.66, u)));
    pop('A raccoon!');
    P.look = 0.5;
    await wait(0.55);
    P.look = -0.5;
    sound.racc(4);
    await wait(0.55);
    P.look = 0;
    let a1 = dt0 + 2.4,
      best = -9;
    const st = V(S.x, 0, S.z);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.2832;
      let m = 9;
      for (let r = 1.2; r < 9; r += 0.8) {
        const x = t.x + Math.sin(a) * r,
          z = t.z + Math.cos(a) * r;
        if (
          W.circles.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 0.35) ||
          W.boxes.some((q) => Math.abs(q.x - x) < q.hx + 0.4 && Math.abs(q.z - z) < q.hz + 0.4) ||
          Math.hypot(x - st.x, z - st.z) < 4.4 ||
          (z > 38.4 && z < 151)
        ) {
          m = r;
          break;
        }
      }
      const v = m + Math.cos(a - dt0 - 2.2) * 1.2;
      if (v > best) {
        best = v;
        a1 = a;
      }
    }
    const x0 = t.x,
      z0 = t.z,
      x1 = x0 + Math.sin(a1) * 1.35,
      z1 = z0 + Math.cos(a1) * 1.35;
    g.rotation.y = a1;
    P.state = 'run';
    P.spd = 4.5;
    await tween(
      0.4,
      (u) => {
        g.position.set(lerp(x0, x1, u), lerp(0.66, 0.03, u * u) + Math.sin(u * Math.PI) * 0.42, lerp(z0, z1, u));
      },
      (u) => u,
    );
    if (e) tween(0.25, (u) => (e.rotation.z = -1.9 * (1 - u)));
    sound.rustle();
    const L = Math.min(8.5, Math.max(3, best));
    earn(5);
    await tween(
      L / 6.2,
      (u) => {
        g.position.set(x1 + Math.sin(a1) * L * u, 0.03, z1 + Math.cos(a1) * L * u);
        g.scale.setScalar(K * (u > 0.8 ? Math.max(0.01, (1 - u) / 0.2) : 1));
      },
      (u) => u,
    );
    ctl.stop = 1;
    scene.remove(g);
    A.shot = null;
    c.view(null);
  }

  return Object.assign(A, {
    sets,
    make,
    big,
    doBig,
    raccoon,
    trails: () => trails,
    relay,
    count() {},
    near: () => null,
    goal: () => null,
    act() {},
    made: (k) => save.made[k] || 0,
    cam(P1, P2, por) {
      const s = A.shot;
      if (!s) return;
      const k = por ? 1.5 : 1,
        r = (s.big ? 15 : s.press ? 8.8 : s.rac ? 4.3 : 10.5) * k;
      P2.set(s.x, s.big ? 2.2 : s.press ? 2.15 : s.rac ? 0.85 : 1.4, s.z);
      P1.set(s.x + Math.sin(s.h) * r, s.big ? 6.6 : s.press ? 2.7 : s.rac ? 2.0 : 4.6, s.z + Math.cos(s.h) * r);
    },
    enter(k) {
      const root = c.place().root;
      for (const q in sets) sets[q].g.visible = q === k;
      A.k = k;
      if (!sets[k]) build(k, root);
      sets[k].used ||= A.used;
      A.used = sets[k].used;
    },
    leave() {
      A.k = null;
      for (const q in crowd) crowd[q].g.visible = false;
    },
    tick(dt, time) {
      if (!A.k) return;
      for (const q of sets[A.k].on) q.tick?.(dt, time);
      tickTrails(dt, time);
    },
  });
}
