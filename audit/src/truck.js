// The garbage truck, its loader arm, bins, the driver and the litter. Forward is +Z, the arm is on the left (+X).
import { shape } from './models.js';
import {
  THREE,
  MAT,
  Build,
  poly,
  ext,
  side,
  box,
  cyl as cyl0,
  lathe as lathe0,
  ball,
  cap,
  tube,
  torus as torus0,
  loft,
  mtx,
  clamp,
  lerp,
  rnd,
  rr,
} from './kit.js';
import { mergeVertices } from './BufferGeometryUtils.js';
// everything turned on the truck gets enough sides to look round close up
const more = (n) => (n < 7 ? n : Math.max(n, Math.min(48, Math.round(n * 1.8)))),
  cyl = (a, b, h, n = 16, r) => cyl0(a, b, h, more(n), r),
  lathe = (p, n = 20) => lathe0(p, more(n)),
  torus = (R, r, a, n = 24, m = 8) => torus0(R, r, a, more(n), Math.max(m, 10));
const soft = (g) => {
  for (const k of ['normal', 'uv']) g.deleteAttribute(k);
  const q = mergeVertices(g, 1e-4);
  q.computeVertexNormals();
  return q;
};
const Y = '#ffb703',
  G = '#0c7f6b',
  G2 = '#0a6d5c',
  CR = '#ffe0a3',
  OR = '#ff6b1a',
  DK = '#363b47',
  BK = '#1c1f26',
  RB = '#23252b',
  W = '#fff7e8',
  RED = '#e5342b';
const arcShape = (R, r, a0, a1) => {
  const s = new THREE.Shape();
  s.absarc(0, 0, R, a0, a1, false);
  s.absarc(0, 0, r, a1, a0, true);
  s.closePath();
  return s;
};
const leafShape = (k) => {
  const s = new THREE.Shape();
  s.moveTo(-0.5 * k, 0);
  s.bezierCurveTo(-0.3 * k, 0.34 * k, 0.22 * k, 0.36 * k, 0.55 * k, 0.06 * k);
  s.bezierCurveTo(0.25 * k, -0.24 * k, -0.2 * k, -0.26 * k, -0.5 * k, 0);
  return s;
};
const between = (g, a, b, w) => {
  const A = new THREE.Vector3(...a),
    B = new THREE.Vector3(...b);
  return new THREE.Matrix4().compose(
    A.clone().lerp(B, 0.5),
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()),
    new THREE.Vector3(1, 1, 1),
  );
};

const lacquer = () =>
  new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.42,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35,
  });
export function addDirt(P, body, spots) {
  const N = spots.length;
  const sg = ball(1, 3),
    sp = sg.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i),
      y = sp.getY(i),
      a = Math.atan2(y, x),
      k = 1 + 0.1 * Math.sin(a * 5) + 0.07 * Math.sin(a * 8 + 1) + 0.08 * Math.sin(a * 3 + 2);
    sp.setXYZ(i, x * k, y * k, sp.getZ(i) * 0.16);
  }
  sg.computeVertexNormals();
  const dirt = (P.dirt = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: '#7a5a34', roughness: 0.55 }), N));
  dirt.frustumCulled = false;
  body.add(dirt);
  P.spots = spots;
  const dm = new THREE.Matrix4(),
    dq = new THREE.Quaternion(),
    dq2 = new THREE.Quaternion(),
    zz = new THREE.Vector3(0, 0, 1),
    ds = new THREE.Vector3();
  P.updateDirt = (dt) => {
    P.spots.forEach((s, i) => {
      s.k += (s.t - s.k) * Math.min(1, dt * 7);
      const q = Math.max(0.0001, s.k * s.s);
      dq.setFromUnitVectors(zz, s.n).multiply(dq2.setFromAxisAngle(zz, s.a));
      dirt.setMatrixAt(i, dm.compose(s.p, dq, ds.set(q, q, q)));
    });
    dirt.instanceMatrix.needsUpdate = true;
  };
}
// the folding loader arm: used by the ordinary truck and by the rocket
export function addArm(T, P, body) {
  const LG = '#ffffff';
  const armMat = (P.armMat = lacquer());
  armMat.color.set(OR);
  const arm = (P.arm = {});
  const slew = (arm.slew = new THREE.Group());
  slew.position.set(0.97, 1.58, 1.36);
  body.add(slew);
  P.armB = new Build()
    .add(box(0.46, 0.06, 0.44, 0.02), LG, [0.97, 0.965, 1.36])
    .add(cyl(0.17, 0.17, 0.08, 24, 0.015), BK, [0.97, 1.02, 1.36])
    .mesh(true, { paint: armMat });
  body.add(P.armB);
  const link = (p, w, r0, r1, d) => {
    // plate that follows a centre line, with round eyes
    const c = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(q[0], q[1], 0))).getPoints(18),
      L = [],
      R = [];
    c.forEach((q, i) => {
      const a = c[Math.max(0, i - 1)],
        b2 = c[Math.min(18, i + 1)],
        dx = b2.x - a.x,
        dy = b2.y - a.y,
        l = Math.hypot(dx, dy),
        h = w[0] + ((w[1] - w[0]) * i) / 18;
      L.push(new THREE.Vector2(q.x - ((dy / l) * h) / 2, q.y + ((dx / l) * h) / 2));
      R.push(new THREE.Vector2(q.x + ((dy / l) * h) / 2, q.y - ((dx / l) * h) / 2));
    });
    const a0 = Math.atan2(L[0].y - c[0].y, L[0].x - c[0].x),
      a1 = Math.atan2(R[18].y - c[18].y, R[18].x - c[18].x),
      pts = [...R];
    for (let i = 1; i < 10; i++)
      pts.push(
        new THREE.Vector2(
          c[18].x + (Math.cos(a1 + (i * Math.PI) / 10) * w[1]) / 2,
          c[18].y + (Math.sin(a1 + (i * Math.PI) / 10) * w[1]) / 2,
        ),
      );
    pts.push(...L.reverse());
    for (let i = 1; i < 10; i++)
      pts.push(
        new THREE.Vector2(
          c[0].x + (Math.cos(a0 + (i * Math.PI) / 10) * w[0]) / 2,
          c[0].y + (Math.sin(a0 + (i * Math.PI) / 10) * w[0]) / 2,
        ),
      );
    return ext(new THREE.Shape(pts), d, 0.014, 2);
  };
  const pinG = (l) =>
    new Build()
      .add(cyl(0.032, 0.032, l, 12), '#e4e8ee', [0, 0, 0], [Math.PI / 2, 0, 0], 1, 'metal')
      .add(cyl(0.05, 0.05, l - 0.03, 6), '#c3c9d2', [0, 0, 0], [Math.PI / 2, 0, 0], 1, 'metal');
  slew.add(
    new Build()
      .add(
        link(
          [
            [0.02, -0.44],
            [0.01, -0.2],
            [0, 0],
          ],
          [0.3, 0.2],
          0,
          0,
          0.04,
        ),
        LG,
        [0, 0, 0.115],
      )
      .add(
        link(
          [
            [0.02, -0.44],
            [0.01, -0.2],
            [0, 0],
          ],
          [0.3, 0.2],
          0,
          0,
          0.04,
        ),
        LG,
        [0, 0, -0.115],
      )
      .add(box(0.2, 0.16, 0.2, 0.03), LG, [0, -0.44, 0])
      .mesh(true, { paint: armMat }),
    pinG(0.32).mesh(true, { paint: armMat }),
  );
  const b1 = (arm.b1 = new THREE.Group());
  slew.add(b1);
  b1.add(
    new Build()
      .add(
        link(
          [
            [0, 0],
            [0, 0.35],
            [0, 0.65],
            [0.08, 0.95],
            [0.3, 1.1],
          ],
          [0.2, 0.21],
          0,
          0,
          0.16,
        ),
        OR,
      )
      .add(
        tube(
          [
            [-0.115, 0.12, 0.035],
            [-0.14, 0.5, 0.035],
            [-0.1, 0.86, 0.035],
            [0.06, 1.12, 0.035],
          ],
          0.015,
          6,
        ),
        BK,
      )
      .add(
        tube(
          [
            [-0.115, 0.12, -0.035],
            [-0.14, 0.5, -0.035],
            [-0.1, 0.86, -0.035],
            [0.06, 1.12, -0.035],
          ],
          0.015,
          6,
        ),
        BK,
      )
      .add(box(0.05, 0.03, 0.12, 0.01), '#e4e8ee', [-0.125, 0.4, 0], 0, 1, 'metal')
      .add(box(0.05, 0.03, 0.12, 0.01), '#e4e8ee', [-0.12, 0.72, 0], 0, 1, 'metal')
      .mesh(true, { paint: armMat }),
  );
  const b2 = (arm.b2 = new THREE.Group());
  b2.position.set(0.3, 1.1, 0);
  b1.add(b2);
  b2.add(pinG(0.34).mesh(true, { paint: armMat }));
  {
    const p = new Build();
    for (const z of [0.115, -0.115])
      p.add(
        link(
          [
            [0, -0.17],
            [0, 0],
            [0, 0.16],
          ],
          [0.09, 0.19],
          0,
          0,
          0.045,
        ),
        LG,
        [0, 0, z],
      );
    p.add(box(0.16, 0.56, 0.185, 0.03), LG, [0, 0.36, 0]).add(box(0.19, 0.07, 0.21, 0.02), LG, [0, 0.6, 0]);
    b2.add(p.mesh(true, { paint: armMat }));
  }
  const ex = (arm.ex = new THREE.Group());
  b2.add(ex);
  ex.add(
    new Build()
      .add(box(0.1, 0.62, 0.09, 0.015), '#e4e8ee', [0, 0.44, 0], 0, 1, 'metal')
      .add(box(0.13, 0.14, 0.12, 0.03), LG, [0, 0.76, 0])
      .mesh(true, { paint: armMat }),
  );
  const wr = (arm.wr = new THREE.Group());
  wr.position.y = 0.8;
  ex.add(wr);
  wr.add(
    new Build()
      .add(cyl(0.07, 0.07, 0.1, 16, 0.01), DK, [0, 0, 0], [Math.PI / 2, 0, 0])
      .add(box(0.09, 0.1, 0.08, 0.02), LG, [0, 0.06, 0])
      .mesh(true, { paint: armMat }),
    pinG(0.17).mesh(true, { paint: armMat }),
  );
  const ro = (arm.ro = new THREE.Group());
  ro.position.y = 0.11;
  wr.add(ro);
  ro.add(
    new Build()
      .add(cyl(0.085, 0.085, 0.04, 20, 0.008), '#c3c9d2', [0, 0, 0], 0, 1, 'metal')
      .add(box(0.16, 0.07, 0.46, 0.03, 3), LG, [0, 0.05, 0])
      .add(box(0.12, 0.02, 0.2, 0.008), RB, [0, 0.092, 0])
      .mesh(true, { paint: armMat }),
  );
  arm.claws = [1, -1].map((s) => {
    const c = new THREE.Group();
    c.position.set(0, 0.07, s * 0.17);
    const pts = [
      [0, 0],
      [0.13, 0.03],
      [0.19, 0.16],
      [0.19, 0.3],
      [0.19, 0.45],
      [0.14, 0.6],
      [0.05, 0.68],
    ];
    const g = link(pts, [0.085, 0.05], 0, 0, 0.13).rotateY(-Math.PI / 2);
    const m = new Build();
    m.add(g, LG, s > 0 ? mtx() : new THREE.Matrix4().makeScale(1, 1, -1))
      .add(box(0.09, 0.13, 0.02, 0.008), RB, [0, 0.24, s * 0.153])
      .add(box(0.09, 0.13, 0.02, 0.008), RB, [0, 0.45, s * 0.153])
      .add(cyl(0.03, 0.03, 0.16, 8), '#e4e8ee', [0, 0, 0], [0, 0, Math.PI / 2], 1, 'metal');
    c.add(m.mesh(true, { paint: armMat }));
    {
      const t = new Build(),
        P2 = [
          [0, 0, 0],
          [0, 0.16, s * 0.2],
          [0, 0.38, s * 0.25],
          [0, 0.58, s * 0.16],
          [0, 0.66, s * 0.02],
          [0, 0.6, -s * 0.06],
        ];
      t.add(
        loft(
          P2.map((q, i) => [...q, 0.075 - i * 0.01, 0.075 - i * 0.01]),
          12,
          5,
        ),
        LG,
      );
      for (let i = 0; i < 6; i++)
        t.both(
          ball(0.026, 1),
          '#ffd9e8',
          [0.035, 0.14 + i * 0.085, s * (0.13 + Math.sin(i * 0.62) * 0.055)],
          0,
          [1, 1, 0.6],
          'matte',
        );
      c.add(t.mesh(true, { paint: armMat }));
    }
    {
      const t = new Build();
      for (const x of [-0.09, 0.09])
        t.add(box(0.07, 0.34, 0.08, 0.025), LG, [x, 0.2, s * 0.13], [s * 0.45, 0, 0])
          .add(box(0.06, 0.3, 0.07, 0.025), LG, [x, 0.47, s * 0.15], [-s * 0.35, 0, 0])
          .add(ball(0.05, 2), '#37e0ff', [x, 0.34, s * 0.19])
          .add(ball(0.045, 2), '#22252c', [x, 0.62, s * 0.09]);
      c.add(t.mesh(true, { paint: armMat }));
    }
    ro.add(c);
    return c;
  });
  {
    const l = new Build()
      .add(
        lathe(
          [
            [0, 0],
            [0.11, 0],
            [0.13, 0.06],
            [0.22, 0.16],
            [0.24, 0.22],
            [0.2, 0.2],
            [0.08, 0.1],
            [0, 0.09],
          ],
          26,
        ),
        LG,
        [0, 0.06, 0],
      )
      .add(ball(0.075, 2), '#37e0ff', [0, 0.19, 0])
      .add(torus(0.235, 0.02), '#37e0ff', [0, 0.28, 0], [1.571, 0, 0]);
    P.laser = l.mesh(true, { paint: armMat });
    P.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.1, 1.15, 28, 1, true).translate(0, 0.8, 0),
      new THREE.MeshBasicMaterial({
        color: '#25c8f5',
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    for (const [y, r] of [
      [0.5, 0.26],
      [0.8, 0.44],
      [1.1, 0.6],
      [1.36, 0.72],
    ]) {
      const o = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.03, 12, 56).rotateX(1.571).translate(0, y, 0),
        new THREE.MeshBasicMaterial({ color: '#c9f7ff' }),
      );
      P.beam.add(o);
    }
    P.beam.visible = false;
    P.laser.add(P.beam);
    P.laser.visible = false;
    ro.add(P.laser);
  }
  // hydraulic cylinders re-aimed every frame
  const hyd = (pa, a, pb, c, r, l) => {
    const A = new THREE.Object3D(),
      B2 = new THREE.Object3D();
    A.position.set(...a);
    B2.position.set(...c);
    pa.add(A);
    pb.add(B2);
    const br = new Build()
        .add(cyl(r, r, l, 14, r * 0.3), BK, [0, l / 2, 0])
        .add(ball(r * 1.05, 1), BK)
        .add(cyl(r * 1.15, r * 1.15, r, 14, r * 0.2), DK, [0, l - r * 0.5, 0])
        .mesh(),
      rd = new Build()
        .add(cyl(r * 0.55, r * 0.55, l, 12), '#e4e8ee', [0, l / 2, 0], 0, 1, 'metal')
        .add(ball(r * 0.9, 1), OR)
        .mesh();
    T.add(br, rd);
    (P.hydO ||= []).push(br, rd);
    return { A, B: B2, br, rd };
  };
  arm.hyd = [
    hyd(slew, [0.13, -0.44, 0], b1, [0.13, 0.6, 0], 0.042, 0.56),
    hyd(b1, [-0.02, 0.45, 0.165], b2, [0, -0.17, 0.165], 0.03, 0.54),
    hyd(b1, [-0.02, 0.45, -0.165], b2, [0, -0.17, -0.165], 0.03, 0.54),
  ];
  const v0 = new THREE.Vector3(),
    v1 = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0),
    dd = new THREE.Vector3();
  P.updateHyd = () => {
    T.updateMatrixWorld(true);
    for (const h of arm.hyd) {
      h.A.getWorldPosition(v0);
      h.B.getWorldPosition(v1);
      T.worldToLocal(v0);
      T.worldToLocal(v1);
      dd.copy(v1).sub(v0).normalize();
      h.br.position.copy(v0);
      h.br.quaternion.setFromUnitVectors(up, dd);
      h.rd.position.copy(v1);
      h.rd.quaternion.setFromUnitVectors(up, dd.negate());
    }
  };
}
export function makeTruck() {
  const T = new THREE.Group(),
    P = {};
  T.userData = P;
  const cabMat = (P.cabMat = lacquer());
  cabMat.color.set('#ffffff');
  P.cabHex = Y;
  const body = (P.body = new THREE.Group());
  T.add(body); // sways on its springs
  const white = '#ffffff';
  // --- cab shell (tinted by cabMat) ---
  const cab = new Build();
  cab.add(
    side(
      poly(
        [
          [1.72, 1.08],
          [3.16, 1.08],
          [3.25, 1.3],
          [3.17, 1.8],
          [1.72, 1.8],
        ],
        0.1,
      ),
      2.32,
      0.12,
      4,
    ),
    white,
  );
  cab.add(
    side(
      poly(
        [
          [1.72, 2.48],
          [2.98, 2.48],
          [2.9, 2.8, 0.22],
          [2.5, 2.92, 0.3],
          [1.72, 2.92, 0.16],
        ],
        0.08,
      ),
      2.28,
      0.15,
      5,
    ),
    white,
  );
  cab.add(box(2.2, 0.95, 0.12, 0.05), white, [0, 2.15, 1.8]);
  cab.both(box(0.13, 0.98, 0.36, 0.055), white, [1.075, 2.14, 1.93]);
  cab.both(box(0.14, 0.8, 0.15, 0.05), white, between(0, [1.045, 1.74, 3.05], [1.025, 2.5, 2.875]), 0);
  cab.add(
    side(
      poly(
        [
          [1.74, 2.455],
          [2.985, 2.455],
          [2.945, 2.665],
          [1.74, 2.665],
        ],
        0.02,
      ),
      2.31,
      0.022,
      3,
    ),
    white,
  );
  // right door relief
  const doorS = poly(
    [
      [2.1, 1.18],
      [3.02, 1.18],
      [3.02, 1.74],
      [2.1, 1.74],
    ],
    0.08,
  );
  cab.add(side(doorS, 0.05, 0.02), white, [-1.165, 0, 0]);
  body.add(cab.mesh(true, { paint: cabMat }));
  // --- everything else that does not move ---
  const b = new Build();
  // glass + seals
  const ws = between(0, [0, 1.77, 3.115], [0, 2.53, 2.93]);
  b.add(box(1.96, 0.8, 0.03, 0.012), '#8fe0ea', ws, 0, 0, 'glass');
  const fr = (w, h, t, d) => {
    const s = poly(
      [
        [-w / 2, -h / 2],
        [w / 2, -h / 2],
        [w / 2, h / 2],
        [-w / 2, h / 2],
      ],
      0.12,
    );
    s.holes.push(
      poly(
        [
          [-w / 2 + t, -h / 2 + t],
          [w / 2 - t, -h / 2 + t],
          [w / 2 - t, h / 2 - t],
          [-w / 2 + t, h / 2 - t],
        ],
        0.1,
      ),
    );
    return ext(s, d, 0.015, 2);
  };
  b.add(fr(2.02, 0.86, 0.055, 0.06), BK, ws);
  const winS = [
    [2.13, 1.79],
    [2.98, 1.79],
    [2.84, 2.49],
    [2.13, 2.49],
  ];
  b.add(side(poly(winS, 0.08), 0.03, 0.008), '#8fe0ea', [-1.1, 0, 0], 0, 1, 'glass');
  for (const s of [0.32, -0.42]) {
    b.add(
      tube(
        [
          [s + 0.3, 1.8, 3.17],
          [s + 0.12, 1.9, 3.155],
          [s - 0.22, 1.95, 3.14],
        ],
        0.013,
        6,
        8,
      ),
      BK,
    );
    b.add(cyl(0.03, 0.03, 0.05, 10), BK, [s + 0.3, 1.79, 3.17], [1.4, 0, 0]);
  }
  // cabin interior
  b.add(box(2.0, 0.1, 1.2, 0.03), '#4a5365', [0, 1.8, 2.4])
    .add(box(1.95, 0.26, 0.34, 0.1), '#5b6577', [0, 1.9, 2.88])
    .add(box(1.9, 0.5, 0.06, 0.03), '#4a5365', [0, 2.2, 1.88]);
  for (const x of [0.5, -0.5])
    b.add(box(0.5, 0.16, 0.46, 0.07), '#1b8f86', [x, 1.9, 2.22])
      .add(box(0.48, 0.52, 0.14, 0.07), '#1b8f86', [x, 2.18, 1.98])
      .add(box(0.26, 0.15, 0.11, 0.05), '#1b8f86', [x, 2.5, 1.97]);
  const face = new Build(),
    mir = new Build(),
    midF = new Build();
  // grille, bumper, lights
  face.add(
    ext(
      poly(
        [
          [-0.56, 0.13],
          [0.56, 0.13],
          [0.46, -0.13],
          [-0.46, -0.13],
        ],
        0.05,
      ),
      0.09,
      0.025,
    ),
    BK,
    [0, 1.5, 3.235],
    [0.09, 0, 0],
  );
  for (let i = 0; i < 3; i++)
    face.add(box(0.94 - i * 0.06, 0.035, 0.05, 0.015), '#59606f', [0, 1.57 - i * 0.07, 3.285 - i * 0.004]);
  face.add(
    ext(
      poly(
        [
          [-1.22, 2.62],
          [1.22, 2.62],
          [1.22, 3.18, 0.22],
          [0.6, 3.36, 0.5],
          [-0.6, 3.36, 0.5],
          [-1.22, 3.18, 0.22],
        ],
        0.06,
      ),
      0.62,
      0.09,
      4,
    ).rotateX(Math.PI / 2),
    DK,
    new THREE.Matrix4().makeTranslation(0, 0.78, 0),
  );
  face.add(box(0.92, 0.2, 0.06, 0.04), BK, [0, 0.94, 3.36]);
  for (let i = 0; i < 3; i++) face.add(box(0.86, 0.03, 0.04, 0.012), '#59606f', [0, 0.885 + i * 0.055, 3.39]);
  face.both(box(0.44, 0.25, 0.1, 0.08, 3), BK, [0.84, 0.94, 3.29], [0, 0.26, 0]);
  face.both(box(0.13, 0.19, 0.09, 0.05, 3), '#ff8a1f', [1.0, 0.94, 3.27], [0, 0.26, 0]);
  const stripe = (x0, x1, h, w, z, y, rot, B = b) => {
    for (const s of [1, -1])
      for (let x = x0; x < x1; x += w * 2) {
        const q = Math.min(x + w, x1);
        B.add(
          ext(
            new THREE.Shape([
              new THREE.Vector2(s * x, -h / 2),
              new THREE.Vector2(s * q, -h / 2),
              new THREE.Vector2(s * Math.max(q - h * 0.7, 0), h / 2),
              new THREE.Vector2(s * Math.max(x - h * 0.7, 0), h / 2),
            ]),
            0.02,
            0,
          ),
          RED,
          [0, y, z],
          rot,
        );
      }
  };
  face.add(box(1.7, 0.2, 0.04, 0.018), W, [0, 0.64, 3.36]);
  stripe(0, 0.84, 0.17, 0.16, 3.382, 0.64, [0, 0, 0], face);
  // steps
  b.both(box(0.08, 0.06, 0.3, 0.02), '#c9ced6', [1.235, 0.62, 2.86], 0, 1, 'metal').both(
    box(0.08, 0.06, 0.3, 0.02),
    '#c9ced6',
    [1.235, 0.88, 2.86],
    0,
    1,
    'metal',
  );
  // mirrors
  mir
    .both(
      tube(
        [
          [1.12, 2.5, 3.0],
          [1.32, 2.54, 3.1],
          [1.43, 2.5, 3.12],
          [1.44, 2.3, 3.12],
        ],
        0.024,
        8,
      ),
      BK,
    )
    .both(
      tube(
        [
          [1.14, 1.72, 3.08],
          [1.32, 1.68, 3.12],
          [1.43, 1.72, 3.12],
          [1.44, 1.9, 3.12],
        ],
        0.024,
        8,
      ),
      BK,
    );
  mir
    .both(box(0.3, 0.6, 0.15, 0.075, 4), DK, [1.45, 2.1, 3.12])
    .both(box(0.22, 0.5, 0.02, 0.009, 2), '#cfeef5', [1.45, 2.1, 3.04], 0, 1, 'window');
  mir.both(box(0.06, 0.1, 0.1, 0.02), DK, [1.13, 2.5, 2.99]).both(box(0.06, 0.1, 0.1, 0.02), DK, [1.15, 1.72, 3.05]);
  // chassis
  b.both(box(0.14, 0.22, 5.7, 0.04), DK, [0.42, 0.86, -0.15]).add(box(0.9, 0.4, 1.1, 0.1), BK, [0, 0.9, 2.2]);
  for (const z of [2.12, -0.22, -1.65])
    b.add(cyl(0.07, 0.07, 1.7, 12), '#7d8591', [0, 0.5, z], [0, 0, Math.PI / 2]).add(ball(0.17, 2), DK, [0, 0.5, z]);
  b.add(box(0.74, 0.26, 1.0, 0.06, 3), DK, [0.84, 0.82, 1.0]).add(
    cyl(0.2, 0.2, 0.82, 22, 0.05),
    '#d5dae1',
    [-0.9, 0.74, 0.98],
    [Math.PI / 2, 0, 0],
    1,
    'metal',
  );
  for (const z of [0.76, 1.2]) b.add(torus(0.206, 0.018), DK, [-0.9, 0.74, z]);
  b.add(box(0.5, 0.04, 0.94, 0.015), DK, [-0.9, 0.98, 1.0]);
  b.add(cyl(0.075, 0.075, 1.35, 16, 0.02), '#d5dae1', [-0.72, 2.0, 1.6], 0, 1, 'metal').add(
    tube(
      [
        [-0.72, 2.6, 1.6],
        [-0.72, 2.78, 1.6],
        [-0.72, 2.88, 1.5],
      ],
      0.05,
      10,
      8,
    ),
    '#d5dae1',
    0,
    0,
    1,
    'metal',
  );
  // fenders: one flowing sheet per side
  const f1 = ext(arcShape(0.69, 0.61, 0.18, Math.PI - 0.12), 0.5, 0.03, 2, 18).rotateY(-Math.PI / 2);
  for (const z of [2.12, -1.65]) b.both(f1, DK, [0.985, 0.5, z]);
  midF.both(f1, DK, [0.985, 0.5, -0.22]);
  midF.both(box(0.5, 0.06, 0.3, 0.025), DK, [0.985, 0.98, -0.935]);
  b.both(box(0.44, 0.36, 0.03, 0.01), RB, [0.98, 0.44, 0.5]).both(box(0.44, 0.36, 0.03, 0.01), RB, [0.98, 0.44, -2.36]);
  // rear bumper
  b.add(box(2.4, 0.46, 0.62, 0.1, 4), DK, [0, 0.8, -2.85]).add(box(1.4, 0.18, 0.04, 0.015), W, [0, 0.69, -3.165]);
  stripe(0, 0.7, 0.155, 0.14, -3.186, 0.69, [0, Math.PI, 0]);
  b.both(box(0.44, 0.2, 0.06, 0.05, 3), BK, [0.92, 0.9, -3.15]);
  // cargo bodies: three shapes on one frame, painted by bodyMat
  const bodyMat = (P.bodyMat = lacquer());
  bodyMat.color.set(G);
  const LG = '#ffffff',
    LG2 = '#dfe3e2',
    PR = [
      [-2.86, 1.14],
      [0.42, 1.14],
      [0.84, 1.72, 0.5],
      [0.84, 2.66, 0.16],
      [-2.42, 2.6, 0.1],
    ];
  b.add(
    side(
      poly([
        [-2.8, 1.24],
        [-2.44, 2.5],
        [-2.4, 2.5],
        [-2.76, 1.24],
      ]),
      2.0,
      0.005,
    ),
    '#10241f',
    [0, 0, -0.045],
  );
  const trim = (c, leafZ) => {
    c.both(box(0.08, 0.12, 3.1, 0.035, 3), LG2, [1.155, 1.26, -1.15]);
    if (leafZ != null)
      c.both(
        ext(leafShape(0.95), 0.05, 0.018, 3, 12).rotateY(Math.PI / 2),
        CR,
        [1.16, 1.94, leafZ],
        [-0.75, 0, 0],
        1,
        'matte',
      ).both(
        ext(
          poly([
            [-0.3, -0.012],
            [0.36, -0.004],
            [0.36, 0.004],
            [-0.3, 0.012],
          ]),
          0.02,
          0.004,
        ).rotateY(Math.PI / 2),
        '#8a7a55',
        [1.187, 1.955, leafZ - 0.01],
        [-0.75, 0, 0],
        1,
        'matte',
      );
    for (const z of [0.6, 0.0, -0.7, -1.4, -2.1])
      c.both(cyl(0.026, 0.026, 0.03, 8), '#e4e8ee', [1.2, 1.26, z], [0, 0, Math.PI / 2], 1, 'metal');
    return c;
  };
  const c0 = trim(new Build(), -1.68);
  c0.add(side(poly(PR, 0.08), 2.3, 0.13, 4, 10), [LG2, LG]);
  for (const z of [0.18, -0.34, -0.86]) c0.both(box(0.09, 1.02, 0.17, 0.04, 3), LG, [1.155, 1.92, z]);
  for (const x of [-0.72, -0.24, 0.24, 0.72]) c0.add(box(0.16, 0.05, 1.5, 0.022, 2), LG, [x, 2.635, -1.5], [0.018, 0, 0]);
  const c1 = trim(new Build());
  c1.add(
    side(
      poly(
        [
          [-0.62, 1.14],
          [0.42, 1.14],
          [0.84, 1.72, 0.5],
          [0.84, 2.66, 0.16],
          [-0.62, 2.64, 0.1],
        ],
        0.08,
      ),
      2.3,
      0.13,
      4,
      10,
    ),
    [LG2, LG],
  )
    .add(
      side(
        poly(
          [
            [-2.86, 1.14],
            [-2.3, 1.14],
            [-2.06, 2.6],
            [-2.42, 2.6],
          ],
          0.06,
        ),
        2.3,
        0.1,
        4,
        10,
      ),
      LG2,
    )
    .add(
      loft(
        [
          [0, 1.92, -2.45, 1.0, 0.66],
          [0, 1.92, -2.2, 1.12, 0.75],
          [0, 1.92, -1.4, 1.17, 0.8],
          [0, 1.92, -0.6, 1.12, 0.75],
          [0, 1.92, -0.4, 1.0, 0.66],
        ],
        40,
        6,
      ),
      LG,
    )
    .add(box(2.0, 0.3, 2.0, 0.08), LG2, [0, 1.26, -1.4]);
  for (const [z, q] of [
    [-1.96, 1.145],
    [-1.4, 1.18],
    [-0.84, 1.145],
  ])
    c1.add(torus(1, 0.05, 6.2832, 48, 10), z === -1.4 ? OR : CR, [0, 1.92, z], 0, [q, q * 0.69, 1.1], 'matte');
  const c2 = trim(new Build());
  {
    const h = poly(PR, 0.08);
    for (const z of [-1.78, -0.52]) {
      const o = new THREE.Path();
      o.absarc(z, 1.92, 0.5, 0, 6.2832, true);
      h.holes.push(o);
      c2.both(torus(0.52, 0.06, 6.2832, 36, 10), '#ffd257', [1.15, 1.92, z], [0, Math.PI / 2, 0], 1, 'matte').both(
        new THREE.CircleGeometry(0.5, 32).rotateY(Math.PI / 2),
        '#8fe0ea',
        [1.13, 1.92, z],
        0,
        1,
        'glass',
      );
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + 0.39;
        c2.both(ball(0.028, 1), '#fff3c4', [1.215, 1.92 + Math.sin(a) * 0.52, z + Math.cos(a) * 0.52]);
      }
    }
    c2.add(side(h, 2.3, 0.02, 2, 12), [LG2, LG]);
    for (const x of [-0.72, -0.24, 0.24, 0.72]) c2.add(box(0.16, 0.05, 1.5, 0.022, 2), LG, [x, 2.635, -1.5], [0.018, 0, 0]);
  }
  const shell = (q, h) => q.add(side(h || poly(PR, 0.08), 2.3, h ? 0.02 : 0.13, h ? 2 : 4, 12), [LG2, LG]),
    slats = (q) => {
      for (const x of [-0.72, -0.24, 0.24, 0.72]) q.add(box(0.16, 0.05, 1.5, 0.022, 2), LG, [x, 2.635, -1.5], [0.018, 0, 0]);
      return q;
    };
  const c3 = trim(new Build());
  {
    const h = poly(PR, 0.08),
      H = [
        [-2.28, 1.46],
        [-0.02, 1.46],
        [0.1, 1.62],
        [0.1, 2.4],
        [-2.16, 2.36],
      ],
      o = new THREE.Path(poly(H, 0.16).getPoints(8).reverse());
    h.holes.push(o);
    shell(c3, h);
    slats(c3);
    const rim = poly(
      [
        [-2.36, 1.38],
        [0.02, 1.38],
        [0.18, 1.58],
        [0.18, 2.48],
        [-2.24, 2.44],
      ],
      0.2,
    );
    rim.holes.push(o);
    c3.both(side(rim, 0.07, 0.02, 2, 10), '#ffd257', [1.15, 0, 0], 0, 1, 'matte')
      .both(new THREE.ShapeGeometry(poly(H, 0.16), 8).rotateY(-Math.PI / 2), '#7fdcff', [-1.12, 0, 0], 0, 1, 'glass')
      .add(box(2.2, 0.16, 2.2, 0.06), ['#e0b56a', '#f7dc9c'], [0, 1.5, -1.1], 0, 1, 'matte')
      .add(box(0.03, 1.1, 2.6, 0.005, 1), ['#36b8ea', '#c4f6ff'], [0, 1.95, -1.05], 0, 1, 'matte');
    for (let i = 0; i < 12; i++) {
      const x = (i % 2 ? 1 : -1) * (0.35 + (i % 3) * 0.28),
        z = -2.05 + i * 0.175;
      for (let k = 0; k < 4; k++)
        c3.blade(
          [x, 1.56, z],
          [Math.cos(k * 2) * 0.25, 1, Math.sin(k * 2) * 0.25],
          0.3 + (i % 4) * 0.13,
          0.06,
          i % 2 ? '#2fbf6b' : '#5fd84a',
        );
      if (i % 3 === 0) c3.add(ball(0.13, 2), ['#ff7f9f', '#ffc3a0'][i % 2], [-x * 0.8, 1.62, z], 0, [1, 1.2, 1], 'matte');
    }
  }
  const c4 = trim(new Build());
  c4.add(
    side(
      poly(
        [
          [-0.52, 1.14],
          [0.42, 1.14],
          [0.84, 1.72, 0.5],
          [0.84, 2.66, 0.16],
          [-0.52, 2.64, 0.1],
        ],
        0.08,
      ),
      2.3,
      0.13,
      4,
      10,
    ),
    [LG2, LG],
  )
    .add(
      side(
        poly(
          [
            [-2.86, 1.14],
            [-2.34, 1.14],
            [-2.1, 2.6],
            [-2.42, 2.6],
          ],
          0.06,
        ),
        2.3,
        0.1,
        4,
        10,
      ),
      LG2,
    )
    .add(
      loft(
        [
          [0, 1.55, -2.5, 0.95, 0.7],
          [0, 1.6, -2.25, 1.14, 0.98],
          [0, 1.62, -1.4, 1.22, 1.1],
          [0, 1.6, -0.6, 1.14, 0.98],
          [0, 1.55, -0.35, 0.95, 0.7],
        ],
        44,
        7,
      ),
      '#e8382c',
      0,
      0,
      1,
      'matte',
    )
    .add(
      loft(
        [
          [0, 2.42, -2.3, 0.03, 0.02],
          [0, 2.66, -1.95, 0.035, 0.03],
          [0, 2.735, -1.4, 0.035, 0.03],
          [0, 2.66, -0.85, 0.035, 0.03],
          [0, 2.44, -0.5, 0.03, 0.02],
        ],
        8,
      ),
      '#22252c',
      0,
      0,
      1,
      'matte',
    );
  for (const [a, z, r] of [
    [0.32, -1.95, 0.22],
    [0.3, -0.95, 0.21],
    [0.85, -1.42, 0.27],
    [1.3, -2.0, 0.2],
    [1.32, -0.85, 0.2],
  ]) {
    const k = Math.sqrt(Math.max(0.1, 1 - ((z + 1.4) / 1.15) ** 2 * 0.22)),
      n = [Math.sin(a), Math.cos(a), 0],
      M = new THREE.Matrix4().compose(
        new THREE.Vector3(n[0] * 1.205 * k, 1.62 + n[1] * 1.09 * k, z),
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n)),
        new THREE.Vector3(r, 0.035, r),
      );
    c4.both(ball(1, 3), '#22252c', M, 0, 0, 'matte');
  }
  const c5 = shell(trim(new Build()));
  c5.add(box(2.35, 1.48, 0.36, 0.05), '#ffd23d', [0, 1.9, -1.35], 0, 1, 'matte')
    .both(box(0.04, 0.3, 3.05, 0.015), '#ffd23d', [1.16, 1.95, -1.0], 0, 1, 'matte')
    .add(box(0.36, 0.05, 1.9, 0.02), '#ffd23d', [0, 2.645, -1.45], 0, 1, 'matte')
    .add(ball(0.17, 3), '#ffb81f', [0, 2.82, -1.35], 0, [1, 0.85, 1], 'matte');
  for (const q of [1, -1])
    c5.add(
      torus(0.25, 0.1, 6.2832, 28, 12),
      '#ffd23d',
      new THREE.Matrix4().compose(
        new THREE.Vector3(q * 0.33, 2.93, -1.35),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, q * 0.35)),
        new THREE.Vector3(1.15, 0.82, 1.5),
      ),
      0,
      0,
      'matte',
    );
  if (0)
    for (const q of [1, -1])
      c5.add(
        loft(
          [
            [0, 2.78, -1.35, 0.06, 0.05],
            [q * 0.28, 3.02, -1.35, 0.2, 0.055],
            [q * 0.58, 3.05, -1.35, 0.24, 0.055],
            [q * 0.66, 2.86, -1.35, 0.2, 0.055],
            [q * 0.34, 2.74, -1.35, 0.12, 0.05],
            [q * 0.04, 2.76, -1.35, 0.06, 0.05],
          ],
          14,
          5,
        ),
        '#ffd23d',
        0,
        0,
        1,
        'matte',
      ).add(
        loft(
          [
            [q * 0.05, 2.74, -1.3, 0.05, 0.03],
            [q * 0.3, 2.68, -1.05, 0.1, 0.03],
            [q * 0.45, 2.67, -0.72, 0.14, 0.025],
          ],
          10,
        ),
        '#ffd23d',
        0,
        0,
        1,
        'matte',
      );
  const c6 = trim(new Build());
  c6.add(
    side(
      poly(
        [
          [-0.62, 1.14],
          [0.42, 1.14],
          [0.84, 1.72, 0.5],
          [0.84, 2.66, 0.16],
          [-0.62, 2.64, 0.1],
        ],
        0.08,
      ),
      2.3,
      0.13,
      4,
      10,
    ),
    [LG2, LG],
  )
    .add(
      side(
        poly(
          [
            [-2.86, 1.14],
            [-2.36, 1.14],
            [-2.12, 2.6],
            [-2.42, 2.6],
          ],
          0.06,
        ),
        2.3,
        0.1,
        4,
        10,
      ),
      LG2,
    )
    .add(
      loft(
        [
          [0, 1.92, -2.45, 0.92, 0.62],
          [0, 1.92, -2.2, 1.04, 0.7],
          [0, 1.92, -1.4, 1.08, 0.74],
          [0, 1.92, -0.6, 1.06, 0.72],
          [0, 1.92, -0.4, 0.96, 0.62],
        ],
        40,
        6,
      ),
      '#f6f8fb',
      0,
      0,
      1,
      'matte',
    );
  for (const z of [-2.02, -0.78]) c6.add(torus(1, 0.045, 6.2832, 48, 10), '#e5342b', [0, 1.92, z], 0, [1.06, 0.73, 1], 'matte');
  c6.both(
    loft(
      [
        [1.12, 1.36, -2.5, 0.1, 0.1],
        [1.14, 1.36, -2.3, 0.19, 0.19],
        [1.14, 1.36, -1.2, 0.2, 0.2],
        [1.14, 1.36, -0.75, 0.15, 0.15],
        [1.14, 1.36, -0.5, 0.02, 0.02],
      ],
      22,
      5,
    ),
    '#e5342b',
    0,
    0,
    1,
    'matte',
  )
    .both(
      lathe(
        [
          [0.1, 0],
          [0.17, -0.18],
          [0.15, -0.18],
          [0.08, 0],
        ].reverse(),
        20,
      ),
      '#5a6478',
      [1.13, 1.36, -2.46],
      [Math.PI / 2, 0, 0],
      1,
      'metal',
    )
    .both(torus(0.2, 0.045, 6.2832, 24, 8), '#ffd257', [1.06, 2.06, -1.4], [0, Math.PI / 2, 0.0], 1, 'matte')
    .both(ball(0.18, 3), '#8fe0ea', [1.04, 2.06, -1.4], 0, [0.35, 1, 1], 'window')
    .add(
      ext(
        poly(
          [
            [0, 0],
            [0.95, 0],
            [0.16, 0.62],
            [0, 0.62],
          ],
          0.05,
        ),
        0.1,
        0.03,
        3,
      ).rotateY(Math.PI / 2),
      '#e5342b',
      [0, 2.6, -1.45],
      0,
      1,
      'matte',
    );
  // default bodies of the other trucks
  const d1 = trim(new Build(), -1.55);
  d1.add(
    side(
      poly(
        [
          [-2.8, 1.14, 0.16],
          [0.42, 1.14],
          [0.84, 1.72, 0.5],
          [0.84, 2.66, 0.3],
          [-2.42, 2.62, 0.5],
        ],
        0.1,
      ),
      2.3,
      0.3,
      7,
      14,
    ),
    [LG2, LG],
  ).both(box(0.04, 0.16, 2.9, 0.015), '#ffffff', [1.15, 1.46, -1.05], 0, 1, 'matte');
  const d2 = slats(shell(trim(new Build())));
  for (const y of [1.5, 1.92, 2.34]) d2.both(box(0.08, 0.13, 3.0, 0.035, 3), LG, [1.155, y, -0.95 + (y - 1.9) * 0.15]);
  for (const z of [-2.3, -1.3, -0.3]) d2.both(box(0.1, 1.2, 0.16, 0.04, 3), LG2, [1.15, 1.92, z + 0.1]);
  const d3 = shell(trim(new Build()));
  for (let i = 0; i < 7; i++)
    d3.both(box(0.12, 1.32, 0.13, 0.04, 3), LG2, [1.16, 1.92, -2.32 + i * 0.47]).add(box(2.2, 0.09, 0.12, 0.035, 2), LG2, [
      0,
      2.64,
      i < 4 ? -2.3 + i * 0.47 : -2.3,
    ]);
  d3.both(box(0.14, 0.16, 3.2, 0.05, 3), '#ffc21f', [1.17, 2.58, -0.85], 0, 1, 'matte');
  P.bodies = [c0, c1, c2, c3, c4, c5, c6, d1, d2, d3].map((q, i) => {
    const o = q.mesh(true, { paint: bodyMat });
    o.visible = !i;
    body.add(o);
    return o;
  });
  {
    const q = new Build(),
      C = ['#4aa8e0', '#ffcf3f', '#ef5b4c', '#5cc36a', '#c79a63', '#f4ead5', '#a77be0', '#ff8fb0'];
    for (const z of [-1.78, -0.52])
      for (let i = 0; i < 46; i++) {
        const y = rr(-0.42, 0.4),
          w = Math.sqrt(Math.max(0, 0.23 - y * y));
        q.add(
          i % 2 ? box(rr(0.14, 0.24), rr(0.1, 0.2), rr(0.12, 0.2), 0.03) : ball(rr(0.08, 0.13), 1),
          C[i % 8],
          [rr(-0.98, 0.98), y + 0.5, rr(-w, w) * 0.8 + z],
          [i, i * 2, i * 3],
        );
      }
    const o = (P.inside = new THREE.Group());
    o.add(q.mesh());
    o.position.y = 1.42;
    o.visible = false;
    body.add(o);
  }
  const lp = new Build();
  // hopper lip
  {
    const o = poly(
      [
        [-0.66, -0.62],
        [0.66, -0.62],
        [0.66, 0.62],
        [-0.66, 0.62],
      ],
      0.12,
    );
    o.holes.push(
      poly(
        [
          [-0.56, -0.52],
          [0.56, -0.52],
          [0.56, 0.52],
          [-0.56, 0.52],
        ],
        0.08,
      ),
    );
    lp.add(ext(o, 0.24, 0.03, 3).rotateX(Math.PI / 2), LG, [0, 2.76, 0.14]);
    lp.add(box(1.14, 0.02, 1.06, 0.005), '#14231f', [0, 2.67, 0.14], 0, 1, 'matte');
  }
  body.add(lp.mesh(true, { paint: bodyMat }));
  body.add(b.mesh());
  P.mirr = mir.mesh();
  P.midF = midF.mesh();
  body.add(P.mirr, P.midF);
  // --- lights with their own material so they can switch ---
  // a lamp is a chrome bowl, a bulb in it and a coloured glass over them; the glass takes its glow from the bulb
  const lensOf = (m, k, own) => {
    const s = MAT.lens.clone();
    s.defines = { ...s.defines, LKGLASS: '' };
    s.emissive = m.emissive;
    s.color = own ? m.emissive : m.color;
    Object.defineProperty(s, 'emissiveIntensity', { get: () => m.emissiveIntensity * k, set() {} });
    return s;
  };
  const lampOf = (w, h, d, glassC, bulbC, list, em, round) => {
    const m = MAT.glow.clone();
    m.emissive.set(em);
    const o = (P.lastGlow = new THREE.Group()),
      base = new Build(),
      bulb = new Build(),
      gl = new Build();
    for (const [p, r] of list) {
      const M = mtx(p, r || 0),
        q = (x, y, z) => M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)),
        f = p[2] > 0 ? 1 : -1;
      base.add(box(w + 0.035, h + 0.035, d * 0.7, 0.03, 3), BK, q(0, 0, -f * d * 0.32));
      {
        const n = Math.max(1, Math.round(w / h)),
          R = Math.min(h, w / n) * 0.46;
        for (let i = 0; i < n; i++) {
          const x = ((i - (n - 1) / 2) * w) / n;
          base.add(
            lathe(
              [
                [R * 0.3, 0],
                [R * 0.62, 0.012],
                [R * 0.88, 0.034],
                [R, 0.06],
                [R * 1.05, 0.06],
                [R * 0.92, 0.03],
                [R * 0.66, 0.004],
                [R * 0.3, -0.006],
              ],
              26,
            ),
            '#f3f6fa',
            q(x, 0, f * d * 0.02).multiply(new THREE.Matrix4().makeRotationX((f * Math.PI) / 2)),
            0,
            0,
            'metal',
          );
          bulb.add(ball(R * 0.44, 3), bulbC, q(x, 0, f * (d * 0.02 + 0.026)));
        }
      }
      gl.add(box(w, h, 0.05, 0.028, 4), glassC, q(0, 0, f * (d * 0.02 + 0.058)));
    }
    const g1 = base.mesh(),
      g2 = bulb.mesh(false, { paint: m }),
      g3 = gl.mesh(false, { paint: lensOf(m, 0.3) });
    g3.children.forEach((c) => (c.renderOrder = 3));
    o.add(g1, g2, g3);
    body.add(o);
    return m;
  };
  P.head = lampOf(
    0.3,
    0.19,
    0.09,
    '#fdfbf0',
    '#fff3cf',
    [
      [
        [0.78, 0.94, 3.33],
        [0, 0.22, 0],
      ],
      [
        [-0.78, 0.94, 3.33],
        [0, -0.22, 0],
      ],
    ],
    '#ffe9a8',
  );
  P.headO = P.lastGlow;
  P.brake = lampOf(0.125, 0.14, 0.05, '#ff2a1c', '#ff5a48', [[[0.92, 0.9, -3.18]], [[-0.92, 0.9, -3.18]]], '#ff1a10');
  P.rev = lampOf(0.125, 0.14, 0.05, '#ffffff', '#fffaf0', [[[0.775, 0.9, -3.18]], [[-0.775, 0.9, -3.18]]], '#ffffff');
  P.turn = lampOf(0.125, 0.14, 0.05, '#ff9414', '#ffb04a', [[[1.065, 0.9, -3.18]], [[-1.065, 0.9, -3.18]]], '#ff8a00');
  P.beacons = [];
  for (const s of [0.52, -0.52]) {
    // a flashing light: glass cap, bulb, and a little mirror that runs round it
    const g = new Build()
      .add(
        lathe(
          [
            [0, 0],
            [0.185, 0],
            [0.192, 0.01],
            [0.192, 0.03],
            [0.182, 0.042],
            [0.16, 0.05],
            [0.156, 0.078],
            [0.15, 0.084],
            [0, 0.084],
          ],
          40,
        ),
        BK,
      )
      .add(
        lathe(
          [
            [0.15, 0.07],
            [0.166, 0.074],
            [0.168, 0.088],
            [0.16, 0.098],
            [0.146, 0.098],
          ],
          40,
        ),
        '#dfe5ec',
        0,
        0,
        1,
        'metal',
      )
      .mesh();
    g.position.set(s, 2.9, 2.35);
    body.add(g);
    const m = MAT.glow.clone();
    m.emissive.set('#ff7a00');
    g.add(
      new Build().add(cyl(0.026, 0.026, 0.05, 18, 0.006), '#c9d0d8', [0, 0.11, 0], 0, 1, 'metal').mesh(false),
      new Build()
        .add(
          loft(
            [
              [0, 0.125, 0, 0.012, 0.012],
              [0, 0.145, 0, 0.036, 0.036],
              [0, 0.185, 0, 0.044, 0.044],
              [0, 0.222, 0, 0.03, 0.03],
              [0, 0.236, 0, 0.006, 0.006],
            ],
            20,
            5,
          ),
          '#ffd9a0',
        )
        .mesh(false, { paint: m }),
    );
    const rf = new THREE.Group();
    rf.position.y = 0.175;
    rf.add(
      new Build()
        .add(new THREE.CylinderGeometry(0.088, 0.088, 0.13, 28, 1, true, -1.05, 2.1), '#f6f8fb', 0, 0, 1, 'metal')
        .add(
          new THREE.CylinderGeometry(0.084, 0.084, 0.13, 28, 1, true, -1.05, 2.1).scale(1, 1, -1),
          '#f6f8fb',
          [0, 0, 0],
          [0, Math.PI, 0],
          1,
          'metal',
        )
        .mesh(false),
    );
    g.add(rf);
    m.userData.spin = rf;
    const pf = [];
    for (let i = 0; i <= 18; i++) {
      const a = ((i / 18) * Math.PI) / 2;
      pf.push([0.142 * Math.pow(Math.cos(a), 0.62), 0.085 + (i ? 0.06 : 0) + 0.16 * Math.pow(Math.sin(a), 0.85)]);
    }
    pf.splice(1, 0, [0.142, 0.12]);
    const cp = new Build().add(lathe(pf, 44), '#ffffff').mesh(false, { paint: lensOf(m, 0.34, 1) });
    cp.children.forEach((c) => (c.renderOrder = 3));
    g.add(cp);
    P.beacons.push(m);
  }
  // --- left door ---
  const door = (P.door = new THREE.Group());
  door.position.set(1.13, 0, 3.02);
  {
    const d = new Build(),
      g = new Build();
    const M = new THREE.Matrix4().makeTranslation(0.03, 0, -3.02);
    d.add(side(doorS, 0.07, 0.025), white, M);
    const f = poly(
      [
        [2.1, 1.72],
        [3.04, 1.72],
        [2.9, 2.54],
        [2.1, 2.54],
      ],
      0.08,
    );
    f.holes.push(
      poly(
        [
          [2.18, 1.81],
          [2.94, 1.81],
          [2.82, 2.46],
          [2.18, 2.46],
        ],
        0.07,
      ),
    );
    g.add(side(f, 0.06, 0.015), BK, new THREE.Matrix4().makeTranslation(-0.02, 0, -3.02));
    g.add(side(poly(winS, 0.08), 0.03, 0.008), '#8fe0ea', new THREE.Matrix4().makeTranslation(-0.02, 0, -3.02), 0, 0, 'glass')
      .add(box(0.04, 0.06, 0.18, 0.02), BK, [0.075, 1.6, -0.78])
      .add(box(0.03, 0.4, 0.7, 0.012), '#1b8f86', [-0.02, 1.45, -0.46]);
    door.add(d.mesh(true, { paint: cabMat }), g.mesh());
  }
  body.add(door);
  {
    const d = new Build();
    const f = poly(
      [
        [2.1, 1.76],
        [3.02, 1.76],
        [2.88, 2.52],
        [2.1, 2.52],
      ],
      0.08,
    );
    f.holes.push(
      poly(
        [
          [2.16, 1.82],
          [2.95, 1.82],
          [2.83, 2.46],
          [2.16, 2.46],
        ],
        0.07,
      ),
    );
    d.add(side(f, 0.05, 0.012), BK, [-1.12, 0, 0]).add(box(0.04, 0.06, 0.18, 0.02), BK, [-1.2, 1.6, 2.24]);
    body.add(d.mesh());
  }
  // steering wheel
  const sw = (P.swheel = new Build()
    .add(torus(0.19, 0.022, Math.PI * 2, 24, 8), BK)
    .add(box(0.36, 0.035, 0.03, 0.012), BK)
    .add(cyl(0.05, 0.05, 0.04, 12), Y, [0, 0, 0], [Math.PI / 2, 0, 0])
    .mesh(false));
  sw.position.set(0.5, 2.1, 2.66);
  sw.rotation.order = 'YXZ';
  sw.rotation.x = -0.5;
  body.add(sw);
  // --- tailgate ---
  const gateMat = (P.gateMat = lacquer());
  gateMat.color.set(CR);
  const tg = (P.gate = new THREE.Group());
  tg.position.set(0, 2.62, -2.46);
  {
    const t = new Build(),
      s = new THREE.Shape();
    s.moveTo(0, 0.02);
    s.bezierCurveTo(-0.34, -0.22, -0.62, -0.9, -0.44, -1.46);
    s.lineTo(-0.36, -1.48);
    s.lineTo(0.02, -0.05);
    s.closePath();
    t.add(side(s, 2.06, 0.05, 3, 14), LG);
    const s2 = new THREE.Shape();
    s2.moveTo(0.03, 0.07);
    s2.bezierCurveTo(-0.42, -0.18, -0.74, -0.92, -0.5, -1.52);
    s2.lineTo(-0.34, -1.52);
    s2.lineTo(0.06, -0.04);
    s2.closePath();
    t.both(side(s2, 0.16, 0.04, 3, 14), LG, [1.06, 0, 0]);
    for (const [z, y] of [
      [-0.315, -0.42],
      [-0.45, -0.8],
      [-0.475, -1.16],
    ])
      t.add(box(1.8, 0.07, 0.07, 0.03, 3), LG2, [0, y, z]);
    t.both(cyl(0.07, 0.07, 0.05, 14, 0.012), '#e4e8ee', [1.15, -0.03, -0.02], [0, 0, Math.PI / 2], 1, 'metal').both(
      cyl(0.055, 0.055, 0.05, 14, 0.012),
      '#e4e8ee',
      [1.15, -1.42, -0.42],
      [0, 0, Math.PI / 2],
      1,
      'metal',
    );
    const g0 = t.mesh(true, { paint: gateMat }),
      u = new Build();
    tg.add(g0);
    // rear loader: a deep tub you tip bins into
    u.both(
      side(
        poly(
          [
            [0.02, 0.04],
            [-0.5, 0.0],
            [-1.0, -0.5],
            [-1.06, -1.3],
            [-0.9, -1.68],
            [-0.3, -1.72],
            [0.02, -1.47],
          ],
          0.07,
        ),
        0.13,
        0.035,
        3,
      ),
      LG,
      [1.06, 0, 0],
    )
      .add(
        side(
          poly(
            [
              [0.02, 0.02],
              [-0.5, -0.03],
              [-0.98, -0.52],
              [-1.03, -0.72],
              [-0.9, -0.64],
              [-0.46, -0.16],
              [0.02, -0.12],
            ],
            0.03,
          ),
          2.04,
          0.02,
          2,
        ),
        LG,
      )
      .add(
        side(
          poly(
            [
              [-1.07, -1.1],
              [-1.05, -1.32],
              [-0.9, -1.68],
              [-0.3, -1.72],
              [0.02, -1.47],
              [0.02, -1.3],
              [-0.32, -1.56],
              [-0.84, -1.53],
              [-0.95, -1.26],
              [-0.96, -1.1],
            ],
            0.03,
          ),
          2.04,
          0.02,
          2,
        ),
        LG2,
      )
      .add(box(1.98, 1.3, 0.06, 0.01), '#10241f', [0, -0.8, -0.06], 0, 1, 'matte')
      .add(
        side(
          poly(
            [
              [-0.12, -0.35],
              [-0.62, -0.62],
              [-0.66, -0.72],
              [-0.3, -1.05],
              [-0.16, -1.0],
            ],
            0.04,
          ),
          1.9,
          0.02,
          2,
        ),
        '#ffc21f',
        0,
        0,
        1,
        'matte',
      );
    for (let q = 0; q < 7; q++)
      u.add(box(0.13, 0.1, 0.02, 0.006, 1), q % 2 ? '#22252c' : '#ffc21f', [-0.84 + q * 0.28, -1.22, -1.075], 0, 1, 'matte');
    const g1 = u.mesh(true, { paint: gateMat });
    tg.add(g1);
    P.gates = [g0, g1];
  }
  body.add(tg);
  // --- wheels ---
  const wg = new Build(),
    rg = new Build(),
    R1 = new Build(),
    R2 = new Build(),
    R3 = new Build();
  const tw = 0.19;
  wg.add(
    lathe(
      [
        [0.32, -tw + 0.02],
        [0.36, -tw],
        [0.44, -tw + 0.01],
        [0.482, -tw + 0.06],
        [0.49, 0],
        [0.482, tw - 0.06],
        [0.44, tw - 0.01],
        [0.36, tw],
        [0.32, tw - 0.02],
        [0.31, 0],
        [0.32, -tw + 0.02],
      ],
      32,
    ),
    RB,
    0,
    [0, 0, 0],
    1,
    'matte',
  );
  for (let i = 0; i < 20; i++)
    for (const s of [1, -1]) {
      const a = (i / 20) * Math.PI * 2 + (s > 0 ? 0.157 : 0);
      wg.add(
        box(0.075, 0.16, 0.05, 0.012, 1),
        RB,
        new THREE.Matrix4().makeRotationY(a).multiply(mtx([0.483, s * 0.095, 0], [s * 0.28, 0, 0])),
        0,
        0,
        'matte',
      );
    }
  const rim = [
    [0.325, 0.15],
    [0.345, 0.19],
    [0.31, 0.185],
    [0.29, 0.12],
    [0.2, 0.09],
    [0.17, 0.13],
    [0.1, 0.14],
    [0, 0.14],
  ];
  rg.add(lathe(rim, 28), CR)
    .add(lathe(rim.map((p) => [p[0], -p[1]]).reverse(), 28), CR)
    .add(
      lathe(
        [
          [0, -0.2],
          [0.05, -0.2],
          [0.1, -0.17],
          [0.12, -0.1],
          [0.12, 0.1],
          [0.1, 0.17],
          [0.05, 0.2],
          [0, 0.2],
        ],
        20,
      ),
      OR,
    );
  for (let i = 0; i < 6; i++)
    for (const s of [1, -1])
      rg.add(
        cyl(0.024, 0.024, 0.03, 6),
        '#e4e8ee',
        [Math.cos(i * 1.047) * 0.24, s * 0.115, Math.sin(i * 1.047) * 0.24],
        0,
        1,
        'metal',
      );
  for (const [B2, base, sp, hub, mt] of [
    [R1, '#2a2e38', ['#eef2f7'], '#eef2f7', 'metal'],
    [R2, '#7a5310', ['#ffcf3f'], '#ffcf3f', 'metal'],
    [R3, '#ffffff', ['#ff5f6d', '#ff9f43', '#ffd93d', '#4cd07d', '#37a7f0', '#a77be0'], '#ffffff', 'paint'],
  ]) {
    B2.add(cyl(0.3, 0.3, 0.18, 28), base)
      .add(
        lathe(
          [
            [0.29, 0.12],
            [0.31, 0.19],
            [0.345, 0.19],
            [0.33, 0.12],
          ],
          28,
        ),
        hub,
        0,
        0,
        1,
        mt,
      )
      .add(
        lathe(
          [
            [0.33, -0.12],
            [0.345, -0.19],
            [0.31, -0.19],
            [0.29, -0.12],
          ],
          28,
        ),
        hub,
        0,
        0,
        1,
        mt,
      );
    const n = sp.length > 1 ? 6 : 5;
    for (let i = 0; i < n; i++)
      for (const q of [1, -1])
        B2.add(
          ext(
            poly(
              [
                [-0.035, 0.06],
                [0.035, 0.06],
                [0.062, 0.3],
                [-0.062, 0.3],
              ],
              0.015,
            ),
            0.05,
            0.015,
            2,
          ).rotateX((q * Math.PI) / 2),
          sp[i % sp.length],
          new THREE.Matrix4().makeRotationY((i / n) * 6.283).multiply(mtx([0, q * 0.125, 0])),
          0,
          0,
          mt,
        );
    B2.add(cyl(0.085, 0.085, 0.34, 18, 0.03), hub, 0, 0, 1, mt);
  }
  P.rims = [];
  P.wheels = [];
  P.hubMats = Array.from({ length: 6 }, () => new THREE.MeshStandardMaterial({ roughness: 0.35 }));
  const wm = wg.mesh(),
    rs = [rg, R1, R2, R3].map((q) => q.mesh());
  {
    const h = new Build()
        .add(cyl(0.31, 0.31, 0.32, 32, 0.02), '#eef2f7', 0, 0, 1, 'metal')
        .add(
          lathe(
            [
              [0.29, 0.14],
              [0.31, 0.21],
              [0.35, 0.2],
              [0.33, 0.12],
            ],
            32,
          ),
          '#eef2f7',
          0,
          0,
          1,
          'metal',
        )
        .add(
          lathe(
            [
              [0.33, -0.12],
              [0.35, -0.2],
              [0.31, -0.21],
              [0.29, -0.14],
            ],
            32,
          ),
          '#eef2f7',
          0,
          0,
          1,
          'metal',
        )
        .mesh(),
      up = new THREE.CircleGeometry(0.3, 36).rotateX(-Math.PI / 2).translate(0, 0.172, 0),
      dn = new THREE.CircleGeometry(0.3, 36).rotateX(Math.PI / 2).translate(0, -0.172, 0);
    P.hubMats.forEach((m) => {
      const g = h.clone();
      g.add(new THREE.Mesh(up, m), new THREE.Mesh(dn, m));
      rs.push(g);
    });
  }
  for (const [x, z, f] of [
    [1, 2.12, 1],
    [-1, 2.12, 1],
    [1, -0.22, 0],
    [-1, -0.22, 0],
    [1, -1.65, 0],
    [-1, -1.65, 0],
  ]) {
    const st = new THREE.Group(),
      sp = new THREE.Group(),
      m = wm.clone();
    m.rotation.z = Math.PI / 2;
    sp.add(m);
    const q = rs.map((o, i) => {
      const c = o.clone();
      c.visible = !i;
      m.add(c);
      return c;
    });
    P.rims.push(q);
    st.add(sp);
    st.position.set(x * 0.98, 0.5, z);
    T.add(st);
    P.wheels.push({ st, sp, front: f });
  }
  // --- loader arm (plane XY, base rotates about Y) ---
  addArm(T, P, body);
  const arm = P.arm;
  // --- sliding hatch over the hopper, opened from the dashboard button ---
  P.hatch = [1, -1].map((q) => {
    const m = new Build().add(box(0.6, 0.045, 1.16, 0.018), LG2, [0, 0, 0]);
    for (const x of [-0.17, 0.02, 0.2]) m.add(box(0.05, 0.03, 0.98, 0.012), LG, [q * x, 0.03, 0]);
    m.add(box(0.035, 0.05, 1.1, 0.01), '#ffc21f', [-q * 0.285, 0.012, 0], 0, 1, 'matte').add(
      tube(
        [
          [-q * 0.2, 0.03, -0.14],
          [-q * 0.2, 0.09, -0.1],
          [-q * 0.2, 0.09, 0.1],
          [-q * 0.2, 0.03, 0.14],
        ],
        0.012,
        6,
        10,
      ),
      '#e4e8ee',
      0,
      0,
      1,
      'metal',
    );
    const o = m.mesh(true, { paint: bodyMat });
    o.position.set(-q * 0.3, 0, 0);
    const h = new THREE.Group();
    h.position.set(q * 0.602, 2.905, 0.14);
    h.add(o);
    body.add(h);
    return h;
  });
  P.setHatch = (k) =>
    P.hatch.forEach((o, i) => {
      o.rotation.z = (i ? 1 : -1) * 2.7 * k;
    });
  // --- upgrades that can be seen on the truck ---
  P.up = { engine: [], roof: [] };
  {
    const add = (l, b, x = 0, y = 0, z = 0, m) => {
      const o = b.mesh(true, m || {});
      o.position.set(x, y, z);
      o.visible = false;
      body.add(o);
      l.push(o);
      return o;
    };
    const pipe = new Build();
    for (const x of [1, -1])
      pipe
        .add(
          lathe(
            [
              [0, 0],
              [0.06, 0],
              [0.06, 0.2],
              [0.085, 0.25],
              [0.085, 0.85],
              [0.06, 0.9],
              [0.06, 1.25],
              [0.075, 1.27],
              [0.075, 1.33],
              [0.05, 1.33],
              [0.05, 1.1],
              [0, 1.1],
            ],
            18,
          ),
          '#eef2f7',
          [x * 0.92, 1.75, 1.6],
          0,
          1,
          'metal',
        )
        .add(torus(0.087, 0.012), '#ff5a36', [x * 0.92, 2.1, 1.6], [1.57, 0, 0]);
    add(P.up.engine, pipe);
    add(
      P.up.engine,
      new Build()
        .add(
          ext(
            poly(
              [
                [-0.5, 0],
                [0.5, 0],
                [0.36, 0.2, 0.08],
                [-0.36, 0.2, 0.08],
              ],
              0.03,
            ),
            0.5,
            0.05,
            3,
          ),
          '#e5342b',
          mtx([0, 2.86, 2.62], [0.04, 0, 0], [0.72, 0.9, 0.9]),
        )
        .add(box(0.44, 0.09, 0.05, 0.025), BK, [0, 2.95, 2.85])
        .add(box(0.44, 0.02, 0.06, 0.008), '#c3c9d2', [0, 2.95, 2.86]),
    );
    add(
      P.up.engine,
      new Build()
        .add(
          ext(
            poly(
              [
                [-0.22, 0],
                [0.22, 0],
                [0.16, 0.06],
                [-0.16, 0.06],
              ],
              0.01,
            ),
            2.3,
            0.02,
            2,
          ).rotateY(Math.PI / 2),
          '#e5342b',
          [0, 2.98, -2.35],
        )
        .both(box(0.05, 0.34, 0.3, 0.02), '#ffffff', [0.9, 2.8, -2.35]),
    );
    const flag = new Build()
      .add(cyl(0.02, 0.015, 1.1, 8), '#f0f3f7', [0, 0.55, 0], 0, 1, 'metal')
      .add(ball(0.04, 2), '#ffc21f', [0, 1.12, 0]);
    const o1 = add(P.up.roof, flag, -0.95, 2.88, 1.95);
    const fg = new THREE.PlaneGeometry(0.62, 0.38, 12, 4).translate(0.31, 0, 0);
    {
      const c = [],
        q = fg.attributes.position,
        k = new THREE.Color();
      for (let i = 0; i < q.count; i++) {
        k.set(q.getY(i) > 0.06 ? '#ff5f9e' : q.getY(i) > -0.07 ? '#ffffff' : '#37a7f0');
        c.push(k.r, k.g, k.b);
      }
      fg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    }
    const fm = new THREE.Mesh(fg, MAT.leaf);
    fm.position.y = 0.9;
    o1.add(fm);
    P.flag = (t) => {
      const q = fg.attributes.position;
      for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getX(i) * 9 - t * 9) * 0.07 * q.getX(i) * 1.8);
      q.needsUpdate = true;
    };
    add(
      P.up.roof,
      new Build()
        .add(
          loft(
            [
              [0, 0.0, -0.3, 0.03, 0.03],
              [0, 0.1, -0.24, 0.1, 0.06],
              [0, 0.12, -0.08, 0.19, 0.13],
              [0, 0.11, 0.1, 0.18, 0.13],
              [0, 0.14, 0.22, 0.09, 0.09],
              [0, 0.15, 0.26, 0.02, 0.02],
            ],
            18,
          ),
          '#ffd21f',
        )
        .add(ball(0.135, 3), '#ffd21f', [0, 0.34, 0.14])
        .add(
          loft(
            [
              [0, 0.33, 0.24, 0.05, 0.02],
              [0, 0.325, 0.31, 0.055, 0.018],
              [0, 0.32, 0.36, 0.03, 0.01],
            ],
            10,
          ),
          '#ff8a1f',
        )
        .both(ball(0.022, 2), '#22252c', [0.06, 0.38, 0.255])
        .both(
          loft(
            [
              [0.17, 0.15, 0.08, 0.02, 0.05],
              [0.215, 0.17, -0.04, 0.025, 0.07],
              [0.19, 0.2, -0.17, 0.01, 0.02],
            ],
            9,
          ),
          '#f7c20e',
        ),
      0,
      2.9,
      2.35,
    );
    const cr = new Build().add(
      lathe(
        [
          [0.24, 0],
          [0.27, 0],
          [0.3, 0.16],
          [0.27, 0.16],
          [0.24, 0],
        ],
        28,
      ),
      '#ffc21f',
      0,
      0,
      1,
      'metal',
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283;
      cr.add(
        new THREE.ConeGeometry(0.055, 0.17, 18),
        '#ffc21f',
        [Math.sin(a) * 0.285, 0.22, Math.cos(a) * 0.285],
        0,
        1,
        'metal',
      ).add(ball(0.035, 2), i % 2 ? '#ff4d6d' : '#37a7f0', [Math.sin(a) * 0.295, 0.32, Math.cos(a) * 0.295]);
    }
    add(P.up.roof, cr, 0, 2.88, 2.35);
  }
  // cabs: the same driver's seat, very different faces
  {
    const put = (b, x) => {
        const o = b.mesh(true, { paint: cabMat, glow: P.head });
        if (x) o.add(x.mesh());
        o.visible = false;
        body.add(o);
        return o;
      },
      eyes = (b, x, y, z, r) =>
        b
          .both(ball(r, 3), '#ffffff', [x, y, z])
          .both(ball(r * 0.52, 3), '#22252c', [x * 0.94, y + r * 0.06, z + r * 0.6], 0, [1, 1, 0.7])
          .both(ball(r * 0.17, 2), '#ffffff', [x * 0.94 + 0.03, y + r * 0.3, z + r * 0.92]);
    const r = new Build(),
      r2 = new Build();
    {
      // one piece: long bonnet that grows out of the cab, wings that wrap the wheels
      r.add(
        loft(
          [
            [0, 1.38, 2.9, 0.98, 0.46],
            [0, 1.38, 3.1, 0.92, 0.46],
            [0, 1.34, 3.42, 0.74, 0.43],
            [0, 1.28, 3.72, 0.6, 0.38],
            [0, 1.22, 3.9, 0.46, 0.3],
            [0, 1.2, 3.96, 0.3, 0.2],
          ],
          36,
          6,
        ),
        white,
      ).add(
        loft(
          [
            [0, 1.78, 3.05, 0.05, 0.03],
            [0, 1.77, 3.3, 0.07, 0.05],
            [0, 1.66, 3.62, 0.06, 0.05],
            [0, 1.55, 3.8, 0.03, 0.03],
          ],
          14,
          5,
        ),
        white,
      );
      r.both(
        loft(
          [
            [0.99, 0.46, 1.4, 0.24, 0.05],
            [0.99, 0.8, 1.46, 0.29, 0.07],
            [0.99, 1.12, 1.74, 0.31, 0.085],
            [0.99, 1.23, 2.12, 0.32, 0.095],
            [0.99, 1.14, 2.5, 0.33, 0.1],
            [0.98, 0.92, 2.8, 0.33, 0.09],
            [0.97, 0.66, 2.98, 0.31, 0.075],
            [0.96, 0.48, 3.04, 0.24, 0.05],
          ],
          24,
          6,
        ),
        white,
      );
      r.add(
        side(
          poly(
            [
              [2.72, 0.6],
              [3.62, 0.6],
              [3.84, 0.92, 0.2],
              [3.72, 1.3],
              [2.72, 1.3],
            ],
            0.1,
          ),
          1.4,
          0.16,
          5,
          10,
        ),
        white,
      );
      r2.both(
        lathe(
          [
            [0, 0],
            [0.09, 0.02],
            [0.18, 0.16],
            [0.205, 0.32],
            [0.19, 0.35],
            [0, 0.35],
          ],
          28,
        ),
        '#eef2f7',
        [0.8, 1.26, 3.12],
        [Math.PI / 2, 0, 0],
        1,
        'metal',
      );
      r.both(ball(0.165, 3), '#fff6d8', [0.8, 1.26, 3.46], 0, [1, 1, 0.32], 'glow');
      const gr = poly(
        [
          [-0.34, -0.3, 0.16],
          [0.34, -0.3, 0.16],
          [0.38, 0.16, 0.2],
          [0, 0.36, 0.34],
          [-0.38, 0.16, 0.2],
        ],
        0.1,
      );
      r2.add(ext(gr, 0.16, 0.05, 4, 10), '#eef2f7', [0, 1.2, 3.92], [-0.1, 0, 0], 1, 'metal');
      for (let i = 0; i < 7; i++)
        r2.add(box(0.032, 0.44 - Math.abs(i - 3) * 0.035, 0.05, 0.014), BK, [-0.24 + i * 0.08, 1.18, 4.0], [-0.1, 0, 0]);
      r2.add(
        tube(
          [
            [-1.16, 0.66, 3.42],
            [-1.06, 0.65, 3.72],
            [-0.6, 0.64, 4.0],
            [0, 0.63, 4.08],
            [0.6, 0.64, 4.0],
            [1.06, 0.65, 3.72],
            [1.16, 0.66, 3.42],
          ],
          0.085,
          14,
          34,
        ),
        '#eef2f7',
        0,
        0,
        1,
        'metal',
      )
        .both(ball(0.1, 2), '#eef2f7', [0.42, 0.66, 4.06], 0, [0.8, 1.5, 0.8], 'metal')
        .both(box(0.1, 0.1, 0.5, 0.03), '#8a9298', [0.45, 0.66, 3.78])
        .add(
          loft(
            [
              [0, 1.62, 3.72, 0.02, 0.02],
              [0, 1.68, 3.8, 0.05, 0.045],
              [0, 1.68, 3.93, 0.03, 0.03],
              [0, 1.67, 4.02, 0.01, 0.01],
            ],
            12,
          ),
          '#ffc21f',
          0,
          0,
          1,
          'metal',
        )
        .both(box(0.42, 0.07, 0.95, 0.03), BK, [1.0, 0.46, 0.98]);
    }
    const c = new Build(),
      c3 = new Build();
    for (const q of [1, -1]) {
      c.add(
        loft(
          [
            [q * 0.8, 2.78, 2.55, 0.3, 0.16],
            [q * 0.85, 3.06, 2.55, 0.23, 0.13],
            [q * 0.9, 3.32, 2.55, 0.11, 0.07],
            [q * 0.915, 3.44, 2.55, 0.02, 0.02],
          ],
          18,
        ),
        white,
      );
      c3.add(
        loft(
          [
            [q * 0.8, 2.9, 2.66, 0.17, 0.05],
            [q * 0.85, 3.08, 2.66, 0.13, 0.05],
            [q * 0.89, 3.26, 2.625, 0.04, 0.03],
          ],
          14,
        ),
        '#ff9dbb',
      );
      for (let i = 0; i < 3; i++)
        c3.add(
          tube(
            [
              [q * 0.3, 1.36 - i * 0.06, 3.36],
              [q * 0.75, 1.42 - i * 0.1, 3.4],
              [q * 1.12, 1.45 - i * 0.15, 3.34],
            ],
            0.014,
            6,
            10,
          ),
          '#2b2a33',
        );
      c3.add(ball(0.21, 3), '#fffaf0', [q * 0.16, 1.3, 3.3], 0, [1, 0.75, 0.55]);
    }
    c3.add(ball(0.1, 2), '#ff7da6', [0, 1.45, 3.42], 0, [1.25, 0.8, 0.7]);
    for (const z of [2.05, 2.35, 2.65]) c3.add(box(0.7 - Math.abs(z - 2.35) * 0.5, 0.035, 0.12, 0.017), '#2b2a33', [0, 2.93, z]);
    const tailS = [];
    {
      let par = (P.tailRoot = new THREE.Group());
      for (let i = 0; i < 9; i++) {
        const g = new THREE.Group(),
          r0 = 0.1 - i * 0.004,
          tip = i > 6;
        if (i) g.position.z = -0.21;
        g.add(
          new Build()
            .add(
              loft(
                [
                  [0, 0, 0.05, r0 * 0.8, r0 * 0.8],
                  [0, 0, 0, r0, r0],
                  [0, 0, -0.21, r0 * 0.97, r0 * 0.97],
                  [0, 0, -0.26, r0 * 0.7, r0 * 0.7],
                ],
                14,
                4,
              ),
              tip ? '#2b2a33' : white,
              0,
              0,
              1,
              tip ? 'matte' : 'paint',
            )
            .mesh(true, { paint: cabMat }),
        );
        par.add(g);
        par = g;
        tailS.push({ g, a: 0, v: 0, x: [0.5, 0.36, 0.22, 0.04, -0.12, -0.24, -0.32, -0.34, -0.3][i] });
      }
    }
    const d = new Build(),
      d3 = new Build();
    const sp = (z, y, h) =>
      d.add(
        loft(
          [
            [0, y - 0.06, z, 0.1, 0.24],
            [0, y + h * 0.5, z - 0.05, 0.07, 0.16],
            [0, y + h, z - 0.14, 0.015, 0.02],
          ],
          12,
        ),
        white,
      );
    [
      [2.72, 2.9, 0.3],
      [2.3, 2.92, 0.4],
      [1.9, 2.92, 0.36],
      [-0.75, 2.62, 0.44],
      [-1.2, 2.62, 0.46],
      [-1.65, 2.61, 0.4],
      [-2.08, 2.6, 0.3],
    ].forEach((q) => sp(...q));
    eyes(d3, 0.62, 2.98, 2.86, 0.25);
    d.both(ball(0.275, 3), white, [0.62, 3.02, 2.8], [-0.5, 0, 0], [1.03, 0.8, 1]);
    d3.both(ball(0.05, 2), '#22252c', [0.2, 1.72, 3.24], 0, [1, 0.8, 0.5]);
    for (let i = 0; i < 9; i++)
      d3.add(new THREE.ConeGeometry(0.085, 0.2, 20).rotateX(Math.PI), '#ffffff', [-0.8 + i * 0.2, 1.25, 3.33]);
    d3.add(box(1.9, 0.08, 0.08, 0.03), '#b5303a', [0, 1.36, 3.3]);
    const k = new Build(),
      k3 = new Build();
    k.add(
      side(
        poly(
          [
            [1.75, 2.85],
            [2.75, 2.85],
            [2.35, 3.15, 0.3],
            [1.8, 3.72, 0.1],
            [1.92, 3.2, 0.3],
          ],
          0.03,
        ),
        0.16,
        0.06,
        4,
        10,
      ),
      white,
    ).both(
      loft(
        [
          [1.1, 1.5, 2.3, 0.03, 0.3],
          [1.36, 1.36, 2.18, 0.05, 0.22],
          [1.62, 1.18, 2.0, 0.02, 0.05],
        ],
        14,
      ),
      white,
    );
    eyes(k3, 0.84, 1.62, 3.1, 0.14);
    k3.add(
      ext(
        poly(
          [
            [-0.8, 0.12],
            [0.8, 0.12],
            [0.66, -0.16],
            [-0.66, -0.16],
          ],
          0.09,
        ),
        0.06,
        0.02,
      ),
      '#7d1f2d',
      [0, 1.3, 3.3],
    );
    for (let i = 0; i < 10; i++)
      k3.add(new THREE.ConeGeometry(0.07, 0.14, 4).rotateX(Math.PI), '#ffffff', [-0.66 + i * 0.147, 1.36, 3.35]);
    for (let i = 0; i < 9; i++) k3.add(new THREE.ConeGeometry(0.06, 0.12, 4), '#ffffff', [-0.58 + i * 0.145, 1.2, 3.35]);
    for (let i = 0; i < 3; i++) k3.both(box(0.03, 0.34, 0.05, 0.012), '#2b3040', [1.19, 1.46, 2.0 - i * 0.11], [0.2, 0, 0]);
    P.cabs = [new THREE.Group(), put(r, r2), put(c, c3), put(d, d3), put(k, k3)];
    P.tailRoot.position.set(0, 2.42, -2.62);
    P.cabs[2].add(P.tailRoot);
    P.tail = tailS;
  }
  // front tools
  {
    const a = new Build()
        .both(box(0.12, 0.14, 0.9, 0.04), OR, [0.72, 0.62, 3.72])
        .add(box(2.5, 0.16, 0.16, 0.05), OR, [0, 0.62, 4.12])
        .both(box(0.1, 0.42, 0.44, 0.04), OR, [1.25, 0.52, 4.22]),
      fr = a.mesh(),
      q = new Build();
    q.add(cyl(0.09, 0.09, 2.36, 12), '#fff1d6', 0, [0, 0, Math.PI / 2]);
    for (let r = 0; r < 24; r++)
      for (let k = 0; k < 13; k++) {
        const t = (k / 13) * 6.2832 + r * 0.3;
        q.blade(
          [-1.15 + r * 0.1, Math.cos(t) * 0.08, Math.sin(t) * 0.08],
          [0, Math.cos(t), Math.sin(t)],
          0.3,
          0.055,
          ['#ffc21f', '#ff6fae', '#37a7f0'][Math.floor(r / 4) % 3],
        );
      }
    const br = (P.sweeper = q.mesh());
    br.position.set(0, 0.4, 4.32);
    fr.add(br);
    const pl = new Build().both(box(0.12, 0.14, 0.9, 0.04), DK, [0.72, 0.55, 3.7]),
      sh = new THREE.Shape();
    sh.moveTo(0.26, 0);
    sh.quadraticCurveTo(-0.1, 0.42, 0.3, 0.92);
    sh.lineTo(0.22, 0.94);
    sh.quadraticCurveTo(-0.2, 0.42, 0.18, -0.02);
    sh.closePath();
    pl.add(side(sh, 2.9, 0.02, 2, 12), '#ffc21f', [0, 0.08, 4.06]);
    for (let i = 0; i < 9; i++) pl.add(box(0.16, 0.5, 0.02, 0.008, 1), '#2b3040', [-1.2 + i * 0.3, 0.52, 4.085], [0, 0, -0.5]);
    P.fronts = [new THREE.Group(), fr, pl.mesh()];
    P.fronts.forEach((o, i) => {
      o.visible = !i;
      body.add(o);
    });
  }
  // fish for the aquarium
  P.fish = ['#ff8a1f', '#ffd21f', '#ff6fae', '#8a5cf0', '#ff5a4d'].map((c, i) => {
    const f = new Build()
      .add(
        loft(
          [
            [0, 0, 0.2, 0.015, 0.02],
            [0, 0, 0.12, 0.05, 0.09],
            [0, 0, 0, 0.065, 0.125],
            [0, 0, -0.12, 0.035, 0.06],
            [0, 0, -0.17, 0.015, 0.03],
            [0, 0, -0.27, 0.012, 0.12],
          ],
          14,
          5,
        ),
        c,
      )
      .add(
        ext(
          poly(
            [
              [-0.09, 0],
              [0.05, 0],
              [-0.05, 0.1],
            ],
            0.02,
          ),
          0.02,
          0.006,
          1,
        ).rotateY(-Math.PI / 2),
        '#ffffff',
        [0, 0.1, 0],
      )
      .both(ball(0.022, 1), '#22252c', [0.047, 0.025, 0.12])
      .mesh();
    f.userData = { s: i * 1.7, y: 1.75 + (i % 3) * 0.2, r: 0.45 + (i % 2) * 0.22 };
    f.visible = false;
    body.add(f);
    return f;
  });
  // faces of the three other trucks
  {
    const gl = { paint: cabMat, glow: P.head },
      m = new Build(),
      r = new Build(),
      f = new Build();
    m.add(
      side(
        poly(
          [
            [2.62, 0.5],
            [3.24, 0.5],
            [3.38, 0.78, 0.2],
            [3.22, 1.12],
            [2.62, 1.12],
          ],
          0.1,
        ),
        2.34,
        0.16,
        6,
      ),
      white,
    )
      .both(
        lathe(
          [
            [0, 0],
            [0.23, 0],
            [0.25, 0.05],
            [0.23, 0.12],
            [0.19, 0.13],
            [0, 0.13],
          ],
          30,
        ),
        '#eef2f7',
        [0.76, 1.42, 3.16],
        [Math.PI / 2, 0, 0],
        1,
        'metal',
      )
      .both(ball(0.185, 3), '#fff6d8', [0.76, 1.42, 3.27], 0, [1, 1, 0.35], 'glow')
      .add(
        tube(
          [
            [-0.42, 1.4, 3.24],
            [-0.2, 1.3, 3.255],
            [0, 1.27, 3.26],
            [0.2, 1.3, 3.255],
            [0.42, 1.4, 3.24],
          ],
          0.035,
          10,
          22,
        ),
        BK,
      )
      .add(box(0.9, 0.12, 0.06, 0.03), BK, [0, 0.72, 3.34])
      .both(ball(0.06, 2), '#ff8a1f', [0.95, 0.8, 3.27]);
    r.add(
      ext(
        poly(
          [
            [-1.22, 2.62],
            [1.22, 2.62],
            [1.22, 3.2, 0.2],
            [0.7, 3.36, 0.5],
            [-0.7, 3.36, 0.5],
            [-1.22, 3.2, 0.2],
          ],
          0.06,
        ),
        0.62,
        0.09,
        4,
      ).rotateX(Math.PI / 2),
      '#e9edf2',
      [0, 0.78, 0],
    ).add(
      ext(
        poly(
          [
            [-0.92, -0.2],
            [0.92, -0.2],
            [0.86, 0.2],
            [-0.86, 0.2],
          ],
          0.08,
        ),
        0.07,
        0.025,
        3,
      ),
      BK,
      [0, 1.46, 3.235],
      [0.07, 0, 0],
    );
    for (let i = 0; i < 3; i++)
      r.add(box(1.6 - i * 0.03, 0.04, 0.04, 0.014), '#dfe5ec', [0, 1.36 + i * 0.1, 3.285 - i * 0.006], 0, 1, 'metal');
    r.both(box(0.46, 0.12, 0.1, 0.05, 3), BK, [0.8, 0.96, 3.29], [0, 0.24, 0])
      .both(box(0.36, 0.055, 0.1, 0.024, 3), '#fff6d8', [0.8, 0.96, 3.31], [0, 0.24, 0], 1, 'glow')
      .add(box(1.1, 0.16, 0.05, 0.02), '#37a7f0', [0, 0.7, 3.36], 0, 1, 'matte');
    f.add(
      ext(
        poly(
          [
            [-1.24, 2.62],
            [1.24, 2.62],
            [1.24, 3.24, 0.12],
            [0.9, 3.4, 0.2],
            [-0.9, 3.4, 0.2],
            [-1.24, 3.24, 0.12],
          ],
          0.06,
        ),
        0.7,
        0.09,
        4,
      ).rotateX(Math.PI / 2),
      DK,
      [0, 0.8, 0],
    ).add(
      ext(
        poly(
          [
            [-0.7, -0.26],
            [0.7, -0.26],
            [0.7, 0.26],
            [-0.7, 0.26],
          ],
          0.1,
        ),
        0.1,
        0.03,
        3,
      ),
      '#ffc21f',
      [0, 1.44, 3.24],
      [0.05, 0, 0],
      1,
      'matte',
    );
    for (let i = 0; i < 5; i++) f.add(box(0.1, 0.38, 0.05, 0.02), BK, [-0.44 + i * 0.22, 1.44, 3.3], [0.05, 0, 0]);
    f.both(box(0.26, 0.26, 0.1, 0.05, 3), BK, [0.92, 1.42, 3.2], [0, 0.16, 0])
      .both(box(0.19, 0.19, 0.08, 0.04, 3), '#fff6d8', [0.92, 1.42, 3.235], [0, 0.16, 0], 1, 'glow')
      .both(box(0.12, 0.5, 0.16, 0.04), '#ffc21f', [0.5, 0.8, 3.42], 0, 1, 'matte');
    P.faceO = [face, m, r, f].map((q, i) => {
      const o = q.mesh(true, i % 3 ? gl : { glow: P.head });
      o.visible = !i;
      body.add(o);
      return o;
    });
    P.faceO[0].add(P.headO);
  }
  // lifters of the rear and front loaders: one hinge each, the bin rides on it
  {
    const YL = '#ffc21f',
      q = new Build()
        .both(box(0.09, 0.16, 0.9, 0.035), OR, [0.36, -0.62, -0.28])
        .both(box(0.1, 0.95, 0.12, 0.035), OR, [0.36, -0.25, 0.02])
        .add(cyl(0.07, 0.07, 1.5, 16, 0.01), '#c3c9d2', [0, 0, 0.02], [0, 0, Math.PI / 2], 1, 'metal')
        .add(box(0.9, 0.12, 0.1, 0.03), OR, [0, 0.12, 0.02]);
    const g = new THREE.Group();
    g.position.set(0, 1.4, -3.66);
    g.add(q.mesh());
    const w = new Build();
    for (const x of [1, -1])
      w.add(
        tube(
          [
            [x * 1.4, 0, 0],
            [x * 1.42, -0.02, 1.1],
            [x * 1.42, -0.16, 2.2],
            [x * 1.38, -0.5, 2.86],
            [x * 1.3, -0.66, 3.02],
          ],
          0.095,
          14,
          30,
        ),
        YL,
      )
        .add(cyl(0.17, 0.17, 0.16, 22, 0.03), DK, [x * 1.38, 0, 0], [0, 0, Math.PI / 2])
        .add(box(0.1, 0.13, 1.0, 0.03), OR, [x * 0.42, -0.72, 3.42]);
    w.add(cyl(0.09, 0.09, 2.7, 16, 0.02), YL, [0, -0.68, 3.0], [0, 0, Math.PI / 2]);
    const f = new THREE.Group();
    f.position.set(0, 1.5, 0.92);
    f.add(w.mesh());
    const st = new Build().both(box(0.3, 0.34, 0.42, 0.06), DK, [1.18, 1.44, 0.92]).mesh();
    body.add(g, f, st);
    P.lifts = [
      null,
      null,
      { g, ax: 1, bin: [0, 0, -4.3], up: 2.35, rest: 1.2, face: Math.PI / 2 },
      { g: f, ax: -1, bin: [0, 0, 4.34], up: -1.98, rest: -0.1, face: -Math.PI / 2, st },
    ];
  }
  // the magnet upgrade is a real magnet on the roof
  P.mag = [0.62, 0.95].map((k) => {
    const o = new Build()
      .add(torus(0.24, 0.085, Math.PI, 26, 12), '#e5342b', [0, 0.24, 0], [0, 0, Math.PI])
      .both(cyl(0.085, 0.085, 0.18, 16), '#e5342b', [0.24, 0.33, 0])
      .both(cyl(0.087, 0.087, 0.12, 16), '#eef2f7', [0.24, 0.47, 0], 0, 1, 'metal')
      .add(box(0.2, 0.1, 0.2, 0.03), DK, [0, -0.06, 0])
      .mesh();
    o.scale.setScalar(k);
    o.position.set(0, 2.98, 1.92);
    o.visible = false;
    body.add(o);
    return o;
  });
  P.type = 0;
  P.cur = { cab: 0, body: 0, front: 0 };
  P.refresh = () => {
    const t = P.type,
      c = P.cur;
    P.cabs.forEach((o, i) => (o.visible = i === c.cab));
    P.faceO.forEach((o, i) => (o.visible = c.cab !== 1 && i === t));
    P.bodies.forEach((o, i) => (o.visible = i === (c.body || (t ? 6 + t : 0))));
    P.inside.visible = c.body === 2;
    P.fish.forEach((f) => (f.visible = c.body === 3));
    P.gates[0].visible = t !== 2;
    P.gates[1].visible = t === 2;
    const side1 = t < 2;
    P.arm.slew.visible = P.armB.visible = side1;
    P.hydO.forEach((o) => (o.visible = side1));
    P.lifts.forEach((l, i) => {
      if (l) {
        l.g.visible = i === t;
        if (l.st) l.st.visible = i === t;
        if (i === t) l.g.rotation.x = l.rest;
      }
    });
    P.mirr.visible = t !== 3;
    P.midF.visible = t !== 1;
    P.wheels.forEach((w, i) => (w.st.visible = t !== 1 || (i !== 2 && i !== 3)));
    P.fronts.forEach((o, i) => (o.visible = t !== 3 && i === c.front));
    P.k = 0.82;
    T.scale.setScalar(P.k);
    P.tailRoot.position.z = t === 2 ? -3.42 : -2.62;
    P.tailRoot.position.y = t === 2 ? 1.95 : 2.42;
  };
  const AC = ['#ff6b1a', '#37a7f0', '#8a5cf0', '#39435c', '#e0559a', '#dfe5ec'];
  P.wr = 0.505;
  P.setUp = (k, l) => {
    if (k === 'truck') {
      P.type = l;
      P.refresh();
      return;
    }
    if (k === 'cab' || k === 'body' || k === 'front') {
      P.cur[k] = l;
      P.refresh();
      return;
    }
    if (k === 'magnet') P.mag.forEach((o, i) => (o.visible = i === l - 1));
    if (k === 'arm') {
      P.armMat.color.set(AC[l]);
      P.armS = l;
      P.laser.visible = l === 3;
      P.arm.claws.forEach((c) => {
        c.visible = l !== 3;
        c.children.forEach((o, i) => (o.visible = i === (l === 4 ? 1 : l === 5 ? 2 : 0)));
      });
    }
    if (k === 'wheels') {
      const q = l === 4 ? 1.24 : 1;
      P.wr = 0.505 * q;
      P.lift = l === 4 ? 0.15 : 0;
      P.wheels.forEach((w) => w.st.scale.setScalar(q));
    }
    if (k === 'engine') P.up.engine.forEach((o, i) => (o.visible = i < l));
    if (k === 'roof') P.up.roof.forEach((o, i) => (o.visible = i === l - 1));
    if (k === 'wheels') P.rims.forEach((q) => q.forEach((o, i) => (o.visible = i === (l === 4 ? 2 : l > 4 ? l - 1 : l))));
    if (k === 'beacon') P.bCol = l;
  };
  P.setUp('arm', 0);
  // --- garbage visible in the hopper ---
  const heap = (P.heap = new THREE.Group());
  {
    const h = new Build(),
      C = ['#4aa8e0', '#ffcf3f', '#ef5b4c', '#5cc36a', '#c79a63', '#f4ead5', '#a77be0', '#ff8fb0'];
    for (let i = 0; i < 46; i++) {
      const a = rnd() * 6.28,
        r = Math.sqrt(rnd()) * 0.46;
      h.add(
        rnd() < 0.5 ? box(rr(0.12, 0.22), rr(0.1, 0.2), rr(0.12, 0.2), 0.03) : ball(rr(0.07, 0.12), 1),
        C[i % 8],
        [Math.cos(a) * r, 0.16 * (1 - r / 0.5) + rr(-0.05, 0.03), Math.sin(a) * r],
        [rnd() * 6, rnd() * 6, rnd() * 6],
      );
    }
    h.add(ball(0.5, 2), '#8a7a63', [0, -0.12, 0], 0, [1.05, 0.45, 1.0]);
    heap.add(h.mesh());
  }
  heap.position.set(0, 2.4, 0.14);
  heap.scale.setScalar(0.001);
  body.add(heap);
  // --- dirt ---
  const spots = [],
    N = 44,
    put = (p, n, s) =>
      spots.push({ p: new THREE.Vector3(...p), n: new THREE.Vector3(...n).normalize(), s, a: rnd() * 6.28, k: 0, t: 0 });
  for (let i = 0; i < 26; i++) {
    const s = i % 2 ? 1 : -1,
      fc = i % 13 < 4;
    fc
      ? put([s * 1.19, rr(1.2, 1.7), rr(1.85, 3.0)], [s, 0, 0], rr(0.1, 0.17))
      : put([s * 1.165, rr(1.25, 2.45), rr(-2.45, 0.55)], [s, 0, 0], rr(0.13, 0.25));
  }
  for (let i = 0; i < 7; i++) put([rr(-0.95, 0.95), rr(1.2, 1.36), 3.255], [0, 0.1, 1], rr(0.09, 0.15));
  for (let i = 0; i < 3; i++) put([rr(-1, 1), rr(0.55, 0.85), 3.36], [0, 0, 1], 0.1);
  for (let i = 0; i < 8; i++) {
    const y = rr(-1.3, -0.35),
      z = -0.03 - 0.47 * Math.sin(clamp(-y / 1.5, 0, 1) * 2.0);
    put([rr(-0.9, 0.9), 2.62 + y, -2.46 + z - 0.02], [0, 0.25, -1], rr(0.12, 0.24));
  }
  addDirt(P, body, spots.slice(0, N));
  T.traverse((o) => {
    if (o.isMesh) o.frustumCulled = false;
  });
  return T;
}

// ---- arm kinematics: reach r, height y (truck space), gripper pitch in degrees
const L1 = Math.hypot(0.3, 1.1),
  DL = Math.atan2(0.3, 1.1),
  L2 = 0.8,
  ZA = 1.58;
export function ik(r, y, pitch) {
  y -= ZA;
  const d = Math.hypot(r, y),
    e = clamp(d - 1.78, 0, 0.38),
    l = L2 + e,
    phi = Math.atan2(r, y),
    al = Math.acos(clamp((L1 * L1 + d * d - l * l) / (2 * L1 * d), -1, 1)),
    t1 = phi - al;
  let t2 = Math.atan2(r - L1 * Math.sin(t1), y - L1 * Math.cos(t1));
  if (t2 < -Math.PI / 2) t2 += Math.PI * 2;
  const a = t1 - DL;
  return [a, t2 - a, e, (pitch * Math.PI) / 180 - t2];
}
// pose: [slew°, boom1, boom2, extension, wrist, roll°, claw°]
export const J = (az, j, ro, c) => [(az * Math.PI) / 180, ...j, (ro * Math.PI) / 180, (c * Math.PI) / 180];
const ST = [0, Math.PI, 0, -0.2],
  PK = ik(1.15, 0.62, 90),
  PR = ik(0.72, 1.12, 108),
  UP = ik(0.8, 1.7, 88),
  HI = ik(0.95, 3.42, 86),
  DP = ik(0.91, 3.34, 60);
export const POSE = {
  stow: J(90, ST, 0, -12),
  out: J(0, ST, 0, -12),
  pre: J(0, PR, 0, 37),
  wait: J(0, ik(0.62, 1.5, 90), 0, 37),
  open: J(0, PK, 0, 37),
  hold: J(0, PK, 0, 0),
  lift: J(0, UP, 0, 0),
  high: J(0, HI, 0, 0),
  over: J(129, HI, 0, 0),
  dump: J(129, DP, 180, 0),
};
export function setArm(P, p) {
  const a = P.arm;
  a.slew.rotation.y = p[0];
  a.b1.rotation.z = -p[1];
  a.b2.rotation.z = -p[2];
  a.ex.position.y = p[3];
  a.wr.rotation.z = -p[4];
  a.ro.rotation.y = p[5];
  a.claws[0].rotation.x = p[6];
  a.claws[1].rotation.x = -p[6];
  P.pose = p;
}
export const GRAB = new THREE.Vector3(2.64, 0, 1.36);

// ---- wheelie bin with a face; its front looks towards -X
let BIN_IN, LID_IN;
const BIN_X = {};
// a smooth collar under the lid, a real floor and two brackets that hold the handle
const paler = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color('#fff6dc'), k).getHexString();
// the tub: one smooth skin, round corners, a step at the back where the wheels sit, an inner wall that is seen when the lid is open
function tub() {
  const sm = (a, b, y) => {
      const k = Math.min(1, Math.max(0, (y - a) / (b - a)));
      return k * k * (3 - 2 * k);
    },
    R = [];
  const ring = (y, o = 0) => {
    const u = (y - 0.03) / 0.87,
      w = 0.268 + 0.066 * u - o,
      f = 0.272 + 0.088 * u - o,
      s = -0.195 - 0.02 * u,
      r = -0.3 - 0.085 * u,
      q = s + (r - s) * sm(0.215, 0.33, y) + o;
    return [y, w, q, f, Math.max(0.03, 0.085 - o * 0.6)];
  };
  R.push([0.022, 0.2, -0.13, 0.2, 0.05], [0.022, 0.245, -0.172, 0.248, 0.07], [0.03, 0.262, -0.188, 0.266, 0.08]);
  for (let i = 0; i <= 40; i++) R.push(ring(0.045 + (0.855 * i) / 40));
  R.push(ring(0.905, 0.012), ring(0.905, 0.022), ring(0.895, 0.034));
  for (let i = 0; i < 5; i++) R.push(ring(0.87 - i * 0.05, 0.036));
  const M = 14,
    P = [],
    I = [],
    n = M * 4;
  for (const [y, w, z0, z1, r] of R)
    for (const [cx, cz, a0] of [
      [w - r, z1 - r, 0],
      [-w + r, z1 - r, 1],
      [-w + r, z0 + r, 2],
      [w - r, z0 + r, 3],
    ])
      for (let i = 0; i < M; i++) {
        const a = ((a0 + i / (M - 1)) * Math.PI) / 2;
        P.push(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r);
      }
  for (let j = 0; j < R.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i,
        b = j * n + ((i + 1) % n),
        c = a + n,
        d = b + n;
      I.push(a, c, b, b, c, d);
    }
  for (let i = 1; i < n - 1; i++) I.push(0, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
function binFix(c) {
  const b = new Build();
  b.add(tub(), [c, paler(c, 0.1)], 0, 0, 1, 'gloss');
  const c0 = c;
  c = paler(c, 0.16);
  const rr2 = (w, h, r, P = new THREE.Shape()) => {
    P.moveTo(-w + r, -h);
    P.lineTo(w - r, -h);
    P.absarc(w - r, -h + r, r, -Math.PI / 2, 0);
    P.lineTo(w, h - r);
    P.absarc(w - r, h - r, r, 0, Math.PI / 2);
    P.lineTo(-w + r, h);
    P.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI);
    P.lineTo(-w, -h + r);
    P.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
    return P;
  };
  const s = rr2(0.352, 0.402, 0.07);
  s.holes.push(rr2(0.312, 0.355, 0.05, new THREE.Path()));
  b.add(
    new THREE.ExtrudeGeometry(s, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 5,
      curveSegments: 12,
    }).rotateX(Math.PI / 2),
    c,
    [0, 0.9, -0.018],
  );
  // a smile and two cheeks on the front
  b.add(
    tube(
      [
        [-0.115, 0.555, 0.33],
        [-0.075, 0.505, 0.33],
        [0, 0.48, 0.327],
        [0.075, 0.505, 0.33],
        [0.115, 0.555, 0.33],
      ],
      0.016,
      28,
      14,
    ),
    '#2b2a33',
    0,
    0,
    1,
    'gloss',
  );
  for (const x of [-0.175, 0.175]) b.add(ball(0.04, 4), '#ffc2cc', [x, 0.575, 0.322], 0, [1.15, 0.8, 0.35], 'gloss');
  for (const x of [-0.24, 0.24]) b.add(box(0.055, 0.05, 0.13, 0.022, 4), '#26312d', [x, HANDY, -0.318]);
  for (const x of [-0.15, 0.15]) b.add(box(0.07, 0.1, 0.2, 0.03, 4), '#26312d', [x, AXY, -0.27]);
  const m = b.mesh();
  m.traverse((o) => {
    const q = o.geometry?.attributes.color;
    if (q) {
      for (let i = 0; i < q.array.length; i++) q.array[i] *= 1.3;
    }
  });
  return m;
}
const AXY = 0.11,
  HANDY = 0.695;
export function makeBin(color, dark) {
  // stands with its face to -X, the lid turns on its hinge
  const g = new THREE.Group(),
    K = 1.05,
    body = shape('bin', 'body', color),
    lid = new THREE.Group(),
    l = shape('bin', 'lid', '#fff4dc'),
    H = [0.425 * K, 0.925 * K];
  body.rotation.y = l.rotation.y = -Math.PI / 2;
  for (const m of [...body.children]) {
    const p = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox);
    if (p.max.x > 0.35) body.remove(m);
  }
  body.scale.setScalar(K);
  l.scale.setScalar(K);
  lid.position.set(H[0], H[1], 0);
  l.position.set(-H[0], -H[1], 0);
  lid.add(l);
  body.add((BIN_X[color] ||= binFix(color)).clone());
  body.add(
    (BIN_IN ||= (() => {
      const b = new Build(),
        C = ['#4aa8e0', '#ffcf3f', '#ef5b4c', '#f4ead5', '#a77be0'];
      b.add(box(0.6, 0.05, 0.68, 0.02, 2), '#2b3a33', [0, 0.7, -0.03]);
      for (let i = 0; i < 16; i++) {
        const x = (((i * 5) % 16) / 15 - 0.5) * 0.44,
          z = (((i * 7) % 16) / 15 - 0.5) * 0.5 - 0.03;
        b.add(
          i % 2 ? box(0.13, 0.1, 0.12, 0.02, 1) : ball(0.065, 1),
          C[i % 5],
          [x, 0.745 + (i % 3) * 0.015, z],
          [i, i * 2, i * 3],
        );
      }
      return b.mesh(false);
    })()).clone(),
  );
  l.add((LID_IN ||= new Build().add(box(0.64, 0.05, 0.78, 0.04, 2), '#efe3c8', [0, 0.945, 0]).mesh(false)).clone());
  g.add(body, lid);
  g.userData = { lid };
  return g;
}

// ---- litter
export const LITTER = [
  () => {
    const b = new Build();
    for (let i = 0; i < 4; i++)
      b.add(
        tube(
          [
            [0, 0.3, 0],
            [0.07, 0.2, 0],
            [0.17, 0.05, 0],
            [0.3, 0.03, 0],
            [0.36, 0.07, 0],
          ],
          0.045,
          7,
          12,
        ),
        i % 2 ? '#ffd92e' : '#ffe566',
        [0, 0, 0],
        [0, i * 1.57 + 0.3, 0],
        [1, 1, 0.8],
      );
    return b.add(cyl(0.03, 0.022, 0.09, 8), '#7a5a2c', [0, 0.33, 0]);
  },
  () =>
    new Build()
      .add(
        lathe(
          [
            [0, 0],
            [0.1, 0.01],
            [0.15, 0.07],
            [0.07, 0.15],
            [0.055, 0.22],
            [0.08, 0.3],
            [0.16, 0.37],
            [0.1, 0.43],
            [0, 0.41],
          ],
          18,
        ),
        '#fff3cf',
      )
      .add(
        lathe(
          [
            [0, -0.005],
            [0.11, 0.002],
            [0.16, 0.07],
            [0.1, 0.11],
          ],
          18,
        ),
        '#ef3b3b',
      )
      .add(
        lathe(
          [
            [0.11, 0.33],
            [0.17, 0.37],
            [0.11, 0.44],
            [0, 0.42],
          ],
          18,
        ),
        '#ef3b3b',
      )
      .add(
        tube(
          [
            [0, 0.41, 0],
            [0.02, 0.48, 0],
            [0.05, 0.52, 0],
          ],
          0.014,
          6,
          6,
        ),
        '#6b4426',
      ),
  () =>
    new Build()
      .add(
        lathe(
          [
            [0, 0],
            [0.09, 0],
            [0.115, 0.03],
            [0.105, 0.1],
            [0.115, 0.16],
            [0.105, 0.24],
            [0.115, 0.3],
            [0.05, 0.42],
            [0.042, 0.48],
            [0, 0.48],
          ],
          18,
        ),
        '#48b4ee',
      )
      .add(cyl(0.05, 0.05, 0.06, 14, 0.01), '#1769d2', [0, 0.49, 0])
      .add(cyl(0.117, 0.117, 0.1, 18), '#ffffff', [0, 0.2, 0]),
  () =>
    new Build()
      .add(
        lathe(
          [
            [0, 0],
            [0.09, 0],
            [0.12, 0.03],
            [0.12, 0.3],
            [0.09, 0.34],
            [0, 0.33],
          ],
          18,
        ),
        '#ff6b57',
      )
      .add(cyl(0.088, 0.088, 0.02, 18), '#dfe4ea', [0, 0.335, 0], 0, 1, 'metal')
      .add(torus(0.122, 0.012, 6.3, 18, 6), '#ffffff', [0, 0.18, 0], [1.57, 0, 0]),
  () => {
    const b = new Build()
      .add(box(0.42, 0.3, 0.36, 0.02), ['#b9824a', '#d39c60'], [0, 0.15, 0])
      .add(box(0.36, 0.02, 0.3, 0.005), '#5d3f22', [0, 0.3, 0]);
    b.add(box(0.42, 0.02, 0.17, 0.008), '#dcab72', [0, 0.33, 0.25], [0.5, 0, 0]).add(
      box(0.42, 0.02, 0.17, 0.008),
      '#dcab72',
      [0, 0.33, -0.25],
      [-0.5, 0, 0],
    );
    return b;
  },
  () =>
    new Build()
      .add(box(0.24, 0.3, 0.24, 0.02), '#fff8ea', [0, 0.15, 0])
      .add(box(0.245, 0.12, 0.245, 0.02), '#24a99b', [0, 0.27, 0])
      .add(
        ext(
          poly(
            [
              [-0.12, 0],
              [0.12, 0],
              [0, 0.13],
            ],
            0.01,
          ),
          0.24,
          0.01,
        ),
        '#24a99b',
        [0, 0.32, 0],
      )
      .add(box(0.03, 0.07, 0.24, 0.01), '#fff8ea', [0, 0.46, 0]),
  () => {
    const g = soft(ball(0.19, 4)),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 1 + 0.16 * Math.sin(p.getX(i) * 31 + p.getY(i) * 17) * Math.cos(p.getZ(i) * 27);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return new Build().add(g, ['#cfd8e6', '#ffffff'], [0, 0.18, 0]);
  },
  () => {
    const b = new Build()
      .add(
        ext(
          poly(
            [
              [-0.2, 0.22, 0.04],
              [0.2, 0.22, 0.04],
              [0, -0.26],
            ],
            0.03,
          ),
          0.06,
          0.02,
        ),
        '#ffd25a',
        [0, 0.05, 0],
        [-1.4, 0, 0],
      )
      .add(cap(0.045, 0.34), '#d98a3c', [0, 0.07, -0.21], [0, 0, 1.57]);
    for (const p of [
      [-0.07, -0.1],
      [0.08, -0.09],
      [0, 0.06],
    ])
      b.add(cyl(0.05, 0.05, 0.02, 12), '#e2412f', [p[0], 0.1, p[1]]);
    return b;
  },
  () =>
    new Build()
      .add(
        lathe(
          [
            [0, 0],
            [0.09, 0],
            [0.12, 0.3],
            [0.135, 0.31],
            [0.135, 0.335],
            [0, 0.335],
          ],
          18,
        ),
        '#7b61e8',
      )
      .add(cyl(0.104, 0.112, 0.09, 18), '#fff7e8', [0, 0.16, 0])
      .add(
        tube(
          [
            [0.02, 0.3, 0],
            [0.03, 0.5, 0],
            [0.13, 0.55, 0],
          ],
          0.014,
          6,
          8,
        ),
        '#ff7aa5',
      ),
  () => {
    const g = soft(ball(0.23, 5)),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        a = Math.atan2(p.getZ(i), p.getX(i)),
        k = 1 + 0.06 * Math.sin(a * 9) * Math.max(0, y * 4);
      p.setXYZ(i, p.getX(i) * k, y * (y < 0 ? 0.75 : 0.95), p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return new Build()
      .add(g, ['#3a3fa8', '#5b62dc'], [0, 0.17, 0])
      .add(ball(0.05, 1), '#4a50c4', [0, 0.39, 0])
      .both(ball(0.075, 2), '#5b62dc', [0.09, 0.45, 0], [0, 0, 0.6], [1, 0.5, 0.5]);
  },
].map((f) => {
  let c;
  return () => (c ||= f().mesh()).clone();
});
