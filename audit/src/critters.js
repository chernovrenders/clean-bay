// The driver and the town's animals.
import {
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
  clamp,
  lerp,
  rnd,
  rr,
  pick,
  mergeGeometries,
} from './kit.js';
const G3 = THREE.Group,
  [PM, PB] = await fetch('./people.json')
    .then((r) => r.json())
    .then((q) => {
      const s = atob(q.b),
        a = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
      return [q.m, a.buffer];
    });
// kind: undefined = the driver in a hi-vis vest, 'farmer', 'astro', 'alien'
const LOOK = {
  farmer: { VE: '#3f6db0', VD: '#2f558d', TR: '#3f6db0', TD: '#2f558d', RF: '#3f6db0', GL: '#c98b4e', SH: '#e5493a' },
  astro: {
    VE: '#ffffff',
    VD: '#ff8a2a',
    TR: '#f1f4f8',
    TD: '#ff8a2a',
    RF: '#ff8a2a',
    GL: '#ff8a2a',
    SH: '#f1f4f8',
    BT: '#dfe5ec',
  },
  alien: {
    SK: '#8be35a',
    SK2: '#6fcb45',
    VE: '#ff8f3a',
    VD: '#6a3fd6',
    TR: '#5a35bd',
    TD: '#45289a',
    RF: '#ffd23d',
    GL: '#23d6c0',
    SH: '#ff8f3a',
    BT: '#23d6c0',
  },
};
export function makeDriver(kind, girl) {
  if (kind === 'alien') girl = 0;
  const HC = girl ? '#b4622a' : '#5b3a22',
    HT = girl ? '#8a451c' : '#5b3a22',
    L = {
      ...(LOOK[kind] || {}),
      ...(girl
        ? kind === 'farmer'
          ? { VE: '#c0569a', VD: '#96407a', TR: '#c0569a', TD: '#96407a', RF: '#c0569a', SH: '#fff0c9', BT: '#8a4a2a' }
          : kind
            ? { VD: '#ff5f9e', RF: '#ff5f9e', TD: '#ff5f9e', GL: '#ff5f9e' }
            : { VE: '#ff5f9e', VD: '#d93c80', TR: '#5a78d8', TD: '#4560b8', RF: '#fff6cf', GL: '#ffc21f', BT: '#8a5cf0' }
        : {}),
      ...(girl ? { SK: '#fbcba6', SK2: '#f2b08a' } : {}),
    },
    {
      SK = '#f7bf95',
      SK2 = '#eda679',
      VE = '#ff7417',
      VD = '#e25d08',
      TR = '#33588f',
      TD = '#27457a',
      RF = '#fff6cf',
      GL = '#3f6fd0',
      SH = '#f4f1ea',
      BT = '#7a4a26',
    } = L,
    g = new G3(),
    P = g.userData;
  const part = (par, b, x = 0, y = 0, z = 0) => {
    const q = new G3();
    q.position.set(x, y, z);
    if (b) q.add(b.mesh());
    par.add(q);
    return q;
  };
  // bones: plain groups, the whole person is one soft skin over them (people.bin is made by look/ppl/gen.py)
  const hip = (P.hip = part(g, null, 0, 0.7, 0)),
    tor = (P.torso = part(hip, null)),
    head = (P.head = part(tor, null, 0, 0.5, 0)),
    AA = 0.72;
  const arm = (s) => {
      const u = part(tor, null, s * 0.126, 0.404, -0.004),
        f = part(u, null, 0, -0.205, 0);
      return [u, f, part(f, null, 0, -0.178, 0)];
    },
    leg = (s) => {
      const u = part(hip, null, s * 0.083, -0.045, 0),
        f = part(u, null, 0, -0.3, 0);
      return [u, f, part(f, null, 0, -0.262, 0)];
    };
  [P.armL, P.foreL, P.handL] = arm(1);
  [P.armR, P.foreR, P.handR] = arm(-1);
  [P.legL, P.shinL, P.footL] = leg(1);
  [P.legR, P.shinR, P.footR] = leg(-1);
  const HR = kind === 'alien' ? 'alienH' : girl ? 'girlH' : 'boyH',
    col = {
      SK,
      SK2,
      VE,
      VD,
      TR,
      TD,
      RF,
      GL,
      SH,
      BT,
      SO: '#2c2a33',
      BD: '#fff3d8',
      ZP: kind === 'farmer' ? '#ffd45a' : '#dfe5ec',
      HC,
      HT,
      CP: VE,
      CD: VD,
      RB: '#ffd23d',
      MO: '#8a2436',
      TE: '#ffffff',
      TO: '#ff7f92',
    },
    hat = !kind || kind === 'farmer';
  {
    P.armL.rotation.z = AA;
    P.armR.rotation.z = -AA;
    g.updateMatrixWorld(true);
    const N = [
        'hip',
        'torso',
        'armL',
        'foreL',
        'handL',
        'armR',
        'foreR',
        'handR',
        'legL',
        'shinL',
        'footL',
        'legR',
        'shinR',
        'footR',
        'head',
      ].map((k) => P[k]),
      Ls = [
        ...PM[kind === 'farmer' ? 'farm' : kind ? 'suit' : 'kid'],
        ...PM[HR].filter((q) => kind === 'alien' || ((kind ? !['CP', 'CD'].includes(q[0]) : 1) && !(hat && q[0] === 'HC'))),
        ...(hat ? PM[girl ? 'girlU' : 'boyU'] : []),
      ],
      n = Ls.reduce((a, q) => a + q[1], 0),
      m = Ls.reduce((a, q) => a + q[6], 0),
      p = new Float32Array(n * 3),
      nr = new Float32Array(n * 3),
      cl = new Float32Array(n * 3),
      sk = new Uint8Array(n * 4),
      sw = new Uint8Array(n * 4),
      ix = new Uint32Array(m),
      K = new THREE.Color();
    let o = 0,
      e = 0;
    for (const [k, c, a, b, d, w, z, t] of Ls) {
      const A = new Int16Array(PB, a, c * 3),
        Q = new Int8Array(PB, b, c * 3),
        T = new Uint16Array(PB, t, z);
      K.set(col[k] || '#fff');
      for (let i = 0; i < c * 3; i += 3) {
        for (let j = 0; j < 3; j++) {
          p[o * 3 + i + j] = A[i + j] / 20000;
          nr[o * 3 + i + j] = Q[i + j] / 127;
        }
        cl[o * 3 + i] = K.r;
        cl[o * 3 + i + 1] = K.g;
        cl[o * 3 + i + 2] = K.b;
      }
      sk.set(new Uint8Array(PB, d, c * 4), o * 4);
      sw.set(new Uint8Array(PB, w, c * 4), o * 4);
      for (let i = 0; i < z; i++) ix[e + i] = T[i] + o;
      o += c;
      e += z;
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.BufferAttribute(p, 3));
    q.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
    q.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    q.setAttribute('skinIndex', new THREE.BufferAttribute(sk, 4));
    q.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
    q.setIndex(new THREE.BufferAttribute(ix, 1));
    const s = new THREE.SkinnedMesh(q, MAT.paint);
    s.name = 'paint';
    s.castShadow = s.receiveShadow = true;
    s.frustumCulled = false;
    g.add(s);
    s.userData.head = 1;
    s.bind(
      new THREE.Skeleton(
        N,
        N.map((b) => b.matrixWorld.clone().invert()),
      ),
      new THREE.Matrix4(),
    );
    P.skin = s;
  }
  head.scale.setScalar(kind === 'alien' ? 1.2 : 1.26);
  const h = new Build();
  if (kind === 'farmer') {
    h.add(
      lathe(
        [
          [0, 0.165],
          [0.1, 0.16],
          [0.15, 0.12],
          [0.176, 0.03],
          [0.215, 0.008],
          [0.31, 0.018],
          [0.33, 0.028],
          [0.31, 0.036],
          [0.215, 0.03],
          [0.185, 0.034],
        ].reverse(),
        56,
      ),
      '#f3cd6b',
      [0, 0.258, -0.02],
      [-0.12, 0, 0],
    ).add(torus(0.178, 0.017, 6.284, 44, 10), '#e5493a', [0, 0.294, -0.024], [Math.PI / 2 - 0.12, 0, 0]);
    for (let i = 0; i < 3; i++)
      h.add(
        torus(0.225 + i * 0.034, 0.006, 6.284, 48, 6),
        '#dcae4a',
        [0, 0.283 + i * 0.002, -0.022 - 0.0],
        [Math.PI / 2 - 0.12, 0, 0],
      );
  }
  if (kind === 'astro')
    h.add(cyl(0.128, 0.146, 0.05, 48, 0.02), '#ff8a2a', [0, -0.012, 0.0]).both(
      cyl(0.05, 0.05, 0.05, 28, 0.014),
      '#ff8a2a',
      [0.236, 0.2, 0],
      [0, 0, Math.PI / 2],
    );
  if (girl)
    for (const s of [1, -1])
      for (let i = 0; i < 3; i++)
        h.add(
          tube(
            [
              [s * (0.074 + i * 0.012), 0.247 - i * 0.011, 0.139 - i * 0.009],
              [s * (0.084 + i * 0.016), 0.259 - i * 0.01, 0.148 - i * 0.013],
              [s * (0.094 + i * 0.018), 0.265 - i * 0.009, 0.148 - i * 0.015],
            ],
            0.0034,
            8,
            6,
          ),
          '#3a2418',
        );
  if (kind !== 'alien') h.both(ball(0.03, 3), girl ? '#ff9a94' : '#f59a80', [0.093, 0.142, 0.106], [0, 0.72, 0], [1, 0.66, 0.22]);
  if (Object.keys(h.g).length) head.add(h.mesh());
  if (kind === 'astro') {
    const d = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 44, 30, 0, 6.2832, 0, 2.3),
      new THREE.MeshPhysicalMaterial({
        color: '#dff4ff',
        transparent: true,
        opacity: 0.22,
        roughness: 0.03,
        clearcoat: 1,
        depthWrite: false,
        envMapIntensity: 2,
      }),
    );
    d.position.set(0, 0.19, 0);
    head.add(d);
  }
  if (kind === 'astro' || kind === 'alien')
    tor.add(
      new Build()
        .add(box(0.15, 0.1, 0.035, 0.016, 4), kind === 'alien' ? '#ffd23d' : '#27407c', [0, 0.235, 0.15], [-0.05, 0, 0])
        .add(ball(0.014, 2), '#ff5f5f', [-0.04, 0.245, 0.17])
        .add(ball(0.014, 2), '#5fe07a', [0.0, 0.245, 0.172])
        .add(ball(0.014, 2), kind === 'alien' ? '#58c8ff' : '#ffd23d', [0.04, 0.245, 0.17])
        .mesh(),
    );
  if (kind === 'astro')
    tor.add(
      new Build()
        .add(box(0.28, 0.34, 0.13, 0.055, 5), '#ffffff', [0, 0.26, -0.205])
        .both(cyl(0.045, 0.045, 0.26, 24, 0.018), '#ff8a2a', [0.085, 0.26, -0.275])
        .mesh(),
    );
  P.lids = [];
  for (const s of [1, -1]) {
    const al = kind === 'alien',
      R1 = al ? 0.048 : 0.0385,
      e = part(
        head,
        new Build().add(ball(R1, 4), al ? '#141a2a' : '#ffffff', 0, 0, [1, al ? 1.22 : 1.18, 0.62], al ? 'gloss' : 'paint'),
        s * (al ? 0.074 : 0.0565),
        al ? 0.212 : 0.211,
        al ? 0.119 : 0.1095,
      );
    if (!al)
      e.add(
        new Build()
          .add(ball(0.027, 3), girl ? '#3f9a62' : '#8a5a2e', [0, -0.001, 0.0085], 0, [1, 1.12, 0.62])
          .add(ball(0.018, 3), '#17120e', [0, -0.001, 0.015], 0, [1, 1.12, 0.55])
          .add(ball(0.0082, 2), '#ffffff', [0.0095, 0.014, 0.0215], 0, [1, 1, 0.5])
          .add(ball(0.0042, 1), '#ffffff', [-0.008, -0.012, 0.0228], 0, [1, 1, 0.5])
          .mesh(),
      );
    else
      e.add(
        new Build()
          .add(ball(0.0115, 2), '#ffffff', [0.014, 0.02, 0.0245], 0, [1, 1, 0.5])
          .add(ball(0.005, 1), '#ffffff', [-0.014, -0.018, 0.0265], 0, [1, 1, 0.5])
          .mesh(),
      );
    e.rotation.y = s * (al ? 0.42 : 0.26);
    const l = part(
      e,
      new Build().add(new THREE.SphereGeometry(R1 * 1.07, 28, 14, 0, 6.284, 0, Math.PI / 2), al ? SK : SK2, 0, 0, [
        1,
        al ? 1.22 : 1.18,
        0.7,
      ]),
      0,
      0,
      0,
    );
    l.rotation.x = -0.75;
    P.lids.push(l);
  }
  const hold = (P.hold = new G3());
  hold.position.set(0, 0.2, 0.33);
  tor.add(hold);
  const BY = 0.7;
  P.rest = () => {
    P.armL.rotation.set(0, 0, 0.2);
    P.armR.rotation.set(0, 0, -0.2);
    P.foreL.rotation.set(-0.22, 0, 0);
    P.foreR.rotation.set(-0.22, 0, 0);
    P.legL.rotation.set(0, 0, 0.02);
    P.legR.rotation.set(0, 0, -0.02);
    P.shinL.rotation.x = P.shinR.rotation.x = 0;
    P.footL.rotation.x = P.footR.rotation.x = 0;
    tor.rotation.set(0, 0, 0);
    hip.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    hip.position.y = BY;
  };
  P.arms = () => {
    if (P.carry) {
      P.armL.rotation.set(-0.75, 0, 0.1);
      P.armR.rotation.set(-0.75, 0, -0.1);
      P.foreL.rotation.set(-0.95, 0, -0.28);
      P.foreR.rotation.set(-0.95, 0, 0.28);
    }
  };
  P.walk = (time, v) => {
    if (!v) {
      P.rest();
      P.arms();
      return;
    }
    const a = time * 11.5,
      s = Math.sin(a),
      c = Math.cos(a);
    P.legL.rotation.x = -s * 0.78 - 0.08;
    P.legR.rotation.x = s * 0.78 - 0.08;
    P.shinL.rotation.x = Math.max(0, c) * 1.15 + 0.12;
    P.shinR.rotation.x = Math.max(0, -c) * 1.15 + 0.12;
    P.footL.rotation.x = s * 0.22;
    P.footR.rotation.x = -s * 0.22;
    hip.position.y = BY + Math.abs(c) * 0.045 - 0.02;
    hip.rotation.y = -s * 0.13;
    tor.rotation.set(0.13, s * 0.24, 0);
    head.rotation.y = -s * 0.11;
    if (!P.carry) {
      P.armL.rotation.set(s * 0.85, 0, 0.16);
      P.armR.rotation.set(-s * 0.85, 0, -0.16);
      P.foreL.rotation.x = -0.95 - Math.max(0, -s) * 0.5;
      P.foreR.rotation.x = -0.95 - Math.max(0, s) * 0.5;
    } else P.arms();
  };
  P.sit = () => {
    P.rest();
    P.carry = false;
    P.legL.rotation.x = P.legR.rotation.x = -1.42;
    P.legL.rotation.z = 0.1;
    P.legR.rotation.z = -0.1;
    P.shinL.rotation.x = P.shinR.rotation.x = 1.2;
    P.armL.rotation.set(-0.95, 0, 0.12);
    P.armR.rotation.set(-0.95, 0, -0.12);
    P.foreL.rotation.x = P.foreR.rotation.x = -0.62;
  };
  P.bend = (u) => {
    tor.rotation.x = 0.75 * u;
    hip.rotation.x = 0.28 * u;
    P.legL.rotation.x = -1.0 * u;
    P.shinL.rotation.x = 1.5 * u;
    P.legR.rotation.x = -0.55 * u;
    P.shinR.rotation.x = 1.25 * u;
    hip.position.y = BY - 0.24 * u;
    if (!P.carry) {
      P.armL.rotation.x = P.armR.rotation.x = -1.0 * u;
      P.foreL.rotation.x = P.foreR.rotation.x = -0.2;
    }
    head.rotation.x = -0.35 * u;
  };
  let nb = 1;
  P.life = (time) => {
    const k = time % 60;
    if (time > nb + 0.16) nb = time + 1.4 + Math.random() * 3;
    const c = time > nb ? 1 : 0;
    for (const l of P.lids) l.rotation.x = lerp(l.rotation.x, c ? 0.95 : -0.75, 0.45);
  };
  P.rest();
  return g;
}

// ---- cats and dogs -------------------------------------------------------
const paint = (geo, f) => {
  const g = geo.index ? geo.toNonIndexed() : geo,
    p = g.attributes.position,
    c = new Float32Array(p.count * 3),
    q = new THREE.Color();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  for (let i = 0; i < p.count; i++) {
    q.set(f(p.getX(i), p.getY(i), p.getZ(i)));
    c.set([q.r, q.g, q.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
};
const COATS = [
  { a: '#f39a3d', b: '#d8741f', w: '#fff4e2', s: 1, e: '#58b04a' },
  { a: '#8f97a5', b: '#666e7d', w: '#ffffff', s: 1, e: '#f0b93a' },
  { a: '#2f3138', b: '#23252b', w: '#ffffff', s: 0, e: '#f4d03f' },
  { a: '#fbf5ea', b: '#f39a3d', w: '#ffffff', s: 2, e: '#4aa3e0' },
  { a: '#f0dcc0', b: '#7a5a45', w: '#f7ead6', s: 3, e: '#4aa3e0' },
];
const RAC = { a: '#9198a6', b: '#33363f', w: '#eceff3', s: 4, e: '#2b2320' };
export function makePet(kind, coat, dogC) {
  const dog = kind === 'dog',
    c = dog
      ? { a: dogC || '#c98a4b', b: '#8a5a2e', w: '#fff4e2', s: 2, e: '#5b3a1e' }
      : kind === 'raccoon'
        ? RAC
        : COATS[coat % COATS.length],
    g = new G3(),
    P = g.userData,
    K = dog ? 1.35 : 1;
  const body = new G3();
  g.add(body);
  body.scale.setScalar(K);
  const rc = kind === 'raccoon';
  const coatF = (x, y, z) => {
    if (c.s === 1 && Math.sin(z * 46 + Math.abs(x) * 9) > 0.42 && y > 0.19) return c.b;
    if (c.s === 2 && Math.sin(z * 11 + 1.3) + Math.sin(x * 21 + 2) + Math.sin(y * 13) > 0.9) return c.b;
    if (c.s === 3 && (z > 0.3 || z < -0.26)) return c.b;
    if (c.s === 4) return y < 0.205 ? '#b9bfca' : y > 0.315 ? '#7a818f' : c.a;
    return y < 0.205 ? c.w : c.a;
  };
  const add = (par, b, x, y, z) => {
    const q = new G3();
    q.position.set(x, y, z);
    if (!rc) q.add(b.mesh());
    par.add(q);
    return q;
  };
  const tr = (P.trunk = new G3());
  body.add(tr);
  if (!rc)
    tr.add(
      new Build()
        .raw(
          paint(
            loft(
              [
                [0, 0.27, -0.235, 0.02, 0.02],
                [0, 0.275, -0.215, 0.062, 0.066],
                [0, 0.272, -0.13, 0.083, 0.086],
                [0, 0.262, 0, 0.08, 0.086],
                [0, 0.268, 0.11, 0.08, 0.09],
                [0, 0.285, 0.18, 0.064, 0.074],
                [0, 0.335, 0.225, 0.05, 0.054],
                [0, 0.36, 0.235, 0.04, 0.04],
              ],
              16,
              5,
            ),
            coatF,
          ),
          'matte',
        )
        .mesh(),
    );
  const hd = (P.head = new G3());
  hd.position.set(0, 0.375, 0.235);
  tr.add(hd);
  const hb = new Build();
  if (rc)
    hb.add(ball(0.0135, 3), '#1c1a20', [0, -0.0125, 0.0965], 0, [1.25, 0.85, 0.8], 'gloss').add(
      tube(
        [
          [-0.024, -0.036, 0.083],
          [-0.011, -0.04, 0.091],
          [0, -0.034, 0.096],
          [0.011, -0.04, 0.091],
          [0.024, -0.036, 0.083],
        ],
        0.0022,
        6,
        20,
      ),
      '#5a3a3a',
    );
  else if (dog)
    hb.raw(
      paint(
        loft(
          [
            [0, -0.01, -0.075, 0.03, 0.03],
            [0, 0.0, -0.05, 0.072, 0.07],
            [0, 0.008, 0, 0.082, 0.08],
            [0, -0.005, 0.055, 0.06, 0.056],
            [0, -0.022, 0.105, 0.042, 0.036],
            [0, -0.026, 0.145, 0.034, 0.028],
            [0, -0.024, 0.158, 0.01, 0.01],
          ],
          16,
        ),
        (x, y, z) => (z > 0.06 && y < 0.0 ? c.w : Math.abs(x) < 0.016 ? c.w : c.a),
      ),
      'matte',
    )
      .both(
        loft(
          [
            [0.058, 0.058, -0.02, 0.012, 0.028],
            [0.088, 0.035, -0.018, 0.012, 0.034],
            [0.1, -0.02, -0.01, 0.012, 0.032],
            [0.096, -0.062, -0.004, 0.006, 0.014],
          ],
          9,
        ),
        c.b,
      )
      .add(ball(0.017, 2), '#1d1a1a', [0, -0.01, 0.158], 0, [1.2, 0.85, 0.8]);
  else
    hb.raw(
      paint(
        loft(
          [
            [0, 0, -0.075, 0.02, 0.02],
            [0, 0.004, -0.055, 0.062, 0.056],
            [0, 0.006, 0, 0.088, 0.076],
            [0, -0.004, 0.045, 0.074, 0.06],
            [0, -0.018, 0.074, 0.044, 0.034],
            [0, -0.022, 0.088, 0.01, 0.008],
          ],
          18,
        ),
        (x, y, z) =>
          c.s === 4
            ? z > 0.018 && y > -0.01 && y < 0.034 && Math.abs(x) > 0.014
              ? c.b
              : z > 0.012 && y < 0.046
                ? c.w
                : c.a
            : z > 0.035 && y < 0.002
              ? c.w
              : c.s === 3 && z > 0
                ? c.b
                : c.s === 1 && y > 0.03 && Math.sin(x * 120) > 0.3
                  ? c.b
                  : c.s === 2 && x > 0.01 && y > 0
                    ? c.b
                    : c.a,
      ),
      'matte',
    )
      .both(
        ext(
          poly(
            [
              [-0.034, 0],
              [0.034, 0],
              [0.008, 0.078],
            ],
            0.012,
          ),
          0.018,
          0.008,
          2,
        ),
        c.s === 3 ? c.b : c.a,
        [0.052, 0.052, -0.008],
        [-0.12, 0.25, -0.22],
      )
      .both(
        ext(
          poly(
            [
              [-0.021, 0],
              [0.021, 0],
              [0.005, 0.05],
            ],
            0.008,
          ),
          0.006,
          0.002,
          1,
        ),
        '#f6a9a4',
        [0.053, 0.06, 0.004],
        [-0.12, 0.25, -0.22],
      )
      .add(ball(0.0085, 1), '#e8837c', [0, -0.006, 0.09], 0, [1.3, 0.8, 0.8]);
  if (!dog && !rc) {
    for (const s of [1, -1])
      for (let i = 0; i < 3; i++)
        hb.add(
          cyl(0.0012, 0.0008, 0.085, 4),
          '#ffffff',
          [s * 0.066, -0.018 + i * 0.008, 0.062],
          [0, s * -0.35, s * (1.42 + i * 0.13)],
        );
  }
  if (!rc)
    hb.add(torus(0.011, 0.0026, 3.14, 8, 4), '#6b3a35', [-0.01, -0.022, dog ? 0.148 : 0.083], [0, 0, 3.14]).add(
      torus(0.011, 0.0026, 3.14, 8, 4),
      '#6b3a35',
      [0.01, -0.022, dog ? 0.148 : 0.083],
      [0, 0, 3.14],
    );
  hd.add(hb.mesh());
  P.lids = [];
  for (const s of [1, -1]) {
    const e = new G3();
    e.position.set(s * (rc ? 0.04 : 0.036), rc ? 0.019 : 0.018, dog ? 0.064 : rc ? 0.0665 : 0.061);
    e.rotation.y = s * 0.42;
    e.add(
      new Build()
        .add(ball(0.0185, 2), dog ? '#ffffff' : c.e, 0, 0, [1, 1.1, 0.6])
        .add(ball(dog ? 0.012 : 0.009, 2), '#14110f', [0, 0, 0.0085], 0, [dog ? 1 : 0.62, 1.25, 0.5])
        .add(ball(0.004, 1), '#ffffff', [0.005, 0.007, 0.0125])
        .mesh(false),
    );
    const l = new G3();
    l.add(
      new Build()
        .add(
          new THREE.SphereGeometry(0.0205, 10, 6, 0, 6.284, 0, Math.PI / 2),
          c.s >= 3 ? c.b : c.a,
          0,
          0,
          [1, 1.1, 0.7],
          'matte',
        )
        .mesh(false),
    );
    l.rotation.x = -1;
    e.add(l);
    hd.add(e);
    P.lids.push(l);
  }
  if (!rc)
    tr.add(
      new Build()
        .add(
          torus(0.056, 0.009, 6.284, 16, 6),
          dog ? '#e5342b' : pick(['#e5342b', '#2f8fe0', '#ff6fae', '#ffc21f']),
          [0, 0.318, 0.212],
          [0.95, 0, 0],
        )
        .add(ball(0.013, 2), '#ffd23d', [0, 0.278, 0.262])
        .mesh(false),
    );
  P.legs = [
    [0.048, 0.155],
    [-0.048, 0.155],
    [0.05, -0.165],
    [-0.05, -0.165],
  ].map(([x, z], i) => {
    const f = i < 2,
      u = add(
        body,
        new Build().raw(
          paint(
            loft(
              [
                [0, 0.035, 0, 0.03, 0.038],
                [0, 0, 0, 0.034, f ? 0.038 : 0.052],
                [0, -0.07, f ? 0 : -0.006, 0.024, f ? 0.026 : 0.032],
                [0, -0.115, f ? 0 : -0.014, 0.018, 0.02],
              ],
              10,
              3,
            ),
            () => (c.s === 3 ? c.b : c.a),
          ),
          'matte',
        ),
        x,
        0.235,
        z,
      ),
      l = add(
        u,
        new Build().raw(
          paint(
            loft(
              [
                [0, 0.012, 0, 0.018, 0.02],
                [0, -0.05, 0, 0.0165, 0.018],
                [0, -0.095, 0.003, 0.02, 0.024],
                [0, -0.112, 0.012, 0.021, 0.032],
                [0, -0.12, 0.014, 0.015, 0.026],
              ],
              10,
              3,
            ),
            (x2, y2) => (y2 < -0.07 && c.s < 3 ? c.w : c.s >= 3 ? c.b : c.a),
          ),
          'matte',
        ),
        0,
        -0.112,
        f ? 0 : -0.012,
      );
    u.userData.l = l;
    return u;
  });
  P.tail = [];
  let par = tr,
    px = 0.285,
    pz = -0.225;
  for (let i = 0; i < 6; i++) {
    const L = dog ? 0.042 : 0.062,
      r = (dog ? 0.02 : c.s === 4 ? 0.034 : 0.0185) * (1 - i * 0.07),
      q = add(
        par,
        new Build().add(
          loft(
            [
              [0, 0, 0.008, r * 0.9, r * 0.9],
              [0, 0, -L * 0.5, r, r],
              [0, 0, -L - 0.004, r * (i === 5 ? 0.3 : 0.93), r * (i === 5 ? 0.3 : 0.93)],
            ],
            9,
            3,
          ),
          i === 5 && !dog ? (c.s === 0 ? '#ffffff' : c.b) : (c.s === 1 || c.s === 4) && i % 2 ? c.b : c.s === 3 ? c.b : c.a,
          0,
          0,
          1,
          'matte',
        ),
        0,
        i ? 0 : px,
        i ? -L : pz,
      );
    P.tail.push(q);
    par = q;
  }
  if (rc) {
    // one skin over all of it
    g.updateMatrixWorld(true);
    const N = [tr, hd, ...P.legs, ...P.legs.map((u) => u.userData.l), ...P.tail],
      [, n, a, b, d, w, z, t, cc] = PM.raccoon[0],
      A = new Int16Array(PB, a, n * 3),
      Q = new Int8Array(PB, b, n * 3),
      CC = new Uint8Array(PB, cc, n * 3),
      p = new Float32Array(n * 3),
      m = new Float32Array(n * 3),
      cl = new Float32Array(n * 3),
      q = new THREE.BufferGeometry(),
      K2 = new THREE.Color();
    for (let i = 0; i < n * 3; i += 3) {
      for (let j = 0; j < 3; j++) {
        p[i + j] = A[i + j] / 20000;
        m[i + j] = Q[i + j] / 127;
      }
      K2.setRGB(CC[i] / 255, CC[i + 1] / 255, CC[i + 2] / 255, THREE.SRGBColorSpace).toArray(cl, i);
    }
    for (const [k, v] of [
      ['position', p],
      ['normal', m],
      ['color', cl],
    ])
      q.setAttribute(k, new THREE.BufferAttribute(v, 3));
    q.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(PB, d, n * 4), 4));
    q.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(PB, w, n * 4), 4, true));
    q.setIndex(new THREE.BufferAttribute(new Uint16Array(PB, t, z), 1));
    const s = new THREE.SkinnedMesh(q, MAT.matte);
    s.name = 'matte';
    s.castShadow = s.receiveShadow = true;
    s.frustumCulled = false;
    body.add(s);
    s.bind(
      new THREE.Skeleton(
        N,
        N.map((b) => b.matrixWorld.clone().invert()),
      ),
      s.matrixWorld.clone(),
    );
  }
  P.kind = kind;
  P.t = rnd() * 50;
  P.sitK = 0;
  P.spd = 0;
  P.anim = (dt, time) => {
    P.t += dt;
    const run = P.spd > 1.6,
      f = run ? 17 : 8.5,
      a = P.t * f,
      A = clamp(P.spd * 0.55, 0, run ? 0.95 : 0.55),
      k = (P.sitK += ((P.state === 'sit' || P.state === 'groom' ? 1 : 0) - P.sitK) * Math.min(1, dt * 5));
    P.legs.forEach((u, i) => {
      const ph = run ? (i < 2 ? 0 : 2.2) + (i % 2) * 0.5 : [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5][i],
        s = Math.sin(a + ph),
        fr = i < 2;
      u.rotation.x = lerp(-s * A, fr ? 0.1 : -1.25, k);
      u.userData.l.rotation.x = lerp(Math.max(0, Math.cos(a + ph)) * A * 1.3 * (fr ? 1 : 1), fr ? -0.05 : 1.3, k);
      if (!fr) {
        u.position.y = lerp(0.235, 0.105, k);
        u.position.z = lerp(-0.165, -0.15, k);
      }
    });
    const fi = lerp(run ? Math.sin(a) * 0.13 : 0, -0.8, k),
      cs = Math.cos(fi),
      sn = Math.sin(fi),
      cy = 0.25,
      cz = -0.19,
      dy = lerp(Math.abs(Math.sin(a)) * 0.012 * (run ? 3 : 1), -0.125, k);
    tr.rotation.x = fi;
    tr.position.set(0, cy - (cy * cs - cz * sn) + dy, cz - (cy * sn + cz * cs));
    P.legs.forEach((u, i) => {
      if (i < 2) {
        const y = 0.235 - cy,
          z = 0.155 - cz;
        u.position.y = lerp(0.235, cy + y * cs - z * sn + dy - 0.02, k);
        u.position.z = lerp(0.155, cz + y * sn + z * cs, k);
        u.scale.y = lerp(1, u.position.y / 0.235, k);
      }
    });
    hd.rotation.x = lerp(0, 0.78, k);
    hd.rotation.y = lerp(hd.rotation.y, P.look || Math.sin(P.t * 0.7) * 0.35 * (P.spd < 0.1 ? 1 : 0.25), Math.min(1, dt * 5));
    if (P.state === 'groom') {
      const gk = Math.sin(P.t * 7) * 0.16;
      hd.rotation.x = 0.95 + gk;
      P.legs[0].rotation.x = -1.35 + gk;
      P.legs[0].userData.l.rotation.x = -1.15;
      P.legs[0].scale.y = 1;
    }
    P.tail.forEach((q, i) => {
      q.rotation.x = lerp(i ? 0.24 : dog ? 0.9 : 0.55, i ? -0.1 : -0.55, k) * (run && !dog ? 0.3 : 1);
      q.rotation.y = Math.sin(P.t * (dog ? 13 : 2.4) - i * 0.7) * (dog ? 0.28 : 0.24);
    });
    const bl = Math.sin(P.t * 0.9) > 0.985 || P.happy > time;
    P.lids.forEach((l) => (l.rotation.x = lerp(l.rotation.x, bl ? 0.9 : -1, 0.4)));
    body.position.y = P.hop ? Math.max(0, Math.sin(Math.min(1, (time - P.hop) * 2.6) * Math.PI)) * 0.28 : 0;
  };
  return g;
}
export function makePigeon() {
  const g = new G3(),
    P = g.userData,
    C = pick(['#8d99ad', '#a9b4c6', '#e9edf3']),
    b = new Build();
  b.add(
    loft(
      [
        [0, 0.1, -0.17, 0.012, 0.006],
        [0, 0.105, -0.1, 0.034, 0.018],
        [0, 0.11, -0.03, 0.052, 0.05],
        [0, 0.115, 0.04, 0.05, 0.054],
        [0, 0.16, 0.085, 0.028, 0.03],
        [0, 0.195, 0.098, 0.03, 0.032],
        [0, 0.2, 0.125, 0.012, 0.012],
      ],
      12,
      4,
    ),
    C,
  )
    .add(torus(0.031, 0.007, 6.28, 12, 6), '#3fa58b', [0, 0.165, 0.088], [1.1, 0, 0])
    .add(new THREE.ConeGeometry(0.008, 0.03, 12).rotateX(1.57), '#e3a35a', [0, 0.193, 0.142])
    .both(ball(0.006, 1), '#ff7a2b', [0.026, 0.203, 0.108])
    .both(cyl(0.005, 0.005, 0.07, 5), '#ef7f6a', [0.02, 0.035, 0.01]);
  g.add(b.mesh());
  P.w = [1, -1].map((s) => {
    const w = new G3();
    w.position.set(s * 0.045, 0.135, 0.02);
    w.add(
      new Build()
        .add(
          ext(
            poly(
              [
                [0, 0.05],
                [0.17, 0.02],
                [0.19, -0.05],
                [0.06, -0.12],
                [0, -0.08],
              ],
              0.03,
            ),
            0.012,
            0.004,
            1,
          ).rotateX(Math.PI / 2),
          C,
        )
        .mesh(),
    );
    w.scale.x = s;
    g.add(w);
    return w;
  });
  return g;
}

// A gull with real wings: arm and hand bend separately, dark tips, spread tail, feet tucked away.
export function makeGull() {
  const g = new G3(),
    P = g.userData,
    n = (par, b, x, y, z) => {
      const q = new G3();
      q.position.set(x, y, z);
      if (b) q.add(b.mesh(false));
      par.add(q);
      return q;
    };
  const B = (P.body = n(
    g,
    new Build()
      .add(
        loft(
          [
            [0, 0.035, -0.52, 0.03, 0.012],
            [0, 0.03, -0.4, 0.085, 0.042],
            [0, 0.01, -0.18, 0.13, 0.108],
            [0, 0.0, 0.06, 0.145, 0.132],
            [0, 0.015, 0.27, 0.112, 0.108],
            [0, 0.04, 0.4, 0.078, 0.08],
            [0, 0.055, 0.5, 0.08, 0.082],
            [0, 0.045, 0.575, 0.052, 0.05],
            [0, 0.035, 0.6, 0.02, 0.02],
          ],
          26,
          6,
        ),
        '#ffffff',
        0,
        0,
        1,
        'matte',
      )
      .add(
        loft(
          [
            [0, 0.04, 0.575, 0.03, 0.03],
            [0, 0.034, 0.66, 0.022, 0.024],
            [0, 0.022, 0.735, 0.016, 0.02],
            [0, 0.002, 0.765, 0.004, 0.006],
          ],
          14,
          4,
        ),
        '#ffb21f',
      )
      .add(ball(0.012, 2), '#e5342b', [0, 0.012, 0.725])
      .both(ball(0.0165, 2), '#1d1a20', [0.066, 0.078, 0.52])
      .both(ball(0.006, 1), '#ffffff', [0.077, 0.085, 0.526])
      .both(cap(0.016, 0.1, 8), '#ff9a3a', [0.05, -0.105, -0.22], [1.35, 0, 0]),
    0,
    0,
    0,
  ));
  {
    const t = new Build();
    for (let i = -2; i <= 2; i++)
      t.add(
        loft(
          [
            [0, 0, 0, 0.04, 0.01],
            [0, 0.0, -0.13, 0.052, 0.009],
            [0, 0.0, -0.23, 0.04, 0.007],
            [0, 0, -0.26, 0.008, 0.003],
          ],
          12,
          4,
        ),
        '#ffffff',
        [i * 0.02, 0.032 - Math.abs(i) * 0.004, -0.44],
        [0, i * -0.17, 0],
        1,
        'matte',
      );
    P.tail = n(B, t, 0, 0, 0);
  }
  const feather = (b, x, z, l, w, c, a) =>
    b.add(
      loft(
        [
          [0, 0, 0, w * 0.7, 0.008],
          [0, 0, -l * 0.55, w, 0.007],
          [0, 0, -l * 0.9, w * 0.6, 0.005],
          [0, 0, -l, 0.005, 0.003],
        ],
        10,
        3,
      ),
      c,
      [x, 0, z],
      [0, a, 0],
      1,
      'matte',
    );
  P.w = [1, -1].map((s) => {
    const a = n(B, null, s * 0.1, 0.065, 0.1);
    a.scale.x = s;
    const alongX = (L) =>
        loft(
          L.map((q) => [-q[2], q[1], q[0], q[3], q[4]]),
          22,
          6,
        ).rotateY(HP),
      HP = Math.PI / 2,
      b = new Build().add(
        alongX([
          [-0.02, 0, -0.02, 0.12, 0.04],
          [0.18, 0.015, 0.015, 0.13, 0.032],
          [0.36, 0.02, 0.04, 0.112, 0.023],
          [0.5, 0.015, 0.035, 0.096, 0.016],
        ]),
        '#aebccb',
        0,
        0,
        1,
        'matte',
      );
    for (let i = 0; i < 6; i++)
      feather(b, 0.05 + i * 0.082, -0.05 + i * 0.008, 0.23, 0.052, i % 2 ? '#c3cfdb' : '#b3c0cf', -0.05);
    a.add(b.mesh(false));
    const h = n(a, null, 0.47, 0.015, 0.035),
      d = new Build().add(
        alongX([
          [-0.03, 0, 0, 0.096, 0.016],
          [0.16, 0.003, 0.0, 0.08, 0.013],
          [0.34, 0, -0.06, 0.056, 0.009],
          [0.52, -0.01, -0.15, 0.026, 0.005],
          [0.6, -0.012, -0.2, 0.004, 0.003],
        ]),
        '#aebccb',
        0,
        0,
        1,
        'matte',
      );
    for (let i = 0; i < 7; i++)
      feather(d, 0.02 + i * 0.07, -0.05 - i * 0.016, 0.24 - i * 0.004, 0.046, i > 3 ? '#2f333d' : '#b7c4d2', -0.1 - i * 0.13);
    h.add(d.mesh(false));
    return [a, h];
  });
  P.fly = (t, k) => {
    const f = Math.sin(t),
      f2 = Math.sin(t - 0.9);
    P.w.forEach(([a, h], i) => {
      const s = i ? -1 : 1;
      a.rotation.z = s * (0.12 + f * 0.52 * k);
      h.rotation.z = s * (-0.16 + f2 * 0.6 * k);
      a.rotation.y = -s * 0.08;
      h.rotation.y = -s * 0.2;
    });
    B.position.y = -f * 0.06 * k;
    P.tail.rotation.x = f * 0.06;
  };
  g.scale.setScalar(1.35);
  return g;
}
