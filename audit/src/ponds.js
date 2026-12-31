import { vp } from './view.js';
// Ponds sunk into the ground, a low fence round them, and ducks that swim, dabble, preen, flap and answer each other.
import { THREE, Build, box, cyl, ball, cap, tube, loft, lathe, ext, poly, mtx, clamp, lerp, PONDS } from './kit.js';
let sd = 11;
const rnd = () => {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  },
  rr = (a, b) => a + (b - a) * rnd(); // own dice: the rest of the map stays where it was
export const FLOCKS = [];
const HP = Math.PI / 2,
  G3 = THREE.Group,
  LV = -0.42;
const KIND = [
  { b: '#ffffff', w: '#f3f1ea', h: '#ffffff', k: '#ff9420', t: '#ffffff' },
  { b: '#b9b2a6', w: '#8d8578', h: '#1f8a5b', k: '#f5c02e', t: '#ffffff', ring: 1, br: '#7a4a30' },
  { b: '#c89a66', w: '#a87a48', h: '#b98a58', k: '#f09030', t: '#e6c79c' },
  { b: '#ffd93d', w: '#ffc928', h: '#ffdf57', k: '#ff8a1f', t: '#ffe88a', baby: 1 },
  { b: '#ffffff', w: '#eef0f2', h: '#ffffff', k: '#ff8420', t: '#ffffff', goose: 1 },
];
export function makeDuck(kind) {
  const c = KIND[kind],
    g = new G3(),
    P = g.userData,
    body = (P.body = new G3());
  g.add(body);
  const add = (par, b, x, y, z) => {
    const q = new G3();
    q.position.set(x, y, z);
    q.add(b.mesh());
    par.add(q);
    return q;
  };
  const b = new Build().add(
    loft(
      [
        [0, 0.19, -0.5, 0.015, 0.02],
        [0, 0.155, -0.4, 0.075, 0.045],
        [0, 0.09, -0.27, 0.165, 0.125],
        [0, 0.06, -0.05, 0.215, 0.16],
        [0, 0.075, 0.15, 0.195, 0.155],
        [0, 0.115, 0.28, 0.125, 0.12],
        [0, 0.15, 0.34, 0.03, 0.04],
      ],
      24,
      6,
    ),
    c.b,
    0,
    0,
    1,
    'matte',
  );
  if (c.br)
    b.add(
      loft(
        [
          [0, 0.115, 0.18, 0.165, 0.135],
          [0, 0.13, 0.27, 0.132, 0.125],
          [0, 0.155, 0.345, 0.03, 0.04],
        ],
        20,
        4,
      ),
      c.br,
      0,
      0,
      1.012,
      'matte',
    );
  for (let i = 0; i < 3; i++)
    b.add(
      loft(
        [
          [0, 0, 0, 0.05, 0.012],
          [0, 0.02, -0.08, 0.038, 0.01],
          [0, 0.06, -0.14, 0.006, 0.004],
        ],
        10,
        4,
      ),
      c.t,
      [(i - 1) * 0.045, 0.185, -0.42],
      [-0.15, (i - 1) * -0.25, 0],
      1,
      'matte',
    );
  body.add(b.mesh());
  const nk = (P.neck = add(
    body,
    new Build().add(
      loft(
        c.goose
          ? [
              [0, -0.09, -0.05, 0.095, 0.1],
              [0, 0.05, 0.015, 0.07, 0.074],
              [0, 0.2, 0.028, 0.052, 0.055],
              [0, 0.36, 0.008, 0.046, 0.048],
              [0, 0.5, 0.0, 0.048, 0.05],
              [0, 0.56, 0.008, 0.05, 0.052],
            ]
          : [
              [0, -0.05, -0.03, 0.085, 0.09],
              [0, 0.06, 0.0, 0.066, 0.07],
              [0, 0.17, 0.015, 0.056, 0.058],
              [0, 0.26, 0.01, 0.058, 0.06],
            ],
        18,
        6,
      ),
      c.ring ? c.h : c.h,
      0,
      0,
      1,
      'matte',
    ),
    0,
    0.17,
    0.23,
  ));
  if (c.ring)
    nk.add(
      new Build()
        .add(new THREE.TorusGeometry(0.064, 0.014, 10, 26), '#ffffff', [0, 0.055, 0], [HP + 0.15, 0, 0], 1, 'matte')
        .mesh(false),
    );
  const hd = (P.head = add(
    nk,
    new Build()
      .add(
        loft(
          [
            [0, 0.0, -0.105, 0.02, 0.02],
            [0, 0.01, -0.08, 0.068, 0.062],
            [0, 0.015, 0, 0.094, 0.088],
            [0, 0.0, 0.065, 0.072, 0.066],
            [0, -0.008, 0.098, 0.03, 0.03],
          ],
          20,
          5,
        ),
        c.h,
        0,
        0,
        1,
        'matte',
      )
      .add(
        loft(
          [
            [0, 0.006, 0.08, 0.038, 0.026],
            [0, 0.0, 0.13, 0.04, 0.017],
            [0, -0.004, 0.19, 0.047, 0.011],
            [0, -0.004, 0.222, 0.03, 0.006],
          ],
          16,
          4,
        ),
        c.k,
      )
      .both(ball(0.0175, 2), '#17131a', [0.071, 0.032, 0.04])
      .both(ball(0.006, 1), '#ffffff', [0.083, 0.04, 0.048]),
    0,
    c.goose ? 0.575 : 0.3,
    0.02,
  ));
  if (c.goose) {
    hd.add(new Build().add(ball(0.03, 3), '#ff8420', [0, 0.038, 0.094], 0, [1, 0.85, 0.9]).mesh());
    hd.scale.setScalar(0.86);
  }
  P.beak = add(
    hd,
    new Build().add(
      loft(
        [
          [0, 0, 0, 0.034, 0.012],
          [0, -0.002, 0.06, 0.04, 0.009],
          [0, 0.002, 0.118, 0.028, 0.005],
        ],
        14,
        4,
      ),
      '#e87a10',
    ),
    0,
    -0.014,
    0.09,
  );
  P.w = [1, -1].map((s) => {
    const w = add(
      body,
      new Build().add(
        loft(
          [
            [0.02, 0.02, 0.15, 0.02, 0.05],
            [0.045, 0.0, 0.06, 0.034, 0.105],
            [0.04, 0.015, -0.1, 0.032, 0.095],
            [0.02, 0.05, -0.26, 0.018, 0.05],
            [0.0, 0.075, -0.36, 0.004, 0.01],
          ],
          14,
          5,
        ),
        c.w,
        0,
        0,
        1,
        'matte',
      ),
      s * 0.165,
      0.125,
      0,
    );
    w.scale.x = s;
    return w;
  });
  P.goose = c.goose;
  g.scale.setScalar(c.baby ? 0.72 : c.goose ? 1.5 : 1.28);
  if (c.baby) {
    hd.scale.setScalar(1.28);
    P.w.forEach((w) => w.scale.multiplyScalar(0.72));
  }
  P.kind = kind;
  P.baby = !!c.baby;
  return g;
}
export function makePond(W, F, x, z, rx, rz, ducks, circles, o = {}) {
  PONDS.list.push({ x, z, rx, rz, root: F });
  const N = 72,
    rings = [
      [1.045, 0.035],
      [1.0, 0.03],
      [0.985, -0.1],
      [0.93, -0.42],
      [0.8, -0.7],
      [0.4, -0.95],
      [0, -1.0],
    ],
    pos = [],
    col = [],
    ix = [],
    C = new THREE.Color(),
    CO = ['#cdb489', '#d9bd84', '#c2a067', '#a78550', '#8f7a52', '#6f7a58', '#6f7a58'];
  rings.forEach(([r, y], j) => {
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * 6.2832,
        w = 1 + (j > 1 && j < 5 ? 0.018 * Math.sin(a * 7 + j) : 0);
      pos.push(Math.cos(a) * rx * r * w, y, Math.sin(a) * rz * r * w);
      C.set(CO[j]);
      col.push(C.r, C.g, C.b);
      if (j && i) {
        const p = j * (N + 1) + i,
          q = p - N - 1;
        ix.push(q - 1, q, p - 1, q, p, p - 1);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(5) < 0) {
    for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
    g.setIndex(ix);
    g.computeVertexNormals();
  }
  const R = new G3();
  R.position.set(x, 0, z);
  F.add(R);
  R.add(new Build().raw(g, 'matte').mesh(false));
  const wm = new THREE.Mesh(new THREE.CircleGeometry(1, 72).rotateX(-HP).scale(rx * 0.955, 1, rz * 0.955), W.water.pondMat);
  wm.position.y = LV;
  wm.userData.noAO = true;
  R.add(wm);
  // round stones on the rim, reeds and lilies
  const b = new Build(),
    n = Math.round((rx + rz) * 3.1);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832 + rr(-0.03, 0.03),
      s = rr(0.17, 0.3);
    b.add(
      ball(1, 2),
      ['#a9adb8', '#c3c6cf', '#8f949f', '#b8b0a4'][i % 4],
      [Math.cos(a) * rx * 1.01, 0.02 + s * 0.12, Math.sin(a) * rz * 1.01],
      [0, rr(0, 3), 0],
      [s * rr(1, 1.5), s * 0.62, s],
      'matte',
    );
  }
  for (const [a0, k] of o.reeds || [
    [2.2, 6],
    [5.4, 5],
  ])
    for (let i = 0; i < k; i++) {
      const a = a0 + (i - k / 2) * 0.075,
        r = rr(0.84, 0.92),
        px = Math.cos(a) * rx * r,
        pz = Math.sin(a) * rz * r,
        h = rr(0.95, 1.45),
        l = rr(-0.12, 0.12);
      b.add(
        tube(
          [
            [px, -0.7, pz],
            [px + l * 0.3, h * 0.4, pz],
            [px + l, h, pz + l * 0.4],
          ],
          0.016,
          6,
          8,
        ),
        '#5f9a3a',
        0,
        0,
        1,
        'matte',
      ).add(cap(0.045, 0.17, 10), '#7a4a26', [px + l, h - 0.04, pz + l * 0.4], [0, 0, -l * 0.5], 1, 'matte');
      for (let q = 0; q < 2; q++) b.blade([px, -0.45, pz], [rr(-0.35, 0.35), 1, rr(-0.35, 0.35)], rr(0.9, 1.3), 0.05, '#6fae3f');
    }
  for (let i = 0; i < Math.round(rx); i++) {
    const a = rr(0, 6.28),
      r = rr(0.45, 0.8),
      q = rr(0.2, 0.3),
      px = Math.cos(a) * rx * r,
      pz = Math.sin(a) * rz * r,
      s = new THREE.Shape();
    s.absarc(0, 0, q, 0.25, 6.03);
    s.lineTo(0, 0);
    b.add(ext(s, 0.012, 0.004, 1, 22).rotateX(-HP), ['#4f9f45', '#6bbb55'], [px, LV + 0.01, pz], [0, rr(0, 6), 0], 1, 'matte');
    if (i % 2) b.flower([px, LV + 0.07, pz], [0, 1, 0], 0.15, '#ffb3d1');
  }
  R.add(b.mesh()); // the fence: posts, two rails that follow the curve
  const f = new Build(),
    fx = rx + (o.gap ?? 1.05),
    fz = rz + (o.gap ?? 1.05),
    P = [];
  {
    const S = 360;
    let L = 0;
    const q = [];
    for (let i = 0; i <= S; i++) {
      const a = (i / S) * 6.2832;
      q.push([Math.cos(a) * fx, Math.sin(a) * fz]);
      if (i) L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
    }
    const m = Math.round(L / 1.25);
    let d = 0,
      k = 0;
    for (let i = 0; i < S; i++) {
      if (d >= (k * L) / m && P.length < m) {
        P.push(q[i]);
        k++;
      }
      d += Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]);
    }
  }
  const WC = ['#b07c46', '#c08c54', '#a57240'];
  P.forEach(([a, c], i) => {
    const [a2, c2] = P[(i + 1) % P.length],
      l = Math.hypot(a2 - a, c2 - c),
      r = -Math.atan2(c2 - c, a2 - a);
    f.add(cyl(0.085, 0.075, 0.86, 16, 0.02), WC[i % 3], [a, 0.41, c], 0, 1, 'matte').add(
      ball(0.092, 2),
      '#ffffff',
      [a, 0.86, c],
      0,
      [1, 0.8, 1],
      'matte',
    );
    for (const y of [0.36, 0.66])
      f.add(
        cyl(0.043, 0.043, l - 0.1, 10),
        WC[(i + (y > 0.5 ? 1 : 2)) % 3],
        [(a + a2) / 2, y, (c + c2) / 2],
        [0, r, HP],
        1,
        'matte',
      );
  });
  R.add(f.mesh());
  const K = Math.ceil((fx / fz) * 2) + 1;
  for (let i = 0; i < K; i++) {
    const u = K > 1 ? (i / (K - 1)) * 2 - 1 : 0,
      cx = u * (fx - fz * 0.72),
      r = fz * Math.sqrt(1 - Math.pow(cx / fx, 2)) + 0.1;
    circles.push({ x: x + cx, z, r, v: 1 });
  }
  const D = ducks.map((k, i) => {
    const m = makeDuck(k);
    R.add(m);
    const a = i * 2.4;
    return {
      m,
      P: m.userData,
      x: Math.cos(a) * rx * 0.5,
      z: Math.sin(a) * rz * 0.5,
      h: a,
      v: 0,
      st: 'swim',
      t: rr(1, 4),
      tx: 0,
      tz: 0,
      s: rr(0, 9),
      q: -9,
      i,
    };
  });
  const fl = { D, x, z, rx: rx * 0.955, rz: rz * 0.955, R, wm, y: LV };
  FLOCKS.push(fl);
  return fl;
}
export function tickDucks(dt, t, cam, far, on) {
  for (const f of FLOCKS) {
    let v = f.R,
      vis = true;
    while (v) {
      if (!v.visible && v !== f.R) vis = false;
      v = v.parent;
    }
    if (!vis) continue;
    const d2 = Math.hypot(cam.position.x - f.x, cam.position.z - f.z) < far;
    f.on = d2;
    if (!d2) {
      f.D.forEach((d) => (d.m.visible = false));
      continue;
    }
    const mom = f.D.find((d) => d.P.kind === 2);
    let chick = 0;
    for (const d of f.D) {
      const P = d.P,
        m = d.m;
      m.visible = true;
      d.t -= dt;
      let sp = 0,
        want = d.h;
      if (P.baby && mom) {
        chick++;
        d.tx = mom.x - Math.sin(mom.h) * (0.45 + chick * 0.42) + Math.sin(t * 0.8 + chick) * 0.08;
        d.tz = mom.z - Math.cos(mom.h) * (0.45 + chick * 0.42);
        const l = Math.hypot(d.tx - d.x, d.tz - d.z);
        sp = clamp(l * 1.6, 0, 1.5);
        if (l > 0.12) want = Math.atan2(d.tx - d.x, d.tz - d.z);
        if ((d.st !== 'swim' && l > 0.9) || d.t < 0) {
          d.st = d.st === 'swim' && l < 0.4 && Math.random() < 0.35 ? 'dip' : 'swim';
          d.t = rr2(1.2, 3);
        }
        if (d.st === 'dip') sp *= 0.3;
      } else {
        if (d.t < 0) {
          const r = Math.random();
          if (d.st === 'swim' && r < 0.62) {
            d.st = r < 0.2 ? 'dip' : r < 0.38 ? 'preen' : r < 0.5 ? 'flap' : 'rest';
            d.t = { dip: 2.4, preen: 3.2, flap: 1.3, rest: 2 }[d.st];
            if (d.st === 'flap' && f.near && Math.random() < 0.5) on.flap?.();
          } else {
            d.st = 'swim';
            const a = Math.random() * 6.283,
              q = 0.35 + Math.random() * 0.42;
            d.tx = Math.cos(a) * f.rx * q;
            d.tz = Math.sin(a) * f.rz * q;
            d.t = rr2(3.5, 7);
          }
        }
        if (d.st === 'swim') {
          const l = Math.hypot(d.tx - d.x, d.tz - d.z);
          want = Math.atan2(d.tx - d.x, d.tz - d.z);
          sp = clamp(l, 0, 0.62);
          if (l < 0.2) d.t = Math.min(d.t, 0.1);
        }
      }
      for (const e of f.D)
        if (e !== d) {
          const dx = d.x - e.x,
            dz = d.z - e.z,
            r = Math.hypot(dx, dz) || 0.01,
            k = P.baby || e.P.baby ? 0.55 : 1.05;
          if (r < k) {
            d.x += (dx / r) * (k - r) * dt * 2.5;
            d.z += (dz / r) * (k - r) * dt * 2.5;
          }
        }
      const dh = Math.atan2(Math.sin(want - d.h), Math.cos(want - d.h));
      d.h += clamp(dh, -1, 1) * dt * (P.baby ? 5 : 1.9);
      d.v = lerp(d.v, sp, Math.min(1, dt * 2));
      d.x += Math.sin(d.h) * d.v * dt;
      d.z += Math.cos(d.h) * d.v * dt;
      {
        const mg = P.baby ? 0.42 : 0.72,
          e = Math.hypot(d.x / (f.rx - mg), d.z / (f.rz - mg));
        if (e > 1) {
          d.x /= e;
          d.z /= e;
        }
      }
      const qk = t - d.q,
        Q = qk >= 0 && qk < 0.62 ? Math.abs(Math.sin((qk / 0.21) * Math.PI)) : 0,
        dip = (d.dip = lerp(d.dip || 0, d.st === 'dip' ? 1 : 0, Math.min(1, dt * 3.4))),
        pr = (d.pr = lerp(d.pr || 0, d.st === 'preen' ? 1 : 0, Math.min(1, dt * 3.4))),
        fl2 = (d.fl = lerp(d.fl || 0, d.st === 'flap' || (qk > 0 && qk < 0.5 && d.big) ? 1 : 0, Math.min(1, dt * 6)));
      m.position.set(
        d.x,
        f.y -
          0.035 * (P.baby ? 0.5 : 1) +
          Math.sin(t * 2.1 + d.s) * 0.014 +
          fl2 * 0.05 +
          (d.hop > t ? Math.sin(((d.hop - t) / 0.34) * Math.PI) * 0.16 : 0),
        d.z,
      );
      m.rotation.y = d.h;
      const B = P.body;
      B.rotation.x = dip * (P.baby ? 0.85 : 1.12) - fl2 * 0.5 + Math.sin(t * 1.7 + d.s) * 0.02;
      B.rotation.z = Math.sin(t * 1.3 + d.s) * 0.03 + (dip > 0.5 ? Math.sin(t * 9) * 0.05 : 0);
      B.position.y = -dip * 0.06;
      const bob = d.v > 0.1 ? Math.sin(t * 5.2 + d.s) * 0.1 : 0;
      P.neck.rotation.set(bob - Q * 0.32 + dip * 0.5 - pr * 0.2, pr * 1.5 * (d.i % 2 ? 1 : -1), 0);
      P.head.rotation.set(
        -bob - Q * 0.18 + pr * (0.75 + Math.sin(t * 11) * 0.16) - fl2 * 0.1,
        pr * 1.1 * (d.i % 2 ? 1 : -1) + (1 - pr) * Math.sin(t * 0.6 + d.s) * 0.35 * (d.st === 'rest' ? 1.6 : 0.5),
        0,
      );
      P.beak.rotation.x = Q * 0.62;
      const w = fl2 > 0.03 ? Math.sin(t * 27) * 0.75 * fl2 : 0;
      P.w.forEach((q, i) => {
        const s = i ? -1 : 1;
        q.rotation.z = s * (fl2 * 0.95 + w);
        q.rotation.y = -s * fl2 * 0.5;
      });
    }
  }
}
const rr2 = (a, b) => a + Math.random() * (b - a);
export function tapDuck(x, y, cam, say, near) {
  let b = null,
    F = null,
    m = 74;
  const v = new THREE.Vector3();
  for (const f of FLOCKS)
    if (f.on)
      for (const d of f.D) {
        d.m.getWorldPosition(v);
        v.y += 0.3;
        if (v.distanceTo(cam.position) > 46) continue;
        v.project(cam);
        if (v.z > 1) continue;
        const r = Math.hypot(((v.x + 1) / 2) * vp.w - x, ((1 - v.y) / 2) * vp.h - y);
        if (r < m) {
          m = r;
          b = d;
          F = f;
        }
      }
  if (b) quackAll(F, b, say);
  return b;
}
// the one that was touched starts, the rest answer in turn
export function quackAll(F, b, say, t0) {
  const L = [
    b,
    ...F.D.filter((d) => d !== b).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z)),
  ];
  let w = 0;
  L.forEach((d, i) => {
    say(w, d, i);
    w += i ? 0.2 + Math.random() * 0.16 : 0.52;
  });
}
