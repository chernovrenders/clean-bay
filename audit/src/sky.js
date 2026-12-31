// The sky belongs to the flying saucer: balloons carrying rubbish, grumpy green gas clouds and stray bags. Nothing here is seen from the other cars.
import { THREE, Build, ball, box, cyl, torus, tube, lathe, clamp, lerp } from './kit.js';
import { alt } from './relief.js';
const T2 = Math.PI * 2,
  HP = Math.PI / 2,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const soft = () => new Build();
// one bag of rubbish, tied with an ear on each side
const bag = (c) =>
  soft()
    .add(
      lathe(
        [
          [0, -0.42],
          [0.26, -0.4],
          [0.42, -0.22],
          [0.45, 0.02],
          [0.34, 0.24],
          [0.12, 0.38],
          [0.07, 0.46],
        ],
        40,
      ),
      c,
      0,
      0,
      1,
      'gloss',
    )
    .add(ball(0.12, 3), c, [0.12, 0.54, 0], [0, 0, -0.7], [0.7, 1.25, 0.5], 'gloss')
    .add(ball(0.12, 3), c, [-0.12, 0.54, 0], [0, 0, 0.7], [0.7, 1.25, 0.5], 'gloss')
    .add(torus(0.085, 0.03, T2, 24, 10), '#ffe14a', [0, 0.45, 0], [HP, 0, 0]);
const BAGS = ['#3f6fd8', '#8a5cf0', '#2fa36b', '#ef5b4c'];
// hot air balloon: sixteen soft gores, each a little puffed out
function envelope(cols) {
  const b = soft(),
    N = 16,
    P = [
      [0.34, -1.95],
      [0.62, -1.62],
      [1.14, -0.92],
      [1.56, -0.1],
      [1.66, 0.52],
      [1.46, 1.12],
      [0.92, 1.62],
      [0.3, 1.86],
      [0.01, 1.9],
    ].map((p) => new THREE.Vector2(...p)),
    C = new THREE.SplineCurve(P).getPoints(36);
  C[C.length - 1].x = 0;
  for (let i = 0; i < N; i++) {
    const g = new THREE.LatheGeometry(C, 8, (i / N) * T2, T2 / N),
      p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const a = Math.atan2(p.getX(j), p.getZ(j)),
        u = ((((a / T2) * N) % 1) + 1) % 1,
        k = 1 + 0.045 * Math.sin(u * Math.PI);
      p.setX(j, p.getX(j) * k);
      p.setZ(j, p.getZ(j) * k);
    }
    g.computeVertexNormals();
    b.add(g, cols[i % cols.length], 0, 0, 1, 'car');
  }
  return b.add(torus(0.335, 0.035, T2, 48, 12), '#fff6e4', [0, -1.95, 0], [HP, 0, 0]);
}
function balloon(i) {
  const g = new THREE.Group(),
    clean = envelope(
      [
        ['#ff5f6d', '#fff6e4'],
        ['#37a7f0', '#ffe14a'],
        ['#8a5cf0', '#ffb3d9'],
        ['#34c98a', '#fff6e4'],
      ][i % 4],
    ).mesh(),
    dirty = envelope(['#b3a48c', '#9d9078', '#b3a48c', '#a89a62']).mesh();
  g.add(dirty, clean);
  clean.visible = false;
  const b = soft();
  b.add(
    lathe(
      [
        [0, -0.36],
        [0.46, -0.36],
        [0.52, -0.3],
        [0.6, 0.28],
        [0.57, 0.32],
        [0.53, 0.28],
        [0.46, -0.24],
        [0, -0.24],
      ],
      48,
    ),
    ['#8f5a2a', '#c98a4a'],
    [0, -3.05, 0],
  );
  for (const y of [-3.22, -3.05, -2.88])
    b.add(torus(0.545 + (y + 3.05) * 0.13, 0.022, T2, 48, 8), '#e0a35e', [0, y, 0], [HP, 0, 0]);
  b.add(torus(0.585, 0.05, T2, 48, 12), '#7d4a20', [0, -2.74, 0], [HP, 0, 0]);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * T2;
    b.add(
      tube(
        [
          [Math.cos(a) * 0.57, -2.74, Math.sin(a) * 0.57],
          [Math.cos(a) * 0.335, -1.95, Math.sin(a) * 0.335],
        ],
        0.012,
        6,
        1,
      ),
      '#5a4632',
    );
  }
  g.add(b.mesh());
  const L = [
    [0.2, -2.62, 0.12],
    [-0.22, -2.6, 0.06],
    [0, -2.6, -0.24],
    [0.02, -2.2, 0.02],
  ].map((p, k) => {
    const m = bag(BAGS[(k + i) % 4]).mesh();
    m.position.set(...p);
    m.rotation.y = k * 1.7;
    m.scale.setScalar(0.62);
    g.add(m);
    return m;
  });
  return { g, L, dirty, clean, kind: 'balloon', r: 5.2, ry: 5 };
}
// a broken satellite for the space map: panels, a dish and boxes of scrap
function satellite(i) {
  const g = new THREE.Group(),
    b = soft();
  b.add(box(1.0, 1.0, 1.3, 0.16, 5), ['#c9a24a', '#ffe08a'], 0, 0, 1, 'metal')
    .add(cyl(0.3, 0.3, 0.3, 40, 0.05), '#dfe6f2', [0, 0, 0.74], [HP, 0, 0], 1, 'metal')
    .add(
      lathe(
        [
          [0, 0],
          [0.3, 0.04],
          [0.56, 0.18],
          [0.7, 0.38],
          [0.66, 0.38],
          [0.52, 0.22],
          [0.28, 0.09],
          [0, 0.05],
        ],
        48,
      ),
      '#f4f7ff',
      [0, 0.56, 0],
      [0.35, 0, 0],
      1,
      'car',
    )
    .add(cyl(0.02, 0.02, 0.5, 12), '#dfe6f2', [0, 0.78, 0.1], [0.35, 0, 0])
    .add(ball(0.07, 3), '#ff5f9e', [0, 1.02, 0.18]);
  for (const s of [1, -1]) {
    b.add(cyl(0.05, 0.05, 0.7, 16), '#dfe6f2', [s * 0.82, 0, 0], [0, 0, HP], 1, 'metal').add(
      box(1.9, 0.06, 1.0, 0.03, 3),
      ['#2f4fd0', '#5f8bff'],
      [s * 2.05, 0, 0],
      [s * 0.12, 0, 0],
      1,
      'car',
    );
    for (const x of [-0.47, 0, 0.47]) b.add(box(0.03, 0.075, 0.98, 0.01, 2), '#bcd2ff', [s * 2.05 + x, 0, 0], [s * 0.12, 0, 0]);
  }
  g.add(b.mesh());
  const L = [0, 1, 2, 3].map((k) => {
    const m = bag(BAGS[(k + i) % 4]).mesh(),
      a = (k / 4) * T2 + 0.6;
    m.position.set(Math.cos(a) * 0.75, -0.75 + (k % 2) * 0.25, Math.sin(a) * 0.75);
    m.scale.setScalar(0.62);
    g.add(m);
    return m;
  });
  return { g, L, kind: 'sat', r: 5.2, ry: 5 };
}
// a grumpy cloud of gas; it cheers up and turns white when the gas is gone
const PUFF = [
  [0, 0, 0, 0.95],
  [0.92, -0.1, 0.05, 0.7],
  [-0.92, -0.12, 0.05, 0.72],
  [0.45, 0.48, -0.05, 0.66],
  [-0.4, 0.52, -0.05, 0.62],
  [0.1, -0.22, 0.45, 0.72],
  [1.45, -0.26, 0, 0.42],
  [-1.48, -0.28, 0, 0.44],
];
const GAS = [
    ['#7fae1e', '#c4ec4a'],
    ['#7c4fc0', '#c79bf5'],
    ['#d9662a', '#ffb765'],
  ],
  DROP = ['#a6d92e', '#b07ff0', '#ff9a45'];
function gas(i) {
  const g = new THREE.Group(),
    mk = (c, face) => {
      const b = soft();
      for (const [x, y, z, r] of PUFF) b.add(ball(r, 5), c, [x, y, z], 0, [1, 0.92, 0.9], 'gloss');
      for (const s of [1, -1]) {
        b.add(ball(0.17, 4), '#ffffff', [s * 0.3, 0.02, 1.02], 0, [1, 1.15, 0.6], 'gloss')
          .add(ball(0.085, 4), '#22252c', [s * 0.28, 0.02, 1.125], 0, [1, 1.1, 0.5], 'gloss')
          .add(
            tube(
              face
                ? [
                    [s * 0.14, 0.27, 1.05],
                    [s * 0.3, 0.33, 1.04],
                    [s * 0.46, 0.27, 1.0],
                  ]
                : [
                    [s * 0.12, 0.16, 1.13],
                    [s * 0.3, 0.25, 1.1],
                    [s * 0.48, 0.35, 1.02],
                  ],
              0.034,
              10,
              12,
            ),
            face ? '#5a7a9a' : '#3d5a12',
          )
          .add(ball(0.1, 3), face ? '#ffb3c8' : '#b7e05a', [s * 0.56, -0.18, 0.98], 0, [1, 0.6, 0.4]);
      }
      b.add(
        tube(
          face
            ? [
                [-0.2, -0.2, 1.12],
                [0, -0.32, 1.16],
                [0.2, -0.2, 1.12],
              ]
            : [
                [-0.18, -0.32, 1.12],
                [0, -0.2, 1.17],
                [0.18, -0.32, 1.12],
              ],
          0.036,
          10,
          16,
        ),
        face ? '#5a3a44' : '#3d5a12',
      );
      return b.mesh();
    };
  const dirty = mk(GAS[i % 3], 0),
    clean = mk(['#dcecff', '#ffffff'], 1);
  g.add(dirty, clean);
  clean.visible = false;
  const L = Array.from({ length: 9 }, (_, k) => {
    const m = soft()
        .add(ball(0.24, 4), DROP[i % 3], 0, 0, 1, 'gloss')
        .add(ball(0.05, 2), '#ffffff', [0.09, 0.12, 0.17], 0, 1, 'lit')
        .mesh(),
      a = (k / 9) * T2;
    m.userData.o = a;
    g.add(m);
    return m;
  });
  return { g, L, dirty, clean, kind: 'gas', r: 6.4, ry: 5.4, orbit: 1, big: [1.75, 1.4, 1.95, 1.55][i % 4] };
}
// a flock of stray bags blown about by the wind
function flock(i) {
  const g = new THREE.Group(),
    L = Array.from({ length: 6 }, (_, k) => {
      const m = bag(['#ffffff', '#ffd23d', '#ff8ac0', '#6fd3ff'][(k + i) % 4]).mesh();
      m.scale.setScalar(0.8);
      m.userData.o = k;
      g.add(m);
      return m;
    });
  return { g, L, kind: 'bags', r: 2.9, ry: 2.8, one: 1 };
}

// where they hang: x, z, height above the lowest ground, kind
const AT = {
  near: [
    [-46, 6, 13, 0],
    [44, -44, 17, 1],
    [14, 40, 10, 2],
    [-20, -52, 15, 3],
    [70, 10, 14, 1],
    [-66, -30, 15, 2],
    [30, 6, 18, 0],
    [-6, -14, 14, 1],
    [-70, 16, 12, 1],
    [20, -58, 13, 1],
    [62, -26, 20, 1],
    [-44, -14, 19, 1],
  ],
  far: [
    [-40, 70, 15, 0],
    [34, 88, 12, 1],
    [-52, 176, 13, 0],
    [40, 160, 14, 2],
    [10, 216, 16, 1],
    [70, 206, 17, 3],
    [-70, 112, 10, 2],
    [24, 64, 17, 1],
    [-20, 120, 20, 1],
    [62, 128, 15, 1],
    [-46, 214, 18, 1],
    [42, 186, 20, 1],
  ],
  east: [
    [112, -4, 14, 0],
    [128, 22, 11, 1],
    [124, -40, 13, 2],
    [104, -26, 18, 1],
    [142, 4, 17, 1],
  ],
};
const HILL = [
  [-46, 6, 15, 0],
  [30, -30, 19, 1],
  [-10, 48, 12, 2],
  [60, 26, 20, 0],
  [96, 0, 30, 1],
  [130, 30, 26, 2],
  [160, 6, 36, 0],
  [194, 20, 42, 1],
  [206, -36, 42, 2],
  [150, -40, 34, 3],
  [-64, -44, 19, 1],
  [-70, 24, 16, 1],
  [4, -8, 20, 1],
  [80, -44, 28, 1],
  [112, 26, 24, 1],
  [178, -14, 42, 1],
  [-34, 76, 12, 1],
  [24, 92, 15, 1],
  [78, 74, 13, 0],
  [-6, 128, 17, 0],
  [58, 132, 14, 1],
  [-54, 146, 13, 1],
  [118, 84, 14, 1],
  [24, 176, 16, 1],
  [-24, 188, 13, 2],
];
export function makeSky(c) {
  const { scene, S, W, sound, wait, tween, spiral, earn, pop, say, confetti, flake, fill, local } = c,
    root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const sets = {};
  let cur = null,
    told = 0;
  const build = (k) =>
    (sets[k] ||= (() => {
      const P =
          k === 'mount'
            ? HILL
            : [...AT.near, ...(k === 'winter' || c.big() ? AT.far : []), ...(W.paths.far || W.paths.east ? AT.east : [])],
        G = new THREE.Group();
      let ng = 0;
      root.add(G);
      const L = P.map(([x, z, y, t], i) => {
        const q = t === 0 || t === 3 ? (k === 'space' ? satellite(i) : balloon(i)) : t === 1 ? gas(ng++) : flock(i);
        G.add(q.g);
        q.g.traverse((o) => {
          if (o.isMesh) o.castShadow = false;
        });
        Object.assign(q, {
          x0: x,
          z0: z,
          y0: y,
          s: i * 1.9,
          x,
          z,
          y,
          home: q.L.map((m) => [m.position.clone(), m.rotation.clone(), m.scale.x]),
        });
        return q;
      });
      return { G, L };
    })());
  const fresh = (q) => {
    q.st = 0;
    q.up = 0;
    q.busy = 0;
    q.g.visible = true;
    q.g.scale.setScalar(q.big || 1);
    if (q.clean) {
      q.clean.visible = false;
      q.dirty.visible = true;
    }
    q.L.forEach((m, i) => {
      q.g.add(m);
      m.visible = true;
      m.userData.off = 0;
      m.position.copy(q.home[i][0]);
      m.rotation.copy(q.home[i][1]);
      m.scale.setScalar(q.home[i][2]);
    });
  };
  // the thing leaves its place and winds up into the saucer
  const suck = (q, m, i) => {
    m.userData.off = 1;
    const p = m.getWorldPosition(V());
    m.removeFromParent();
    scene.add(m);
    m.position.copy(p);
    if (q.big) m.scale.setScalar(q.big);
    sound.pop(2 + (i % 6));
    return spiral(m, 0.8).then(() => {
      sound.coin(i);
      fill();
    });
  };
  const done = () => {
    if (cur.L.every((q) => q.st))
      wait(1.4).then(() => {
        if (!cur) return;
        say('The sky is clean!', 2.6);
        sound.yay();
        earn(50);
        pop('Clean sky! +50');
        confetti(local(0, 2.5, 0), 70);
        cur.t = S.now + 70;
      });
  };
  async function clean(q) {
    q.busy = 1;
    sound.ray?.(1.4);
    await Promise.all(q.L.filter((m) => !m.userData.off).map((m, i) => wait(i * 0.16).then(() => suck(q, m, i))));
    q.st = 1;
    if (q.clean) {
      q.dirty.visible = false;
      q.clean.visible = true;
    }
    sound.sparkle();
    const p = V(q.x, q.y, q.z);
    for (let i = 0; i < 26; i++)
      flake(p, ['#ff5f8f', '#ffd84a', '#6fd98a', '#55b8f5', '#ffffff'][i % 5], { up: 3, sp: 6, w: 0.16, h: 0.16, life: 1.2 });
    earn(10);
    pop(q.kind === 'gas' ? 'Clean air! +10' : q.kind === 'sat' ? 'Satellite fixed! +10' : 'Balloon is clean! +10');
    q.busy = 0;
    done();
  }
  return {
    root,
    set(k) {
      cur && (cur.G.visible = false);
      cur = build(k);
      cur.G.visible = true;
      cur.L.forEach(fresh);
      cur.t = 0;
    },
    get list() {
      return cur?.L;
    },
    tick(dt, t) {
      const on = !!c.hover() && !!cur && W.name !== 'garage';
      root.visible = on;
      if (!on) return;
      S.now = t;
      if (cur.t && t > cur.t) {
        cur.t = 0;
        cur.L.forEach(fresh);
      }
      if (!told && S.mode === 'drive' && t > 6) {
        told = 1;
        wait(3.5).then(() => S.mode === 'drive' && say('Fly up! Clean the sky!', 3));
      }
      const a = alt(S.x, S.z),
        sy = S.y + a + 0.8;
      for (const q of cur.L) {
        const w = q.kind === 'bags' ? 1.7 : 1;
        q.x = q.x0 + Math.sin(t * 0.11 * w + q.s) * 3.4;
        q.z = q.z0 + Math.cos(t * 0.09 * w + q.s * 1.3) * 3.4;
        if (q.st && q.kind !== 'gas' && q.kind !== 'bags') q.up = Math.min(6, q.up + dt * 0.7);
        const y = q.y0 + Math.sin(t * 0.7 + q.s) * 0.45 + (q.up || 0),
          h = alt(q.x, q.z);
        q.y = Math.max(y - h, 6);
        q.g.position.set(q.x, q.y, q.z);
        const yw = q.y + h,
          dx = S.x - q.x,
          dz = S.z - q.z;
        if (q.kind === 'gas') {
          const f = Math.atan2(c.cam.position.x - q.x, c.cam.position.z - q.z);
          q.g.rotation.y += Math.atan2(Math.sin(f - q.g.rotation.y), Math.cos(f - q.g.rotation.y)) * Math.min(1, dt * 2);
          q.g.scale.set(q.big * (1 + Math.sin(t * 1.7 + q.s) * 0.03), q.big * (1 + Math.cos(t * 1.7 + q.s) * 0.04), q.big);
        } else if (q.kind !== 'bags')
          q.g.rotation.set(
            Math.sin(t * 0.6 + q.s) * 0.05,
            t * (q.kind === 'sat' ? 0.25 : 0.12) + q.s,
            Math.cos(t * 0.5 + q.s) * 0.05,
          );
        if (q.orbit)
          q.L.forEach((m) => {
            if (m.userData.off) return;
            const o = m.userData.o + t * 0.8;
            m.position.set(Math.cos(o) * 1.95, Math.sin(o * 2) * 0.5 - 0.1, Math.sin(o) * 1.3);
          });
        if (q.one) {
          q.L.forEach((m, i) => {
            if (m.userData.off) return;
            const o = i * 1.05 + t * 0.22;
            m.position.set(Math.cos(o) * (3 + (i % 3)), Math.sin(t * 1.3 + i * 2) * 0.7, Math.sin(o) * (3 + (i % 2) * 1.6));
            m.rotation.set(Math.sin(t * 1.6 + i) * 0.5, t * 0.7 + i, Math.cos(t * 1.4 + i) * 0.5);
            if (
              S.mode === 'drive' &&
              Math.hypot(q.x + m.position.x - S.x, q.z + m.position.z - S.z) < q.r &&
              Math.abs(yw + m.position.y - sy) < q.ry
            )
              suck(q, m, i).then(() => {
                earn(2);
                if (!q.st && q.L.every((e) => e.userData.off)) {
                  q.st = 1;
                  sound.sparkle();
                  pop('All bags! +5');
                  earn(5);
                  done();
                }
              });
          });
          continue;
        }
        if (
          !q.st &&
          !q.busy &&
          S.mode === 'drive' &&
          dx * dx + dz * dz < q.r * q.r &&
          Math.abs(yw - (q.kind === 'balloon' ? 1.2 : 0) - sy) < q.ry
        )
          clean(q).catch((e) => {
            console.error(e);
            q.busy = 0;
            q.st = 1;
            c.ray(0);
          });
      }
    },
  };
}
