// The planet of dinosaurs: a crystal valley with a space station on this side, a glowing river, and a green valley of dinosaurs across the bridge.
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
  ground,
} from './kit.js';
import {
  loop,
  mid,
  far,
  bridge,
  isle,
  imid,
  ribbon,
  kerbMap,
  nearest,
  leafLod,
  deckY,
  deckS,
  RW,
  SW,
  DUMP,
  WASH,
  SEA,
  S2,
  IS,
  BR,
} from './world.js';
import { toCreasedNormals } from './BufferGeometryUtils.js';
import { offPress } from './press.js';
import { breakable } from './breaks.js';
import { makeHills } from './hills.js';
import { makePen } from './herd.js';
import { makeDino, makePtero } from './dino.js';
import { makeDriver } from './critters.js';
const HP = Math.PI / 2;
let sd = 91;
const rnd = () => {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  },
  rr = (a, b) => a + (b - a) * rnd(),
  pick = (a) => a[Math.floor(rnd() * a.length)];
// crystals and lamps shine with their own colour
const shine = (k, o) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `totalEmissiveRadiance+=vColor.rgb*${k.toFixed(2)};`,
    );
  };
  m.customProgramCacheKey = () => 'shine' + k;
  return m;
};
MAT.cry = (() => {
  const m = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.04,
    metalness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.6,
    flatShading: true,
  });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `{vec3 V=normalize(vViewPosition);float nv=clamp(dot(normal,V),0.,1.),rim=pow(1.-nv,2.2);vec3 q=vColor.rgb,sat=q*q*(1.2-.35*dot(q,vec3(.33)));vec3 r=refract(-V,normal,.72);float f=sin(dot(r,vec3(7.,3.,5.))*2.6+vLp.y*3.1+vLp.x*4.),in1=smoothstep(.15,.22,f)*.34+smoothstep(.72,.78,f)*.40;float low=1.-smoothstep(0.,1.7,vLp.y);totalEmissiveRadiance+=sat*(.30+.70*in1+.55*low)+mix(sat,vec3(1.),.35)*rim*.42;diffuseColor.rgb=mix(sat*.62,q,.18);}`,
    );
  };
  m.customProgramCacheKey = () => 'crystal2';
  return m;
})();
MAT.neon = shine(1.35, { roughness: 0.5 });
MAT.jelly = shine(0.3, { roughness: 0.6 });
const gem = (r, h, n = 6) => {
  const g = new THREE.LatheGeometry(
    [
      [0, 0],
      [r * 0.82, 0],
      [r, h * 0.18],
      [r * 0.92, h * 0.74],
      [0, h],
    ].map((q) => new THREE.Vector2(...q)),
    n,
  );
  return g;
};
export const crystals = (b, L, C) =>
  L.forEach(([x, z, r, h, a, d], i) =>
    b.add(gem(r, h, 5 + (i % 3)), C[i % C.length], [x, -0.06, z], [Math.cos(a) * d, a, Math.sin(a) * d], 1, 'cry'),
  );
const CC = [
  ['#2fd3e8', '#b8fbff'],
  ['#9a5cff', '#e3ccff'],
  ['#ff5fb4', '#ffd0ea'],
  ['#4be08a', '#d6ffe0'],
];
export const ROCK = (r, s, c) => {
  const g = new THREE.IcosahedronGeometry(r, 4),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) / r,
      y = P.getY(i) / r,
      z = P.getZ(i) / r,
      k =
        1 +
        0.16 * Math.sin(x * 3.1 + s) * Math.cos(z * 2.7 + s * 2) +
        0.08 * Math.sin(y * 6 + x * 5 + s) -
        0.06 * Math.max(0, Math.sin(x * 9 + s) * Math.sin(z * 8 + s));
    P.setXYZ(i, x * r * k, y * r * k, z * r * k);
  }
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  const q = new Build().add(new THREE.BufferGeometry().copy(g).setAttribute('normal', P.clone()), '#fff').geos().paint;
  q.computeVertexNormals();
  q.deleteAttribute('color');
  return q;
};

export function buildSpace(W, scene) {
  const F = new THREE.Group();
  F.visible = false;
  scene.add(F);
  const P = {
    root: F,
    boxes: [...W.shared.boxes],
    circles: [...W.shared.circles],
    toys: [],
    ramps: [],
    puddles: [],
    update: [],
    paths: { loop, mid, far, bridge, isle, imid },
    lamps: [],
    smash: [],
    breaks: [],
    kerb: kerbMap([]),
    space: true,
  };
  const flat = (g, c, y, k = 'sand', s = 7) => {
      const m = ground(g, c, y, k, s);
      F.add(m);
      return m;
    },
    neon = (g, c, y) => {
      const n = g.attributes.position.count,
        q = new THREE.Color(c),
        C = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) C.set([q.r, q.g, q.b], i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      const m = new THREE.Mesh(g, NE);
      m.position.y = y;
      F.add(m);
      return m;
    },
    NE = new THREE.MeshBasicMaterial({ vertexColors: true });
  const plane = (z0, a, b, d) => {
    const g = new THREE.PlaneGeometry(520, 240, 130, 60).rotateX(-HP).translate(30, 0, z0),
      Q = g.attributes.position,
      C = new Float32Array(Q.count * 3),
      c = new THREE.Color(),
      A = new THREE.Color(a),
      B = new THREE.Color(b),
      D = new THREE.Color(d);
    for (let i = 0; i < Q.count; i++) {
      const x = Q.getX(i),
        z = Q.getZ(i),
        n = 0.5 + 0.5 * Math.sin(x * 0.09 + Math.sin(z * 0.05) * 2) * Math.cos(z * 0.1 + x * 0.03);
      c.copy(A)
        .lerp(B, n)
        .lerp(D, Math.pow(0.5 + 0.5 * Math.sin(x * 0.031 + z * 0.043), 3) * 0.6);
      C.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    return g;
  };
  F.add(
    ground(plane(SEA - 120, '#f2a184', '#f7bd8f', '#e07fae'), '#fff', 0, 'sand', 9),
    ground(plane(S2 + 120, '#3fb98d', '#74d38a', '#2d9fa0'), '#fff', 0, 'grass', 6),
  );
  // roads: indigo, with lines of light
  const PAV = '#d9cbff',
    RD = '#4a4684',
    PV2 = '#bfeedd';
  for (const [q, cl, y, s] of [
    [loop, true, 0, 0],
    [mid, false, 0.001, 0.4],
    [far, false, 0.0005, 0],
    [isle, true, 0, 0],
    [imid, false, 0.001, 0.4],
  ])
    flat(ribbon(q, -SW + s, SW - s, cl), q === isle || q === imid ? PV2 : PAV, 0.02 + y, 'pave', 4.4);
  const rect = (x0, z0, x1, z1, r = 0) =>
    new THREE.ShapeGeometry(
      poly(
        [
          [x0, -z0],
          [x0, -z1],
          [x1, -z1],
          [x1, -z0],
        ],
        r,
      ),
      8,
    ).rotateX(-HP);
  flat(rect(-60, 34, 134, SEA), PAV, 0.019, 'pave', 4.4);
  flat(rect(-104, S2, 104, 164), PV2, 0.019, 'pave', 4.4);
  flat(rect(DUMP.x - 13, -60, DUMP.x + 13, -32, 1.5), '#5d58a0', 0.03, 'road');
  flat(rect(-75, WASH.z - 8, -45, WASH.z + 8, 1.5), '#5d58a0', 0.031, 'road');
  [
    [loop, true, 0.045],
    [mid, false, 0.046],
    [far, false, 0.0455],
    [isle, true, 0.045],
    [imid, false, 0.046],
  ].forEach(([q, cl, y]) => flat(ribbon(q, -RW, RW, cl), RD, y, 'road', 6));
  // edge lines leave the crossings open
  const other = (x, z, q) =>
      [loop, mid, far, isle, imid, bridge].some((o) => o !== q && o.some((p) => Math.hypot(p.x - x, p.z - z) < RW + 0.15)),
    strips = (q, cl, o, w, c, y, dash) => {
      const pos = [],
        n = q.length;
      for (let i = 0; i < n - (cl ? 0 : 1); i++) {
        if (dash && i % 5 > 2) continue;
        const a = q[i],
          b = q[(i + 1) % n],
          A = (p, k) => [p.x - p.tz * k, p.z + p.tx * k],
          [ax, az] = A(a, o),
          [bx, bz] = A(b, o);
        if (other((ax + bx) / 2, (az + bz) / 2, q)) continue;
        const v = [A(a, o - w), A(a, o + w), A(b, o + w), A(b, o - w)];
        for (const k of [0, 1, 2, 0, 2, 3]) pos.push(v[k][0], 0, v[k][1]);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const m = neon(g, c, y);
      return m;
    };
  NE.side = THREE.DoubleSide;
  for (const [q, cl, c] of [
    [loop, true, '#35e0ff'],
    [mid, false, '#35e0ff'],
    [far, false, '#35e0ff'],
    [isle, true, '#7dff9a'],
    [imid, false, '#7dff9a'],
  ]) {
    for (const s of [1, -1]) strips(q, cl, s * (RW - 0.12), 0.09, c, 0.052);
    strips(q, cl, 0, 0.09, '#ff9be0', 0.053, true);
  }
  const circ = (x, z, r) => {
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

  // ---------- station: domes joined by tubes
  const dome = (x, z, r, c, rot = 0, lit = '#ffe9a8') => {
    const b = new Build();
    b.add(
      lathe(
        [
          [0, 0],
          [r * 1.12, 0],
          [r * 1.12, 0.5],
          [r * 1.02, 0.85],
          [r, 0.95],
        ],
        48,
      ),
      '#f3f0fb',
    )
      .add(torus(r * 1.03, 0.11, 6.2832, 56, 10), c, [0, 0.92, 0], [HP, 0, 0])
      .add(torus(r * 1.125, 0.05, 6.2832, 56, 8), '#45e6ff', [0, 0.3, 0], [HP, 0, 0], 1, 'neon');
    const sh = new THREE.SphereGeometry(r, 48, 18, 0, 6.2832, 0, HP);
    b.add(sh, ['#5d4fc0', '#a8e8ff'], [0, 0.92, 0], 0, [1, 0.88, 1], 'window');
    for (let i = 0; i < 6; i++)
      b.add(torus(r * 1.005, 0.055, Math.PI, 40, 8), '#f3f0fb', [0, 0.92, 0], [0, (i * Math.PI) / 6, 0], [1, 0.885, 1]);
    b.add(torus(r * 0.72, 0.05, 6.2832, 44, 8), '#f3f0fb', [0, 0.92 + r * 0.615, 0], [HP, 0, 0])
      .add(
        lathe(
          [
            [0, 0],
            [0.34, 0],
            [0.3, 0.22],
            [0.1, 0.34],
            [0.06, 1.3],
            [0, 1.3],
          ],
          24,
        ),
        c,
        [0, 0.9 + r * 0.88, 0],
      )
      .add(ball(0.15, 3), '#ff6fae', [0, 2.28 + r * 0.88, 0], 0, 1, 'neon');
    b.add(box(1.9, 2.1, 1.5, 0.28, 4), '#f3f0fb', [0, 1.02, r * 1.1])
      .add(
        ext(
          poly(
            [
              [-0.62, 0],
              [0.62, 0],
              [0.62, 1.2],
              [0, 1.62],
              [-0.62, 1.2],
            ],
            0.3,
          ),
          0.1,
          0.04,
          3,
        ),
        c,
        [0, 0.06, r * 1.1 + 0.74],
      )
      .add(cyl(0.28, 0.28, 0.08, 28, 0.02), lit, [0, 1.12, r * 1.1 + 0.8], [HP, 0, 0], 1, 'neon')
      .add(box(2.2, 0.16, 1.0, 0.06), c, [0, 2.12, r * 1.1 + 0.45]);
    on(b.mesh(), x, z, rot);
    circ(x, z, r * 1.12);
    const X = x + Math.sin(rot) * r * 1.2,
      Z = z + Math.cos(rot) * r * 1.2;
    circ(X, Z, 1.15);
  };
  dome(18, 8.5, 4.6, '#ff8a4a', Math.PI);
  dome(31, 10.5, 3.3, '#ffd04a', Math.PI + 0.3);
  dome(30, -9.5, 4.2, '#5bbdf0', 0);
  dome(15.5, -10.5, 3.2, '#ff7fb4', 0);
  dome(-35, -47, 4.8, '#8a5cf0', 0);
  dome(-16, -45.5, 3.8, '#4be0b0', 0);
  dome(66, -44, 4.4, '#ffd04a', 0);
  dome(100, -45, 3.8, '#ff8a4a', 0);
  {
    const b = new Build(),
      pipe = (a, c, r = 0.95) => {
        const L = Math.hypot(c[0] - a[0], c[1] - a[1]),
          A = Math.atan2(c[0] - a[0], c[1] - a[1]),
          M = mtx([(a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2], [0, A, 0]);
        b.add(cyl(r, r, L, 40), '#f3f0fb', M.clone().multiply(mtx([0, 0.95, 0], [HP, 0, 0])));
        const n = Math.floor(L / 1.6);
        for (let i = 0; i <= n; i++)
          b.add(
            torus(r + 0.02, 0.075, 6.2832, 34, 8),
            i % 2 ? '#ffd04a' : '#ff8a4a',
            M.clone().multiply(mtx([0, 0.95, -L / 2 + 0.3 + (i * (L - 0.6)) / n])),
          );
        for (let i = 0; i < n; i++)
          for (const s of [1, -1])
            b.add(
              cyl(0.3, 0.3, 0.08, 24, 0.02),
              ['#5d4fc0', '#a8e8ff'],
              M.clone().multiply(mtx([s * (r + 0.0), 1.05, -L / 2 + 0.3 + ((i + 0.5) * (L - 0.6)) / n], [0, 0, HP])),
              0,
              1,
              'window',
            );
        P.boxes.push({
          x: (a[0] + c[0]) / 2,
          z: (a[1] + c[1]) / 2,
          hx: Math.abs(c[0] - a[0]) / 2 + (Math.abs(c[1] - a[1]) > Math.abs(c[0] - a[0]) ? 0.9 : 0),
          hz: Math.abs(c[1] - a[1]) / 2 + (Math.abs(c[1] - a[1]) > Math.abs(c[0] - a[0]) ? 0 : 0.9),
        });
      };
    pipe([22.9, 9.1], [27.6, 10.1]);
    pipe([19, -10.3], [25.6, -9.8]);
    F.add(b.mesh());
  }
  // the big rocket on its pad (a monument that everyone sees from afar)
  {
    const b = new Build(),
      X = -24,
      Z = 0;
    b.add(
      lathe(
        [
          [0, 0],
          [7.4, 0],
          [7.4, 0.18],
          [7.0, 0.34],
          [0, 0.34],
        ],
        64,
      ),
      '#8f86d8',
    )
      .add(torus(6.6, 0.1, 6.2832, 72, 8), '#ffd04a', [0, 0.36, 0], [HP, 0, 0], [1, 1, 0.4], 'neon')
      .add(torus(4.4, 0.07, 6.2832, 60, 8), '#45e6ff', [0, 0.36, 0], [HP, 0, 0], [1, 1, 0.4], 'neon');
    for (let i = 0; i < 12; i++)
      b.add(
        box(0.5, 0.06, 1.3, 0.02),
        i % 2 ? '#ffd04a' : '#3a3766',
        [Math.sin((i / 12) * 6.2832) * 5.6, 0.35, Math.cos((i / 12) * 6.2832) * 5.6],
        [0, (i / 12) * 6.2832, 0],
      );
    const R = lathe(
      [
        [0, 1.5],
        [1.35, 1.5],
        [1.75, 2.2],
        [2.15, 4.4],
        [2.2, 6.6],
        [2.0, 9.0],
        [1.55, 11.2],
        [0.85, 13.0],
        [0.32, 14.0],
        [0, 14.3],
      ],
      56,
    );
    b.tint(
      R,
      (x, y) => {
        const c = new THREE.Color(
          y > 11.0 ? '#ff5f7a' : y > 10.7 ? '#ffd04a' : y < 2.7 ? '#ff5f7a' : y > 5.0 && y < 5.4 ? '#ffd04a' : '#fbf8ff',
        );
        return c;
      },
      0,
      0,
      1,
      'paint',
    );
    b.add(
      lathe(
        [
          [0, 0.9],
          [1.15, 0.55],
          [1.3, 0.6],
          [0.95, 1.55],
          [0, 1.55],
        ],
        44,
      ),
      '#4a4684',
    )
      .add(cyl(0.045, 0.03, 1.5, 10), '#4a4684', [0, 14.9, 0])
      .add(ball(0.17, 3), '#ffd04a', [0, 15.7, 0], 0, 1, 'neon');
    for (let i = 0; i < 4; i++) {
      const a = i * HP + 0.785;
      b.add(
        ext(
          poly(
            [
              [1.7, 1.2, 0.1],
              [3.9, 0.3, 0.2],
              [4.0, 1.3, 0.3],
              [3.1, 3.5, 0.6],
              [2.05, 4.8, 0.3],
            ],
            0.2,
          ),
          0.34,
          0.12,
          4,
        ),
        ['#e03f68', '#ff7f96'],
        [0, 0, 0],
        [0, a, 0],
      );
    }
    for (const [y, r, q] of [
      [8.0, 0.72, 2.1],
      [6.2, 0.52, 2.21],
    ])
      for (const a of [0, Math.PI])
        b.add(torus(r, 0.13, 6.2832, 36, 10), '#ffd04a', [Math.sin(a) * q, y, Math.cos(a) * q], [0, a, 0]).add(
          cyl(r, r, 0.1, 36, 0.03),
          ['#2c7f9e', '#b9f0ff'],
          [Math.sin(a) * (q - 0.02), y, Math.cos(a) * (q - 0.02)],
          [HP, 0, 0],
          1,
          'window',
        );
    on(b.mesh(), X, Z);
    circ(X, Z, 7.3);
  }
  // radar dish, solar fields, moon buggy, flag
  {
    const b = new Build().add(
      lathe(
        [
          [0, 0],
          [2.0, 0],
          [1.9, 0.5],
          [0.9, 1.0],
          [0.62, 4.2],
          [0.8, 4.6],
          [0, 4.7],
        ],
        40,
      ),
      ['#8f86d8', '#f3f0fb'],
    );
    on(b.mesh(), 63, 14.5);
    circ(63, 14.5, 1.9);
    const h = new THREE.Group();
    h.position.set(63, 4.8, 14.5);
    F.add(h);
    const d = new THREE.Group();
    d.rotation.x = -0.75;
    h.add(d);
    d.add(
      new Build()
        .add(
          lathe(
            [
              [0, 0],
              [0.7, 0.06],
              [1.7, 0.42],
              [2.6, 1.05],
              [3.1, 1.6],
              [3.16, 1.62],
              [3.05, 1.45],
              [2.5, 0.85],
              [1.6, 0.24],
              [0, -0.16],
            ],
            56,
          ).rotateX(HP),
          '#fbf8ff',
        )
        .add(torus(3.1, 0.09, 6.2832, 64, 8), '#ff8a4a', [0, 0, 1.6])
        .add(cyl(0.05, 0.05, 2.6, 12), '#8f86d8', [0, 0, 1.3], [HP, 0, 0])
        .add(ball(0.26, 3), '#ff6fae', [0, 0, 2.7], 0, 1, 'neon')
        .add(box(1.0, 0.8, 0.7, 0.14), '#ff8a4a', [0, 0, -0.35])
        .mesh(),
    );
    P.update.push((t) => {
      h.rotation.y = t * 0.28;
    });
  }
  {
    const b = new Build();
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) {
        const x = 73 + i * 5.2,
          z = 7 + j * 6.5;
        b.add(cyl(0.12, 0.1, 1.5, 14), '#f3f0fb', [x, 0.75, z]);
        const M = mtx([x, 1.65, z], [0.62, 0, 0]);
        b.add(box(4.2, 0.1, 2.4, 0.04), '#f3f0fb', M).add(
          box(4.0, 0.05, 2.2, 0.02),
          ['#2540a8', '#4a7be8'],
          M.clone().multiply(mtx([0, 0.06, 0])),
          0,
          1,
          'window',
        );
        for (let k = 1; k < 5; k++)
          b.add(box(0.05, 0.03, 2.2, 0.01, 1), '#b9d2ff', M.clone().multiply(mtx([-2 + k * 0.8, 0.095, 0])));
        for (let k = 1; k < 3; k++)
          b.add(box(4.0, 0.03, 0.05, 0.01, 1), '#b9d2ff', M.clone().multiply(mtx([0, 0.095, -1.1 + k * 0.73])));
        P.boxes.push({ x, z, hx: 2.1, hz: 1.0 });
      }
    F.add(b.mesh());
  }
  // craters
  {
    const b = new Build();
    for (const [x, z, r] of [
      [-34, 15.5, 3.4],
      [-12, -15.5, 3.0],
      [88, -11, 5.2],
      [106, 9, 4.2],
      [76, -13, 2.6],
      [-63, -24, 4.6],
      [-70, 24, 4.0],
      [139, -8, 5],
      [146, 18, 3.6],
      [52, -52, 4],
      [-52, -54, 3.4],
    ]) {
      const N = 56,
        ps = [
          [1.3, 0.02],
          [1.12, 0.3],
          [1.0, 0.44],
          [0.9, 0.34],
          [0.72, 0.08],
          [0.4, 0.03],
          [0, 0.03],
        ],
        pos = [],
        ix = [];
      ps.forEach(([q, y], j) => {
        for (let i = 0; i <= N; i++) {
          const a = (i / N) * 6.2832,
            w = 1 + 0.05 * Math.sin(a * 5 + x) + 0.03 * Math.sin(a * 11 + z);
          pos.push(Math.cos(a) * r * q * w, y * (r / 4) * (0.85 + 0.3 * Math.sin(a * 3 + x)), Math.sin(a) * r * q * w);
          if (j && i) {
            const p = j * (N + 1) + i,
              o = p - N - 1;
            ix.push(o - 1, p - 1, o, o, p - 1, p);
          }
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      if (g.attributes.normal.getY(10) < 0) {
        g.setIndex(ix.map((v, i) => ix[i - (i % 3) + [0, 2, 1][i % 3]]));
        g.computeVertexNormals();
      }
      b.tint(
        g,
        (X, Y, Z) => new THREE.Color('#f0a58c').lerp(new THREE.Color('#a8577f'), clamp(1.1 - Math.hypot(X, Z) / r, 0, 1) * 0.9),
        [x, 0, z],
      );
    }
    F.add(b.mesh());
  }
  // ---------- plants: curls, glowing caps, bubbles; ferns and palms for the dinosaurs
  const inB = (x, z, r) => (Math.abs(x - DUMP.x) < 15 + r && z < -31) || (Math.abs(z - WASH.z) < 10 + r && x < -44 && x > -79),
    RD2 = [loop, mid, far, isle, imid],
    ok = (x, z, r) => {
      if ((z > SEA - 4 - r && z < S2 + 15 + r) || inB(x, z, r)) return false;
      for (const q of RD2)
        for (let i = 0; i < q.length; i += 2) if (Math.hypot(q[i].x - x, q[i].z - z) < SW + 0.5 + r) return false;
      if (free.some((f) => Math.abs(x - f[0]) < f[2] + r && Math.abs(z - f[1]) < f[3] + r)) return false;
      return (
        !P.circles.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + r + 0.7) &&
        !P.boxes.some((c) => Math.abs(c.x - x) < c.hx + r + 0.5 && Math.abs(c.z - z) < c.hz + r + 0.5)
      );
    };
  const free = [
    [59, -20.9, 7.4, 4.2],
    [-29.4, 36.6, 7, 4],
    [-34, 15.5, 4.6, 4.6],
    [-12, -15.5, 4, 4],
    [88, -11, 7, 7],
    [106, 9, 5.6, 5.6],
    [76, -13, 3.6, 3.6],
    [-63, -24, 6, 6],
    [-70, 24, 5.4, 5.4],
    [139, -8, 6.6, 6.6],
    [146, 18, 5, 5],
    [-33, 196, 26, 19],
    [33, 206, 25, 8],
    [20, 181, 8, 6],
    [46, 181, 8, 6],
    [80, 206, 5, 7],
  ];
  const mk_curl = () => {
    const lo = LOD.on,
      b = new Build(),
      L = [];
    for (let i = 0; i <= 34; i++) {
      const u = i / 34,
        a = (Math.max(0, u - 0.42) / 0.58) * 7.4,
        r = 0.85 * (1 - (Math.max(0, u - 0.42) / 0.58) * 0.74);
      u < 0.42
        ? L.push([Math.sin(u * 4) * 0.18, (u / 0.42) * 3.0, 0, lerp(0.3, 0.2, u / 0.42), lerp(0.3, 0.2, u / 0.42)])
        : L.push([
            0.18 + 0.85 - Math.cos(a) * r,
            3.0 + Math.sin(a) * r,
            0,
            lerp(0.2, 0.05, (u - 0.42) / 0.58),
            lerp(0.2, 0.05, (u - 0.42) / 0.58),
          ]);
    }
    b.add(
      tube(
        L.map((q) => [q[0], q[1], q[2]]),
        lo ? 0.2 : 0.17,
        lo ? 5 : 11,
        lo ? 22 : 60,
      ),
      ['#6a3fb8', '#c07bf0'],
      0,
      0,
      1,
      'matte',
    ).add(
      lathe(
        [
          [0, -0.1],
          [0.62, -0.1],
          [0.36, 0.28],
          [0.17, 0.7],
          [0, 0.72],
        ],
        lo ? 7 : 28,
      ),
      '#6a3fb8',
      0,
      0,
      1,
      'matte',
    );
    for (let i = 0; i < 9; i++) {
      const q = L[14 + i * 2];
      b.add(
        ball(0.13 + (i % 3) * 0.035, 2),
        ['#ffe66b', '#7dfff0', '#ff9be0'][i % 3],
        [q[0], q[1] - 0.3, (i % 2 ? 1 : -1) * 0.1],
        0,
        1,
        'neon',
      );
    }
    return b;
  };
  const curl = mk_curl();
  const shroom = (() => {
    const b = new Build();
    for (const [x, z, h, r, c] of [
      [0, 0, 2.6, 1.5, ['#8a2fb8', '#ff7fd0']],
      [1.25, 0.5, 1.5, 0.85, ['#2f6fd0', '#7dd8ff']],
      [-0.95, 0.85, 1.1, 0.65, ['#d0682f', '#ffd07a']],
    ]) {
      b.add(
        tube(
          [
            [x, 0, z],
            [x + h * 0.05, h * 0.5, z],
            [x, h * 0.96, z],
          ],
          0.17 * r,
          10,
          8,
        ),
        ['#cfe6ff', '#fff7e6'],
        0,
        0,
        1,
        'matte',
      ).add(
        lathe(
          [
            [0, 0.0],
            [r * 0.55, 0.02],
            [r * 0.98, -0.1],
            [r, 0.02],
            [r * 0.86, 0.36 * r],
            [r * 0.5, 0.62 * r],
            [0, 0.7 * r],
          ],
          26,
        ),
        c,
        [x, h * 0.92, z],
        0,
        1,
        'jelly',
      );
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          q = r * (0.25 + (i % 3) * 0.24),
          y = 0.7 * r * Math.sqrt(Math.max(0.05, 1 - Math.pow(q / r, 2.2)));
        b.add(
          ball(0.11 * r, 2),
          '#fff4b8',
          [x + Math.cos(a) * q, h * 0.92 + y - 0.02, z + Math.sin(a) * q],
          0,
          [1, 0.55, 1],
          'neon',
        );
      }
    }
    return b;
  })();
  const mk_bub = () => {
    const b = new Build();
    b.add(
      tube(
        [
          [0, 0, 0],
          [0.1, 1.1, 0],
          [-0.05, 2.1, 0.1],
        ],
        0.13,
        14,
        16,
      ),
      ['#1d7f8a', '#4fd0b8'],
      0,
      0,
      1,
      'matte',
    );
    for (const [p, r, c] of [
      [[-0.05, 2.95, 0.1], 1.05, ['#1fa58c', '#8dffd0']],
      [[0.95, 2.2, 0.3], 0.62, ['#2f8fd0', '#9be8ff']],
      [[-0.95, 2.1, -0.2], 0.55, ['#1fa58c', '#8dffd0']],
      [[0.3, 2.0, -0.85], 0.48, ['#2f8fd0', '#9be8ff']],
    ]) {
      b.add(ball(r, LOD.on ? 1 : 3), c, p, 0, 1, 'jelly');
      b.add(tube([[0, 1.5, 0.05], [p[0] * 0.6, lerp(1.6, p[1], 0.5), p[2] * 0.6], p], 0.07, 10, 8), '#2f9a94', 0, 0, 1, 'matte');
      for (let i = 0; i < (LOD.on ? 3 : 7); i++) {
        const a = i * 2.4,
          y = 0.7 - i * 0.2,
          q = Math.sqrt(1 - y * y);
        b.add(
          ball(0.075 * r, 2),
          '#f6ffd0',
          [p[0] + Math.cos(a) * q * r, p[1] + y * r, p[2] + Math.sin(a) * q * r],
          0,
          1,
          'neon',
        );
      }
    }
    return b;
  };
  const bub = mk_bub();
  const mk_palm = () => {
    const lo = LOD.on,
      b = new Build();
    for (let i = 0; i < 9; i++)
      b.add(
        lathe(
          lo
            ? [
                [0.3 - i * 0.012, 0],
                [0.34 - i * 0.012, 0.5],
              ]
            : [
                [0, 0],
                [0.3 - i * 0.012, 0],
                [0.36 - i * 0.012, 0.36],
                [0.24 - i * 0.01, 0.5],
                [0, 0.5],
              ],
          lo ? 6 : 18,
        ),
        i % 2 ? '#8a5a3c' : '#a26c46',
        [Math.sin(i * 0.16) * i * 0.05, i * 0.46, 0],
        [0, 0, -0.03 * i],
        1,
        'matte',
      );
    const X = 0.42,
      Y = 4.25;
    const NL = lo ? 8 : 11;
    for (let i = 0; i < NL; i++) {
      const a = (i / NL) * 6.2832,
        d = [Math.cos(a), Math.sin(a)],
        q = (u) => [X + d[0] * u * 2.7, Y + 0.75 * Math.sin(u * 2.5) - u * u * 1.15, d[1] * u * 2.7];
      if (!lo) b.add(tube([q(0), q(0.35), q(0.7), q(1)], 0.035, 6, 12), '#2f8a4a', 0, 0, 1, 'matte');
      for (let k = 2; k < 17; k += lo ? 3 : 1) {
        const u = k / 17,
          p = q(u);
        for (const s of [1, -1])
          b.blade(
            p,
            [-d[1] * s * 0.8 + d[0] * 0.45, -0.22, d[0] * s * 0.8 + d[1] * 0.45],
            0.95 * Math.sin(u * 2.7 + 0.35),
            lo ? 0.26 : 0.1,
            k % 2 ? '#3fae5a' : '#58c96c',
          );
      }
    }
    b.add(ball(0.3, 3), '#ffb04a', [X + 0.2, Y - 0.18, 0.22], 0, 1, 'jelly')
      .add(ball(0.26, 3), '#ff8a4a', [X - 0.25, Y - 0.2, 0.05], 0, 1, 'jelly')
      .add(ball(0.24, 3), '#ffd04a', [X + 0.02, Y - 0.24, -0.26], 0, 1, 'jelly');
    return b;
  };
  const palm = mk_palm();
  const fern = (() => {
    const b = new Build();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.2832 + i * 0.1,
        h = 0.75 + (i % 3) * 0.22,
        q = (u) => [Math.cos(a) * u * 1.1, h * Math.sin(u * 2.3) * 0.95, Math.sin(a) * u * 1.1];
      for (let k = 1; k < 11; k++) {
        const u = k / 11,
          p = q(u),
          r = 0.36 * Math.sin(u * 2.6 + 0.3);
        for (const s of [1, -1])
          b.blade(
            p,
            [-Math.sin(a) * s + Math.cos(a) * 0.5, 0.05, Math.cos(a) * s + Math.sin(a) * 0.5],
            r,
            0.055,
            k % 2 ? '#4fc06a' : '#7ddf7a',
          );
      }
    }
    return b;
  })();
  const tuft = (() => {
      const b = new Build();
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        b.blade(
          [Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1],
          [Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6],
          0.25 + rnd() * 0.3,
          0.04,
          pick(['#ff9bc8', '#c07bf0', '#7dd8ff']),
        );
      }
      return b;
    })(),
    tuft2 = (() => {
      const b = new Build();
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        b.blade(
          [Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1],
          [Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6],
          0.3 + rnd() * 0.3,
          0.04,
          pick(['#8ef07a', '#58d080', '#c8f58a']),
        );
      }
      return b.flower([0.05, 0.42, 0.02], [0.1, 1, 0.3], 0.13, '#ffe66b', '#ff8a4a');
    })();
  const cg = [0, 1, 2].map((k) => {
    const b = new Build(),
      L = [];
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + k,
        r = i ? 0.35 + i * 0.1 : 0;
      L.push([
        Math.cos(a) * r,
        Math.sin(a) * r,
        i ? 0.2 + (i % 3) * 0.07 : 0.42,
        i ? 0.9 + ((i * 5) % 4) * 0.32 : 2.7,
        a,
        i ? 0.36 : 0.05,
      ]);
    }
    crystals(b, L, [CC[k], CC[(k + 1) % 4]]);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + k;
      b.add(ROCK(0.28, i, 0), '#8a6fc0', [Math.cos(a) * 0.95, 0.06, Math.sin(a) * 0.95], [0, a, 0], [1.2, 0.7, 1], 'matte');
    }
    return b;
  });
  const place = (n, x0, x1, z0, z1, r, s0, s1, c, kind, cols) => {
    const L = [];
    for (let i = 0; i < n * 9 && L.length < n; i++) {
      const x = rr(x0, x1),
        z = rr(z0, z1);
      if (!ok(x, z, r) || !offPress('space', x, z, 2.7 + Math.max(0, r))) continue;
      const l = [x, z, rnd() * 6.28, rr(s0, s1)];
      L.push(l);
      if (c) {
        const q = circ(x, z, c);
        if (kind) breakable(P.breaks, kind, l, q, cols && { cols });
      }
    }
    return L;
  };
  // big crystal gates by the road: landmarks
  {
    for (const [x, z, k] of [
      [94, 3, 0],
      [116, -14, 2],
      [-61, 34, 1],
    ]) {
      const b = new Build(),
        L = [];
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + k,
          r = i ? 1.0 + i * 0.28 : 0;
        L.push([
          Math.cos(a) * r,
          Math.sin(a) * r,
          i ? 0.55 + (i % 3) * 0.18 : 1.3,
          i ? 2.4 + ((i * 5) % 4) * 0.9 : 8.5,
          a,
          i ? 0.34 : 0.03,
        ]);
      }
      crystals(b, L, [CC[k], CC[(k + 1) % 4], CC[k]]);
      const l = [x, z, 0];
      breakable(P.breaks, 'gate', l, circ(x, z, 2.9), { cols: [CC[k], CC[(k + 1) % 4]] });
      F.add(b.inst([l]));
    }
  }
  {
    const GC = (k) => [CC[k], CC[(k + 1) % 4]],
      near = [-104, 196, -62, 33];
    F.add(
      curl.inst(place(30, ...near, 1.6, 0.95, 1.6, 0.5, 'plant')),
      shroom.inst(place(26, ...near, 1.9, 0.8, 1.35, 0.8, 'shroom')),
      cg[0].inst(place(26, ...near, 1.3, 0.8, 1.6, 0.9, 'crystal', GC(0))),
      cg[1].inst(place(24, ...near, 1.3, 0.8, 1.6, 0.9, 'crystal', GC(1))),
      cg[2].inst(place(20, ...near, 1.3, 0.8, 1.5, 0.9, 'crystal', GC(2))),
      bub.inst(place(18, ...near, 1.7, 0.9, 1.4, 0.5, 'plant')),
    );
    F.add(
      bub.inst(place(26, -94, 94, 166, 256, 1.7, 1.0, 1.6, 0.5, 'plant')),
      (() => {
        const g = palm.inst(place(48, -94, 94, 166, 256, 1.9, 1.0, 1.7, 0.5, 'plant'));
        g.traverse((o) => (o.userData.far = 4));
        return g;
      })(),
      cg[0].inst(place(10, -94, 94, 166, 256, 1.3, 0.8, 1.4, 0.9, 'crystal', GC(0))),
      shroom.inst(place(16, -94, 94, 166, 256, 1.9, 0.8, 1.3, 0.8, 'shroom')),
      fern.inst(place(150, -94, 94, 166, 256, 0.5, 0.8, 1.7, 0)),
    );
    F.add(
      tuft.inst(place(700, -80, 150, -60, 33, -0.2, 0.8, 1.6, 0), false),
      tuft2.inst(place(800, -92, 92, 166, 250, -0.2, 0.8, 1.6, 0), false),
    );
  }
  // lamps: little planets on posts
  {
    const b = new Build()
        .add(
          lathe(
            [
              [0, 0],
              [0.3, 0],
              [0.26, 0.16],
              [0.1, 0.3],
              [0.07, 3.3],
              [0.13, 3.4],
              [0, 3.42],
            ],
            24,
          ),
          '#f3f0fb',
        )
        .add(ball(0.36, 4), ['#ff8a4a', '#ffe08a'], [0, 3.85, 0], 0, 1, 'neon')
        .add(torus(0.6, 0.045, 6.2832, 40, 8), '#7dfff0', [0, 3.85, 0], [HP + 0.35, 0.2, 0], [1, 1, 0.5], 'neon'),
      L = [];
    for (const [q, st] of [
      [loop, 0],
      [far, 2],
      [isle, 5],
      [imid, 6],
    ])
      q.forEach((p, i) => {
        if (i % 24 !== 9 || (q === far && p.x < 54)) return;
        const x = p.x + p.tz * 5.7,
          z = p.z - p.tx * 5.7;
        if (inB(x, z, 0) || nearest(x, z).dist < 5.2) return;
        L.push([x, z, 0]);
        breakable(P.breaks, 'lamp', L.at(-1), circ(x, z, 0.22));
      });
    F.add(b.inst(L));
  }
  // ---------- energy bridge
  {
    const V = [],
      I = [],
      z0 = SEA - 4.6,
      z1 = S2 + 5,
      N = 120,
      deck = (a, b2, y, c, mat) => {
        const g = new THREE.PlaneGeometry(1, 1, 1, N),
          Q = g.attributes.position;
        for (let i = 0; i < Q.count; i++) {
          const u = Q.getX(i) + 0.5,
            v = Q.getY(i) + 0.5,
            z = lerp(z0, z1, v);
          Q.setXYZ(i, lerp(a, b2, u), deckY(0, z) + y, z);
        }
        g.computeVertexNormals();
        if (g.attributes.normal.getY(4) < 0) {
          const x = g.index.array;
          for (let i = 0; i < x.length; i += 3) {
            const t = x[i];
            x[i] = x[i + 1];
            x[i + 1] = t;
          }
          g.computeVertexNormals();
        }
        if (mat) {
          const m = neon(g, c, 0);
          return m;
        }
        return flat(g, c, 0, 'road', 6);
      };
    deck(-4.62, 4.62, 0.05, RD);
    for (const s of [1, -1]) {
      const m = flat(
        (() => {
          const g = new THREE.PlaneGeometry(1, 1, 1, N),
            Q = g.attributes.position;
          for (let i = 0; i < Q.count; i++) {
            const u = Q.getX(i) + 0.5,
              z = lerp(z0, z1, Q.getY(i) + 0.5);
            Q.setXYZ(i, s * lerp(4.6, 6.4, u), deckY(0, z) + 0.16, z);
          }
          g.computeVertexNormals();
          if (g.attributes.normal.getY(4) < 0) {
            const x = g.index.array;
            for (let i = 0; i < x.length; i += 3) {
              const t = x[i];
              x[i] = x[i + 1];
              x[i + 1] = t;
            }
            g.computeVertexNormals();
          }
          return g;
        })(),
        PAV,
        0,
        'pave',
        4.4,
      );
      deck(s * 4.66 - 0.07, s * 4.66 + 0.07, 0.185, '#35e0ff', 1);
    }
    deck(-0.09, 0.09, 0.062, '#ff9be0', 1);
    const b = new Build(),
      n = 58;
    for (const s of [1, -1]) {
      const g = [];
      for (let i = 0; i <= n; i++) {
        const z = lerp(z0, z1, i / n);
        g.push([s * 6.45, deckY(0, z), z]);
      }
      b.add(
        tube(
          g.map((q) => [q[0], q[1] - 0.05, q[2]]),
          0.34,
          14,
          150,
        ),
        '#f3f0fb',
      )
        .add(
          tube(
            g.map((q) => [q[0], q[1] + 1.05, q[2]]),
            0.075,
            10,
            150,
          ),
          '#7dfff0',
          0,
          0,
          1,
          'neon',
        )
        .add(
          tube(
            g.map((q) => [q[0], q[1] + 0.62, q[2]]),
            0.045,
            8,
            150,
          ),
          '#ff9be0',
          0,
          0,
          1,
          'neon',
        );
      for (let i = 0; i <= n; i += 2) b.add(cyl(0.07, 0.06, 1.1, 12), '#f3f0fb', [g[i][0], g[i][1] + 0.55, g[i][2]]);
    }
    for (const z of [58, 95, 132]) {
      const y = deckY(0, z);
      b.add(torus(9.2, 0.42, 6.2832, 90, 16), '#f3f0fb', [0, y + 1.2, z])
        .add(torus(9.2, 0.2, 6.2832, 90, 10), z === 95 ? '#ffd04a' : '#45e6ff', [0, y + 1.2, z - 0.38], 0, 1, 'neon')
        .add(torus(9.2, 0.2, 6.2832, 90, 10), z === 95 ? '#ffd04a' : '#45e6ff', [0, y + 1.2, z + 0.38], 0, 1, 'neon');
      for (const s of [1, -1]) b.add(box(1.6, 0.9, 1.6, 0.25, 4), '#8f86d8', [s * 8.0, y - 0.3, z]);
      for (const [a, c] of [
        [HP, '#ff6fae'],
        [HP - 0.5, '#ffd04a'],
        [HP + 0.5, '#ffd04a'],
      ])
        b.add(ball(0.34, 3), c, [Math.cos(a) * 9.2, y + 1.2 + Math.sin(a) * 9.2, z], 0, 1.25, 'neon');
      for (const s of [1, -1]) P.circles.push({ x: s * 8.6, z, r: 0.7, sea: 1 });
    }
    F.add(b.mesh());
    for (const s of [1, -1]) P.boxes.push({ x: s * 6.4, z: 95, hx: 0.3, hz: 59.2, rail: 1, top: 99 });
    for (const z of [SEA - 0.4, S2 + 0.4]) for (const s of [1, -1]) P.boxes.push({ x: s * 7.0, z, hx: 0.5, hz: 0.5, rail: 1 });
  }
  // glowing bank: a low wall of crystals on both shores
  {
    const b = new Build();
    for (const [z, s] of [
      [SEA - 0.2, 1],
      [S2 + 0.2, -1],
    ]) {
      b.add(box(330, 2.6, 1.0, 0.25, 3), s > 0 ? '#8a6fc0' : '#3f9a8c', [40, -1.36, z], 0, 1, 'matte');
    }
    F.add(b.mesh(false));
    const L = [];
    for (const z of [SEA - 0.3, S2 + 0.3])
      for (let x = -120; x < 150; x += rr(2.6, 5.2)) if (Math.abs(x) > 8.6) L.push([x, z, rnd() * 6, rr(0.32, 0.52), -0.1]);
    F.add(
      cg[0].inst(
        L.filter((_, i) => i % 3 === 0),
        false,
      ),
      cg[1].inst(
        L.filter((_, i) => i % 3 === 1),
        false,
      ),
      cg[2].inst(
        L.filter((_, i) => i % 3 === 2),
        false,
      ),
    );
  }
  // ---------- valley of dinosaurs
  const beam = (x0, x1, z0, z1, L, c = '#7dfff0') => {
    const nx = Math.max(2, Math.round((x1 - x0) / 3.6)),
      nz = Math.max(2, Math.round((z1 - z0) / 3.6)),
      piece = (L2) => {
        const b = new Build()
          .add(ROCK(0.42, L2, 0), '#7f8fa8', [-L2 / 2, 0.12, 0], 0, [1, 0.7, 1], 'matte')
          .add(cyl(0.11, 0.08, 1.35, 18, 0.02), '#f3f0fb', [-L2 / 2, 0.72, 0])
          .add(ball(0.15, 3), c, [-L2 / 2, 1.46, 0], 0, 1, 'neon');
        for (const y of [0.62, 1.12]) b.add(cyl(0.032, 0.032, L2, 10), c, [0, y, 0], [0, 0, HP], 1, 'neon');
        return b;
      },
      X = (x1 - x0) / nx,
      Zl = (z1 - z0) / nz,
      A = [],
      B = [];
    for (let i = 0; i < nx; i++) A.push([x0 + X * (i + 0.5), z0, 0], [x1 - X * (i + 0.5), z1, Math.PI]);
    for (let i = 0; i < nz; i++) B.push([x1, z0 + Zl * (i + 0.5), -HP], [x0, z1 - Zl * (i + 0.5), HP]);
    F.add(piece(X).inst(A), piece(Zl).inst(B));
    for (const [Q, l, v] of [
      [A, X, 0],
      [B, Zl, 1],
    ])
      for (const q of Q) {
        const k = { x: q[0], z: q[1], hx: v ? 0.14 : l / 2, hz: v ? l / 2 : 0.14, rail: 1 };
        q.wood = [c, '#f3f0fb', '#7f8fa8'];
        P.boxes.push(k);
        breakable(P.breaks, 'fence', q, k);
      }
    makePen(F, [x0 + 0.4, x1 - 0.4, z0 + 0.4, z1 - 0.4], L);
  };
  beam(-57, -31, 179, 213, [
    [makeDino('brach', 0), -44, 200],
    [makeDino('brach', 1, true), -38, 190],
    [makeDino('brach', 0, true), -50, 188],
  ]);
  beam(
    -28,
    -9.5,
    179,
    213,
    [
      [makeDino('tric', 0), -19, 190],
      [makeDino('tric', 1), -17, 204],
      [makeDino('tric', 1, true), -14, 196],
      [makeDino('tric', 0, true), -23, 208],
    ],
    '#ffd04a',
  );
  beam(
    9.5,
    31,
    199,
    213.5,
    [
      [makeDino('stego', 0), 17, 206],
      [makeDino('stego', 1), 26, 204],
      [makeDino('stego', 1, true), 21, 210],
    ],
    '#ff9be0',
  );
  beam(
    34,
    57,
    199,
    213.5,
    [
      [makeDino('rex', 0), 45, 206],
      [makeDino('rex', 1, true), 39, 203],
      [makeDino('rex', 0, true), 51, 209],
    ],
    '#ffd04a',
  );
  // nests with eggs, giant ribs, and the volcano with a river of light
  {
    const b = new Build();
    const nestB = (() => {
        const b = new Build(),
          x = 0,
          z = 0;
        for (let i = 0; i < 46; i++) {
          const a = i * 2.4,
            r = 1.15 + (i % 4) * 0.09;
          b.add(
            cap(0.055, 0.9, 8),
            ['#a26c46', '#c08a55', '#8a5a3c'][i % 3],
            [x + Math.cos(a) * r, 0.12 + (i % 5) * 0.09, z + Math.sin(a) * r],
            [HP + ((i % 3) - 1) * 0.2, a + (i % 2 ? 0.3 : -0.3), 0],
            1,
            'matte',
          );
        }
        b.add(cyl(1.15, 1.2, 0.16, 36), '#c08a55', [x, 0.1, z], 0, 1, 'matte');
        [
          ['#ffe08a', '#ff8a4a'],
          ['#b8f5ff', '#5bbdf0'],
          ['#ffc4e0', '#ff6fae'],
        ].forEach(([c, d], i) => {
          const a = i * 2.1,
            X = x + Math.cos(a) * 0.48,
            Z = z + Math.sin(a) * 0.48,
            cA = new THREE.Color(c),
            cB = new THREE.Color(d);
          b.tint(
            loft(
              [
                [0, 0, 0, 0.14, 0.14],
                [0, 0.1, 0, 0.3, 0.3],
                [0, 0.38, 0, 0.37, 0.37],
                [0, 0.68, 0, 0.26, 0.26],
                [0, 0.86, 0, 0.09, 0.09],
                [0, 0.89, 0, 0.01, 0.01],
              ],
              56,
              9,
            ),
            (u, v, w) => (Math.sin(u * 14 + v * 9) * Math.sin(w * 14 - v * 8) > 0.42 ? cB : cA),
            [X, 0.16, Z],
            [Math.cos(a) * 0.15, 0, -Math.sin(a) * 0.15],
          );
        });
        return b;
      })(),
      nl = [
        [20, 180, 0],
        [46, 181, 1],
        [-72, 186, 2],
      ];
    nl.forEach((l) => breakable(P.breaks, 'nest', l, circ(l[0], l[1], 1.3)));
    F.add(nestB.inst(nl));
    const rib = (x, z, r) => {
      for (let i = 0; i < 6; i++) {
        const h = 3.6 - Math.abs(i - 2) * 0.45,
          M = mtx([x, 0, z], [0, r, 0]);
        for (const s of [1, -1])
          b.add(
            loft(
              [
                [s * h * 0.62, -0.2, 0, 0.17, 0.17],
                [s * h * 0.74, h * 0.35, 0, 0.16, 0.16],
                [s * h * 0.56, h * 0.78, 0, 0.13, 0.13],
                [s * h * 0.12, h * 0.98, 0, 0.1, 0.1],
              ],
              16,
              7,
            ),
            '#fff3dc',
            M.clone().multiply(mtx([0, 0, i * 1.5 - 3.75])),
          );
      }
      for (let i = 0; i < 12; i++)
        b.add(
          ball(0.26, 2),
          '#fff3dc',
          mtx([x, 0, z], [0, r, 0]).multiply(mtx([0, 3.45 - Math.pow((i - 4) / 7, 2) * 1.2, i * 0.75 - 4.1], 0, [1, 0.8, 1.15])),
        );
    };
    rib(80, 206, 0);
    P.boxes.push({ x: 80, z: 206, hx: 2.9, hz: 4.6 });
    F.add(b.mesh());
  }
  {
    const X = 34,
      Z = 296,
      H = 46,
      R = 46,
      NR = 72,
      NA = 168,
      pos = [],
      col = [],
      ix = [],
      c = new THREE.Color(),
      A = new THREE.Color('#5d4a86'),
      B = new THREE.Color('#8a4f7f'),
      L = new THREE.Color('#ff7a2a');
    for (let j = 0; j <= NR; j++)
      for (let i = 0; i <= NA; i++) {
        const u = j / NR,
          a = (i / NA) * 6.2832,
          k = u < 0.1 ? 0.1 + (0.1 - u) * -1 : u,
          r = R * (u < 0.12 ? u * 1.55 : lerp(0.186, 1, Math.pow((u - 0.12) / 0.88, 0.85))),
          y =
            u < 0.12
              ? H * (0.8 + u * 1.2)
              : H * Math.pow(1 - (u - 0.12) / 0.88, 1.55) * 0.944 + Math.sin(a * 9 + u * 7) * 1.1 * u,
          w = 1 + 0.06 * Math.sin(a * 5) + 0.035 * Math.sin(a * 13 + u * 4);
        pos.push(Math.cos(a) * r * w, y - 0.5, Math.sin(a) * r * w);
        const lv = Math.min(
          ...[4.4, 5.2, 3.7].map(
            (q, m) =>
              Math.abs(Math.atan2(Math.sin(a - q - Math.sin(u * 9 + m) * 0.1), Math.cos(a - q - Math.sin(u * 9 + m) * 0.1))) *
              (1 + u * 5),
          ),
        );
        c.copy(A).lerp(B, 0.5 + 0.5 * Math.sin(a * 7 + u * 12));
        pos.length;
        col.push(c.r, c.g, c.b);
        if (i && j) {
          const p = j * (NA + 1) + i,
            o = p - NA - 1;
          ix.push(o - 1, o, p - 1, o, p, p - 1);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    if (g.attributes.normal.getY(NA * 14) < 0) {
      g.setIndex(ix.map((v, i) => ix[i - (i % 3) + [0, 2, 1][i % 3]]));
      g.computeVertexNormals();
    }
    const m = new Build().raw(g, 'matte').mesh(false);
    m.position.set(X, 0, Z);
    F.add(m);
    const lm = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      side: THREE.DoubleSide,
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 u;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float k=n(vec2(u.x*5.,u.y*22.-t*1.6))*.6+n(vec2(u.x*11.,u.y*46.-t*2.6))*.4;vec3 c=mix(vec3(1.,.22,.06),vec3(1.,.86,.30),smoothstep(.35,.75,k));gl_FragColor=vec4(c*1.25,1.);\n#include <colorspace_fragment>\n}',
    });
    P.update.push((t) => (lm.uniforms.t.value = t));
    const pool = new THREE.Mesh(new THREE.CircleGeometry(R * 0.165, 48).rotateX(-HP), lm);
    pool.position.set(X, H * 0.9, Z);
    F.add(pool);
    for (const a0 of [4.42, 5.15, 3.72]) {
      const N = 170,
        Q = 8,
        ps = [],
        uv = [],
        id = [];
      for (let i = 0; i <= N; i++) {
        const e = i / N,
          u = 0.12 + 0.8 * e,
          a = a0 + Math.sin(u * 9 + a0) * 0.1,
          r0 = R * lerp(0.186, 1, Math.pow((u - 0.12) / 0.88, 0.85)),
          w =
            (1.0 + u * 2.0) *
            (1 + 0.22 * Math.sin(i * 0.19 + a0)) *
            (e > 0.93 ? Math.sqrt(Math.max(0, 1 - ((e - 0.93) / 0.07) ** 2)) : 1);
        for (let q = 0; q <= Q; q++) {
          const k = 1 - (q / Q) * 2,
            b = a + (w * k) / r0,
            r = r0 * (1 + 0.06 * Math.sin(b * 5) + 0.035 * Math.sin(b * 13 + u * 4)),
            y =
              H * Math.pow(1 - (u - 0.12) / 0.88, 1.55) * 0.944 +
              Math.sin(b * 9 + u * 7) * 1.1 * u -
              0.5 +
              0.1 +
              0.42 * Math.sqrt(1 - k * k * 0.98);
          ps.push(X + Math.cos(b) * r, y, Z + Math.sin(b) * r);
          uv.push(k * 0.5 + 0.5, e);
          if (i && q) {
            const c = i * (Q + 1) + q,
              o = c - Q - 1;
            id.push(o - 1, c - 1, o, o, c - 1, c);
          }
        }
      }
      const g2 = new THREE.BufferGeometry();
      g2.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3));
      g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g2.setIndex(id);
      F.add(new THREE.Mesh(g2, lm));
    }
    const n = 70,
      sp = new THREE.InstancedMesh(ball(0.55, 1), new THREE.MeshBasicMaterial({ color: '#ffb347' }), n),
      M4 = new THREE.Matrix4();
    sp.frustumCulled = false;
    F.add(sp);
    P.update.push((t) => {
      for (let i = 0; i < n; i++) {
        const u = (t * 0.22 + i / n) % 1,
          a = i * 2.4,
          v = 7 + ((i * 7) % 9),
          T = u * 4.6;
        const k = Math.max(0, 1 - u) * (0.6 + (i % 3) * 0.3);
        M4.makeScale(k, k, k).setPosition(
          X + Math.cos(a) * v * T * 0.3,
          H * 0.92 + (16 + (i % 7)) * T * 0.62 - 4.4 * T * T,
          Z + Math.sin(a) * v * T * 0.3,
        );
        sp.setMatrixAt(i, M4);
      }
      sp.instanceMatrix.needsUpdate = true;
    });
  }
  // gliders, saucers, shooting stars
  {
    P.ptero = [];
    for (let i = 0; i < 6; i++) {
      const m = makePtero(i);
      F.add(m);
      m.rotation.order = 'YXZ';
      const q = { g: m, i, cry: -9, ptero: 1 };
      P.ptero.push(q);
      P.update.push((t) => {
        const a = t * (0.16 + i * 0.012) * (i % 2 ? -1 : 1) + i * 1.9,
          R1 = 26 + i * 6,
          cx = [-20, 40, 5, -40, 60, 10][i],
          cz = [190, 200, 100, 215, 20, 0][i],
          u = t - q.cry,
          dv = u > 0 && u < 3 ? Math.sin((u / 3) * Math.PI) * 7 : 0;
        m.position.set(cx + Math.cos(a) * R1, 17 + i * 1.6 + Math.sin(t * 0.5 + i) * 1.4 - dv, cz + Math.sin(a) * R1 * 0.6);
        const s = i % 2 ? -1 : 1;
        m.rotation.set(0.04, Math.atan2(-Math.sin(a) * R1 * s, Math.cos(a) * R1 * 0.6 * s), s * 0.24);
        m.userData.fly(t * 4.6 + i, Math.sin(t * 0.4 + i) > -0.2 ? 1 : 0.25);
      });
    }
  }
  {
    P.saucer = [];
    const mk = (c) =>
      new Build()
        .add(
          lathe(
            [
              [0, -0.34],
              [0.7, -0.32],
              [1.9, -0.08],
              [2.3, 0.06],
              [2.28, 0.16],
              [1.3, 0.44],
              [0, 0.5],
            ],
            56,
          ),
          ['#8f86d8', '#fbf8ff'],
        )
        .add(torus(2.28, 0.1, 6.2832, 64, 10), c, [0, 0.1, 0], [HP, 0, 0], 1, 'neon')
        .add(
          new THREE.SphereGeometry(0.95, 40, 16, 0, 6.2832, 0, HP),
          ['#3f8fc8', '#c8f5ff'],
          [0, 0.42, 0],
          0,
          [1, 0.95, 1],
          'window',
        );
    const s0 = [
      ['#7dff9a', -60, 60, 18],
      ['#ff9be0', 80, 90, 22],
      ['#ffd04a', 20, 170, 25],
    ];
    s0.forEach(([c, x, z, y], i) => {
      const b = mk(c);
      for (let k = 0; k < 8; k++)
        b.add(
          ball(0.13, 2),
          ['#ffe66b', '#ff6fae', '#7dfff0'][k % 3],
          [Math.cos(k * 0.785) * 1.75, 0.3, Math.sin(k * 0.785) * 1.75],
          0,
          1,
          'neon',
        );
      const m = b.mesh(false);
      F.add(m);
      P.saucer.push(m);
      m.userData.moves = 1;
      P.update.push((t) => {
        m.position.set(x + Math.sin(t * 0.13 + i * 2) * 42, y + Math.sin(t * 0.9 + i) * 1.2, z + Math.cos(t * 0.1 + i) * 34);
        m.rotation.set(Math.sin(t * 0.7 + i) * 0.12, t * 1.4, Math.cos(t * 0.6 + i) * 0.12);
      });
    });
  }
  // green friends wave from the station
  {
    P.aliens = [];
    for (const [x, z, r] of [
      [24.5, 2.4, 0.4],
      [22, -3.2, 2.6],
      [9.6, 3.6, -1.2],
      [-14.6, 4.6, 1.2],
      [90, 17.4, 0.1],
      [8.6, 190.5, 0.6],
    ]) {
      const m = makeDriver('alien'),
        H = m.userData;
      m.scale.setScalar(1.5);
      on(m, x, z, r, 1.5);
      circ(x, z, 0.5);
      const q = { m, H, x, z, s: rnd() * 9, hop: -9 };
      P.aliens.push(q);
      H.rest?.();
      P.update.push((t, cam) => {
        m.visible = Math.hypot(x - cam.position.x, z - cam.position.z) < 70;
        if (!m.visible) return;
        const k = Math.max(0, Math.sin(t * 0.8 + q.s)),
          u = t - q.hop;
        H.armL.rotation.set(-2.6 * k, 0, 0.3 + Math.sin(t * 11) * 0.35 * k);
        H.head.rotation.y = Math.sin(t * 0.6 + q.s) * 0.5;
        m.position.y =
          u > 0 && u < 1.2 ? Math.abs(Math.sin((u / 0.4) * Math.PI)) * 0.55 : Math.abs(Math.sin(t * 2.4 + q.s)) * 0.05;
      });
    }
  }
  {
    const N = 5,
      g = new THREE.PlaneGeometry(1, 1),
      S = [];
    for (let i = 0; i < N; i++) {
      const m = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          uniforms: { k: { value: 0 } },
          vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:
            'varying vec2 u;uniform float k;void main(){float a=pow(u.x,3.)*(1.-smoothstep(.0,.5,abs(u.y-.5)))*k;gl_FragColor=vec4(vec3(.85,.95,1.)*a,1.);}',
        }),
      );
      m.userData.noAO = true;
      m.scale.set(46, 1.3, 1);
      m.renderOrder = -6;
      F.add(m);
      S.push(m);
    }
    P.update.push((t, cam) =>
      S.forEach((m, i) => {
        const T = 7 + i * 2.3,
          u = (t + i * 3.1) % T,
          n = Math.floor((t + i * 3.1) / T),
          a = n * 2.4 + i,
          k = u / 1.1;
        m.visible = k < 1;
        if (k > 1) return;
        m.position.set(
          cam.position.x + Math.cos(a) * 300 - k * 130 * Math.sin(a),
          170 - k * 70,
          cam.position.z + Math.sin(a) * 300 + k * 130 * Math.cos(a),
        );
        m.lookAt(cam.position);
        m.rotateZ(-0.42);
        m.material.uniforms.k.value = Math.sin(k * Math.PI) * 1.2;
      }),
    );
  }
  LOD.on = true;
  const far3 = [mk_curl(), cg[1], mk_palm(), mk_bub()];
  LOD.on = false;
  P.hills = makeHills(F, {
    cols: [
      ['#eb947f', '#d8749c', '#a95fb8', '#8463c4', '#a889dc', '#ffd9f2'],
      ['#4fc08a', '#3aa38f', '#3f7fae', '#6a64b8', '#9585d6', '#e6d9ff'],
    ],
    trees: far3,
    n: [420, 520],
  });
  P.hills.traverse((o) => (o.userData.far = 9));
  // ramps, coins, work
  P.ramps = (W.home.ramps || []).filter((r) => !(r.x > 130)).map((r) => ({ ...r }));
  {
    const b = new Build();
    for (const r of P.ramps) {
      const g = new THREE.BufferGeometry(),
        w = r.w / 2,
        L = r.L,
        H = r.H,
        y = 0.05,
        D = r.D,
        K = r.P,
        V8 = [
          [-w, y, 0],
          [w, y, 0],
          [w, H + y, L],
          [-w, H + y, L],
          [-w, y, L + K + D],
          [w, y, L + K + D],
          [-w, H + y, L + K],
          [w, H + y, L + K],
        ],
        tri = [
          [0, 2, 1],
          [0, 3, 2],
          [3, 6, 7],
          [3, 7, 2],
          [6, 4, 5],
          [6, 5, 7],
          [0, 4, 6],
          [0, 6, 3],
          [1, 2, 7],
          [1, 7, 5],
        ],
        ps = [];
      for (const t of tri) for (const k of t) ps.push(...V8[k]);
      g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3));
      g.computeVertexNormals();
      const M = mtx([r.x, 0.02, r.z], [0, r.h, 0]);
      b.add(g, '#8f86d8', M);
      const l = Math.hypot(L, H),
        A = -Math.atan2(H, L);
      for (let i = 0; i < 4; i++)
        b.add(
          ext(
            poly(
              [
                [-w * 0.62, 0],
                [0, 0.5],
                [w * 0.62, 0],
                [w * 0.62, 0.42],
                [0, 0.92],
                [-w * 0.62, 0.42],
              ],
              0.05,
            ),
            0.03,
            0.01,
            1,
          ).rotateX(HP),
          ['#35e0ff', '#7dfff0', '#ffe66b', '#ff9be0'][i],
          M.clone()
            .multiply(mtx([0, y + 0.035, 0], [A, 0, 0]))
            .multiply(mtx([0, 0, 0.5 + (i * (l - 1.1)) / 4])),
          0,
          1,
          'neon',
        );
      for (const s of [1, -1])
        b.add(
          cyl(0.06, 0.06, l, 12),
          '#ffd04a',
          M.clone().multiply(mtx([s * w, y + H / 2 + 0.02, L / 2], [A + HP, 0, 0])),
          0,
          1,
          'neon',
        );
      const l2 = Math.hypot(D, H),
        A2 = Math.atan2(H, D);
      for (let i = 0; i < 3; i++)
        b.add(
          ext(
            poly(
              [
                [-w * 0.62, 0],
                [0, 0.5],
                [w * 0.62, 0],
                [w * 0.62, 0.42],
                [0, 0.92],
                [-w * 0.62, 0.42],
              ],
              0.05,
            ),
            0.03,
            0.01,
            1,
          ).rotateX(HP),
          ['#ffe66b', '#7dfff0', '#ff9be0'][i],
          M.clone()
            .multiply(mtx([0, y + H + 0.035, L + K], [A2, 0, 0]))
            .multiply(mtx([0, 0, l2 - 0.3 - (i * (l2 - 0.9)) / 3], [0, Math.PI, 0])),
          0,
          1,
          'neon',
        );
      for (const s of [1, -1])
        b.add(
          cyl(0.06, 0.06, l2, 12),
          '#ffd04a',
          M.clone().multiply(mtx([s * w, y + H / 2 + 0.02, L + K + D / 2], [A2 + HP, 0, 0])),
          0,
          1,
          'neon',
        ).add(
          cyl(0.06, 0.06, K, 12),
          '#ffd04a',
          M.clone().multiply(mtx([s * w, y + H + 0.02, L + K / 2], [HP, 0, 0])),
          0,
          1,
          'neon',
        );
      b.add(cyl(0.07, 0.07, r.w, 14), '#7dfff0', M.clone().multiply(mtx([0, y + H + 0.02, L], [0, 0, HP])), 0, 1, 'neon').add(
        cyl(0.07, 0.07, r.w, 14),
        '#ff9be0',
        M.clone().multiply(mtx([0, y + H + 0.02, L + K], [0, 0, HP])),
        0,
        1,
        'neon',
      );
    }
    F.add(b.mesh());
  }
  P.bins = [
    [loop, 14, -1],
    [loop, 40, 1],
    [loop, 100, -1],
    [loop, 118, 1],
    [loop, 158, -1],
    [loop, 186, 1],
    [loop, 205, -1],
    [loop, 250, 1],
    [mid, 18, 1],
    [mid, 42, -1],
    [loop, 28, -1],
    [loop, 172, 1],
    [far, 44, -1],
    [far, 78, 1],
    [far, 118, -1],
    [far, 146, 1],
    [far, 176, -1],
    [isle, 20, -1],
    [isle, 84, 1],
    [isle, 118, -1],
    [isle, 160, 1],
    [isle, 206, -1],
    [isle, 250, 1],
    [isle, 292, -1],
    [isle, 336, 1],
    [imid, 20, 1],
    [imid, 38, -1],
  ].map((a) => W.at(...a));
  P.litter = [
    [loop, 26, 1],
    [loop, 62, -1],
    [loop, 92, 1],
    [loop, 110, -1],
    [loop, 148, 1],
    [loop, 176, -1],
    [loop, 196, 1],
    [loop, 262, -1],
    [mid, 30, -1],
    [mid, 12, 1],
    [far, 60, 1],
    [far, 98, -1],
    [far, 132, 1],
    [far, 162, -1],
    [isle, 34, 1],
    [isle, 96, -1],
    [isle, 140, -1],
    [isle, 190, 1],
    [isle, 230, -1],
    [isle, 270, 1],
    [isle, 318, 1],
    [imid, 30, 1],
  ].map((a) => W.at(...a, 3.6));
  P.smash = [
    ['gems', 14, 35.3],
    ['gems', -34, -36.4],
    ['gems', 53.8, 3.6],
    ['gems', 86, 24.3],
    ['gems', -56, 158.2],
    ['gems', 28.4, 174.8],
    ['rocks', 38, 24.3],
    ['rocks', -46.4 + 4.2, 11.5],
    ['rocks', 98, -36],
    ['rocks', 73.6, 206],
    ['rocks', -30, 230.4],
    ['slime', 6.4, 20.5],
    ['slime', -8, -24.3],
    ['slime', 62, -35.9],
    ['slime', 8.4, 184],
    ['slime', -58.6, 190],
    ['eggs', -43, 157.6],
    ['eggs', 47.4, 230.6],
    ['eggs', 24, 230.4],
    ['stars', 33.5, 35.2],
    ['stars', -53.8, 20],
    ['stars', 121.4, 12],
    ['stars', 73.4, 190],
  ];
  P.boxes.push({ x: 59, z: -20.9, hx: 6.2, hz: 2.9 });
  leafLod(F, [], P.update);
  return P;
}
// ---------- rubbish of the planet
const B = (f) => {
  let m;
  return () => (m ||= f(new Build()).mesh()).clone();
};
export const SPACE_LITTER = [
  B((b) =>
    b
      .add(
        lathe(
          [
            [0, 0],
            [0.1, 0],
            [0.13, 0.03],
            [0.13, 0.3],
            [0.1, 0.34],
            [0, 0.33],
          ],
          24,
        ),
        '#7dff9a',
      )
      .add(torus(0.132, 0.014, 6.3, 24, 8), '#4a4684', [0, 0.1, 0], [HP, 0, 0])
      .add(ball(0.045, 2), '#241a2c', [0.045, 0.22, 0.115])
      .add(ball(0.045, 2), '#241a2c', [-0.045, 0.22, 0.115])
      .add(cyl(0.09, 0.09, 0.02, 20), '#dfe4ea', [0, 0.335, 0], 0, 1, 'metal'),
  ),
  B((b) => {
    const s = new THREE.Shape(),
      n = 9;
    for (let i = 0; i < n * 4; i++) {
      const a = (i / (n * 4)) * 6.2832,
        r = i % 4 < 2 ? 0.22 : 0.16;
      i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0);
    }
    const h = new THREE.Path();
    h.absarc(0, 0, 0.07, 0, 6.2832, true);
    s.holes.push(h);
    return b
      .add(ext(s, 0.09, 0.015, 2, 20), '#ffb347', [0, 0.2, 0], [0.4, 0.2, 0])
      .add(torus(0.1, 0.02, 6.3, 24, 8), '#ff7a2a', [0, 0.2, 0.02], [0.4, 0.2, 0]);
  }),
  B((b) =>
    b
      .add(ROCK(0.19, 3, 0), ['#6a4f9c', '#b08ae0'], [0, 0.16, 0], 0, [1.15, 0.9, 1], 'matte')
      .add(ball(0.05, 2), '#7dfff0', [0.1, 0.22, 0.13], 0, 1, 'neon')
      .add(ball(0.035, 2), '#7dfff0', [-0.09, 0.14, 0.15], 0, 1, 'neon'),
  ),
  B((b) =>
    b
      .add(
        lathe(
          [
            [0, 0],
            [0.2, 0.05],
            [0.25, 0.12],
            [0.24, 0.13],
            [0.18, 0.07],
            [0, 0.03],
          ],
          30,
        ),
        '#fbf8ff',
        [0, 0.16, 0],
        [0.8, 0, 0],
      )
      .add(cyl(0.012, 0.012, 0.2, 8), '#8f86d8', [0, 0.24, 0.09], [0.8, 0, 0])
      .add(ball(0.03, 2), '#ff6fae', [0, 0.31, 0.16], 0, 1, 'neon')
      .add(box(0.12, 0.14, 0.12, 0.03), '#ff8a4a', [0, 0.07, -0.03]),
  ),
  B((b) => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.2832 + HP,
        r = i % 2 ? 0.1 : 0.23;
      i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(0, r);
    }
    s.closePath();
    return b.add(ext(s, 0.1, 0.03, 3), '#ffe66b', [0, 0.22, 0], [0.3, 0.3, 0.1], 1, 'jelly');
  }),
  B((b) =>
    b
      .add(box(0.3, 0.26, 0.26, 0.06, 4), '#c9d2de', [0, 0.15, 0])
      .add(ball(0.05, 2), '#7dfff0', [0.07, 0.18, 0.13], 0, 1, 'neon')
      .add(ball(0.05, 2), '#ff6fae', [-0.07, 0.18, 0.13], 0, 1, 'neon')
      .add(cyl(0.012, 0.012, 0.12, 8), '#4a4684', [0, 0.33, 0])
      .add(ball(0.028, 2), '#ffd04a', [0, 0.4, 0], 0, 1, 'neon'),
  ),
];
// a capsule instead of a bin: the same hinge, eyes and handle, so every vehicle can empty it
export function makePod(color, dark) {
  const g = new THREE.Group(),
    b = new Build();
  b.add(
    lathe(
      [
        [0, 0.16],
        [0.2, 0.16],
        [0.27, 0.22],
        [0.315, 0.42],
        [0.33, 0.7],
        [0.325, 0.97],
        [0.335, 1.0],
        [0.325, 1.03],
        [0.275, 1.03],
        [0.265, 0.98],
        [0.2, 0.92],
        [0, 0.92],
      ],
      40,
    ),
    '#fbf8ff',
  )
    .add(
      lathe(
        [
          [0.318, 0.44],
          [0.336, 0.46],
          [0.341, 0.7],
          [0.338, 0.8],
          [0.32, 0.82],
        ],
        40,
      ),
      color,
    )
    .add(torus(0.332, 0.022, 6.2832, 44, 10), '#ffd04a', [0, 1.0, 0], [HP, 0, 0])
    .add(torus(0.29, 0.02, 6.2832, 40, 8), '#7dfff0', [0, 0.27, 0], [HP, 0, 0], 1, 'neon')
    .add(cyl(0.12, 0.12, 0.05, 26, 0.01), ['#2c7f9e', '#b9f0ff'], [-0.325, 0.63, 0], [0, 0, HP], 1, 'window')
    .add(torus(0.125, 0.022, 6.2832, 26, 8), dark, [-0.33, 0.63, 0], [0, HP, 0]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 6.2832 + 0.5;
    b.add(
      tube(
        [
          [Math.cos(a) * 0.2, 0.3, Math.sin(a) * 0.2],
          [Math.cos(a) * 0.34, 0.2, Math.sin(a) * 0.34],
          [Math.cos(a) * 0.37, 0.04, Math.sin(a) * 0.37],
        ],
        0.03,
        10,
        10,
      ),
      dark,
    ).add(cyl(0.07, 0.08, 0.035, 18, 0.01), '#4a4684', [Math.cos(a) * 0.37, 0.02, Math.sin(a) * 0.37]);
  }
  g.add(b.mesh());
  const lid = new THREE.Group();
  lid.position.set(0.33, 1.05, 0);
  g.add(lid);
  const l = new Build()
    .add(
      lathe(
        [
          [0, 0.2],
          [0.12, 0.185],
          [0.24, 0.12],
          [0.315, 0.03],
          [0.325, 0],
          [0, 0],
        ].reverse(),
        40,
      ),
      color,
      [-0.33, 0, 0],
    )
    .add(cyl(0.018, 0.014, 0.16, 10), dark, [-0.33, 0.26, 0])
    .add(ball(0.045, 2), '#ff6fae', [-0.33, 0.36, 0], 0, 1, 'neon');
  for (const z of [0.13, -0.13])
    l.add(ball(0.105, 3), '#ffffff', [-0.53, 0.14, z])
      .add(ball(0.058, 3), '#22252c', [-0.605, 0.155, z * 0.95])
      .add(ball(0.02, 1), '#ffffff', [-0.655, 0.18, z * 0.95 + 0.015]);
  lid.add(l.mesh());
  g.userData = { lid };
  return g;
}
// half a shell with a zigzag edge and an inner side
const eggHalf = (top) => {
  const R = (y) => 0.34 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 0.36) / (y < 0.36 ? 0.37 : 0.47), 2))),
    n = 44,
    m = 14,
    p = [],
    at = (i, j, k) => {
      const a = (i / n) * 6.2832,
        e = 0.36 + (i % 4 === 0 ? 0.05 : i % 4 === 2 ? -0.05 : 0),
        t = j / m,
        y = top ? lerp(e, 0.83, 1 - (1 - t) * (1 - t)) : lerp(-0.01, e, t * t),
        r = Math.max(0.002, R(y) - k);
      return [Math.cos(a) * r, y - (top ? 0.36 : 0) - (top ? k * t : -k * (1 - t)), Math.sin(a) * r];
    },
    q = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      q(at(i, j, 0), at(i, j + 1, 0), at(i + 1, j + 1, 0), at(i + 1, j, 0));
      q(at(i, j, 0.025), at(i + 1, j, 0.025), at(i + 1, j + 1, 0.025), at(i, j + 1, 0.025));
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return toCreasedNormals(g, 0.9);
};
const memo = {},
  G = (k, f) => (memo[k] ||= f()).clone();
export const SPACE_KIND = {
  gems: (v) => {
    const c = CC[v % 4],
      P = [];
    [
      [0, 0, 0.3, 1.7],
      [-0.55, 0.1, 0.22, 1.1],
      [0.55, -0.1, 0.22, 1.2],
      [0.1, 0.55, 0.2, 0.9],
      [-0.15, -0.55, 0.2, 1.0],
      [0.6, 0.5, 0.17, 0.7],
    ].forEach(([x, z, r, h], i) =>
      P.push([
        G('gm' + (v % 4) + i, () => new Build().add(gem(r, h, 5 + (i % 3)), c, [0, 0, 0], 0, 1, 'cry').mesh()),
        x,
        0,
        z,
        { half: [r * 0.8, h / 2, r * 0.8], mass: 0.4, bounce: 0.3 },
        1,
      ]),
    );
    return P;
  },
  rocks: () => {
    const P = [];
    [
      [-0.7, 0, 0, 0.52],
      [0.6, 0, 0.1, 0.58],
      [0, 0.85, 0, 0.46],
      [0.1, 0, -0.8, 0.4],
    ].forEach(([x, y, z, r], i) =>
      P.push([
        G('rk' + i, () =>
          new Build()
            .add(ROCK(r, i * 2 + 1, 0), ['#7a5aa8', '#c49ae8'], [0, r * 0.92, 0], 0, 1, 'matte')
            .add(ball(r * 0.16, 2), '#7dfff0', [r * 0.5, r * 1.2, r * 0.72], 0, 1, 'neon')
            .mesh(),
        ),
        x,
        y,
        z,
        { r: r * 0.95, mass: 1, damp: 0.25, bounce: 0.35 },
        1,
      ]),
    );
    return P;
  },
  slime: (v) => {
    const c = [
        ['#3fd06a', '#b8ffb0'],
        ['#ff5fb4', '#ffc4e6'],
        ['#35c8e8', '#c4f8ff'],
      ][v % 3],
      P = [];
    for (let i = 0; i < 7; i++) {
      const r = [0.52, 0.36, 0.34, 0.3, 0.3, 0.26, 0.22][i],
        a = i * 2.4,
        q = i ? 0.62 : 0;
      P.push([
        G('sl' + (v % 3) + i, () => {
          const b = new Build().add(ball(r, 4), c, [0, r * 0.85, 0], 0, [1, 0.88, 1], 'jelly');
          if (i < 3)
            b.add(ball(r * 0.24, 3), '#ffffff', [r * 0.32, r * 1.1, r * 0.78])
              .add(ball(r * 0.24, 3), '#ffffff', [-r * 0.32, r * 1.1, r * 0.78])
              .add(ball(r * 0.13, 2), '#241a2c', [r * 0.33, r * 1.1, r * 0.97])
              .add(ball(r * 0.13, 2), '#241a2c', [-r * 0.33, r * 1.1, r * 0.97]);
          return b.mesh();
        }),
        Math.cos(a) * q,
        i === 6 ? 0.8 : 0,
        Math.sin(a) * q,
        { r: r * 0.86, mass: 0.3, bounce: 0.86, damp: 0.12 },
        1,
      ]);
    }
    return P;
  },
  eggs: (v) => {
    const P = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257,
        c = [
          ['#ffe08a', '#ff8a4a'],
          ['#b8f5ff', '#5bbdf0'],
          ['#ffc4e0', '#ff6fae'],
          ['#d8ffc0', '#4fc06a'],
          ['#e3ccff', '#8a5cf0'],
        ][i],
        X = Math.cos(a) * 0.6,
        Z = Math.sin(a) * 0.6;
      for (const top of [0, 1])
        P.push([
          G('eg' + i + top, () => {
            const A = new THREE.Color(c[0]),
              D = new THREE.Color(c[1]);
            return new Build()
              .tint(
                eggHalf(top),
                (x, y, z) => {
                  y += top * 0.36;
                  return Math.sin(x * 14 + y * 9) * Math.sin(z * 14 - y * 8) > 0.4 ? D : A;
                },
                0,
                0,
                1,
                'paint',
              )
              .mesh();
          }),
          X,
          top ? 0.36 : 0,
          Z,
          { half: [0.22, 0.15, 0.22], mass: 0.25, bounce: 0.3, damp: 0.35 },
          top ? 1 : 2,
        ]);
      P.push([
        G('eyk', () => new Build().add(ball(0.15, 3), '#ffb52e', [0, 0.1, 0], 0, [1.1, 0.72, 1.1], 'gloss').mesh()),
        X,
        0.2,
        Z,
        { half: [0.14, 0.09, 0.14], mass: 0.3, damp: 0.5 },
        0,
      ]);
    }
    return P;
  },
  stars: (v) =>
    ['#ffe66b', '#7dfff0', '#ff9be0', '#ffd04a', '#b8ffb0', '#ffffff', '#c4a8ff'].map((c, i) => {
      const a = i * 0.9;
      return [
        G('st' + c, () => {
          const s = new THREE.Shape();
          for (let k = 0; k < 10; k++) {
            const q = (k / 10) * 6.2832 + HP,
              r = k % 2 ? 0.17 : 0.38;
            k ? s.lineTo(Math.cos(q) * r, Math.sin(q) * r) : s.moveTo(0, r);
          }
          s.closePath();
          return new Build().add(ext(s, 0.14, 0.05, 3), c, 0, 0, 1, 'neon').mesh();
        }),
        Math.cos(a) * 0.5,
        1.2 + (i % 3) * 0.55,
        Math.sin(a) * 0.5,
        'fly',
        1,
      ];
    }),
};
