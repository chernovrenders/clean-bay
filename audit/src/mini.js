import { vp } from './view.js';
// Small games inside the places. Each one lives at a spot by the road and is played with one finger.
import { THREE, MAT, Build, poly, ext, side, box, cyl, lathe, ball, cap, tube, torus, loft, mtx, clamp, lerp } from './kit.js';
import { makeCubes, makeBarge, makeHay } from './stacks.js';
import { makeSorter } from './sorter.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  R = (a, b) => a + Math.random() * (b - a);
const badge = (f) => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff';
  x.beginPath();
  x.arc(128, 128, 122, 0, 7);
  x.fill();
  x.fillStyle = '#ffc21f';
  x.beginPath();
  x.arc(128, 128, 108, 0, 7);
  x.fill();
  x.fillStyle = '#fff6da';
  x.beginPath();
  x.arc(128, 128, 92, 0, 7);
  x.fill();
  x.lineJoin = x.lineCap = 'round';
  f(x);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
  s.renderOrder = 7;
  s.userData.noAO = true;
  return s;
};
// yellow crane: hook hangs at (x, y) in front of the mast
function crane(H, reach) {
  const g = new THREE.Group(),
    b = new Build(),
    Y = '#ffc21f',
    n = Math.round(H / 0.9);
  b.add(box(1.7, 0.3, 1.7, 0.08), '#8a93a3', [0, 0.15, 0]);
  for (const x of [-0.36, 0.36]) for (const z of [-0.36, 0.36]) b.add(box(0.12, H, 0.12, 0.02, 1), Y, [x, H / 2, z]);
  for (let i = 0; i < n; i++) {
    const y = 0.5 + i * 0.9;
    for (const s of [1, -1]) {
      b.add(box(0.06, 1.12, 0.06, 0.01, 1), Y, [0, y + 0.3, s * 0.36], [0, 0, (i % 2 ? 1 : -1) * 0.7]).add(
        box(0.06, 1.12, 0.06, 0.01, 1),
        Y,
        [s * 0.36, y + 0.3, 0],
        [(i % 2 ? 1 : -1) * 0.7, 0, 0],
      );
    }
  }
  const L = reach + 1.2;
  for (const [y, z] of [
    [H, -0.3],
    [H, 0.3],
    [H + 0.62, 0],
  ])
    b.add(box(L + 2.4, 0.1, 0.1, 0.02, 1), Y, [-L / 2 + 1.2, y, z]);
  for (let i = 0; i < (L + 2) / 0.7; i++)
    for (const s of [1, -1])
      b.add(box(0.05, 0.86, 0.05, 0.01, 1), Y, [2.2 - i * 0.7, H + 0.3, s * 0.15], [s * 0.46, 0, (i % 2 ? 1 : -1) * 0.5]);
  b.add(box(1.0, 0.9, 0.9, 0.08), '#e5342b', [1.9, H - 0.2, 0])
    .add(box(0.95, 0.95, 1.0, 0.16, 4), '#ffffff', [0, H - 0.72, 0.62])
    .add(box(0.8, 0.5, 0.06, 0.03), '#8fd6ee', [0, H - 0.62, 1.13], 0, 1, 'window')
    .add(cyl(0.03, 0.02, 1.0, 6), Y, [0, H + 1.1, 0])
    .add(ball(0.09, 2), '#e5342b', [0, H + 1.62, 0]);
  g.add(b.mesh());
  const tr = new Build()
    .add(box(0.7, 0.22, 0.8, 0.06), '#37415a')
    .both(cyl(0.09, 0.09, 0.9, 12), '#c3c9d2', [0.24, -0.08, 0], [1.571, 0, 0])
    .mesh();
  g.add(tr);
  const rope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 1, 14).translate(0, -0.5, 0),
    new THREE.MeshStandardMaterial({ color: '#37415a' }),
  );
  g.add(rope);
  const hook = new Build()
    .add(box(0.34, 0.26, 0.2, 0.06), '#e5342b', [0, 0.3, 0])
    .add(cyl(0.1, 0.1, 0.24, 16), '#ffc21f', [0, 0.3, 0], [1.571, 0, 0])
    .add(
      tube(
        [
          [0, 0.18, 0],
          [0, 0.02, 0],
          [0.12, -0.1, 0],
          [0.02, -0.2, 0],
          [-0.11, -0.1, 0],
        ],
        0.04,
        10,
        18,
      ),
      '#c3c9d2',
      0,
      0,
      1,
      'metal',
    )
    .mesh();
  g.add(hook);
  g.userData.at = (x, y, z = 0) => {
    tr.position.set(x, H - 0.14, 0);
    hook.position.set(x, y, z);
    rope.position.set(x, H - 0.2, 0);
    const d = V(0, y + 0.4 - H + 0.2, z);
    rope.scale.y = d.length();
    rope.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize());
  };
  g.userData.hook = hook;
  return g;
}

export function minis(c) {
  // c: scene, cam, dry, sound, puff, flake, earn, pop, say, tween, wait, confetti, phys, ptr
  const { scene, cam, sound, tween, wait } = c,
    G = {},
    ray = new THREE.Raycaster(),
    pl = new THREE.Plane(),
    hit = V();
  const onPlane = (x, y, z) => {
      ray.setFromCamera(new THREE.Vector2((x / vp.w) * 2 - 1, 1 - (y / vp.h) * 2), cam);
      pl.setFromNormalAndCoplanarPoint(V(0, 0, 1), V(0, 0, z));
      return ray.ray.intersectPlane(pl, hit);
    },
    sp = (p) => {
      const q = p.clone().project(cam);
      return [((q.x + 1) / 2) * vp.w, ((1 - q.y) / 2) * vp.h];
    },
    drop = (o, y, s = 1) =>
      new Promise((r) => {
        let v = 0;
        c.live.push((dt) => {
          v += 17 * dt * s;
          o.position.y -= v * dt;
          if (o.position.y <= y) {
            o.position.y = y;
            r(v);
            return true;
          }
        });
      });

  G.cubes = makeCubes(c, crane, badge);
  G.barge = makeBarge(c, crane, badge);
  G.lunch = makeSorter(c, badge);

  G.bales = makeHay(c, crane, badge);

  // ---------- vegetable patch: pull, pop, into the basket
  {
    const X = 4,
      Z = -37.6,
      g = new THREE.Group(),
      C3 = (q) => new THREE.Color(q);
    g.position.set(X, 0, Z);
    {
      const b = new Build(),
        soil = (geo, p, r) =>
          b.tint(
            geo,
            (x, y, z) =>
              C3('#5a3620').lerp(
                C3('#8a5a36'),
                clamp(0.45 + 0.5 * Math.sin(x * 9 + z * 5) * Math.sin(z * 11 - x * 3) + y * 0.3, 0, 1),
              ),
            p,
            r,
            1,
            'matte',
          );
      soil(box(7.62, 0.3, 2.98, 0.1, 4), [0, 0.06, 0]);
      for (const z of [-0.75, 0.55]) {
        const N = 90,
          M = 14,
          pos = [],
          ix = [];
        for (let i = 0; i <= N; i++)
          for (let k = 0; k <= M; k++) {
            const x = -3.35 + (i / N) * 6.7,
              a = (k / M) * Math.PI,
              e = Math.pow(1 - Math.pow(Math.abs(x) / 3.36, 14), 0.5),
              r = (0.36 + 0.025 * Math.sin(x * 6.3 + z) + 0.018 * Math.sin(x * 15 + a * 4)) * e;
            pos.push(x, 0.14 + Math.sin(a) * r * 0.95, z + Math.cos(a) * r * 1.15);
            if (i && k) {
              const p = i * (M + 1) + k,
                o = p - M - 1;
              ix.push(o - 1, o, p - 1, o, p, p - 1);
            }
          }
        const q = new THREE.BufferGeometry();
        q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        q.setIndex(ix);
        q.computeVertexNormals();
        if (q.attributes.normal.getY(M / 2 + 5 * (M + 1)) < 0) {
          q.setIndex(ix.reverse());
          q.computeVertexNormals();
        }
        soil(q, 0, 0);
      }
      for (let i = 0; i < 70; i++) {
        const s = R(0.03, 0.085);
        b.add(
          ball(s, 2),
          ['#6b4227', '#845634', '#57351f'][i % 3],
          [R(-3.4, 3.4), 0.2 + R(0, 0.02), R(-1.3, 1.3)],
          [R(0, 6), R(0, 6), 0],
          [1.2, 0.75, 1],
          'matte',
        );
      }
      for (const [z, d] of [
        [1.52, 0],
        [-1.52, 1],
      ])
        for (const y of [0.1, 0.29])
          b.add(
            box(7.7, 0.17, 0.12, 0.045, 4),
            y > 0.2 ? ['#d99a56', '#efbb7a'] : ['#c98645', '#e0a663'],
            [d ? 0.02 : 0, y, z],
            0,
            1,
            'matte',
          );
      for (const x of [-3.78, 3.78]) {
        for (const y of [0.1, 0.29])
          b.add(
            box(0.12, 0.17, 3.1, 0.045, 4),
            y > 0.2 ? ['#d99a56', '#efbb7a'] : ['#c98645', '#e0a663'],
            [x, y, 0],
            0,
            1,
            'matte',
          );
        for (const z of [-1.5, 1.5])
          b.add(box(0.22, 0.56, 0.22, 0.07, 4), ['#b87538', '#e0a663'], [x, 0.22, z], 0, 1, 'matte').add(
            ball(0.04, 2),
            '#8a5228',
            [x, 0.34, z + Math.sign(z) * 0.11],
            0,
            1,
            'matte',
          );
      }
      g.add(b.mesh());
    }
    // a woven basket with a striped cloth
    const bk = new Build();
    {
      const pos = [],
        ix = [],
        N = 120,
        M = 26;
      for (let j = 0; j <= M; j++)
        for (let i = 0; i <= N; i++) {
          const u = j / M,
            a = (i / N) * 6.28319,
            w = Math.sin(a * 15 + (Math.floor(u * 6.5) % 2) * Math.PI) * 0.022 + 0.018 * Math.abs(Math.sin(u * 6.5 * Math.PI)),
            r = lerp(0.52, 0.74, Math.pow(u, 0.8)) + w;
          pos.push(Math.cos(a) * r, u * 0.64, Math.sin(a) * r);
          if (i && j) {
            const p = j * (N + 1) + i,
              o = p - N - 1;
            ix.push(o - 1, p - 1, o, o, p - 1, p);
          }
        }
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      q.setIndex(ix);
      q.computeVertexNormals();
      bk.tint(
        q,
        (x, y, z) => {
          const a = Math.atan2(z, x),
            k = Math.sin(a * 15 + (Math.floor((y / 0.64) * 6.5) % 2) * Math.PI);
          return C3('#a8652f').lerp(C3('#eab677'), clamp(0.5 + k * 0.5, 0, 1));
        },
        0,
        0,
        1,
        'matte',
      );
    }
    bk.add(cyl(0.56, 0.52, 0.05, 40, 0.01), '#8a5228', [0, 0.05, 0], 0, 1, 'matte').add(
      cyl(0.66, 0.56, 0.05, 40, 0.01),
      '#6b3f1f',
      [0, 0.3, 0],
      0,
      1,
      'matte',
    );
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * 6.28319;
      bk.add(
        cap(0.04, 0.15, 8),
        i % 2 ? '#e8b06c' : '#c98544',
        [Math.cos(a) * 0.765, 0.655, Math.sin(a) * 0.765],
        [1.1, -a, 0.5],
        1,
        'matte',
      );
    }
    bk.add(
      tube(
        [
          [-0.74, 0.62, 0],
          [-0.7, 1.12, 0],
          [0, 1.52, 0],
          [0.7, 1.12, 0],
          [0.74, 0.62, 0],
        ],
        0.05,
        14,
        60,
      ),
      ['#c98544', '#eab677'],
      0,
      0,
      1,
      'matte',
    );
    {
      const p = [];
      for (let i = 0; i < 80; i++) {
        const a = (i / 80) * 6.28319;
        p.push([
          Math.cos(a) * (0.7 + 0.02 * Math.sin(a * 9)),
          0.66 + 0.035 * Math.sin(a * 6),
          Math.sin(a) * (0.7 + 0.02 * Math.sin(a * 9)),
        ]);
      }
      bk.tint(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            p.map((q) => V(...q)),
            true,
          ),
          160,
          0.055,
          12,
          true,
        ),
        (x, y, z) => (Math.sin(Math.atan2(z, x) * 22) > 0 ? C3('#ff6b6b') : C3('#fff6ea')),
        0,
        0,
        1,
        'matte',
      );
    }
    const bm = bk.mesh();
    bm.position.set(4.7, 0, 1.6);
    bm.scale.setScalar(1.25);
    g.add(bm);
    // a real leaf: a stalk, a cupped blade with a light rib, a wavy edge
    const leafG = (L, W, bend, wave, stalk) => {
      const N = 22,
        M = 8,
        F = (u, v) => {
          const s = u < stalk ? 0 : (u - stalk) / (1 - stalk),
            w = W * (u < stalk ? 0.07 : 0.07 + Math.pow(Math.sin(Math.min(1, s * 1.02) * Math.PI), 0.62) * (1 - s * 0.3)),
            a = bend * u,
            y = (Math.sin(a) / (bend || 1)) * L,
            o = ((1 - Math.cos(a)) / (bend || 1)) * L,
            c = v * v * w * 0.55 + (s > 0 ? Math.sin(s * wave) * Math.abs(v) * w * 0.16 : 0);
          return [v * w, y + c * Math.sin(a), o - c * Math.cos(a)];
        },
        pos = [],
        uv = [],
        ix = [];
      for (const sd of [0, 1]) {
        const b0 = pos.length / 3;
        for (let i = 0; i <= N; i++)
          for (let j = 0; j <= M; j++) {
            const u = i / N,
              v = (j / M) * 2 - 1,
              p = F(u, v);
            pos.push(p[0], p[1], p[2] + (sd ? 0.008 : 0));
            uv.push(u, v);
            if (i && j) {
              const p1 = b0 + i * (M + 1) + j,
                o = p1 - M - 1;
              sd ? ix.push(o - 1, p1 - 1, o, o, p1 - 1, p1) : ix.push(o - 1, o, p1 - 1, o, p1, p1 - 1);
            }
          }
      }
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      q.setIndex(ix);
      q.computeVertexNormals();
      q.userData.uv = uv;
      return q;
    };
    const leaves = (b, n, L, W, bend, c0, c1, rib, o = {}) => {
      for (let i = 0; i < n; i++) {
        const k = i / n,
          a = i * 2.39996,
          q = leafG(
            L * (0.72 + (0.36 * ((i * 7) % 5)) / 4),
            W * (0.85 + (0.3 * ((i * 3) % 4)) / 3),
            bend * (0.55 + 0.75 * k),
            15 + i,
            o.stalk ?? 0.22,
          ),
          U = q.userData.uv,
          P = q.attributes.position,
          col = new Float32Array(P.count * 3);
        for (let j = 0; j < P.count; j++) {
          const u = U[j * 2],
            v = Math.abs(U[j * 2 + 1]),
            c = C3(c0).lerp(C3(c1), clamp(u * 0.8 + (i % 3) * 0.1, 0, 1));
          if (v < 0.2 || u < (o.stalk ?? 0.22)) c.lerp(C3(rib), 0.85);
          else if (Math.abs(Math.sin(u * 26 + v * 5)) < 0.16) c.lerp(C3(rib), 0.35);
          col.set([c.r, c.g, c.b], j * 3);
        }
        const map = {},
          key = (x, y, z) => x.toFixed(5) + y.toFixed(5) + z.toFixed(5);
        for (let j = 0; j < P.count; j++) map[key(P.getX(j), P.getY(j), P.getZ(j))] = j;
        b.tint(
          q,
          (x, y, z) => {
            const j = map[key(x, y, z)] ?? 0;
            return new THREE.Color(col[j * 3], col[j * 3 + 1], col[j * 3 + 2]);
          },
          [Math.sin(a) * 0.03, 0, Math.cos(a) * 0.03],
          [(o.lean ?? 0.1) + k * (o.open ?? 0.55), a, 0, 'YXZ'],
          1,
          'matte',
        );
      }
    };
    const feather = (b, n, L) => {
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996,
          t = 0.15 + (i / n) * 0.55,
          q = (u) => [
            Math.sin(a) * u * L * t * (0.6 + u * 0.7),
            u * L * (1 - t * 0.28 * u),
            Math.cos(a) * u * L * t * (0.6 + u * 0.7),
          ];
        b.add(tube([q(0), q(0.35), q(0.7), q(1)], 0.018, 8, 18), ['#4e9a38', '#7cc94e'], 0, 0, 1, 'matte');
        for (let k = 4; k < 15; k++) {
          const u = k / 15,
            p = q(u),
            w = 0.19 * Math.sin(u * 2.7);
          for (const s of [1, -1])
            for (const e of [0.55, 1])
              b.blade(
                p,
                [Math.cos(a) * s * e, 0.75, -Math.sin(a) * s * e],
                w * (e < 1 ? 1.1 : 0.85),
                0.024,
                ['#3f9a35', '#5cb83f', '#86d158'][(k + i) % 3],
              );
        }
      }
    };
    const face = (b, y, z, s = 1) => {
      for (const e of [1, -1])
        b.add(ball(0.044 * s, 3), '#2a2228', [e * 0.085 * s, y, z], 0, [1, 1.25, 0.5], 'gloss')
          .add(ball(0.015 * s, 2), '#ffffff', [e * 0.085 * s + 0.012, y + 0.02 * s, z + 0.022 * s], 0, 1, 'gloss')
          .add(ball(0.03 * s, 2), '#ff9aa8', [e * 0.15 * s, y - 0.05 * s, z - 0.025 * s], 0, [1, 0.65, 0.4], 'matte');
      b.add(
        tube(
          [
            [-0.045 * s, y - 0.058 * s, z + 0.008],
            [0, y - 0.088 * s, z + 0.012],
            [0.045 * s, y - 0.058 * s, z + 0.008],
          ],
          0.009 * s,
          8,
          14,
        ),
        '#5a2a22',
        0,
        0,
        1,
        'gloss',
      );
    };
    const skinG = (st, na = 56) => {
      const c = new THREE.CatmullRomCurve3(
        st.map(([r, y]) => V(r, y, 0)),
        false,
        'centripetal',
      )
        .getPoints(48)
        .map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
      return new THREE.LatheGeometry(c, na);
    };
    const veg = (k) => {
      const b = new Build();
      if (k === 0) {
        const q = skinG([
            [0, -1.06],
            [0.012, -1.02],
            [0.05, -0.84],
            [0.115, -0.55],
            [0.175, -0.24],
            [0.205, -0.05],
            [0.17, 0.05],
            [0.07, 0.075],
            [0, 0.06],
          ]),
          P = q.attributes.position;
        for (let i = 0; i < P.count; i++) {
          const y = P.getY(i),
            a = Math.atan2(P.getZ(i), P.getX(i));
          let d = 0;
          for (const [y0, a0, w] of [
            [-0.12, 2.8, 0.9],
            [-0.26, -0.7, 1.0],
            [-0.36, 1.7, 0.8],
            [-0.5, -2.3, 1.1],
            [-0.62, 0.2, 0.8],
            [-0.74, 2.2, 1],
          ]) {
            const da = Math.atan2(Math.sin(a - a0), Math.cos(a - a0));
            d += Math.exp(-Math.pow((y - y0) / 0.014, 2)) * Math.max(0, 1 - Math.abs(da) / w);
          }
          const m = 1 - 0.07 * Math.min(1, d);
          P.setX(i, P.getX(i) * m);
          P.setZ(i, P.getZ(i) * m);
        }
        q.computeVertexNormals();
        b.tint(
          q,
          (x, y) => C3('#ff7a12').lerp(C3('#ffab45'), clamp((y + 1) * 0.75 + 0.15 * Math.sin(y * 40), 0, 1)),
          0,
          0,
          1,
          'gloss',
        );
        face(b, -0.2, 0.172);
        feather(b, 9, 0.62);
      } else if (k === 1) {
        b.tint(
          skinG([
            [0, -0.86],
            [0.006, -0.8],
            [0.022, -0.66],
            [0.06, -0.55],
            [0.18, -0.47],
            [0.27, -0.32],
            [0.285, -0.18],
            [0.22, -0.03],
            [0.09, 0.03],
            [0, 0.025],
          ]),
          (x, y) =>
            C3('#ffffff')
              .lerp(C3('#ff2f6e'), clamp((y + 0.53) * 6.5, 0, 1))
              .lerp(C3('#e0195a'), clamp((y + 0.1) * 3, 0, 0.5)),
          0,
          0,
          1,
          'gloss',
        );
        face(b, -0.2, 0.272, 1.15);
        leaves(b, 8, 0.62, 0.105, 0.95, '#3f9f3a', '#8ed25a', '#d8f0b0', { stalk: 0.3, open: 0.62 });
      } else if (k === 2) {
        b.tint(
          skinG([
            [0, -0.92],
            [0.008, -0.85],
            [0.03, -0.7],
            [0.09, -0.56],
            [0.24, -0.46],
            [0.33, -0.3],
            [0.33, -0.16],
            [0.24, -0.02],
            [0.1, 0.045],
            [0, 0.04],
          ]),
          (x, y) => C3('#8f1d52').lerp(C3('#c2356f'), clamp(0.4 + y * 1.4 + 0.25 * Math.sin(y * 34), 0, 1)),
          0,
          0,
          1,
          'gloss',
        );
        face(b, -0.21, 0.318, 1.2);
        leaves(b, 8, 0.72, 0.115, 0.8, '#2f7f3a', '#5fb04a', '#d9447a', { stalk: 0.34, open: 0.5 });
      } else {
        b.tint(
          skinG([
            [0, -0.78],
            [0.008, -0.72],
            [0.03, -0.6],
            [0.12, -0.5],
            [0.3, -0.4],
            [0.37, -0.26],
            [0.35, -0.12],
            [0.23, 0.0],
            [0.09, 0.045],
            [0, 0.04],
          ]),
          (x, y) => C3('#fffaf0').lerp(C3('#a455d8'), clamp((y + 0.24) * 7, 0, 1)),
          0,
          0,
          1,
          'gloss',
        );
        face(b, -0.24, 0.352, 1.25);
        leaves(b, 7, 0.68, 0.125, 0.85, '#3a9240', '#8fd45f', '#e6f6c4', { stalk: 0.24, open: 0.6 });
      }
      return b.mesh();
    };
    const mole = new THREE.Group();
    {
      const b = new Build()
        .add(
          loft(
            [
              [0, -0.5, 0, 0.3, 0.28],
              [0, 0, 0, 0.32, 0.3],
              [0, 0.32, 0.02, 0.25, 0.24],
              [0, 0.5, 0.02, 0.08, 0.08],
            ],
            20,
          ),
          '#5b4a52',
        )
        .add(
          loft(
            [
              [0, 0.22, 0.2, 0.15, 0.12],
              [0, 0.2, 0.36, 0.09, 0.08],
              [0, 0.2, 0.44, 0.03, 0.03],
            ],
            14,
          ),
          '#c9a08f',
        )
        .add(ball(0.065, 2), '#ff7da6', [0, 0.22, 0.46])
        .both(ball(0.035, 2), '#22252c', [0.1, 0.34, 0.22])
        .both(ball(0.1, 2), '#ffb9c6', [0.27, 0.02, 0.2], 0, [0.7, 0.5, 1.2])
        .add(
          lathe(
            [
              [0.02, 0.5],
              [0.12, 0.46],
              [0.3, 0.4],
              [0.3, 0.43],
              [0.14, 0.62],
              [0, 0.64],
            ],
            20,
          ),
          '#ffc21f',
        );
      mole.add(b.mesh());
    }
    g.add(mole);
    const P = (G.garden = {
      place: ['farm'],
      x: 4,
      z: -33.6,
      name: 'Veggie Patch',
      g,
      tip: 'Pull the leaves up!',
      icon: badge((x) => {
        x.save();
        x.translate(128, 128);
        x.rotate(0.5);
        x.fillStyle = '#ff8a1f';
        x.beginPath();
        x.moveTo(-26, -18);
        x.quadraticCurveTo(0, -36, 26, -18);
        x.quadraticCurveTo(20, 34, 0, 76);
        x.quadraticCurveTo(-20, 34, -26, -18);
        x.fill();
        x.strokeStyle = '#4aa53a';
        x.lineWidth = 14;
        for (const a of [-20, 0, 20]) {
          x.beginPath();
          x.moveTo(0, -24);
          x.quadraticCurveTo(a, -50, a * 1.5, -72);
          x.stroke();
        }
        x.restore();
      }),
      L: [],
      cam: (P1, P2, por) => {
        P1.set(X + (por ? 0.9 : 0.8), por ? 9.5 : 5.6, Z + (por ? 16.5 : 7.4));
        P2.set(X + (por ? 0.9 : 0.9), por ? 0.6 : 0.55, Z + 0.2);
      },
      start() {
        P.L.forEach((q) => g.remove(q.m));
        P.L = [];
        for (let i = 0; i < 10; i++) {
          const m = veg([0, 1, 2, 3, 0, 3, 0, 1, 0, 2][i]);
          m.position.set(-2.8 + (i % 5) * 1.4, 0.28, i < 5 ? -0.75 : 0.55);
          m.scale.setScalar(1.12);
          g.add(m);
          P.L.push({ m, x: m.position.x, z: m.position.z, u: 0, a: R(0, 6) });
        }
        P.n = 0;
        P.h = null;
        P.mt = 2.5;
        P.ms = 0;
      },
      tick(dt, t) {
        for (const q of P.L)
          if (!q.out) {
            if (q !== P.h) q.u = lerp(q.u, 0, Math.min(1, dt * 9));
            q.m.position.y = 0.48 + q.u * 0.42;
            q.m.scale.set(1 - q.u * 0.12, 1 + q.u * 0.22, 1 - q.u * 0.12);
            q.m.rotation.z = q === P.h ? Math.sin(t * 34) * 0.07 * q.u : Math.sin(t * 1.6 + q.a) * 0.04;
          }
        if (P.h && c.ptr.on) {
          P.h.u = clamp((P.y0 - c.ptr.y) / Math.max(60, vp.h * 0.13), 0, 1);
          if (Math.random() < P.h.u * 0.4)
            c.puff(V(X + P.h.x, 0.35, Z + P.h.z), '#7d5230', { up: 1.6, sp: 1.6, size: 0.05, life: 0.4 });
          if (P.h.u >= 1) P.pull(P.h);
        }
        P.mt -= dt;
        if (P.mt < 0) {
          P.ms = P.ms ? 0 : 1;
          P.mt = P.ms ? 2.2 : R(2.5, 5);
          if (P.ms) {
            mole.position.x = [-2.1, -0.7, 0.7, 2.1][Math.floor(R(0, 4))];
            mole.position.z = -0.1;
            P.mh = 0;
            sound.pop(1);
          }
        }
        mole.position.y = lerp(mole.position.y, P.ms ? 0.45 : -0.9, Math.min(1, dt * 9));
        mole.rotation.y = Math.sin(t * 3) * 0.35;
      },
      down(x, y) {
        if (P.ms && !P.mh) {
          const [a, b] = sp(V(X + mole.position.x, 0.8, Z));
          if (Math.hypot(a - x, b - y) < 62) {
            P.mh = 1;
            P.mt = 0.3;
            sound.boing();
            c.earn(3);
            c.pop('A mole! +3');
            return;
          }
        }
        let d = Math.max(70, vp.h * 0.13);
        P.h = null;
        for (const q of P.L)
          if (!q.out) {
            const [a, b] = sp(V(X + q.x, 0.6, Z + q.z)),
              r = Math.hypot(a - x, b - y);
            if (r < d) {
              d = r;
              P.h = q;
              P.y0 = y;
            }
          }
        if (P.h) sound.rustle();
      },
      up() {
        P.h = null;
      },
      async pull(q) {
        P.h = null;
        q.out = 1;
        sound.pop(5 + P.n);
        sound.rustle();
        for (let i = 0; i < 16; i++)
          c.puff(V(X + q.x, 0.4, Z + q.z), i % 2 ? '#7d5230' : '#5f3d22', { up: 4, sp: 3.5, size: 0.08, life: 0.6 });
        const a = q.m.position.clone(),
          k = P.n++,
          b = V(4.7 + R(-0.4, 0.4), 0.75 + k * 0.035, 1.6 + R(-0.35, 0.35));
        q.m.scale.setScalar(1);
        await tween(
          0.65,
          (u) => {
            q.m.position.lerpVectors(a, b, u);
            q.m.position.y += Math.sin(u * Math.PI) * 2.6;
            q.m.rotation.set(u * 2.6, u * 5, u * 1.2);
          },
          (u) => u,
        );
        sound.thud(0.35);
        c.earn(1);
        sound.coin(k);
        if (P.L.every((o) => o.out) && c.on() === P) {
          await wait(0.4);
          c.win(15, 'Harvest is in!');
        }
      },
      stop() {
        P.ms = 0;
        mole.position.y = -0.9;
      },
    });
    P.start();
    mole.position.y = -0.9;
  }

  // ---------- dress the tree
  {
    const X = -27.0,
      Z = 37.0,
      g = new THREE.Group();
    g.position.set(X, 0, Z);
    const t = new Build(),
      K = ['#1f6b3e', '#2f8a50', '#256f42'];
    t.add(cyl(0.34, 0.28, 0.9, 12), '#7a4a28', [0, 0.45, 0]).add(cyl(0.75, 0.62, 0.55, 24, 0.05), '#e5342b', [0, 0.27, 0]);
    for (let k = 0; k < 6; k++) {
      const y = 0.85 + k * 0.82,
        r = 2.35 - k * 0.36;
      t.add(new THREE.ConeGeometry(r * 0.82, 1.5, 28), ['#174d2f', '#2a7444'], [0, y + 0.6, 0], 0, 1, 'matte');
      for (let i = 0; i < 96 - k * 11; i++) {
        const a = i * 2.4,
          q = Math.sqrt(Math.random());
        t.blade(
          [Math.cos(a) * r * 0.76 * q, y + 0.72 - q * 0.66, Math.sin(a) * r * 0.76 * q],
          [Math.cos(a), -0.42, Math.sin(a)],
          0.72,
          0.13,
          K[i % 3],
        );
      }
    }
    g.add(c.dry(t.mesh()));
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(2.55, 6.1, 40, 1, true).translate(0, 3.75, 0),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    g.add(cone);
    const orn = (i) => {
      const k = i % 5,
        b = new Build(),
        C = ['#e5342b', '#ffc21f', '#37a7f0', '#ff6fae', '#8a5cf0'][i % 5];
      const cp = () => b.add(cyl(0.05, 0.05, 0.08, 10), '#ffd257', [0, 0.02, 0], 0, 1, 'metal');
      if (k === 0 || k === 3) {
        b.add(ball(0.24, 3), C, [0, -0.24, 0]).add(torus(0.243, 0.03, 6.2832, 28, 6), '#ffffff', [0, -0.24, 0], [1.571, 0, 0]);
        cp();
      } else if (k === 1) {
        const s = new THREE.Shape();
        for (let q = 0; q < 10; q++) {
          const a = q * 0.6283 + 1.571,
            r = q % 2 ? 0.13 : 0.29;
          q ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(0, r);
        }
        b.add(ext(s, 0.12, 0.035, 2), C, [0, -0.27, 0]);
        cp();
      } else if (k === 2) {
        b.add(
          lathe(
            [
              [0, -0.52],
              [0.26, -0.5],
              [0.24, -0.38],
              [0.17, -0.14],
              [0.08, -0.02],
              [0, 0],
            ],
            24,
          ),
          C,
        )
          .add(ball(0.07, 2), '#ffc21f', [0, -0.54, 0])
          .add(torus(0.235, 0.025, 6.2832, 26, 6), '#ffffff', [0, -0.42, 0], [1.571, 0, 0]);
        cp();
      } else {
        b.add(ball(0.21, 3), '#ffffff', [0, -0.42, 0])
          .add(ball(0.15, 3), '#ffffff', [0, -0.14, 0])
          .add(new THREE.ConeGeometry(0.025, 0.14, 8).rotateX(-1.571), '#ff7a1a', [0, -0.14, -0.2])
          .both(ball(0.018, 1), '#22252c', [0.05, -0.09, -0.135])
          .add(torus(0.12, 0.035, 6.2832, 20, 6), '#e5342b', [0, -0.27, 0], [1.571, 0, 0]);
      }
      return c.dry(b.mesh());
    };
    {
      const b = new Build()
        .add(box(6.0, 0.16, 0.9, 0.04), '#d9a05b', [0, 0.84, -3.0])
        .both(box(0.12, 0.8, 0.7, 0.03), '#b97c3a', [2.7, 0.42, -3.0])
        .add(box(5.9, 0.1, 0.06, 0.02), '#e5342b', [0, 0.84, -3.46]);
      g.add(c.dry(b.mesh()));
    }
    const st = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = i * 0.6283 + 1.571,
        r = i % 2 ? 0.27 : 0.62;
      i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(0, r);
    }
    const star = new THREE.Mesh(
      ext(st, 0.2, 0.06, 2),
      new THREE.MeshStandardMaterial({ color: '#ffd23d', emissive: '#ffb400', emissiveIntensity: 0.9 }),
    );
    star.visible = false;
    g.add(star);
    const Y = (G.tree = {
      place: ['winter'],
      x: X,
      z: 33.4,
      name: 'Dress the Tree',
      g,
      tip: 'Hang the toys on the tree!',
      icon: badge((x) => {
        x.fillStyle = '#2f8a50';
        for (const [y, w] of [
          [70, 34],
          [104, 50],
          [142, 66],
        ]) {
          x.beginPath();
          x.moveTo(128, y - 34);
          x.lineTo(128 + w, y + 26);
          x.lineTo(128 - w, y + 26);
          x.fill();
        }
        x.fillStyle = '#7a4a28';
        x.fillRect(118, 168, 20, 22);
        [
          ['#e5342b', 112, 112],
          ['#ffc21f', 146, 136],
          ['#37a7f0', 104, 152],
        ].forEach(([k, a, b]) => {
          x.fillStyle = k;
          x.beginPath();
          x.arc(a, b, 11, 0, 7);
          x.fill();
        });
      }),
      L: [],
      cam: (P1, P2, por) => {
        P1.set(X + 0.2, por ? 4.6 : 3.7, Z - (por ? 17 : 12.2));
        P2.set(X, por ? 3.0 : 3.15, Z);
      },
      start() {
        Y.L.forEach((q) => g.remove(q.m));
        Y.L = [];
        star.visible = false;
        for (let i = 0; i < 10; i++) {
          const m = orn(i),
            h = V(-2.55 + i * 0.565, 1.46, -3.0);
          m.position.copy(h);
          g.add(m);
          Y.L.push({ m, h, a: R(0, 6) });
        }
        Y.h = null;
      },
      tick(dt, t) {
        for (const q of Y.L) if (q.on) q.m.rotation.x = Math.sin(t * 1.8 + q.a) * 0.1;
        if (Y.h) {
          const p = onPlane(c.ptr.x, c.ptr.y, Z - 2.9);
          if (p) Y.h.m.position.lerp(V(p.x - X, p.y + 0.25, -2.9), Math.min(1, dt * 18));
        }
        if (star.visible) star.rotation.y = t * 1.2;
      },
      down(x, y) {
        let d = Math.max(64, vp.w * 0.045);
        for (const q of Y.L)
          if (!q.on) {
            const [a, b] = sp(V(X + q.h.x, q.h.y - 0.24, Z - 3)),
              r = Math.hypot(a - x, b - y);
            if (r < d) {
              d = r;
              Y.h = q;
            }
          }
        if (Y.h) {
          sound.pop(3);
          Y.h.m.scale.setScalar(1.25);
        }
      },
      async up() {
        const q = Y.h;
        if (!q) return;
        Y.h = null;
        cone.updateWorldMatrix(true, false);
        const [tx] = sp(V(X, 3, Z)),
          tol = Math.max(70, vp.h * 0.16);
        let h = null;
        for (let k = 0; k <= 1 && !h; k += 0.125) {
          const dx = tx - c.ptr.x,
            x = c.ptr.x + Math.sign(dx) * Math.min(Math.abs(dx), tol * k);
          ray.setFromCamera(new THREE.Vector2((x / vp.w) * 2 - 1, 1 - (c.ptr.y / vp.h) * 2), cam);
          h = ray.intersectObject(cone)[0];
        }
        q.m.scale.setScalar(1.15);
        if (!h) {
          const a = q.m.position.clone();
          await tween(0.3, (u) => q.m.position.lerpVectors(a, q.h, u));
          q.m.scale.setScalar(1);
          return;
        }
        q.on = 1;
        q.m.position.copy(h.point).sub(g.position);
        q.m.position.z -= 0.12;
        sound.coin(Y.L.filter((o) => o.on).length);
        c.earn(1);
        for (let i = 0; i < 10; i++)
          c.flake(h.point, i % 2 ? '#ffffff' : '#ffe066', { up: 2.5, sp: 3, w: 0.08, h: 0.08, life: 1 });
        if (Y.L.every((o) => o.on)) {
          await wait(0.4);
          star.visible = true;
          await tween(0.9, (u) => {
            star.position.set(0, lerp(1, 7.05, u), lerp(-3, 0, u));
            star.scale.setScalar(0.4 + u * 0.6);
            star.rotation.y = u * 9;
          });
          for (let i = 0; i < 60; i++)
            c.flake(V(X, 6.8, Z - 0.5), ['#ffe066', '#ff8ae0', '#58b8ff', '#ffffff'][i % 4], {
              up: 6,
              sp: 9,
              w: 0.13,
              h: 0.13,
              life: 2.4,
            });
          c.win(20, 'Light up, tree!');
        }
      },
      stop() {
        Y.h = null;
      },
    });
    Y.start();
  }
  for (const k in G) {
    const q = G[k];
    q.k = k;
    q.g.visible = false;
    scene.add(q.g);
    q.icon.scale.setScalar(2.5);
    scene.add(q.icon);
    q.icon.visible = false;
  }
  return G;
}
