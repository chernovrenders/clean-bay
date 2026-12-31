// Three hungry aliens, each eats rubbish of one kind only: crystals, mushrooms or metal. Things ride past on a belt, a finger carries them.
import { vp } from './view.js';
import { THREE, MAT, Build, poly, ext, side, box, cyl, lathe, ball, cap, tube, torus, loft, mtx, clamp, lerp } from './kit.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  HP = Math.PI / 2,
  R = (a, b) => a + Math.random() * (b - a);
const gemG = (r, h, n) =>
  new THREE.LatheGeometry(
    [
      [0, 0],
      [r * 0.8, 0],
      [r, h * 0.2],
      [r * 0.92, h * 0.72],
      [0, h],
    ].map((q) => new THREE.Vector2(...q)),
    n,
  );
const cluster = (C) => {
  const b = new Build();
  [
    [0, 0, 0.15, 0.62, 0],
    [-0.17, 0.03, 0.11, 0.4, 0.35],
    [0.17, -0.03, 0.11, 0.44, -0.35],
    [0.03, 0.15, 0.09, 0.32, 0.1],
  ].forEach(([x, z, r, h, a], i) => b.add(gemG(r, h, 5 + (i % 3)), C, [x, 0, z], [i === 3 ? 0.35 : 0, i, a], 1, 'cry'));
  return b;
};
const shroom = (cap2, dot, kind) => {
  const b = new Build(),
    one = (x, z, k, tilt) => {
      const M = (p, r = 0) => mtx([x, 0, z], [tilt * 0.4, 0, tilt], k).multiply(mtx(p, r));
      b.add(
        loft(
          [
            [0, 0, 0, 0.085, 0.085],
            [0, 0.06, 0, 0.075, 0.075],
            [0.004, 0.18, 0, 0.058, 0.058],
            [0, 0.3, 0, 0.066, 0.066],
            [0, 0.35, 0, 0.03, 0.03],
          ],
          28,
        ),
        ['#ffe9cf', '#fffaf0'],
        M([0, 0, 0]),
      );
      const H =
        kind === 1
          ? [
              [0, 0.285],
              [0.1, 0.285],
              [0.17, 0.27],
              [0.195, 0.285],
              [0.19, 0.34],
              [0.16, 0.43],
              [0.105, 0.515],
              [0.05, 0.555],
              [0, 0.565],
            ]
          : [
              [0, 0.3],
              [0.12, 0.295],
              [0.225, 0.27],
              [0.262, 0.285],
              [0.26, 0.325],
              [0.225, 0.395],
              [0.15, 0.455],
              [0.07, 0.48],
              [0, 0.485],
            ];
      b.add(lathe(H, 48), cap2, M([0, 0, 0]), 0, 1, 'gloss');
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4 + 1,
          u = i === 6 ? 0.06 : i % 2 ? 0.62 : 0.84,
          q = kind === 1 ? 0.185 * u : 0.255 * u,
          y = kind === 1 ? 0.565 - 0.24 * Math.pow(u, 2.1) : 0.483 - 0.165 * Math.pow(u, 2.3);
        b.add(ball(0.034 - (i % 3) * 0.006, 3), dot, M([Math.cos(a) * q, y, Math.sin(a) * q]), 0, [1, 0.55, 1], 'gloss');
      }
    };
  one(0, 0, 1.08, 0);
  one(0.19, -0.09, 0.6, -0.22);
  one(-0.18, 0.04, 0.46, 0.25);
  return b;
};
const metal = [
  () => {
    const s = new THREE.Shape(),
      n = 9;
    for (let i = 0; i < n * 4; i++) {
      const a = (i / (n * 4)) * 6.2832,
        r = i % 4 < 2 ? 0.3 : 0.22;
      i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0);
    }
    const h = new THREE.Path();
    h.absarc(0, 0, 0.1, 0, 6.2832, true);
    s.holes.push(h);
    return new Build()
      .add(ext(s, 0.14, 0.025, 3, 20), '#ffb347', [0, 0.3, 0], [0, 0.25, 0])
      .add(torus(0.14, 0.022, 6.2832, 28, 10), '#ff7a2a', [0.02, 0.3, -0.075], [0, 0.25, 0]);
  },
  () =>
    new Build()
      .add(
        lathe(
          [
            [0, 0],
            [0.17, 0],
            [0.2, 0.04],
            [0.2, 0.46],
            [0.17, 0.5],
            [0, 0.49],
          ],
          36,
        ),
        '#dfe5ec',
        0,
        0,
        1,
        'metal',
      )
      .add(cyl(0.203, 0.203, 0.24, 36), '#ff7a3a', [0, 0.25, 0])
      .add(torus(0.06, 0.014, 6.2832, 20, 8), '#c3c9d2', [0.02, 0.515, 0], [HP, 0, 0], 1, 'metal'),
  () =>
    new Build()
      .add(box(0.42, 0.36, 0.34, 0.08, 4), '#c9d2de', [0, 0.22, 0])
      .add(box(0.34, 0.2, 0.03, 0.05, 3), '#2a3050', [0, 0.24, -0.17])
      .add(ball(0.04, 2), '#7dfff0', [0.08, 0.25, -0.19], 0, 1, 'neon')
      .add(ball(0.04, 2), '#7dfff0', [-0.08, 0.25, -0.19], 0, 1, 'neon')
      .add(cyl(0.014, 0.014, 0.14, 8), '#4a4684', [0, 0.47, 0])
      .add(ball(0.04, 2), '#ff6fae', [0, 0.56, 0], 0, 1, 'neon'),
];
const KINDS = [
  {
    n: 'crystal',
    col: ['#1f7fd8', '#5cc8ff'],
    dk: '#1a5fa8',
    mk: [() => cluster(['#2fd3e8', '#b8fbff']), () => cluster(['#9a5cff', '#e3ccff']), () => cluster(['#ff5fb4', '#ffd0ea'])],
    eyes: [[0, 0.36]],
  },
  {
    n: 'shroom',
    col: ['#2f9a4a', '#8fe36a'],
    dk: '#1f7a3a',
    mk: [
      () => shroom(['#e5342b', '#ff6a50'], '#ffffff', 0),
      () => shroom(['#8a4fd8', '#c79bff'], '#ffe14a', 1),
      () => shroom(['#ff8a1f', '#ffc04a'], '#fffaf0', 0),
    ],
    eyes: [
      [-0.34, 0.27],
      [0.34, 0.27],
    ],
  },
  {
    n: 'metal',
    col: ['#d8602a', '#ffb060'],
    dk: '#a8481f',
    mk: metal,
    eyes: [
      [-0.5, 0.21],
      [0, 0.26],
      [0.5, 0.21],
    ],
  },
];
export function makeSorter(c, badge) {
  const { scene, cam, sound, tween, wait } = c,
    X = 59,
    Z = -20.2,
    g = new THREE.Group();
  g.position.set(X, 0, Z);
  const ray = new THREE.Raycaster(),
    pl = new THREE.Plane(),
    hit = V();
  const at = (x, y, z) => {
      ray.setFromCamera(new THREE.Vector2((x / vp.w) * 2 - 1, 1 - (y / vp.h) * 2), cam);
      pl.setFromNormalAndCoplanarPoint(V(0, 0, 1), V(0, 0, z));
      return ray.ray.intersectPlane(pl, hit);
    },
    sp = (p) => {
      const q = p.clone().project(cam);
      return [((q.x + 1) / 2) * vp.w, ((1 - q.y) / 2) * vp.h];
    };
  // stand, belt, two tunnels
  {
    const b = new Build();
    b.add(box(12.4, 0.26, 5.6, 0.13, 4), ['#5a4aa8', '#8f82e0'], [0, 0.12, -0.7]).add(
      box(12.0, 0.05, 5.2, 0.02),
      '#c9beff',
      [0, 0.26, -0.7],
    );
    for (const z of [-3.46, 2.06]) b.add(cyl(0.05, 0.05, 12.0, 14), '#7dfff0', [0, 0.2, z], [0, 0, HP], 1, 'neon');
    for (let i = 0; i < 9; i++)
      b.add(cyl(0.42, 0.42, 0.02, 32, 0.005), i % 2 ? '#ff9be0' : '#7dfff0', [-4.8 + i * 1.2, 0.29, -0.2], 0, [1, 1, 0.8]);
    b.add(box(10.6, 0.22, 1.1, 0.09, 4), '#4a4684', [0, 0.82, -2.35]).add(
      box(10.4, 0.05, 0.9, 0.02),
      '#2c2950',
      [0, 0.94, -2.35],
      0,
      1,
      'matte',
    );
    for (const s of [1, -1]) b.add(box(10.6, 0.1, 0.09, 0.04, 3), '#ffd04a', [0, 0.97, -2.35 + s * 0.5]);
    for (let i = 0; i < 5; i++)
      for (const s of [1, -1]) b.add(cyl(0.09, 0.12, 0.62, 20, 0.02), '#8f86d8', [-4 + i * 2, 0.5, -2.35 + s * 0.32]);
    for (const s of [1, -1]) {
      const h = new THREE.Shape();
      h.moveTo(-0.85, 0.3);
      h.lineTo(0.85, 0.3);
      h.lineTo(0.85, 1.55);
      h.absarc(0, 1.55, 0.85, 0, Math.PI);
      h.closePath();
      const o = new THREE.Path();
      o.moveTo(-0.52, 0.98);
      o.lineTo(-0.52, 1.55);
      o.absarc(0, 1.55, 0.52, Math.PI, 0, true);
      o.lineTo(0.52, 0.98);
      o.closePath();
      h.holes.push(o);
      b.add(ext(h, 1.0, 0.08, 4, 20).rotateY(HP), ['#d9569c', '#ff9bc8'], [s * 5.0, 0, -2.35])
        .add(torus(0.6, 0.045, Math.PI, 40, 10), '#ffe66b', [s * 4.47, 1.55, -2.35], [0, HP, 0], 1, 'neon')
        .add(ball(0.13, 3), '#7dfff0', [s * 5.0, 2.55, -2.35], 0, 1, 'neon')
        .add(cyl(0.05, 0.07, 0.22, 14), '#f3f0fb', [s * 5.0, 2.42, -2.35]);
    }
    g.add(b.mesh());
  }
  const SN = 19,
    slat = new THREE.InstancedMesh(new Build().add(box(0.05, 0.02, 0.84, 0.008, 1), '#5d58a0').geos().paint, MAT.paint, SN),
    M4 = new THREE.Matrix4();
  slat.frustumCulled = false;
  g.add(slat);
  // the eaters
  const AL = KINDS.map((K, i) => {
    const G = new THREE.Group();
    G.position.set((1 - i) * 3.35, 0.28, 0.55);
    g.add(G);
    const bd = new THREE.Group();
    G.add(bd);
    const b = new Build();
    b.add(
      loft(
        [
          [0, 0, 0, 0.7, 0.62],
          [0, 0.12, 0, 1.12, 0.98],
          [0, 0.75, 0, 1.24, 1.08],
          [0, 1.5, 0, 1.12, 0.98],
          [0, 2.15, 0, 0.84, 0.76],
          [0, 2.52, 0, 0.42, 0.4],
          [0, 2.6, 0, 0.04, 0.04],
        ],
        48,
        9,
      ),
      K.col,
      0,
      0,
      1,
      'jelly',
    );
    for (const s of [1, -1])
      b.add(ball(0.3, 4), K.dk, [s * 0.55, 0.02, -0.42], 0, [1, 0.55, 1.35]).add(
        loft(
          [
            [s * 1.1, 1.25, -0.1, 0.16, 0.16],
            [s * 1.42, 1.05, -0.35, 0.14, 0.14],
            [s * 1.46, 0.8, -0.62, 0.17, 0.17],
            [s * 1.44, 0.72, -0.7, 0.05, 0.05],
          ],
          20,
          6,
        ),
        K.col[0],
        0,
        0,
        1,
        'jelly',
      );
    for (const [q, z] of [
      [-0.6, 0.5],
      [0.75, 0.55],
      [0.55, 0.85],
      [-0.8, 0.9],
    ])
      b.add(ball(0.13, 3), K.dk, [q, 0.75 + z, -0.92 + Math.abs(q) * 0.3], 0, [1, 1, 0.4]); // freckles
    K.eyes.forEach(([x, r]) => {
      const y = 2.42 + (x ? 0 : 0.12) - Math.abs(x) * 0.22;
      b.add(
        tube(
          [
            [x * 0.8, y - 0.4, 0],
            [x, y, -0.05],
            [x * 1.08, y + 0.32, -0.08],
          ],
          0.085,
          14,
          14,
        ),
        K.col[1],
      ).add(ball(r, 4), '#ffffff', [x * 1.08, y + 0.32 + r * 0.7, -0.08], 0, 1, 'gloss');
    });
    bd.add(b.mesh());
    const pu = K.eyes.map(([x, r]) => {
        const y = 2.42 + (x ? 0 : 0.12) - Math.abs(x) * 0.22,
          q = new THREE.Group();
        q.position.set(x * 1.08, y + 0.32 + r * 0.7, -0.08);
        q.add(
          new Build()
            .add(ball(r * 0.56, 3), '#241a2c', [0, 0, -r * 0.8], 0, [1, 1, 0.5], 'gloss')
            .add(ball(r * 0.17, 2), '#ffffff', [r * 0.18, r * 0.2, -r * 1.04], 0, 1, 'neon')
            .mesh(false),
        );
        bd.add(q);
        return q;
      }),
      lid = K.eyes.map(([x, r], k) => {
        const q = new Build().add(new THREE.SphereGeometry(r * 1.05, 32, 14, 0, 6.2832, 0, HP), K.col[1]).mesh();
        q.position.copy(pu[k].position);
        q.rotation.x = 0.9;
        bd.add(q);
        return q;
      });
    // mouth: dark inside, teeth and a tongue; it stretches when open
    const mo = new THREE.Group();
    mo.position.set(0, 1.42, -0.93);
    bd.add(mo);
    mo.add(
      new Build()
        .add(ball(0.5, 5), '#4a1636', 0, 0, [1.25, 1, 0.34], 'matte')
        .add(ball(0.3, 4), '#ff6f8f', [0, -0.24, -0.07], 0, [1.2, 0.7, 0.42])
        .mesh(false),
    );
    const lip = new Build().add(torus(0.5, 0.075, 6.2832, 56, 14), K.dk, 0, 0, [1.28, 1.02, 1]).mesh();
    mo.add(lip);
    const th = new Build();
    for (const x of [-0.26, 0.0, 0.26]) th.add(box(0.17, 0.2, 0.07, 0.05, 3), '#ffffff', [x, 0.37, -0.12]);
    mo.add(th.mesh(false));
    // the picture of what he eats
    const sg = new THREE.Group();
    sg.position.set(0, 0.58, -1.08);
    bd.add(sg);
    sg.add(
      new Build()
        .add(cyl(0.4, 0.4, 0.06, 44, 0.015), '#fffaf0', 0, [HP, 0, 0])
        .add(torus(0.4, 0.045, 6.2832, 48, 12), '#ffd04a', [0, 0, -0.02])
        .mesh(),
    );
    const ic = K.mk[0]().mesh(false);
    ic.scale.setScalar(i ? 0.86 : 0.8);
    ic.position.set(0, i ? -0.24 : -0.25, -0.12);
    sg.add(ic);
    return { G, bd, mo, pu, lid, k: i, o: 0.22, ot: 0.22, fat: 0, no: 0, hop: 0, bl: R(1, 4) };
  });
  const N = 12,
    S0 = 4.9;
  const Y = {
    place: ['space'],
    x: X,
    z: Z - 3,
    at: [[X, -29, 11]],
    name: 'Alien Lunch',
    g,
    tip: 'Who eats what? Drag the trash to the right alien!',
    icon: badge((x) => {
      x.fillStyle = '#5fd068';
      x.beginPath();
      x.ellipse(128, 138, 58, 62, 0, 0, 7);
      x.fill();
      x.fillStyle = '#fff';
      for (const s of [-1, 1]) {
        x.beginPath();
        x.arc(128 + s * 26, 88, 21, 0, 7);
        x.fill();
      }
      x.fillStyle = '#241a2c';
      for (const s of [-1, 1]) {
        x.beginPath();
        x.arc(128 + s * 24, 90, 10, 0, 7);
        x.fill();
      }
      x.fillStyle = '#4a1636';
      x.beginPath();
      x.ellipse(128, 150, 34, 24, 0, 0, 7);
      x.fill();
      x.fillStyle = '#ffd04a';
      x.beginPath();
      x.arc(128, 153, 11, 0, 7);
      x.fill();
    }),
    L: [],
    n: 0,
    eaten: 0,
    sp: 0,
    h: null,
    bp: 0,
    cam: (P1, P2, por) => {
      P1.set(X, por ? 5.6 : 4.2, Z - (por ? 20.5 : 11.6));
      P2.set(X, por ? 1.4 : 1.75, Z);
    },
    clear() {
      Y.L.forEach((q) => q.m.removeFromParent());
      Y.L.length = 0;
      Y.h = null;
    },
    start() {
      Y.clear();
      Y.n = Y.eaten = 0;
      Y.sp = 0.2;
      Y.fin = 0;
      Y.Q = Array.from({ length: N }, (_, i) => i % 3).sort(() => Math.random() - 0.5);
      AL.forEach((a) => {
        a.fat = 0;
        a.ot = 0.22;
      });
    },
    stop() {
      Y.clear();
      AL.forEach((a) => {
        a.ot = 0.22;
      });
    },
    idle(dt, t) {
      // they live on their own as well
      for (const a of AL) {
        a.o += (a.ot - a.o) * Math.min(1, dt * 14);
        a.mo.scale.set(lerp(0.86, 1.12, a.o), Math.max(0.1, a.o), 1);
        a.no = Math.max(0, a.no - dt);
        a.hop = Math.max(0, a.hop - dt);
        const br = Math.sin(t * 2.1 + a.k * 2) * 0.015,
          f = 1 + a.fat * 0.035;
        a.bd.scale.set(f * (1 - br), 1 + br, f * (1 - br));
        a.bd.rotation.set(
          0,
          a.no > 0 ? Math.sin(a.no * 22) * 0.22 : Math.sin(t * 0.8 + a.k) * 0.05,
          Math.sin(t * 1.3 + a.k * 1.7) * 0.03,
        );
        a.bd.position.y = a.hop > 0 ? Math.abs(Math.sin(a.hop * 9)) * 0.28 : 0;
        if ((a.bl -= dt) < -0.16) a.bl = R(1.5, 4.5);
        a.lid.forEach((l) => (l.rotation.x = a.bl < 0 ? -0.35 : 0.9));
        const q = Y.h?.m.position;
        a.pu.forEach((p) => {
          let y = Math.sin(t * 0.7 + a.k * 2) * 0.35,
            x = 0;
          if (q) {
            y = clamp((a.G.position.x - q.x) * 0.28, -0.75, 0.75);
            x = clamp((q.y - 2.6) * 0.22, -0.45, 0.45);
          }
          p.rotation.y += (y - p.rotation.y) * Math.min(1, dt * 8);
          p.rotation.x += (x - p.rotation.x) * Math.min(1, dt * 8);
        });
      }
    },
    tick(dt, t) {
      Y.bp = (Y.bp + dt * 0.85) % 0.54;
      for (let i = 0; i < SN; i++) slat.setMatrixAt(i, M4.makeTranslation(4.6 - i * 0.54 - Y.bp + 0.27, 0.968, -2.35));
      slat.instanceMatrix.needsUpdate = true;
      if ((Y.sp -= dt) < 0 && Y.n < N && Y.L.filter((q) => q.on).length < 5) {
        Y.sp = 1.55;
        const k = Y.Q[Y.n++],
          F = KINDS[k].mk,
          m = F[Math.floor(Math.random() * F.length)]().mesh();
        m.position.set(S0, 0.97, -2.35);
        g.add(m);
        Y.L.push({ m, k, on: 1, r: R(0, 6) });
      }
      for (const q of Y.L)
        if (q.on && q !== Y.h) {
          const p = q.m.position;
          p.x -= dt * 0.85;
          if (p.x < -S0) p.x = S0;
          p.y = 0.97;
          q.m.rotation.y = Math.sin(t * 1.4 + q.r) * 0.5;
        }
      if (Y.h) {
        const m = Y.h.m,
          p = c.ptr.on && at(c.ptr.x, c.ptr.y, Z - 2.7),
          k = Math.min(1, dt * 14);
        if (p) {
          m.position.x = lerp(m.position.x, clamp(p.x - X, -5.6, 5.6), k);
          m.position.y = lerp(m.position.y, clamp(p.y - 0.3, 0.4, 4.6), k);
          m.position.z = lerp(m.position.z, -2.7, k);
        }
        m.rotation.y += dt * 1.6;
        AL.forEach((a) => {
          const d = Math.abs(a.G.position.x - m.position.x);
          a.ot = a.k === Y.h.k ? (d < 1.7 ? 1 : 0.72) : 0.06;
        });
      }
    },
    down(x, y) {
      if (Y.fin) return;
      let b = null,
        d = Math.max(80, vp.h * 0.15);
      for (const q of Y.L)
        if (q.on) {
          const [a, e] = sp(V(X + q.m.position.x, q.m.position.y + 0.3, Z + q.m.position.z)),
            r = Math.hypot(a - x, e - y);
          if (r < d) {
            d = r;
            b = q;
          }
        }
      if (b) {
        Y.h = b;
        b.m.scale.setScalar(1.2);
        sound.pop(4);
      }
    },
    async up() {
      const q = Y.h;
      if (!q) return;
      Y.h = null;
      const m = q.m,
        a = AL.reduce((s, o) => (Math.abs(o.G.position.x - m.position.x) < Math.abs(s.G.position.x - m.position.x) ? o : s)),
        near = Math.abs(a.G.position.x - m.position.x) < 1.5 && m.position.y > 1.25,
        from = m.position.clone(),
        mouth = V(a.G.position.x, 0.28 + 1.42, 0.55 - 1.0);
      q.on = 0;
      const back = async () => {
        const p0 = m.position.clone(),
          p1 = V(clamp(p0.x, -4.2, 4.2), 0.97, -2.35);
        await tween(0.42, (u) => {
          m.position.lerpVectors(p0, p1, u);
          m.position.y += Math.sin(u * 3.14) * 0.9;
        });
        m.scale.setScalar(1);
        q.on = 1;
      };
      if (!near) {
        AL.forEach((o) => (o.ot = 0.22));
        sound.pop(1);
        await back();
        return;
      }
      if (a.k !== q.k) {
        a.ot = 0.9;
        await tween(0.18, (u) => m.position.lerpVectors(from, mouth, u));
        a.ot = 0.05;
        await wait(0.22);
        a.no = 0.9;
        a.ot = 0.6;
        sound.blub();
        sound.no();
        c.say('Bleh! I don’t eat that!', 1.4);
        m.position.copy(mouth);
        await back();
        AL.forEach((o) => (o.ot = 0.22));
        return;
      }
      a.ot = 1;
      await tween(0.22, (u) => {
        m.position.lerpVectors(from, mouth, u);
        m.scale.setScalar(1.2 - u * 0.6);
      });
      m.removeFromParent();
      Y.L.splice(Y.L.indexOf(q), 1);
      a.ot = 0.06;
      sound.chomp();
      a.fat++;
      a.hop = 0.35;
      c.earn(1);
      for (let i = 0; i < 14; i++)
        c.flake(V(X + mouth.x, 1.8, Z - 0.9), ['#ffe66b', '#7dfff0', '#ff9be0'][i % 3], {
          up: 3.5,
          sp: 4,
          w: 0.1,
          h: 0.1,
          life: 0.9,
        });
      for (let i = 0; i < 2; i++) {
        await wait(0.14);
        a.ot = 0.5;
        await wait(0.1);
        a.ot = 0.06;
        sound.chomp();
      }
      AL.forEach((o) => (o.ot = 0.22));
      Y.eaten++;
      sound.gulp();
      if (Y.eaten === N && !Y.fin) {
        Y.fin = 1;
        await wait(0.5);
        AL.forEach((o, i) =>
          wait(i * 0.25).then(() => {
            o.ot = 0.9;
            o.hop = 1.6;
            sound.burp();
            wait(0.5).then(() => (o.ot = 0.35));
          }),
        );
        await wait(1.1);
        c.win(20, 'The aliens are full!');
      }
    },
  };
  Y.start();
  c.scenery?.(Y);
  return Y;
}
