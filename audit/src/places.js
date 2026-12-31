import { vp } from './view.js';
// Places other than the seaside town, the seasons, and everything that can be driven into.
import { shape } from './models.js';
import { offPress } from './press.js';
import { breakable } from './breaks.js';
import {
  THREE,
  MAT,
  Build,
  poly,
  ext,
  side,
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
  rnd,
  rr,
  pick,
  ground,
  tex,
} from './kit.js';
import { plant } from './trees.js';
import { village, VIL_SMASH } from './village.js';
import { makeCow, makeSheep, makeHen, makePen } from './herd.js';
import { bridge, vil, vmid, leafLod, loop, mid, ribbon, kerbMap, nearest, A, B, RW, SW, DUMP, WASH, SEA } from './world.js';

// ---------- winter: every shared material can grow snow on whatever faces up
export const SNOW = { value: 0 };
const VH = '#include <common>\nvarying float vSn;varying vec3 vSw;',
  VB =
    '#include <beginnormal_vertex>\n#ifdef USE_SKINNING\n mat4 sbm=getBoneMatrix(skinIndex.x);vSn=normalize(mat3(sbm)*objectNormal).y; vSw=(sbm*vec4(position,1.)).xyz;\n#elif defined(USE_INSTANCING)\n vSn=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal).y; vSw=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;\n#else\n vSn=normalize(mat3(modelMatrix)*objectNormal).y; vSw=(modelMatrix*vec4(position,1.)).xyz;\n#endif';
export function snowy(m, k = 1, road = 0) {
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    old?.call(m, s, r);
    s.uniforms.uSnow = SNOW;
    s.vertexShader = s.vertexShader.replace('#include <common>', VH).replace('#include <beginnormal_vertex>', VB);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying float vSn;varying vec3 vSw;uniform float uSnow;float sh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float sno(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+vec2(1,1)),f.x),f.y);}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\n{float n=sno(vSw.xz*.55)*.6+sno(vSw.xz*1.9)*.4;float k=${road ? 'smoothstep(.52,.74,n)*.62' : 'smoothstep(.22,.62,vSn+(n-.5)*.35)'}*${k.toFixed(2)}*uSnow;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.945,1.),k);}`,
      );
  };
  m.customProgramCacheKey = () => 'snow' + k + road;
  m.needsUpdate = true;
}
export function dress() {
  for (const k of ['paint', 'matte', 'leaf']) snowy(MAT[k], k === 'leaf' ? 0.62 : 1);
  for (const k in ground.t) snowy(ground.t[k], 1, k === 'road' ? 1 : 0);
}

// ---------- things that fly apart when the truck drives into them
const at0 = (m, x, y, z, r = 0) => {
  m.position.set(x, y, z);
  m.rotation.y = r;
  return m;
};
const memo = {},
  G = (k, f) => {
    const m = (memo[k] ||= f());
    return m.clone();
  };
const fruit = (c) =>
  G('fr' + c, () =>
    new Build()
      .add(ball(0.17, 2), c, [0, 0.17, 0])
      .add(cyl(0.012, 0.012, 0.09, 5), '#6b4a2a', [0, 0.37, 0])
      .blade([0, 0.35, 0], [0.8, 0.5, 0.2], 0.15, 0.05, '#4aa53a')
      .mesh(),
  );
const pumpkin = () =>
  G('pum', () => {
    const b = new Build();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.2832;
      b.add(ball(0.2, 2), ['#e86f12', '#ff9d35'], [Math.cos(a) * 0.19, 0.25, Math.sin(a) * 0.19], [0, -a, 0], [1, 1.2, 0.72]);
    }
    b.add(
      tube(
        [
          [0, 0.42, 0],
          [0.02, 0.54, 0],
          [0.09, 0.6, 0.02],
        ],
        0.035,
        7,
        8,
      ),
      '#4f8a36',
    );
    return b.mesh();
  });
const crate = () =>
  G('crt', () => {
    const b = new Build().add(box(0.86, 0.86, 0.86, 0.04), '#d9a05b', [0, 0.43, 0]);
    for (const a of [0, 1.5708, 3.1416, 4.7124])
      for (const y of [0.07, 0.79])
        b.add(box(0.9, 0.14, 0.05, 0.02), '#b97c3a', new THREE.Matrix4().makeRotationY(a).multiply(mtx([0, y, 0.43])));
    for (const a of [0, 3.1416])
      b.add(
        box(0.13, 0.72, 0.05, 0.02),
        '#b97c3a',
        new THREE.Matrix4().makeRotationY(a).multiply(mtx([0, 0.43, 0.43], [0, 0, 0.78])),
      );
    return b.mesh();
  });
const plank = () =>
  G('plk', () =>
    new Build()
      .add(box(0.88, 0.07, 0.2, 0.02), '#d9a05b', [0, 0.035, 0])
      .add(box(0.1, 0.09, 0.2, 0.02), '#b97c3a', [0.36, 0.04, 0])
      .mesh(),
  );
const gift = (i) =>
  G('gift' + (i % 5), () => {
    const [c, r] = [
        ['#e5342b', '#ffe066'],
        ['#37a7f0', '#ffffff'],
        ['#4cc04a', '#ff5f6d'],
        ['#a77be0', '#ffe066'],
        ['#ffb703', '#e5342b'],
      ][i % 5],
      b = new Build()
        .add(box(0.62, 0.5, 0.62, 0.05, 3), c, [0, 0.25, 0])
        .add(box(0.68, 0.13, 0.68, 0.04, 3), c, [0, 0.5, 0])
        .add(box(0.14, 0.58, 0.69, 0.02), r, [0, 0.29, 0])
        .add(box(0.69, 0.58, 0.14, 0.02), r, [0, 0.29, 0]);
    for (const s of [1, -1]) b.add(torus(0.11, 0.035, 6.2832, 16, 7), r, [s * 0.12, 0.66, 0], [0.3, 0, s * 0.5]);
    return b.add(ball(0.055, 2), r, [0, 0.61, 0]).mesh();
  });
const bale = () =>
  G('bale', () => {
    const b = new Build().add(
      cyl(0.62, 0.62, 1.05, 24, 0.06),
      ['#d9a63c', '#f3cf6a'],
      [0, 0.62, 0],
      [Math.PI / 2, 0, 0],
      1,
      'matte',
    );
    for (const s of [1, -1])
      for (let r = 1; r < 5; r++) b.add(torus(r * 0.125, 0.018, 6.2832, 24, 5), '#c08c2c', [0, 0.62, s * 0.53]);
    for (let i = 0; i < 90; i++) {
      const a = rnd() * 6.283;
      b.blade(
        [Math.cos(a) * 0.6, 0.62 + Math.sin(a) * 0.6, rr(-0.45, 0.45)],
        [Math.cos(a) * 0.5 + rr(-0.4, 0.4), Math.sin(a) * 0.5, rr(-1, 1)],
        0.22,
        0.02,
        pick(['#f7d97c', '#e6b94c', '#cf9a34']),
      );
    }
    return b.mesh();
  });
const snowball = (r) => G('sb' + r, () => new Build().add(ball(r, 3), ['#dfeaf7', '#ffffff'], [0, r, 0], 0, 1, 'matte').mesh());
const pear = '#8fc93a',
  app = '#e5342b',
  ora = '#ff8f1a';
const stallTop = (c) =>
  G('stt' + c, () => {
    const b = new Build();
    for (const x of [1.55, -1.55]) for (const z of [0.7, -0.7]) b.add(cyl(0.05, 0.05, 1.75, 8), '#ffffff', [x, -0.85, z]);
    for (let i = 0; i < 9; i++)
      b.add(box(0.42, 0.06, 2.2, 0.02), i % 2 ? '#ffffff' : c, [-1.68 + i * 0.42, 0.05, 0.1], [0.2, 0, 0]).add(
        ball(0.21, 2),
        i % 2 ? '#ffffff' : c,
        [-1.68 + i * 0.42, -0.18, 1.19],
        0,
        [1, 1, 0.15],
      );
    b.add(box(3.3, 0.09, 0.09, 0.03), '#ffffff', [0, -0.05, 0.7]).add(box(3.3, 0.09, 0.09, 0.03), '#ffffff', [0, 0.1, -0.7]);
    return b.mesh();
  });
const stallTable = () =>
  G('sttb', () => {
    const b = new Build()
      .add(box(3.3, 0.8, 1.25, 0.07), '#d9a05b', [0, 0.4, 0])
      .add(box(3.5, 0.1, 1.5, 0.04), '#f3c98a', [0, 0.84, 0]);
    for (let i = 0; i < 7; i++) b.add(box(0.06, 0.7, 0.03, 0.01), '#b97c3a', [-1.4 + i * 0.467, 0.4, 0.64]);
    return b.mesh();
  });
const tray = () =>
  G('tray', () => {
    const b = new Build().add(box(0.95, 0.06, 0.95, 0.02), '#b97c3a', [0, 0.03, 0]);
    for (const s of [1, -1])
      b.add(box(0.95, 0.2, 0.06, 0.02), '#c98b48', [0, 0.1, s * 0.46]).add(box(0.06, 0.2, 0.95, 0.02), '#c98b48', [
        s * 0.46,
        0.1,
        0,
      ]);
    return b.mesh();
  });

// each kind: list of parts [mesh, x, y, z, physics, collectable?]
export const KIND = {
  plank: () => plank(),
  stall: (v) => {
    const c = ['#ff5f6d', '#37a7f0', '#ffc21f'][v % 3],
      P = [
        [stallTable(), 0, 0, 0, { half: [1.6, 0.43, 0.62], mass: 4 }],
        [stallTop(c), 0, 2.62, 0, { half: [1.7, 0.12, 1.0], mass: 1.2 }, 0, 1],
      ];
    [app, ora, pear].forEach((f, k) => {
      P.push([tray(), -1.1 + k * 1.1, 0.9, 0, { half: [0.47, 0.1, 0.47], mass: 0.6 }]);
      for (let i = 0; i < 10; i++)
        P.push([
          fruit(f),
          -1.1 + k * 1.1 + (i < 9 ? ((i % 3) - 1) * 0.29 : 0),
          0.97 + (i === 9 ? 0.24 : 0),
          i < 9 ? (Math.floor(i / 3) - 1) * 0.29 : 0,
          { r: 0.17, mass: 0.12, bounce: 0.45, damp: 0.3 },
          1,
        ]);
    });
    return P;
  },
  crates: () => {
    const P = [];
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 3 - r; i++)
        P.push([
          crate(),
          (i - (2 - r) / 2) * 0.93,
          r * 0.87,
          0,
          { half: [0.43, 0.43, 0.43], mass: 0.8 },
          (r + i) % 2 ? 0 : 'break',
        ]);
    return P;
  },
  pumpkins: () => {
    const P = [];
    for (let i = 0; i < 7; i++)
      P.push([
        pumpkin(),
        (i < 4 ? i - 1.5 : i - 5) * 0.82,
        i < 4 ? 0 : 0.5,
        i < 4 ? 0 : 0.05,
        { r: 0.3, mass: 0.5, damp: 0.3, bounce: 0.2 },
        1,
      ]);
    return P;
  },
  gifts: () => {
    const P = [];
    [
      [-0.75, 0, 0],
      [0, 0, 0.1],
      [0.75, 0, 0],
      [-0.4, 0.57, 0],
      [0.38, 0.57, 0.05],
      [0, 1.14, 0],
    ].forEach((q, i) => P.push([gift(i), ...q, { half: [0.32, 0.28, 0.32], mass: 0.35 }, 2]));
    return P;
  },
  bales: () => {
    const P = [];
    [
      [-0.7, 0, 0],
      [0.7, 0, 0],
      [0, 1.08, 0],
    ].forEach((q) => P.push([bale(), ...q, { r: 0.62, mass: 1.2, damp: 0.35 }]));
    return P;
  },
  snowman: () => {
    const h = G('smh', () => {
        const b = new Build()
          .add(ball(0.34, 3), ['#e4eefa', '#ffffff'], [0, 0.34, 0], 0, 1, 'matte')
          .add(new THREE.ConeGeometry(0.055, 0.36, 10).rotateX(Math.PI / 2), '#ff7a1a', [0, 0.34, 0.46])
          .both(ball(0.045, 2), '#22252c', [0.12, 0.45, 0.3])
          .add(cyl(0.36, 0.36, 0.05, 22, 0.015), '#2b3040', [0, 0.63, 0])
          .add(cyl(0.22, 0.24, 0.34, 22, 0.03), '#2b3040', [0, 0.8, 0])
          .add(cyl(0.245, 0.245, 0.08, 22), '#e5342b', [0, 0.7, 0]);
        for (let i = 0; i < 5; i++) b.add(ball(0.022, 1), '#22252c', [-0.12 + i * 0.06, 0.22 - (i % 4 ? 0.025 : 0), 0.315]);
        return b.mesh();
      }),
      m = G('smm', () => {
        const b = new Build().add(ball(0.48, 3), ['#dfeaf7', '#ffffff'], [0, 0.48, 0], 0, 1, 'matte');
        for (let i = 0; i < 3; i++) b.add(ball(0.05, 2), '#22252c', [0, 0.32 + i * 0.17, 0.46 - Math.abs(i - 1) * 0.03]);
        b.add(torus(0.33, 0.085, 6.2832, 26, 8), '#e5342b', [0, 0.9, 0], [1.571, 0, 0]).add(
          box(0.16, 0.5, 0.06, 0.025),
          '#e5342b',
          [0.16, 0.66, 0.43],
          [0, 0.3, -0.1],
        );
        for (const s of [1, -1])
          b.add(
            tube(
              [
                [s * 0.42, 0.6, 0],
                [s * 0.75, 0.8, 0.05],
                [s * 1.0, 0.98, 0.05],
              ],
              0.025,
              6,
              8,
            ),
            '#7a4f2c',
          ).add(
            tube(
              [
                [s * 0.8, 0.84, 0.05],
                [s * 0.95, 0.83, 0.12],
              ],
              0.016,
              5,
              4,
            ),
            '#7a4f2c',
          );
        return b.mesh();
      });
    return [
      [snowball(0.62), 0, 0, 0, { r: 0.62, mass: 1 }],
      [m, 0, 1.1, 0, { r: 0.48, mass: 0.6 }],
      [h, 0, 1.92, 0, { r: 0.34, mass: 0.3 }],
    ];
  },
  hydrant: () => [
    [
      G('hyd', () => {
        const g = new THREE.Group(),
          h = shape('hyd');
        h.scale.setScalar(1.5);
        g.add(h);
        return g;
      }),
      0,
      0,
      0,
      { half: [0.2, 0.5, 0.2], mass: 0.8 },
      2,
    ],
  ],
  leaves: () => [
    [
      G('lvs', () => {
        const b = new Build();
        b.add(ball(1, 2), ['#b9571b', '#e58a2a'], [0, 0, 0], 0, [1.15, 0.62, 1.0], 'matte');
        for (let i = 0; i < 420; i++) {
          const y = rnd(),
            a = rnd() * 6.283,
            r = Math.sqrt(1 - y * y);
          b.blade(
            [Math.cos(a) * r * 1.15, y * 0.62, Math.sin(a) * r],
            [Math.cos(a) * 0.7 + rr(-0.7, 0.7), y * 0.6 + rr(-0.3, 0.3), Math.sin(a) * 0.7 + rr(-0.7, 0.7)],
            rr(0.2, 0.34),
            0.09,
            pick(['#ffb53a', '#f07f22', '#e0502a', '#ffd35c', '#c8651f']),
          );
        }
        return b.mesh();
      }),
      0,
      0,
      0,
      null,
    ],
  ],
  hay: () => [
    [
      G('hay', () => {
        const b = new Build();
        b.add(
          lathe(
            [
              [0, 0],
              [1.25, 0],
              [1.35, 0.4],
              [1.2, 1.1],
              [0.75, 1.8],
              [0.2, 2.25],
              [0, 2.3],
            ],
            22,
          ),
          ['#cf9a34', '#f0c862'],
          0,
          0,
          1,
          'matte',
        );
        for (let i = 0; i < 620; i++) {
          const y = rnd() * 2.2,
            a = rnd() * 6.283,
            r = y < 0.4 ? 1.27 + y * 0.2 : 1.35 * Math.sqrt(Math.max(0.02, 1 - Math.pow((y - 0.3) / 2.05, 1.7)));
          b.blade(
            [Math.cos(a) * r, y, Math.sin(a) * r],
            [Math.cos(a) * 0.6 + rr(-0.5, 0.5), rr(-1, 0.2), Math.sin(a) * 0.6 + rr(-0.5, 0.5)],
            rr(0.3, 0.5),
            0.025,
            pick(['#f7d97c', '#e6b94c', '#cf9a34', '#ffe9a0']),
          );
        }
        return b.mesh();
      }),
      0,
      0,
      0,
      null,
    ],
  ],
  balloons: (v) => [
    [
      G('bwt', () =>
        new Build()
          .add(
            lathe(
              [
                [0, 0],
                [0.26, 0],
                [0.3, 0.08],
                [0.27, 0.3],
                [0.12, 0.4],
                [0.1, 0.44],
                [0.17, 0.52],
                [0, 0.5],
              ],
              28,
            ),
            ['#e0563f', '#ff8a6a'],
          )
          .add(torus(0.115, 0.022, 6.2832, 24, 8), '#ffe066', [0, 0.425, 0], [Math.PI / 2, 0, 0])
          .mesh(),
      ),
      0,
      0,
      0,
      { half: [0.25, 0.24, 0.25], mass: 0.9 },
      0,
    ],
    ...['#ff5f6d', '#ffc21f', '#4cd07d', '#37a7f0', '#a77be0', '#ff8ac0', '#ff9d2e'].map((c, i) => {
      const a = i * 0.9;
      const X = Math.cos(a) * 0.42,
        Y = 2.5 + (i % 3) * 0.5,
        Z = Math.sin(a) * 0.42;
      return [
        G('bal' + c, () =>
          new Build()
            .add(
              loft(
                [
                  [0, -0.42, 0, 0.02, 0.02],
                  [0, -0.36, 0, 0.09, 0.09],
                  [0, -0.1, 0, 0.3, 0.3],
                  [0, 0.14, 0, 0.35, 0.35],
                  [0, 0.36, 0, 0.22, 0.22],
                  [0, 0.43, 0, 0.02, 0.02],
                ],
                18,
              ),
              c,
            )
            .add(new THREE.ConeGeometry(0.05, 0.08, 6), c, [0, -0.44, 0])
            .add(
              tube(
                [
                  [0, -0.46, 0],
                  [-X * 0.25, lerp(-0.46, 0.46 - Y, 0.35), -Z * 0.25],
                  [-X * 0.95, 0.75 - Y, -Z * 0.95],
                  [-X, 0.44 - Y, -Z],
                ],
                0.01,
                5,
                18,
              ),
              '#ffffff',
            )
            .mesh(),
        ),
        Math.cos(a) * 0.42,
        2.5 + (i % 3) * 0.5,
        Math.sin(a) * 0.42,
        'fly',
        1,
      ];
    }),
  ],
};

// ---------- farm: same road plan, a completely different place
export function buildFarm(W, scene) {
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
    paths: { loop, mid, bridge, vil, vmid },
    wood: true,
    breaks: [],
    lamps: [],
    smash: [],
  };
  const flat = (g, c, y, k = 'sand', s = 7) => {
      const m = ground(g, c, y, k, s);
      F.add(m);
      return m;
    },
    circ = (r, x, z, sx = 1, sz = 1) =>
      new THREE.CircleGeometry(r, 44)
        .rotateX(-Math.PI / 2)
        .scale(sx, 1, sz)
        .translate(x, 0, z);
  {
    const g = new THREE.PlaneGeometry(520, 240, 104, 48).rotateX(-Math.PI / 2).translate(30, 0, SEA - 120),
      Q = g.attributes.position,
      C = new Float32Array(Q.count * 3),
      c = new THREE.Color(),
      a = new THREE.Color('#8fcb3a'),
      b = new THREE.Color('#c3e25c');
    for (let i = 0; i < Q.count; i++) {
      const x = Q.getX(i),
        z = Q.getZ(i);
      c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * 0.07 + z * 0.05) * Math.cos(z * 0.11));
      C.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    F.add(ground(g, '#fff', 0, 'grass', 5));
  }
  const DIRT = '#dba566',
    DK = '#c48a4c';
  flat(ribbon(loop, -RW - 0.8, RW + 0.8, true), DK, 0.03, 'road', 9);
  flat(ribbon(mid, -RW - 0.7, RW + 0.7), DK, 0.031, 'road', 9);
  flat(ribbon(loop, -RW, RW, true), DIRT, 0.045, 'road', 9);
  flat(ribbon(mid, -RW, RW), DIRT, 0.046, 'road', 9);
  for (const s of [-1, 1]) {
    flat(ribbon(loop, s * 2.1 - 0.5, s * 2.1 + 0.5, true), '#c99355', 0.052, 'road', 9);
    flat(ribbon(mid, s * 2.1 - 0.5, s * 2.1 + 0.5), '#c99355', 0.053, 'road', 9);
  }
  const pad = (x0, z0, x1, z1) =>
    new THREE.ShapeGeometry(
      poly(
        [
          [x0, -z0],
          [x0, -z1],
          [x1, -z1],
          [x1, -z0],
        ],
        1.5,
      ),
      8,
    ).rotateX(-Math.PI / 2);
  flat(pad(DUMP.x - 13, -60, DUMP.x + 13, -32), '#e6c79a', 0.034, 'pave', 4.4);
  flat(pad(-75, WASH.z - 8, -45, WASH.z + 8), '#e6c79a', 0.035, 'pave', 4.4);
  P.kerb = kerbMap([]);
  // fields: ploughed soil with rows of crops
  const free = [
    [-25, 36.5, 7, 3.4],
    [4.4, -37.6, 6, 3.2],
    [-29.5, -9, 11.3, 12.8],
    [-5.8, -42.8, 3.8, 4.9],
    [-13.4, 13, 5.3, 7.2],
  ];
  const field = (x, z, w, d, soil, mk, sx, sz, sh = false) => {
    flat(new THREE.PlaneGeometry(w + 1.2, d + 1.2).rotateX(-Math.PI / 2).translate(x, 0, z), soil, 0.02, 'sand', 3);
    const r = new Build().add(cyl(0.34, 0.34, d, 7), soil, [0, -0.18, 0], [Math.PI / 2, 0, 0], 1, 'matte'),
      L = [],
      R = [];
    for (let i = 0; i <= w / sx; i++) {
      R.push([x - w / 2 + i * sx, z]);
      for (let j = 0; j <= d / sz; j++)
        L.push([x - w / 2 + i * sx + rr(-0.08, 0.08), z - d / 2 + j * sz + rr(-0.12, 0.12), rnd() * 6, rr(0.85, 1.15), 0.1]);
    }
    const M = mk.inst(L, sh);
    if (mk === wheat) (P.crop ||= []).push({ x, z, w, d, L });
    M.traverse((o) => (o.userData.far = 2.3));
    F.add(r.inst(R, false), M);
    const kd = mk === sunf ? 'sun' : mk === cabb ? 'cab' : '';
    if (kd) L.forEach((l) => breakable(P.breaks, kd, l, null));
    free.push([x, z, w / 2 + 1.5, d / 2 + 1.5]);
  };
  const sunf = new Build();
  sunf.add(cyl(0.035, 0.045, 1.7, 7), '#4f9a35', [0, 0.85, 0]);
  for (let i = 0; i < 7; i++)
    sunf.blade([0, 0.3 + i * 0.19, 0], [Math.cos(i * 2.4), 0.35, Math.sin(i * 2.4)], 0.52, 0.13, i % 2 ? '#5fae3c' : '#4a9632');
  sunf
    .flower([0, 1.78, 0.06], [0.1, 0.35, 1], 0.42, '#ffc21f', '#5b3416', 13, 0.12)
    .add(ball(0.19, 2), '#5b3416', [0.02, 1.8, 0.1], [-0.3, 0, 0], [1, 1, 0.4], 'matte');
  const wheat = new Build();
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      x = Math.cos(a) * 0.16,
      z = Math.sin(a) * 0.16,
      h = rr(0.75, 1.0);
    wheat
      .blade([x, 0, z], [Math.cos(a) * 0.12, 1, Math.sin(a) * 0.12], h, 0.022, '#d9ad45')
      .blade(
        [x + Math.cos(a) * 0.1, h * 0.8, z + Math.sin(a) * 0.1],
        [Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3],
        0.34,
        0.055,
        pick(['#f6cf62', '#eab943']),
      );
  }
  const cabb = new Build().add(ball(0.2, 2), ['#7cc04a', '#c9ec8a'], [0, 0.2, 0]);
  for (let i = 0; i < 9; i++)
    cabb.blade(
      [Math.cos(i * 0.7) * 0.08, 0.08, Math.sin(i * 0.7) * 0.08],
      [Math.cos(i * 0.7), 0.75, Math.sin(i * 0.7)],
      0.36,
      0.15,
      i % 2 ? '#8fd257' : '#6db641',
    );
  const carr = new Build();
  for (let i = 0; i < 8; i++)
    carr.blade(
      [0, 0.1, 0],
      [Math.cos(i * 2.4) * 0.6, 1, Math.sin(i * 2.4) * 0.6],
      rr(0.34, 0.5),
      0.05,
      i % 2 ? '#57b53a' : '#3f9a35',
    );
  carr.add(cyl(0.05, 0.09, 0.14, 9), '#ff8a1f', [0, 0.06, 0]);
  field(-29, 13, 17, 11, '#8a5a34', sunf, 1.7, 1.15, true);
  field(22, 12.5, 24, 12, '#c69a4c', wheat, 0.62, 0.55);
  field(17, -13, 14, 11, '#7d5230', cabb, 1.3, 0.95, true);
  field(33.5, -13, 12, 11, '#7d5230', carr, 1.0, 0.62);
  // barn
  const RED = '#d8402f',
    WH = '#fff6e6';
  {
    const b = new Build(),
      pr = [
        [-6, 0],
        [6, 0],
        [6, 5],
        [3.9, 8.1],
        [0, 9.6],
        [-3.9, 8.1],
        [-6, 5],
      ];
    b.add(ext(poly(pr, 0.05), 13, 0.06, 1), ['#c23425', '#e8564a'], [0, 0, 0]);
    for (let i = 0; i < 21; i++) {
      const x = -5.7 + i * 0.57,
        h = 5 + (Math.abs(x) < 3.9 ? 3.1 + (3.9 - Math.abs(x)) * 0.38 : (6 - Math.abs(x)) * 1.47);
      b.add(box(0.05, h - 0.2, 0.05, 0.01, 1), '#a92a1e', [x, h / 2, 6.5]);
    }
    const RF = [
      [-6.6, 4.5],
      [-4.15, 8.45],
      [0, 10.0],
      [4.15, 8.45],
      [6.6, 4.5],
    ];
    for (let i = 0; i < 4; i++) {
      const [x0, y0] = RF[i],
        [x1, y1] = RF[i + 1],
        l = Math.hypot(x1 - x0, y1 - y0),
        M = mtx([(x0 + x1) / 2, (y0 + y1) / 2 + 0.1, 0], [0, 0, Math.atan2(y1 - y0, x1 - x0)]);
      b.add(box(l + 0.1, 0.22, 14.4, 0.06), '#5a6478', M);
      for (let k = 0; k < 18; k++)
        b.add(box(l, 0.07, 0.1, 0.02, 1), '#6e7a92', M.clone().multiply(mtx([0, 0.13, -6.8 + k * 0.8])));
    }
    for (let i = 0; i < 4; i++) {
      const [x0, y0] = RF[i],
        [x1, y1] = RF[i + 1],
        l = Math.hypot(x1 - x0, y1 - y0);
      b.add(box(l, 0.4, 0.16, 0.04), WH, [(x0 + x1) / 2, (y0 + y1) / 2 - 0.16, 6.72], [0, 0, Math.atan2(y1 - y0, x1 - x0)]);
    }
    for (const s of [1, -1]) {
      b.add(box(2.1, 4.2, 0.16, 0.04), '#e8604f', [s * 1.1, 2.1, 6.6]);
      for (const y of [0.12, 2.1, 4.08]) b.add(box(2.1, 0.24, 0.1, 0.03), WH, [s * 1.1, y, 6.72]);
      for (const x of [0.14, 2.06]) b.add(box(0.22, 4.2, 0.1, 0.03), WH, [s * x, 2.1, 6.72]);
      for (const k of [1, -1])
        for (const y of [1.1, 3.1]) b.add(box(2.5, 0.17, 0.07, 0.02), WH, [s * 1.1, y, 6.7], [0, 0, k * 0.72]);
      b.add(box(0.36, 5, 0.2, 0.04), WH, [s * 5.9, 2.5, 6.55]);
    }
    b.add(
      ext(
        poly(
          [
            [-1, 0],
            [1, 0],
            [1, 1.2],
            [0, 2],
            [-1, 1.2],
          ],
          0.06,
        ),
        0.14,
        0.03,
        2,
      ),
      WH,
      [0, 5.7, 6.55],
    )
      .add(
        ext(
          poly(
            [
              [-0.78, 0.2],
              [0.78, 0.2],
              [0.78, 1.1],
              [0, 1.72],
              [-0.78, 1.1],
            ],
            0.05,
          ),
          0.1,
          0.02,
          2,
        ),
        '#5a2a1c',
        [0, 5.7, 6.62],
      )
      .add(box(1.4, 1.4, 1.4, 0.06), WH, [0, 10.4, 0])
      .add(new THREE.ConeGeometry(1.3, 1.1, 4).rotateY(0.785), '#5a6478', [0, 11.6, 0])
      .add(cyl(0.03, 0.03, 1.3, 6), '#363b47', [0, 12.6, 0])
      .add(
        ext(
          poly(
            [
              [-0.5, -0.05],
              [0.3, -0.05],
              [0.3, -0.18],
              [0.6, 0.03],
              [0.3, 0.22],
              [0.3, 0.09],
              [-0.5, 0.09],
            ],
            0.01,
          ),
          0.04,
          0.01,
          1,
        ),
        '#ffc21f',
        [0, 12.7, 0],
      );
    for (const [x, z] of [
      [8.6, -2],
      [8.6, 2.6],
    ]) {
      b.add(cyl(1.7, 1.7, 8.4, 28), ['#c9d2de', '#eef2f7'], [x, 4.2, z]).add(
        ball(1.72, 3),
        '#d8402f',
        [x, 8.4, z],
        0,
        [1, 0.62, 1],
      );
      for (let i = 0; i < 7; i++) b.add(torus(1.71, 0.05, 6.2832, 30, 5), '#aab4c4', [x, 0.8 + i * 1.15, z], [1.571, 0, 0]);
      for (let i = 0; i < 11; i++) b.add(box(0.5, 0.05, 0.05, 0.01, 1), '#8a93a3', [x, 0.8 + i * 0.68, z + 1.78]);
      b.both(box(0.05, 7.6, 0.05, 0.01, 1), '#8a93a3', [0, 0, 0]);
    }
    const m = b.mesh();
    m.position.set(-20, 0, -44);
    F.add(m);
    P.boxes.push({ x: -20, z: -44.5, hx: 6.4, hz: 7 }, { x: -11.4, z: -43.7, hx: 1.9, hz: 4.2 });
    free.push([-18, -44, 10, 9]);
  }
  // farmhouse
  {
    const b = new Build();
    b.add(box(9, 4.2, 6.6, 0.1), ['#fff1d2', '#fffaf0'], [0, 2.1, 0]);
    for (let i = 0; i < 9; i++) b.add(box(9.06, 0.04, 6.66, 0.01, 1), '#eadcbc', [0, 0.4 + i * 0.45, 0]);
    const M = (s) => mtx([0, 5.5, s * 1.95], [s * 0.62, 0, 0]);
    b.add(
      ext(
        new THREE.Shape([new THREE.Vector2(-3.3, 0), new THREE.Vector2(3.3, 0), new THREE.Vector2(0, 2.35)]),
        9,
        0.02,
        1,
      ).rotateY(Math.PI / 2),
      '#fff6e2',
      [0, 4.2, 0],
    );
    for (const s of [1, -1]) {
      b.add(box(10, 0.2, 4.9, 0.05), '#3f7fc4', M(s));
      for (let i = 0; i < 16; i++)
        b.add(box(0.08, 0.08, 4.9, 0.02, 1), '#5a9ade', M(s).multiply(mtx([-4.7 + i * 0.627, 0.13, 0])));
    }
    for (const x of [-3, 3])
      b.add(box(1.5, 1.5, 0.12, 0.03), '#3f7fc4', [x, 2.3, 3.32])
        .add(box(1.2, 1.2, 0.08, 0.02), ['#2c7f9e', '#a9e6f5'], [x, 2.3, 3.38], 0, 1, 'window')
        .add(box(0.07, 1.2, 0.1, 0.02, 1), '#ffffff', [x, 2.3, 3.42])
        .add(box(1.2, 0.07, 0.1, 0.02, 1), '#ffffff', [x, 2.3, 3.42])
        .add(box(1.7, 0.3, 0.36, 0.05), '#d9743c', [x, 1.35, 3.5]);
    for (const x of [-3, 3])
      for (let i = 0; i < 9; i++)
        b.flower(
          [x - 0.72 + i * 0.18, 1.62 + (i % 2) * 0.1, 3.56],
          [rr(-0.3, 0.3), 0.6, 1],
          0.13,
          ['#ff5f9e', '#ffffff', '#ffc21f'][i % 3],
        ).blade([x - 0.7 + i * 0.17, 1.45, 3.5], [rr(-0.5, 0.5), 0.8, 0.5], 0.26, 0.07, '#4aa53a');
    b.add(box(1.3, 2.3, 0.12, 0.04), '#e5603f', [0, 1.3, 3.33])
      .add(ball(0.07, 2), '#ffc93d', [0.45, 1.25, 3.44])
      .add(box(9.4, 0.24, 2.4, 0.05), '#e0b57a', [0, 0.12, 4.4])
      .add(box(9.6, 0.16, 2.7, 0.05), '#3f7fc4', [0, 3.55, 4.5], [0.16, 0, 0]);
    for (const x of [-4.4, -1.5, 1.5, 4.4]) b.add(box(0.18, 3.3, 0.18, 0.04), '#ffffff', [x, 1.8, 5.4]);
    for (const s of [1, -1])
      b.add(box(2.8, 0.09, 0.09, 0.02), '#ffffff', [s * 2.95, 0.95, 5.4]).add(box(2.8, 0.09, 0.09, 0.02), '#ffffff', [
        s * 2.95,
        0.55,
        5.4,
      ]);
    b.add(box(0.9, 2.4, 0.9, 0.06), '#c8553d', [2.6, 7.2, -1]).add(box(1.1, 0.2, 1.1, 0.05), '#e8785a', [2.6, 8.4, -1]);
    const m = b.mesh();
    m.position.set(60, 0, 14);
    m.rotation.y = -Math.PI / 2;
    F.add(m);
    P.boxes.push({ x: 60.5, z: 14, hx: 4.6, hz: 4.8 });
    free.push([61, 14, 7, 7]);
  }
  // windmill
  {
    const b = new Build()
      .add(
        lathe(
          [
            [0, 0],
            [2.9, 0],
            [2.75, 0.4],
            [2.0, 7.6],
            [2.15, 7.8],
            [2.15, 8.1],
            [0, 8.1],
          ],
          28,
        ),
        ['#f3e2c2', '#fffaf0'],
      )
      .add(
        lathe(
          [
            [2.25, 0],
            [2.2, 0.3],
            [1.5, 1.5],
            [0.4, 2.3],
            [0, 2.4],
          ],
          28,
        ),
        '#c8553d',
        [0, 8.0, 0],
      )
      .add(box(1.3, 2.2, 0.3, 0.08), '#8a5a34', [0, 1.1, 2.72], [-0.09, 0, 0])
      .add(cyl(0.22, 0.22, 1.4, 14, 0.03), '#8a5a34', [0, 8.6, 2.0], [1.571, 0, 0]);
    for (const y of [3.6, 5.8]) b.add(box(0.8, 0.9, 0.2, 0.06), '#3f7fc4', [0, y, 2.62 - y * 0.09], [-0.09, 0, 0]);
    const m = b.mesh();
    m.position.set(-62, 0, -26);
    m.rotation.y = 0.9;
    F.add(m);
    P.circles.push({ x: -62, z: -26, r: 3 });
    free.push([-62, -26, 5, 5]);
    const w = new Build().add(ball(0.34, 2), '#ffc21f');
    for (let i = 0; i < 4; i++) {
      const M = new THREE.Matrix4().makeRotationZ((i * Math.PI) / 2 + 0.3);
      w.add(box(0.14, 5.6, 0.12, 0.03), '#8a5a34', M.clone().multiply(mtx([0, 2.9, 0])));
      for (let k = 0; k < 9; k++)
        w.add(box(1.1, 0.06, 0.05, 0.01, 1), '#8a5a34', M.clone().multiply(mtx([0.5, 1.3 + k * 0.5, 0.02])));
      w.add(box(1.02, 4.3, 0.03, 0.01, 1), i % 2 ? '#ffffff' : '#ff8a6a', M.clone().multiply(mtx([0.55, 3.35, -0.03])));
    }
    const wm = w.mesh();
    wm.position.set(-62 + Math.sin(0.9) * 2.85, 8.6, -26 + Math.cos(0.9) * 2.85);
    wm.rotation.y = 0.9;
    wm.rotation.order = 'YXZ';
    F.add(wm);
    P.update.push((t) => (wm.rotation.z = -t * 0.5));
  }
  // tractor on the field
  {
    const b = new Build()
      .add(box(1.15, 0.8, 2.0, 0.16, 4), '#2f9d46', [0, 1.35, 0.75])
      .add(box(1.2, 0.12, 1.9, 0.05), '#2f9d46', [0, 0.95, -0.55])
      .add(box(1.5, 0.1, 1.5, 0.06, 3), '#2f9d46', [0, 2.85, -0.65]);
    for (const x of [0.62, -0.62]) for (const z of [-1.28, 0.02]) b.add(cyl(0.045, 0.045, 1.7, 8), '#22252c', [x, 2.0, z]);
    b.add(box(0.6, 0.5, 0.14, 0.06), '#22252c', [0, 1.5, -1.1])
      .add(box(0.6, 0.14, 0.5, 0.05), '#22252c', [0, 1.2, -0.85])
      .add(cyl(0.05, 0.05, 1.0, 10), '#22252c', [0.35, 2.1, 1.2])
      .both(ball(0.12, 2), '#fff3b8', [0.36, 1.5, 1.74], 0, [1, 1, 0.5])
      .add(torus(0.2, 0.025, 6.28, 20, 6), '#22252c', [0, 1.85, -0.25], [-0.9, 0, 0]);
    const m = new THREE.Group(),
      wh = [];
    m.add(b.mesh());
    for (const [x, z, r] of [
      [0.85, -0.75, 0.82],
      [-0.85, -0.75, 0.82],
      [0.72, 1.25, 0.48],
      [-0.72, 1.25, 0.48],
    ]) {
      const w = new Build()
        .add(torus(r * 0.78, r * 0.25, 6.2832, 40, 14), '#23252b', 0, [0, 1.571, 0])
        .add(cyl(r * 0.56, r * 0.56, 0.22, 32, 0.04), '#ffc21f', 0, [0, 0, 1.571]);
      for (let i = 0; i < 5; i++)
        w.add(
          cyl(0.05, 0.05, 0.25, 14, 0.01),
          '#c98a00',
          [0, Math.cos(i * 1.2566) * r * 0.3, Math.sin(i * 1.2566) * r * 0.3],
          [0, 0, 1.571],
        );
      for (let i = 0; i < 14; i++)
        w.add(
          box(0.36, 0.1, r * 0.16, 0.02, 1),
          '#23252b',
          new THREE.Matrix4().makeRotationX((i / 14) * 6.2832).multiply(mtx([0, r * 1.0, 0])),
        );
      const q = w.mesh();
      q.position.set(x, r, z);
      m.add(q);
      wh.push([q, r]);
    }
    m.position.set(-9.5, 0.02, -13);
    m.rotation.y = 0.4;
    F.add(m);
    P.circles.push({ x: -9.5, z: -13, r: 1.8, push: { m, wh, h: 0.4, v: 0, x0: -9.5, z0: -13 } });
    free.push([-10, -13, 3, 3]);
  }
  // wooden fence, trees, flowers
  const fence = new Build();
  for (const x of [-1.45]) fence.add(box(0.17, 1.15, 0.17, 0.05), '#f7efe0', [x, 0.55, 0]);
  for (const y of [0.42, 0.82]) fence.add(box(2.95, 0.13, 0.07, 0.03), '#fffaf0', [0, y, 0]);
  const fl = [];
  loop.forEach((q, i) => {
    if (i % 3 === 0) {
      for (const s of [1]) {
        const x = q.x - q.tz * s * 7.4,
          z = q.z + q.tx * s * 7.4;
        if (Math.abs(x) > 9 && Math.abs(z) < 26 && !(x < 0 && z < 6)) fl.push([x, z, Math.atan2(-q.tz, q.tx)]);
      }
    }
  });
  fl.forEach((q) => breakable(P.breaks, 'fence', q, null));
  F.add(fence.inst(fl));
  P.rail = fl.map((q) => [q[0], q[1]]);
  const ok = (x, z, r) =>
    z < SEA - 3 &&
    nearest(x, z).dist > 8.6 + r &&
    !free.some((f) => Math.abs(x - f[0]) < f[2] + r && Math.abs(z - f[1]) < f[3] + r) &&
    !(Math.abs(x - DUMP.x) < 15 && z < -31) &&
    !(Math.abs(z - WASH.z) < 11 && x < -44) &&
    !P.circles.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + r + 1.4);
  const La = [],
    Lb = [];
  for (let i = 0; i < 260; i++) {
    const x = rr(-130, 180),
      z = rr(-108, 34);
    if (ok(x, z, 2)) {
      (rnd() < 0.4 ? La : Lb).push([x, z, rnd() * 6, rr(0.95, 1.4)]);
      P.circles.push({ x, z, r: 0.55 });
    }
  }
  F.add(
    plant('o', La, [0, 0.5, 3]),
    plant(
      'k',
      Lb.filter((_, i) => i % 5 < 3),
    ),
    plant(
      'r',
      Lb.filter((_, i) => i % 5 === 3),
      [1, 3, 1, 2, 0.7],
    ),
    plant(
      's',
      Lb.filter((_, i) => i % 5 === 4),
      [3, 1],
    ),
  );
  const gr = new Build();
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4;
    gr.blade(
      [Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1],
      [Math.cos(a) * 0.55, 1, Math.sin(a) * 0.55],
      rr(0.28, 0.55),
      0.035,
      pick(['#a9dd52', '#c3ea68', '#86cb45']),
    );
  }
  const wild = new Build();
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i / 7) * 0.5,
      h = rr(0.3, 0.5),
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    wild
      .blade([x, 0, z], [0.05, 1, 0.05], h, 0.02, '#4aa53a')
      .flower(
        [x, h, z],
        [rr(-0.3, 0.3), 1, 0.4],
        0.115,
        ['#ffffff', '#5a8bff', '#ff5f6d', '#ffd23d'][i % 4],
        i % 4 === 3 ? '#e07b00' : '#ffd23d',
        7,
        0.15,
      );
  }
  const ga = [],
    wa = [];
  for (let i = 0; i < 2600; i++) {
    const x = rr(-80, 90),
      z = rr(-62, 36);
    if (ok(x, z, -0.9) && offPress('farm', x, z)) (i % 6 ? ga : wa).push([x, z, rnd() * 6, rr(0.8, 1.5)]);
  }
  F.add(gr.inst(ga, false), wild.inst(wa, false));
  // lake shore with reeds and a little pier
  const reed = new Build();
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    reed.blade(
      [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2],
      [Math.cos(a) * 0.16, 1, Math.sin(a) * 0.16],
      rr(1.1, 1.8),
      0.045,
      pick(['#6aa83c', '#86c04a']),
    );
    if (i % 3 === 0) reed.add(cap(0.055, 0.26, 8), '#8a5228', [Math.cos(a) * 0.3, 1.45 + i * 0.03, Math.sin(a) * 0.3]);
  }
  const rl = [];
  for (let x = -80; x < 150; x += rr(0.9, 2.6))
    if (Math.abs(x - 18) > 4 && Math.abs(x) > 8.5) rl.push([x, SEA - rr(-0.1, 0.7), rnd() * 6, rr(0.7, 1.15), -0.15]);
  F.add(reed.inst(rl));
  {
    const bk = new Build().add(box(420, 2.4, 1.2, 0.3, 2), ['#8a6a3a', '#9bc24c'], [30, -1.14, SEA - 0.1], 0, 1, 'matte');
    F.add(bk.mesh(false));
    const p = new Build();
    for (let i = 0; i < 20; i++) p.add(box(2.6, 0.1, 0.52, 0.03, 1), i % 2 ? '#d9a566' : '#c98f52', [0, 0.25, i * 0.56]);
    for (const x of [1.15, -1.15]) for (const z of [0.2, 3.6, 7.2, 10.6]) p.add(cyl(0.12, 0.12, 2.6, 9), '#a06b38', [x, -0.4, z]);
    const m = p.mesh();
    m.position.set(18, 0, SEA - 0.6);
    F.add(m);
  }
  // animals in the paddock
  // pens: solid fences, so nobody can walk out onto the road and no truck can roll in
  {
    const pen = (x0, x1, z0, z1, H) => {
      const l = [],
        nx = Math.round((x1 - x0) / 3),
        nz = Math.round((z1 - z0) / 3),
        dx = (x1 - x0) / nx,
        dz = (z1 - z0) / nz;
      for (let i = 0; i < nx; i++) l.push([x0 + dx * (i + 0.5), z0, 0, 1], [x0 + dx * (i + 0.5), z1, 0, 1]);
      for (let i = 0; i < nz; i++) l.push([x0, z0 + dz * (i + 0.5), 1.5708, 1], [x1, z0 + dz * (i + 0.5), 1.5708, 1]);
      F.add(penF.inst(l));
      for (const q of l) {
        const v = Math.abs(q[2]) > 1,
          c = { x: q[0], z: q[1], hx: v ? 0.12 : dx / 2, hz: v ? dz / 2 : 0.12, rail: 1 };
        q.wood = ['#c99560', '#b98650', '#d9ab78'];
        P.boxes.push(c);
        breakable(P.breaks, 'fence', q, c);
      }
      makePen(F, [x0 + 0.3, x1 - 0.3, z0 + 0.3, z1 - 0.3], H);
    };
    const penF = new Build();
    for (const x of [-1.5, 0])
      penF
        .add(cyl(0.075, 0.068, 1.25, 14, 0.02), '#b98650', [x, 0.6, 0], 0, 1, 'matte')
        .add(ball(0.08, 2), '#fff6e2', [x, 1.23, 0], 0, [1, 0.7, 1], 'matte');
    for (const [y, c] of [
      [0.34, '#c99560'],
      [0.68, '#d3a069'],
      [1.02, '#c99560'],
    ])
      penF.add(box(3.04, 0.13, 0.05, 0.02), c, [0, y, 0.065], [0, 0, y > 0.5 && y < 0.8 ? 0.012 : -0.008], 1, 'matte');
    pen(-40, -19, -21, 3, [
      [makeCow(0), -34, -14],
      [makeCow(1), -26, -6],
      [makeCow(2), -30, -17],
      [makeCow(0, true), -24, -14],
      [makeCow(1, true), -35, -4],
      [makeCow(3, true), -22, -1],
    ]);
    pen(-17.9, -8.9, 6.6, 19.4, [
      [makeSheep(0), -14, 9],
      [makeSheep(1, false, true), -12, 12],
      [makeSheep(2), -15.5, 15],
      [makeSheep(0, true), -11.5, 16.5],
      [makeSheep(3, true), -13, 13],
      [makeSheep(1), -10.5, 10],
    ]);
    pen(-8.8, -2.9, -47, -38.6, [
      [makeHen(0), -7.7, -41],
      [makeHen(1), -5.5, -40],
      [makeHen(2), -6.4, -42.6],
      [makeHen(1), -5, -44],
      [makeHen(0), -8, -44.6],
    ]);
    {
      const G1 = [],
        G2 = [];
      for (const [x0, x1, z0, z1, n] of [
        [-40, -19, -21, 3, 120],
        [-17.9, -8.9, 6.6, 19.4, 34],
        [-8.8, -2.9, -47, -38.6, 12],
      ])
        for (let i = 0; i < n; i++)
          (i % 4 ? G1 : G2).push([rr(x0 + 0.5, x1 - 0.5), rr(z0 + 0.5, z1 - 0.5), rnd() * 6, rr(0.6, 1.0)]);
      F.add(gr.inst(G1, false), wild.inst(G2, false));
    }
  }
  // work, ramps, puddles, smashables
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
    [vil, 24, -1],
    [vil, 78, 1],
    [vil, 130, -1],
    [vil, 178, 1],
    [vil, 236, -1],
    [vil, 290, 1],
    [vil, 352, -1],
    [vil, 410, 1],
    [vmid, 34, 1],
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
    [loop, 275, 1],
    [vil, 48, 1],
    [vil, 104, -1],
    [vil, 206, 1],
    [vil, 262, -1],
    [vil, 322, 1],
    [vil, 384, -1],
    [vmid, 20, -1],
  ].map((a) => W.at(...a, 3.6));
  P.ramps = [
    [30, 32.1, -Math.PI / 2],
    [-50.1, -16, 0],
    [-14, -32.1, Math.PI / 2],
  ].map(([x, z, h]) => ({ x, z, h, L: 6.5, P: 2.4, D: 4.6, H: 1.15, w: 3.6 }));
  {
    const src = W.rampMesh;
    for (const r of P.ramps) {
      const q = src.clone();
      q.position.set(r.x, 0.045, r.z);
      q.rotation.y = r.h;
      F.add(q);
    }
  }
  for (const [x, z, r] of [
    [-20, 28.4, 1.6],
    [2, -9, 1.5],
    [46, -4, 1.6],
    [-14.5, -27.8, 1.4],
    [48.5, 12, 1.4],
  ]) {
    const sh = new THREE.Shape();
    for (let i = 0; i <= 26; i++) {
      const a = (i / 26) * 6.2832,
        q = r * (1 + 0.16 * Math.sin(a * 3 + x) + 0.09 * Math.sin(a * 5));
      i ? sh.lineTo(Math.cos(a) * q * 1.25, Math.sin(a) * q * 0.85) : sh.moveTo(q * 1.25, 0);
    }
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), W.water.puddleMat);
    m.position.set(x, 0.072, z);
    F.add(m);
    m.geometry.translate(0, 0, 0);
    P.puddles.push({ x, z, r: r * 1.1, mud: 1, m });
  }
  P.smash = [
    ['stall', 12, 35.4, Math.PI],
    ['stall', -33, -36.0, 0],
    ['hay', -42.6, 25.5],
    ['hay', 52.3, -22],
    ['hay', 35, -35.8],
    ['bales', 6.5, -17.5, 1.57],
    ['bales', 53.8, 4, 1.57],
    ['pumpkins', -40, 35.4],
    ['pumpkins', 24, 24.4],
    ['pumpkins', -53.8, 18, 1.57],
    ['crates', 41, 35.2],
    ['crates', -6.4, 12, 1.57],
    ['leaves', -8, 24.2],
    ['leaves', 40, -24.4],
    ['balloons', -52, -20],
    ['hydrant', 6.4, 21],
    ...VIL_SMASH,
  ];
  const vh = [];
  let hc = 0;
  const hen = () => makeHen(hc++ % 3),
    put = (m, x, z) => vh.push([m, x, z]);
  leafLod(
    F,
    village({ F, P, flat, DIRT, DK, W, field, crops: { sunf, wheat, cabb, gr, wild, reed }, hen, animal: put }),
    P.update,
  );
  makePen(F, [-27.4, -21.2, 182.4, 188.2], vh.slice(0, 3));
  makePen(F, [2.6, 8.2, 213.8, 220.2], vh.slice(3));
  F.traverse((o) => {
    if (o.isMesh && o.material === MAT.leaf) o.castShadow = o.castShadow && !o.isInstancedMesh ? true : o.castShadow;
  });
  return P;
}

// ---------- winter evening in the same town: lights, trees with garlands, snowfall
export function buildWinter(W, scene) {
  const F = new THREE.Group();
  F.visible = false;
  scene.add(F);
  const H = W.home,
    P = { ...H, extra: F, things: null, update: [...H.update], smash: [], puddles: [], circles: [...H.circles], linked: 0 };
  const fir = new Build();
  fir.add(cyl(0.22, 0.16, 1, 9), '#7a4a28', [0, 0.4, 0]);
  for (let k = 0; k < 5; k++) {
    const y = 0.7 + k * 0.72,
      r = 1.65 - k * 0.29;
    fir.add(new THREE.ConeGeometry(r * 0.8, 1.3, 26), ['#1c5a36', '#2f7d48'], [0, y + 0.5, 0], 0, 1, 'matte');
    for (let i = 0; i < 46 - k * 6; i++) {
      const a = i * 2.4,
        q = Math.sqrt(rnd());
      fir.blade(
        [Math.cos(a) * r * 0.75 * q, y + 0.55 - q * 0.55 + 0.12, Math.sin(a) * r * 0.75 * q],
        [Math.cos(a), -0.42, Math.sin(a)],
        0.55,
        0.1,
        pick(['#2f7d48', '#3f9a5a', '#256a3c']),
      );
    }
  }
  const fl = [];
  for (let x = -54; x <= 198; x += 9)
    if (Math.abs(x) > 2 && x !== -27) {
      fl.push([x, 37.7, rnd() * 6, rr(0.8, 1.05)]);
    }
  [
    [-30, -24],
    [-18, 5],
    [15, -3],
    [27, 4],
    [36, 8],
    [-36, 4],
  ].forEach((q) => fl.push([...q, rnd() * 6, 1.1]));
  F.add(fir.inst(fl));
  P.firs = fl;
  // fairy lights: glowing points along strings
  const pts = [],
    cols = [],
    C = ['#ff5a4d', '#ffd23d', '#4be08a', '#58b8ff', '#ff8ae0'].map((c) => new THREE.Color(c));
  const bulb = (x, y, z, i) => {
    pts.push(x, y, z);
    const c = C[i % 5];
    cols.push(c.r, c.g, c.b);
  };
  fl.forEach(([x, z, , s]) => {
    for (let i = 0; i < 34; i++) {
      const u = i / 34,
        a = u * 6.2832 * 4,
        r = (1.5 - u * 1.25) * s;
      bulb(x + Math.cos(a) * r, (0.95 + u * 3.5) * s, z + Math.sin(a) * r, i);
    }
  });
  const wire = [],
    spans = [],
    span = (a, b, n = 14, i0 = -1, j0 = -1) => {
      spans.push({ i: i0, j: j0, n, p: pts.length / 3, w: wire.length / 3 });
      let pv = null;
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          x = lerp(a[0], b[0], u),
          z = lerp(a[2], b[2], u),
          y = lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * 1.1;
        bulb(x, y, z, i);
        if (pv) wire.push(...pv, x, y, z);
        pv = [x, y, z];
      }
    };
  const L = H.lamps;
  for (let i = 0; i < L.length; i++) {
    const a = L[i];
    const b = L.slice(i + 1).find((q) => Math.hypot(q[0] - a[0], q[1] - a[1]) < 24);
    if (b) span([a[0], 4.4, a[1]], [b[0], 4.4, b[1]], 18, i, L.indexOf(b));
  }
  let wireG, ptsG;
  {
    const g = new THREE.BufferGeometry();
    wireG = g;
    g.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
    F.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#2d3b57' })));
  }
  // big tree on the square in the park
  {
    const X = -24,
      Z = 9.5,
      t = new Build();
    t.add(cyl(0.5, 0.4, 1.4, 12), '#7a4a28', [0, 0.6, 0]);
    for (let k = 0; k < 8; k++) {
      const y = 1.2 + k * 1.15,
        r = 3.9 - k * 0.47;
      t.add(new THREE.ConeGeometry(r * 0.8, 2.1, 28), ['#174d2f', '#2a7444'], [0, y + 0.8, 0], 0, 1, 'matte');
      for (let i = 0; i < 90 - k * 8; i++) {
        const a = i * 2.4,
          q = Math.sqrt(rnd());
        t.blade(
          [Math.cos(a) * r * 0.74 * q, y + 1.0 - q * 0.9, Math.sin(a) * r * 0.74 * q],
          [Math.cos(a), -0.42, Math.sin(a)],
          1.0,
          0.17,
          pick(['#2a7444', '#3b9156', '#206038']),
        );
      }
      for (let i = 0; i < 9 - k; i++) {
        const a = (i / (9 - k)) * 6.2832 + k;
        t.add(ball(0.24, 2), ['#e5342b', '#ffc21f', '#37a7f0', '#ff6fae'][(i + k) % 4], [
          Math.cos(a) * r * 0.8,
          y + 0.1,
          Math.sin(a) * r * 0.8,
        ]);
      }
    }
    const st = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.2832 + Math.PI / 2,
        r = i % 2 ? 0.38 : 0.9;
      i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(0, r);
    }
    const m = t.mesh();
    m.position.set(X, 0, Z);
    F.add(m);
    const star = new THREE.Mesh(
      ext(st, 0.28, 0.08, 2),
      new THREE.MeshStandardMaterial({ color: '#ffd23d', emissive: '#ffb400', emissiveIntensity: 1.6 }),
    );
    star.position.set(X, 11.0, Z);
    F.add(star);
    P.update.push((t) => (star.rotation.y = t * 0.8));
    P.circles.push({ x: X, z: Z, r: 3.2 });
    for (let i = 0; i < 190; i++) {
      const u = i / 190,
        a = u * 6.2832 * 8,
        r = 3.6 - u * 3.3;
      bulb(X + Math.cos(a) * r, 1.5 + u * 8.9, Z + Math.sin(a) * r, i);
    }
  }
  {
    const g = (ptsG = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const U = { t: { value: 0 }, px: { value: 1 } };
    const m = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: U,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader:
          'attribute vec3 color;uniform float t;uniform float px;varying vec3 c;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float k=.72+.28*sin(t*2.6+dot(color,vec3(9.,5.,13.))+float(gl_VertexID)*.7);c=color*k;gl_PointSize=clamp(px*.62/max(-v.z,.5),2.,90.);gl_Position=projectionMatrix*v;}',
        fragmentShader:
          'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*9.)*.55+smoothstep(.34,.2,d);if(d>1.)discard;gl_FragColor=vec4(mix(c*1.5,vec3(1.),smoothstep(.3,.0,d)*.55),a*(1.-smoothstep(.8,1.,d)));}',
      }),
    );
    m.frustumCulled = false;
    m.userData.noAO = true;
    F.add(m);
    P.update.push((t, cam) => {
      U.t.value = t;
      U.px.value = ((vp.h * Math.min(2, devicePixelRatio || 1)) / Math.tan((cam.fov * Math.PI) / 360)) * 0.5;
    });
  }
  // lamp glow: warm pools on the ground
  {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d'),
      g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,214,130,.85)');
    g.addColorStop(0.5, 'rgba(255,180,80,.28)');
    g.addColorStop(1, 'rgba(255,160,60,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    const T = (P.glowTex = new THREE.CanvasTexture(c));
    T.colorSpace = THREE.SRGBColorSpace;
    const mt = new THREE.MeshBasicMaterial({
        map: T,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
      n = L.length,
      p = new THREE.InstancedMesh(new THREE.PlaneGeometry(9.5, 9.5).rotateX(-Math.PI / 2), mt, n),
      s = new THREE.InstancedMesh(ball(0.24, 2), new THREE.MeshBasicMaterial({ color: '#fff0c0' }), n),
      M4 = new THREE.Matrix4();
    L.forEach((l, i) => {
      const dx = Math.cos(l[2]) * 0.8,
        dz = -Math.sin(l[2]) * 0.8;
      p.setMatrixAt(i, M4.makeTranslation(l[0] + dx, 0.13, l[1] + dz));
      s.setMatrixAt(i, M4.makeTranslation(l[0] + dx, 3.72, l[1] + dz));
    });
    p.userData.noAO = true;
    p.frustumCulled = s.frustumCulled = false;
    F.add(p, s);
    // a garland is a chain of points: when its lamp goes, that end lets go, the bulbs flicker out and the string falls
    const M0 = L.map((l, i) =>
        [p, s].map((m) => {
          const q = new THREE.Matrix4();
          m.getMatrixAt(i, q);
          return q;
        }),
      ),
      Z = new THREE.Matrix4().makeScale(0, 0, 0),
      down = new Set(),
      act = new Set(),
      lay = (q) => {
        const A = ptsG.attributes.position,
          C2 = ptsG.attributes.color,
          B = wireG.attributes.position;
        for (let k = 0; k <= q.n; k++) {
          const o = q.c[k];
          A.setXYZ(q.p + k, o.x, o.y, o.z);
          C2.setXYZ(q.p + k, ...[0, 1, 2].map((e) => cols[(q.p + k) * 3 + e] * q.on));
          if (k) {
            const a = q.c[k - 1];
            B.setXYZ(q.w + k * 2 - 2, a.x, a.y, a.z);
            B.setXYZ(q.w + k * 2 - 1, o.x, o.y, o.z);
          }
        }
        A.needsUpdate = C2.needsUpdate = B.needsUpdate = true;
      };
    spans.forEach((q) => {
      q.on = 1;
      q.c = Array.from({ length: q.n + 1 }, (_, k) => {
        const e = (q.p + k) * 3,
          o = { x: pts[e], y: pts[e + 1], z: pts[e + 2] };
        return { ...o, px: o.x, py: o.y, pz: o.z, h: [o.x, o.y, o.z] };
      });
      q.len = q.c.slice(1).map((o, k) => Math.hypot(o.x - q.c[k].x, o.y - q.c[k].y, o.z - q.c[k].z));
    });
    const sync = (i, up) => {
      M0[i].forEach((m, e) => {
        [p, s][e].setMatrixAt(i, up ? m : Z);
        [p, s][e].instanceMatrix.needsUpdate = true;
      });
      up ? down.delete(i) : down.add(i);
      for (const q of spans)
        if (q.i === i || q.j === i) {
          if (!down.has(q.i) && !down.has(q.j)) {
            q.on = 1;
            act.delete(q);
            q.c.forEach((o) => {
              [o.x, o.y, o.z] = o.h;
              [o.px, o.py, o.pz] = o.h;
            });
            lay(q);
          } else if (!up) {
            q.t = 0;
            act.add(q);
          }
        }
    };
    H.breaks.forEach((b) => {
      const i = L.indexOf(b.l);
      if (i < 0) return;
      b.also = (k) => {
        const up = k >= 1;
        if (up === !down.has(i)) return;
        sync(i, up);
      };
    });
    P.firOff = (i) => (k) => {
      const C2 = ptsG.attributes.color,
        on = k >= 1 ? 1 : 0;
      for (let e = i * 102; e < i * 102 + 102; e++) C2.array[e] = cols[e] * on;
      C2.needsUpdate = true;
    };
    P.update.push((t, cam, dt0) => {
      const dt = Math.min(dt0 || 0.016, 0.033);
      for (const q of act) {
        q.t += dt;
        q.on = q.t < 1.1 ? (Math.sin(q.t * 47) * Math.sin(q.t * 31) > -0.1 ? 1 - q.t * 0.5 : 0.05) : 0.05;
        const c = q.c,
          a = down.has(q.i),
          z = down.has(q.j),
          D = Math.pow(0.35, dt);
        for (let k = 0; k <= q.n; k++) {
          const o = c[k];
          if ((k === 0 && !a) || (k === q.n && !z)) continue;
          const vx = (o.x - o.px) * D,
            vy = (o.y - o.py) * D,
            vz = (o.z - o.pz) * D;
          o.px = o.x;
          o.py = o.y;
          o.pz = o.z;
          o.x += vx;
          o.y += vy - 15 * dt * dt;
          o.z += vz;
          if (o.y < 0.1) {
            o.y = 0.1;
            o.px = o.x - vx * 0.3;
            o.pz = o.z - vz * 0.3;
          }
        }
        for (let r = 0; r < 14; r++)
          for (let k = 0; k < q.n; k++) {
            const u = c[k],
              v = c[k + 1],
              dx = v.x - u.x,
              dy = v.y - u.y,
              dz = v.z - u.z,
              d = Math.hypot(dx, dy, dz) || 1e-4,
              w0 = k === 0 && !a ? 0 : 1,
              w1 = k + 1 === q.n && !z ? 0 : 1,
              f = (d - q.len[k]) / d / (w0 + w1 || 1);
            u.x += dx * f * w0;
            u.y += dy * f * w0;
            u.z += dz * f * w0;
            v.x -= dx * f * w1;
            v.y -= dy * f * w1;
            v.z -= dz * f * w1;
            if (u.y < 0.1) u.y = 0.1;
            if (v.y < 0.1) v.y = 0.1;
          }
        lay(q);
        if (q.t > 7) act.delete(q);
      }
    });
  }
  // snowfall wraps around the camera
  {
    const N = 1400,
      a = new Float32Array(N * 3);
    for (let i = 0; i < N * 3; i++) a[i] = rnd();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const U = { t: { value: 0 }, c: { value: new THREE.Vector3() }, px: { value: 1 } },
      m = new THREE.Points(
        g,
        new THREE.ShaderMaterial({
          uniforms: U,
          transparent: true,
          depthWrite: false,
          vertexShader:
            'uniform float t;uniform vec3 c;uniform float px;varying float a;void main(){vec3 B=vec3(44.,22.,44.);vec3 p=position*B;p.y-=t*(1.5+position.x*1.1);p.x+=sin(t*.8+position.z*40.)*.7;p.z+=cos(t*.6+position.x*30.)*.6;vec3 o=c-B*.5;p=mod(p-o,B)+o;vec4 v=viewMatrix*vec4(p,1.);gl_PointSize=clamp(px*(.075+position.z*.06)/max(-v.z,.5),1.,26.);a=smoothstep(.8,3.,-v.z)*(1.-smoothstep(16.,25.,-v.z));gl_Position=projectionMatrix*v;}',
          fragmentShader:
            'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,1.,1.,a*.92*(1.-smoothstep(.3,1.,d)));}',
        }),
      );
    m.frustumCulled = false;
    m.userData.noAO = true;
    m.renderOrder = 6;
    F.add(m);
    P.update.push((t, cam) => {
      U.t.value = t;
      U.c.value.copy(cam.position);
      U.px.value = (vp.h * Math.min(2, devicePixelRatio || 1)) / Math.tan((cam.fov * Math.PI) / 360);
    });
  }
  P.smash = [
    ['snowman', 14, 35.3, Math.PI],
    ['snowman', -34, 35.3, Math.PI],
    ['snowman', -42.4, 6, 1.57],
    ['snowman', 53.6, 12, -1.57],
    ['snowman', -12, -24.3],
    ['snowman', 86, 24.3, 0],
    ['gifts', -8, 24.2],
    ['gifts', 34, 35.4],
    ['gifts', 53.8, -14, 1.57],
    ['gifts', -28, -36],
    ['gifts', 98, -36],
    ['gifts', 6.5, 11, 1.57],
    ['crates', 52, 31.6],
    ['balloons', 8, -23.8],
    ['stall', -20, 24.2, 0],
    ['stall', 74, -24, 0],
    ['snowman', 24, 200.5],
    ['snowman', -52, 188, 1],
    ['snowman', 160, 34.9, Math.PI],
    ['snowman', -30, 230.4, Math.PI],
    ['gifts', 73.6, 206, 1.57],
    ['gifts', 9, 205, 1.57],
    ['gifts', 156, 0, 1],
    ['crates', 184, -18.4],
    ['crates', -56, 158.2],
    ['balloons', 149.8, 8.6],
  ];
  return P;
}
export const HOME_SMASH = [
  ['stall', 14, 35.3, Math.PI],
  ['stall', 20, 24.3, 0],
  ['stall', 84, 24.2, 0],
  ['stall', -5.5, -36, 0],
  ['crates', 52, 31.6],
  ['crates', -46.4, 11.5, 1.57],
  ['crates', 101, -35.6],
  ['crates', 38, 24.3],
  ['hydrant', 6.4, 20.5],
  ['hydrant', -41.8, -4],
  ['hydrant', 62, -35.9],
  ['leaves', -8.2, 24.2],
  ['leaves', 20, -24.3],
  ['leaves', 53.8, 3.6],
  ['leaves', -53.8, 20],
  ['leaves', 121.4, 12],
  ['balloons', 33.5, 35.2],
  ['balloons', -28.6, -35.9],
  ['balloons', 74, -24.2],
];
