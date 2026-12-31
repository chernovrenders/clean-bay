// The far bank of the farm lake: a wooden bridge and a small log-house village.
import { offPress } from './press.js';
import { breakable } from './breaks.js';
import { makePond } from './ponds.js';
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
  rnd,
  rr,
  pick,
  ground,
} from './kit.js';
import { limb } from './hull.js';
import { plant } from './trees.js';
import { sweep, ringP } from './isle.js';
import { deckY, deckS, BR, S2, SEA, RW, ribbon, bridge, vil, vmid, nearest } from './world.js';
const HP = Math.PI / 2,
  WD = ['#b9854c', '#c9965a', '#a8743e', '#d2a267'],
  LOGS = ['#a9713c', '#bd8449', '#b0783f', '#c48d52'];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const log = (b, a, c, r, col, n = 12) => {
  const p = V(...a),
    q = V(...c),
    d = q.clone().sub(p),
    l = d.length(),
    m = new THREE.Matrix4().compose(
      p.add(q).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()),
      V(1, 1, 1),
    );
  b.add(cyl(r, r * 0.94, l, n, LOD.on ? 0 : Math.min(0.03, r * 0.2)), col, m, 0, 1, 'matte');
};

// ---------- bridge
export function woodBridge(F, P) {
  const z0 = 34.6,
    z1 = 155.4,
    chunk = Array.from({ length: 5 }, () => new Build()),
    at = (z) => chunk[clamp(Math.floor(((z - z0) / (z1 - z0)) * 5), 0, 4)];
  for (let i = 0, z = z0 + 0.3; z < z1; z += 0.6, i++) {
    const a = Math.atan(deckS(0, z));
    at(z).add(
      box(12.7 + rr(-0.22, 0.22), 0.13, 0.565, 0.03, 1),
      WD[(i * 7 + (i >> 2)) % 4],
      [rr(-0.06, 0.06), deckY(0, z) - 0.01, z],
      [-a, rr(-0.006, 0.006), 0],
      1,
      'matte',
    );
    if (i % 2 === 0)
      for (const x of [-5.1, 5.1])
        for (const d of [-0.15, 0.15])
          at(z).add(ball(0.028, 1), '#5d5248', [x + rr(-0.03, 0.03), deckY(0, z) + 0.058, z + d], 0, 1, 'metal');
  }
  const long = new Build();
  for (const x of [-5.1, -1.7, 1.7, 5.1])
    long.add(sweep(ringP(x, -0.31, 0.23, 12), z0, z1, true, 70), x % 5.1 ? '#8f6236' : '#99693a', 0, 0, 1, 'matte');
  for (const s of [1, -1]) {
    long
      .add(sweep(ringP(s * 5.98, 1.22, 0.115, 12), z0, z1, true, 90), '#c48d52', 0, 0, 1, 'matte')
      .add(sweep(ringP(s * 5.98, 0.3, 0.075, 10), z0, z1, true, 90), '#b57d45', 0, 0, 1, 'matte');
  }
  F.add(long.mesh());
  const N = 40;
  let px = null;
  for (let i = 0; i <= N; i++) {
    const z = lerp(z0 + 0.2, z1 - 0.2, i / N),
      y = deckY(0, z),
      b = at(z);
    for (const s of [1, -1]) {
      log(b, [s * 5.98, y - 0.28, z], [s * 5.98, y + 1.44, z], 0.135, '#a9713c', 14);
      b.add(ball(0.15, 2), '#c99a5e', [s * 5.98, y + 1.45, z], 0, [1, 0.55, 1], 'matte');
      if (px) {
        log(b, [s * 5.98, px[1] + 0.34, px[0] + 0.1], [s * 5.98, y + 1.14, z - 0.1], 0.055, '#c99a5e', 9);
        log(b, [s * 5.93, px[1] + 1.14, px[0] + 0.1], [s * 5.93, y + 0.34, z - 0.1], 0.055, '#b9854c', 9);
      }
      if (i % 5 === 2) {
        log(b, [s * 5.98, y + 1.4, z], [s * 5.98, y + 3.1, z], 0.08, '#8f6236', 12);
        log(b, [s * 5.98, y + 3.0, z], [s * 5.25, y + 3.0, z], 0.05, '#8f6236', 10);
        log(b, [s * 5.98, y + 2.55, z], [s * 5.55, y + 3.0, z], 0.035, '#8f6236', 8);
        b.add(cyl(0.012, 0.012, 0.22, 8), '#3c3a40', [s * 5.32, y + 2.86, z])
          .add(
            lathe(
              [
                [0, 0.34],
                [0.05, 0.33],
                [0.2, 0.2],
                [0.21, 0.17],
                [0, 0.17],
              ],
              20,
            ),
            '#4a4650',
            [s * 5.32, y + 2.44, z],
          )
          .add(cyl(0.125, 0.145, 0.26, 18, 0.02), '#ffe7a0', [s * 5.32, y + 2.48, z], 0, 1, 'window')
          .add(cyl(0.17, 0.17, 0.05, 20, 0.015), '#4a4650', [s * 5.32, y + 2.33, z]);
      }
    }
    px = [z, y];
  }
  for (let i = 0; i <= 12; i++) {
    const z = lerp(43, 147, i / 12),
      y = deckY(0, z),
      b = at(z);
    log(b, [-6.55, y - 0.72, z], [6.55, y - 0.72, z], 0.24, '#8a5c33', 14);
    for (const s of [1, -1]) {
      log(b, [s * 5.3, -4, z], [s * 5.1, y - 0.55, z], 0.28, LOGS[i % 4], 16);
      log(b, [s * 7.0, -4, z], [s * 6.05, y - 0.62, z], 0.17, '#9a693a', 12);
      b.add(torus(0.3, 0.05, 6.2832, 20, 8), '#5d5248', [s * 5.24, -0.35, z], [HP, 0, 0], 1, 'matte');
    }
    log(b, [0, -4, z], [0, y - 0.55, z], 0.26, LOGS[(i + 1) % 4], 14);
    if (y > 1.5)
      for (const s of [1, -1]) {
        log(b, [s * 5.05, -0.7, z + 0.18], [s * 0.15, y - 0.95, z + 0.18], 0.1, '#9a693a', 10);
        log(b, [s * 0.15, -0.7, z - 0.18], [s * 5.05, y - 0.95, z - 0.18], 0.1, '#a8743e', 10);
      }
  }
  chunk.forEach((b) => F.add(b.mesh()));
  // log gates with a carved name board at both ends
  const sign = (t) => {
      const c = document.createElement('canvas');
      c.width = 768;
      c.height = 176;
      const x = c.getContext('2d');
      x.fillStyle = '#c99455';
      x.fillRect(0, 0, 768, 176);
      for (let i = 0; i < 46; i++) {
        x.strokeStyle = `rgba(${i % 2 ? '120,76,34' : '232,190,130'},.28)`;
        x.lineWidth = 2 + (i % 3);
        const y = i * 4 + Math.sin(i * 7) * 3;
        x.beginPath();
        x.moveTo(0, y);
        x.bezierCurveTo(240, y + Math.sin(i) * 9, 520, y - Math.cos(i) * 9, 768, y);
        x.stroke();
      }
      x.font = '900 112px system-ui, sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillStyle = '#ffe9c0';
      x.fillText(t, 386, 96);
      x.fillStyle = '#5b3416';
      x.fillText(t, 384, 90);
      const T = new THREE.CanvasTexture(c);
      T.colorSpace = THREE.SRGBColorSpace;
      T.anisotropy = 8;
      return new THREE.MeshStandardMaterial({ map: T, roughness: 0.8 });
    },
    mS = [sign('Riverside'), sign('Farm')];
  for (const [z, d] of [
    [35.6, -1],
    [154.4, 1],
  ]) {
    const b = new Build();
    for (const s of [1, -1]) {
      log(b, [s * 7.0, -0.2, z], [s * 6.9, 8.0, z], 0.3, '#a9713c', 18);
      b.add(
        lathe(
          [
            [0, 0.62],
            [0.1, 0.5],
            [0.34, 0.12],
            [0.36, 0],
            [0, 0],
          ],
          20,
        ),
        '#d9483a',
        [s * 6.9, 7.95, z],
      );
      log(b, [s * 6.95, 5.9, z], [s * 5.0, 7.45, z], 0.13, '#99693a', 12);
      for (const y of [1.0, 1.25]) b.add(torus(0.315, 0.045, 6.2832, 24, 8), '#ffe0a0', [s * 6.99, y, z], [HP, 0, 0], 1, 'matte');
      P.boxes.push({ x: s * 7.0, z, hx: 0.35, hz: 0.35, rail: 1 });
    }
    log(b, [-7.9, 7.5, z], [7.9, 7.5, z], 0.25, '#b0783f', 16);
    log(b, [-7.3, 6.0, z + 0.02], [7.3, 6.0, z + 0.02], 0.12, '#99693a', 12);
    b.add(box(6.6, 1.36, 0.2, 0.07, 3), '#8a5c33', [0, 6.75, z], 0, 1, 'matte');
    for (const x of [-3.0, 3.0]) b.add(cyl(0.09, 0.09, 0.26, 14, 0.02), '#5d5248', [x, 6.75, z], [HP, 0, 0], 1, 'metal');
    F.add(b.mesh());
    [d, -d].forEach((q, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.12), mS[d < 0 ? i : 1 - i]);
      m.position.set(0, 6.75, z + q * 0.112);
      m.rotation.y = q > 0 ? 0 : Math.PI;
      F.add(m);
    });
  }
  for (const s of [1, -1]) P.boxes.push({ x: s * 6.25, z: 95, hx: 0.35, hz: 57.6, rail: 1, top: 99 });
}

// ---------- log houses, front to +z, porch on the side
const KIND = [
  ['#3f7fc4', '#ffffff', '#8c4a34', '#a65c41', LOGS],
  ['#3f9a5a', '#fff3d6', '#c9503c', '#e06a50', ['#c99455', '#d8a566', '#cf9c5d', '#dfae70']],
  ['#e8a32e', '#ffffff', '#4a6a8c', '#5d80a5', ['#8f6236', '#a27142', '#99693c', '#ab7a4a']],
  ['#d9594a', '#fff6e6', '#56704a', '#6c8a5c', ['#8fb8d6', '#a3c8e2', '#97bfdb', '#abcfe6']],
];
function izba([gab, trim, rf, rf2, lg], w = 6.2, d = 6.8) {
  const b = new Build(),
    n = 9,
    st = 0.325,
    y0 = 0.62,
    h = y0 + n * st,
    fz = d / 2;
  b.add(box(w + 0.2, 0.6, d + 0.2, 0.08), ['#8b8a92', '#b4b2ba'], [0, 0.28, 0]).add(
    box(w - 0.12, h - 0.4, d - 0.12, 0.02),
    '#6b4424',
    [0, h / 2 + 0.15, 0],
    0,
    1,
    'matte',
  );
  for (let i = 0; i < n; i++) {
    const y = y0 + i * st;
    for (const s of [1, -1]) {
      log(b, [-w / 2 - 0.34, y, s * fz], [w / 2 + 0.34, y, s * fz], 0.178, lg[(i + (s > 0 ? 0 : 2)) % 4]);
      log(b, [(s * w) / 2, y + st / 2, -fz - 0.34], [(s * w) / 2, y + st / 2, fz + 0.34], 0.178, lg[(i * 3 + 1) % 4]);
    }
  }
  const rh = 2.7,
    ov = 0.75,
    a = Math.atan2(rh, w / 2 + 0.1),
    L = (w / 2 + ov) / Math.cos(a),
    ry = h + 0.1;
  for (const s of [1, -1])
    b.add(
      ext(
        poly([
          [-w / 2 - 0.1, 0],
          [w / 2 + 0.1, 0],
          [0, rh],
        ]),
        0.16,
        0.02,
        1,
      ),
      gab,
      [0, ry, s * (fz - 0.02)],
    );
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.4,
      hh = rh * (1 - Math.abs(x) / (w / 2 + 0.1)) - 0.05;
    if (hh > 0.15) b.add(box(0.05, hh, 0.04, 0.01, 1), '#ffffff', [x, ry + hh / 2, fz + 0.07]);
  }
  b.add(box(w + 0.5, 0.24, 0.34, 0.05), trim, [0, ry - 0.02, fz + 0.1]);
  for (let i = 0; i < 15; i++)
    b.add(cyl(0.13, 0.13, 0.07, 14), trim, [-w / 2 + 0.12 + (i * (w - 0.24)) / 14, ry - 0.15, fz + 0.22], [HP, 0, 0]);
  for (const s of [1, -1]) {
    const c = [(s * (w / 2 + ov)) / 2, ry + rh - ((w / 2 + ov) / 2) * Math.tan(a) + 0.14, 0],
      M = mtx(c, [0, 0, -s * a]),
      dl = d + 1.5;
    b.add(box(L + 0.05, 0.14, dl, 0.04), rf, M.clone());
    for (let i = 0; i < 17; i++)
      b.add(
        box(L + 0.02, 0.07, 0.15, 0.03, 1),
        i % 3 ? rf2 : rf,
        M.clone().multiply(mtx([0, 0.09, -dl / 2 + 0.16 + (i * (dl - 0.32)) / 16])),
      ); // carved boards along the gable
    const sh = new THREE.Shape();
    sh.moveTo(-L / 2, 0.16);
    sh.lineTo(L / 2, 0.16);
    const k = 13;
    for (let i = 0; i < k; i++) {
      const x = L / 2 - (i * L) / k;
      sh.lineTo(x, -0.06);
      sh.absarc(x - L / k / 2, -0.06, (L / k / 2) * 0.92, 0, -Math.PI, true);
    }
    sh.lineTo(-L / 2, 0.16);
    for (const e of [1, -1]) b.add(ext(sh, 0.09, 0.015, 1, 6), trim, M.clone().multiply(mtx([0, -0.02, e * (dl / 2 + 0.03)])));
  }
  log(b, [0, ry + rh + 0.22, -d / 2 - 0.95], [0, ry + rh + 0.22, d / 2 + 0.95], 0.16, rf2, 14);
  b.add(
    ext(
      poly(
        [
          [-0.26, 0],
          [0.26, 0],
          [0.26, -0.75],
          [0, -1.15],
          [-0.26, -0.75],
        ],
        0.05,
      ),
      0.1,
      0.02,
      2,
    ),
    trim,
    [0, ry + rh + 0.1, d / 2 + 0.92],
  ).add(cyl(0.12, 0.12, 0.05, 18), gab, [0, ry + rh - 0.42, d / 2 + 0.98], [HP, 0, 0]);
  const nal = (q, x, y, z, ww = 0.92, wh = 1.15, shut = true) => {
    q.add(box(ww + 0.3, wh + 0.26, 0.13, 0.04), trim, [x, y, z + 0.2])
      .add(box(ww, wh, 0.09, 0.02), ['#2c7f9e', '#a9e6f5'], [x, y, z + 0.245], 0, 1, 'window')
      .add(box(0.055, wh, 0.05, 0.01, 1), trim, [x, y, z + 0.3])
      .add(box(ww, 0.055, 0.05, 0.01, 1), trim, [x, y + 0.16, z + 0.3])
      .add(box(ww + 0.52, 0.15, 0.24, 0.05), gab, [x, y - wh / 2 - 0.18, z + 0.24]);
    const s = new THREE.Shape(),
      W = (ww + 0.56) / 2;
    s.moveTo(-W, 0);
    s.lineTo(W, 0);
    s.quadraticCurveTo(W * 0.92, 0.22, W * 0.5, 0.22);
    s.quadraticCurveTo(W * 0.3, 0.55, 0, 0.62);
    s.quadraticCurveTo(-W * 0.3, 0.55, -W * 0.5, 0.22);
    s.quadraticCurveTo(-W * 0.92, 0.22, -W, 0);
    q.add(ext(s, 0.13, 0.03, 2, 8), trim, [x, y + wh / 2 + 0.12, z + 0.22]).add(
      ball(0.09, 2),
      gab,
      [x, y + wh / 2 + 0.38, z + 0.3],
      0,
      [1, 1, 0.4],
    );
    if (shut)
      for (const e of [1, -1]) {
        q.add(box(0.36, wh + 0.1, 0.07, 0.025), gab, [x + e * (ww / 2 + 0.36), y, z + 0.23]);
        for (const v of [-0.28, 0.28])
          q.add(
            ext(
              poly([
                [-0.09, 0],
                [0, 0.14],
                [0.09, 0],
                [0, -0.14],
              ]),
              0.03,
              0.005,
              1,
            ),
            trim,
            [x + e * (ww / 2 + 0.36), y + v, z + 0.275],
          );
      }
  };
  nal(b, -1.55, 2.15, fz);
  nal(b, 1.55, 2.15, fz);
  nal(b, 0, ry + 0.95, fz - 0.1, 0.6, 0.72, false);
  {
    const q = new Build();
    nal(q, -1.6, 2.15, w / 2);
    nal(q, 1.4, 2.15, w / 2);
    const G = q.geos(),
      m = new THREE.Matrix4().makeRotationY(-HP);
    for (const k in G) b.raw(G[k].index ? G[k].toNonIndexed().applyMatrix4(m) : G[k].applyMatrix4(m), k);
  }
  // porch on +x
  const px = w / 2 + 1.0;
  b.add(box(1.8, 0.16, 2.4, 0.04), '#c99455', [px, 0.62, 0.2], 0, 1, 'matte');
  for (let i = 0; i < 3; i++)
    b.add(box(0.42, 0.16, 1.7, 0.03), WD[i], [px + 1.08 + i * 0.36, 0.48 - i * 0.17, 0.2], 0, 1, 'matte');
  for (const z of [-0.9, 1.3]) {
    log(b, [px + 0.75, 0.1, z], [px + 0.75, 2.75, z], 0.09, lg[1]);
    log(b, [px + 0.75, 1.45, z], [w / 2 + 0.15, 1.45, z], 0.06, lg[0]);
    for (let i = 0; i < 4; i++) log(b, [px - 0.55 + i * 0.34, 0.7, z], [px - 0.55 + i * 0.34, 1.45, z], 0.04, trim, 8);
  }
  b.add(box(2.4, 0.12, 3.0, 0.04), rf, [px + 0.08, 2.92, 0.2], [0, 0, -0.22]).add(
    box(2.4, 0.07, 0.14, 0.02, 1),
    trim,
    [px + 0.08, 2.86, 1.72],
    [0, 0, -0.22],
  );
  {
    const q = [w / 2 + 0.2, 1.62, 0.2];
    b.add(box(0.12, 1.95, 1.15, 0.04), trim, q)
      .add(box(0.1, 1.75, 0.92, 0.03), gab, [q[0] + 0.05, 1.6, 0.2])
      .add(ball(0.055, 2), '#ffc21f', [q[0] + 0.13, 1.55, 0.5]);
    for (const y of [1.15, 1.95]) b.add(box(0.05, 0.5, 0.6, 0.02, 1), trim, [q[0] + 0.1, y, 0.2]);
  }
  b.add(box(0.78, 1.9, 0.78, 0.05), ['#c25e45', '#d8775c'], [-1.3, ry + rh * 0.72 + 0.5, -1.1])
    .add(box(0.96, 0.16, 0.96, 0.04), '#fff3e2', [-1.3, ry + rh * 0.72 + 1.42, -1.1])
    .add(box(0.86, 0.12, 0.86, 0.03), '#fff3e2', [-1.3, ry + rh * 0.72 + 0.95, -1.1]);
  return b;
}

export function village(X) {
  const { F, P, flat, DIRT, DK, W, field, crops, hen, animal } = X,
    near = [],
    C = P.circles,
    free = (x, z, r) => nearest(x, z).dist > r && !C.some((c) => c.v && Math.hypot(c.x - x, c.z - z) < c.r + r * 0.4);
  {
    const g = new THREE.PlaneGeometry(520, 240, 104, 48).rotateX(-HP).translate(0, 0, S2 + 120),
      Q = g.attributes.position,
      K = new Float32Array(Q.count * 3),
      c = new THREE.Color(),
      a = new THREE.Color('#84c43a'),
      b = new THREE.Color('#bddf58');
    for (let i = 0; i < Q.count; i++) {
      const x = Q.getX(i),
        z = Q.getZ(i);
      c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * 0.06 + z * 0.07) * Math.cos(z * 0.1));
      K.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(K, 3));
    F.add(ground(g, '#fff', 0, 'grass', 5));
  }
  const ends = bridge.filter((q) => q.z < 35.5),
    far = bridge.filter((q) => q.z > 154.6),
    road = (p, c, y) => {
      flat(ribbon(p, -RW - 0.8, RW + 0.8, c), DK, y, 'road', 9);
      flat(ribbon(p, -RW, RW, c), DIRT, y + 0.015, 'road', 9);
      for (const s of [-1, 1]) flat(ribbon(p, s * 2.1 - 0.5, s * 2.1 + 0.5, c), '#c99355', y + 0.022, 'road', 9);
    };
  road(vil, true, 0.03);
  road(vmid, false, 0.0315);
  road(ends, false, 0.0325);
  road(far, false, 0.0325);
  woodBridge(F, P);
  // houses round the ring, each facing the road
  const HL = KIND.map(() => []),
    put = (x, z, r, t) => {
      HL[t].push([x, z, r]);
      C.push({ x, z, r: 4.2, v: 1 });
      P.boxes.push({ x, z, hx: 2.5, hz: 2.5 });
    };
  let t = 0;
  const N = vil.length;
  for (let i = 6; i < N; i += 2)
    for (const s of [1, -1]) {
      const q = vil[i],
        nx = -q.tz * s,
        nz = q.tx * s,
        x = q.x + nx * 13.4,
        z = q.z + nz * 13.4,
        out = Math.hypot(x, z - 200) > Math.hypot(q.x, q.z - 200);
      if ((z < 178 && out) || (!out && z > 188 && Math.abs(x) > 22) || C.filter((c) => c.v).length > 17) continue;
      if (nearest(x, z).dist < 12.6 || C.some((c) => c.v && Math.hypot(c.x - x, c.z - z) < (out ? 15 : 13))) continue;
      put(x, z, Math.atan2(-nx, -nz), t++ % 4);
    }
  LOD.on = true;
  const lo = KIND.map((k) => izba(k));
  LOD.on = false;
  const hi = KIND.map((k) => izba(k));
  hi.forEach((b, i) => {
    const g = b.inst(HL[i]),
      s = lo[i].inst(HL[i], false);
    g.traverse((o) => {
      if (o.material === MAT.window) o.castShadow = false;
      if (o.isInstancedMesh) near.push([o, 1]);
    });
    s.children.forEach((o) => near.push([o, 0]));
    F.add(g, s);
  });
  // picket fences in front of the yards
  const pk = (c) => {
      const b = new Build();
      for (let i = 0; i < 9; i++)
        b.add(
          ext(
            poly(
              [
                [-0.075, 0],
                [0.075, 0],
                [0.075, 0.92],
                [0, 1.06],
                [-0.075, 0.92],
              ],
              0.01,
            ),
            0.05,
            0.012,
            1,
          ),
          c,
          [-1.28 + i * 0.32, 0.04, 0.05],
          0,
          1,
          'matte',
        );
      for (const y of [0.3, 0.74]) b.add(box(2.92, 0.09, 0.05, 0.02, 1), '#c99455', [0, y, 0], 0, 1, 'matte');
      return b.add(cyl(0.075, 0.075, 1.2, 10, 0.02), '#a9713c', [-1.46, 0.58, 0], 0, 1, 'matte');
    },
    PL = [[], [], []];
  for (let i = 0; i < N; i += 3) {
    const q = vil[i];
    for (const s of [1, -1]) {
      const x = q.x - q.tz * s * 7.7,
        z = q.z + q.tx * s * 7.7,
        H = C.find((c) => c.v && Math.hypot(c.x - x, c.z - z) < 11.5);
      if (!H || nearest(x, z).dist < 7.3 || (Math.hypot(H.x - x, H.z - z) < 6.6 && i % 9 === 0)) continue;
      PL[C.indexOf(H) % 3].push([x, z, Math.atan2(q.tx, q.tz) - HP + (s > 0 ? 0 : Math.PI)]);
    }
  }
  (P.rail ||= []).push(...PL.flat().map((q) => [q[0], q[1]]));
  ['#ffffff', '#7db8e8', '#f7d774'].forEach((c, i) => {
    if (!PL[i].length) return;
    F.add(pk(c).inst(PL[i]));
    PL[i].forEach((l) => {
      l.wood = [c, '#c99455', c];
      breakable(P.breaks, 'fence', l, null);
    });
  });
  // water mill: the wheel turns in the lake
  {
    const b = new Build(),
      mx = -36,
      mz = 154.2;
    for (let i = 0; i < 11; i++) {
      const y = 0.62 + i * 0.325;
      for (const s of [1, -1]) {
        log(b, [-2.9, y, s * 2.6], [2.9, y, s * 2.6], 0.178, LOGS[(i + (s > 0 ? 0 : 2)) % 4]);
        log(b, [s * 2.55, y + 0.16, -2.95], [s * 2.55, y + 0.16, 2.95], 0.178, LOGS[(i * 3 + 1) % 4]);
      }
    }
    b.add(box(5.0, 3.7, 5.1, 0.02), '#6b4424', [0, 2.3, 0], 0, 1, 'matte').add(
      box(5.6, 0.6, 5.6, 0.08),
      ['#8b8a92', '#b4b2ba'],
      [0, 0.26, 0],
    );
    b.add(
      ext(
        poly([
          [-2.7, 0],
          [2.7, 0],
          [0, 2.3],
        ]),
        5.0,
        0.02,
        1,
      ),
      '#c99455',
      [0, 4.2, 0],
      0,
      1,
      'matte',
    );
    for (const s of [1, -1]) {
      const a = Math.atan2(2.3, 2.7),
        L = 3.45 / Math.cos(a),
        M = mtx([s * 1.72, 4.2 + 2.3 - 1.72 * Math.tan(a) + 0.16, 0], [0, 0, -s * a]);
      b.add(box(L, 0.14, 6.6, 0.04), '#8c4a34', M.clone());
      for (let k = 0; k < 6; k++)
        b.add(box(0.1, 0.09, 6.6, 0.02, 1), '#a65c41', M.clone().multiply(mtx([-L / 2 + 0.3 + (k * (L - 0.5)) / 5, 0.1, 0])));
    }
    log(b, [0, 6.72, -3.4], [0, 6.72, 3.4], 0.15, '#a65c41');
    b.add(box(1.3, 2.1, 0.16, 0.05), '#3f7fc4', [0, 1.55, 2.8]).add(box(1.6, 2.3, 0.1, 0.04), '#ffffff', [0, 1.6, 2.76]);
    for (const x of [-1.7, 1.7])
      b.add(box(0.9, 0.9, 0.14, 0.04), '#ffffff', [x, 2.4, 2.78]).add(
        box(0.68, 0.68, 0.1, 0.03),
        ['#2c7f9e', '#a9e6f5'],
        [x, 2.4, 2.83],
        0,
        1,
        'window',
      );
    log(b, [0, 1.35, -2.4], [0, 1.35, -6.4], 0.2, '#7a5230', 14);
    for (const s of [1, -1]) {
      log(b, [s * 0.9, -4, -6.2], [0, 1.4, -6.2], 0.16, '#8f6236');
    }
    const m = b.mesh();
    m.position.set(mx, 0, mz);
    F.add(m);
    P.boxes.push({ x: mx, z: mz, hx: 3, hz: 3 });
    C.push({ x: mx, z: mz, r: 4, v: 1 });
    const w = new Build();
    for (const z of [-0.62, 0.62]) {
      w.add(torus(2.45, 0.11, 6.2832, 48, 10), '#8f6236', [0, 0, z], 0, 1, 'matte').add(
        torus(1.85, 0.07, 6.2832, 40, 8),
        '#a27142',
        [0, 0, z],
        0,
        1,
        'matte',
      );
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.2832;
        log(w, [0, 0, z], [Math.cos(a) * 2.4, Math.sin(a) * 2.4, z], 0.075, '#99693c', 9);
      }
    }
    for (let i = 0; i < 14; i++)
      w.add(
        box(0.09, 0.8, 1.5, 0.02, 1),
        WD[i % 4],
        new THREE.Matrix4().makeRotationZ((i / 14) * 6.2832).multiply(mtx([0, 2.35, 0])),
        0,
        1,
        'matte',
      );
    w.add(cyl(0.34, 0.34, 1.7, 20, 0.04), '#7a5230', 0, [HP, 0, 0], 1, 'matte');
    const wm = w.mesh();
    wm.position.set(mx, 1.35, mz - 4.85);
    F.add(wm);
    P.update.push((t) => (wm.rotation.z = t * 0.55));
  }
  // a well with a long sweep
  {
    const b = new Build(),
      x = -14,
      z = 192;
    for (let i = 0; i < 5; i++)
      for (const s of [1, -1]) {
        log(b, [-0.95, 0.16 + i * 0.24, s * 0.68], [0.95, 0.16 + i * 0.24, s * 0.68], 0.13, LOGS[i % 4], 10);
        log(b, [s * 0.68, 0.28 + i * 0.24, -0.95], [s * 0.68, 0.28 + i * 0.24, 0.95], 0.13, LOGS[(i + 2) % 4], 10);
      }
    b.add(box(1.25, 0.05, 1.25, 0.01), '#2b6f8f', [0, 0.75, 0]);
    log(b, [-3.6, 0, 0], [-3.6, 3.9, 0], 0.19, '#99693c', 14);
    log(b, [-3.6, 3.0, 0.0], [-3.95, 4.25, 0.0], 0.1, '#99693c');
    log(b, [-3.6, 3.0, 0.0], [-3.25, 4.25, 0.0], 0.1, '#99693c');
    log(b, [0.05, 5.3, 0], [-7.0, 2.35, 0], 0.11, '#b9854c', 12);
    b.add(ball(0.42, 2), '#8b8a92', [-6.9, 2.15, 0]);
    log(b, [0, 5.25, 0], [0, 1.75, 0], 0.035, '#c99a5e', 8);
    b.add(
      lathe(
        [
          [0, 0],
          [0.22, 0],
          [0.29, 0.44],
          [0.26, 0.44],
          [0.2, 0.04],
          [0, 0.04],
        ],
        22,
      ),
      '#a27142',
      [0, 1.32, 0],
      0,
      1,
      'matte',
    ).add(torus(0.28, 0.02, 6.2832, 24, 8), '#5d5248', [0, 1.72, 0], [HP, 0, 0], 1, 'metal');
    const m = b.mesh();
    m.position.set(x, 0, z);
    F.add(m);
    C.push({ x, z, r: 1.2, v: 1 }, { x: x - 3.6, z, r: 0.5, v: 1 });
  }
  // beehives, a pond with ducks
  {
    const q = new Build();
    q.add(box(0.9, 0.12, 0.9, 0.03), '#8f6236', [0, 0.3, 0]);
    for (const x of [0.34, -0.34]) for (const z of [0.34, -0.34]) q.add(cyl(0.05, 0.05, 0.3, 8), '#8f6236', [x, 0.15, z]);
    const mk = (c) => {
      const b = new Build();
      for (const k in q.g) b.g[k] = [...q.g[k]];
      return b
        .add(box(0.8, 0.52, 0.8, 0.04, 2), c, [0, 0.62, 0])
        .add(box(0.8, 0.42, 0.8, 0.04, 2), '#fff3d6', [0, 1.1, 0])
        .add(box(1.0, 0.12, 1.0, 0.04, 2), '#8b98a8', [0, 1.38, 0])
        .add(box(0.34, 0.06, 0.05, 0.01), '#3a2a1c', [0, 0.42, 0.4])
        .add(box(0.5, 0.04, 0.2, 0.01), '#c99455', [0, 0.37, 0.48]);
    };
    const cs = ['#f2c230', '#5ab0e8', '#ff8a5c', '#7cc96a'];
    cs.forEach((c, i) => F.add(mk(c).inst([0, 1].map((j) => [20 + i * 2.1, 193 + j * 2.6, Math.PI + rr(-0.1, 0.1)]))));
    C.push({ x: 23.2, z: 194.3, r: 4.2, v: 1 });
  }
  makePond(W, F, 38, 203, 7.2, 4.6, [0, 4, 1, 2, 3, 3, 3, 3, 4], C, {
    gap: 0.9,
    reeds: [
      [2.2, 7],
      [5.2, 6],
      [0.5, 4],
    ],
  });
  // kitchen gardens
  const box2 = (x, z, w, d) =>
    C.push(
      ...Array.from({ length: Math.ceil(w / 5) }, (_, i) => ({ x: x - w / 2 + 2.5 + i * 5, z, r: d / 2 + 0.5, v: 1, soft: 1 })),
    );
  for (const [x, z, w, d, soil, mk, sx, sz, sh] of [
    [-44, 203, 21, 15, '#8a5a34', crops.sunf, 1.7, 1.2, true],
    [57, 194.5, 12, 7, '#7d5230', crops.cabb, 1.3, 0.95, true],
    [-25, 203, 11, 9, '#c69a4c', crops.wheat, 0.62, 0.55, false],
  ]) {
    field(x, z, w, d, soil, mk, sx, sz, sh);
    box2(x, z, w, d);
  }
  for (const [x, z] of [
    [-24, 184],
    [-26, 186],
    [-22.6, 186.4],
    [4.6, 216],
    [6, 218],
  ])
    animal(hen(), x, z, rnd() * 6, 'hen');
  // trees, bushes of reeds, grass
  const ok = (x, z, r) =>
      free(x, z, 8.8 + r) &&
      !C.some((c) => c.v && Math.hypot(c.x - x, c.z - z) < c.r + r + 1.2) &&
      !C.some((c) => !c.v && c.z > 100 && Math.hypot(c.x - x, c.z - z) < c.r + r + 0.6),
    LT = { k: [], a: [], s: [], b: [] };
  for (let i = 0; i < 230; i++) {
    const x = rr(-130, 130),
      z = rr(156, 288);
    if ((z < 162 && Math.abs(x) < 14) || !ok(x, z, 1.8)) continue;
    const u = rnd(),
      q = z > 245 || Math.abs(x) > 95 ? (u < 0.45 ? 's' : u < 0.8 ? 'k' : 'b') : u < 0.45 ? 'a' : u < 0.75 ? 'b' : 'k';
    LT[q].push([x, z, rnd() * 6, rr(0.9, 1.3)]);
    C.push({ x, z, r: 0.55 });
  }
  F.add(plant('k', LT.k), plant('o', LT.a, [0, 0, 1]), plant('s', LT.s, [3, 1]), plant('r', LT.b, [1, 3, 1, 1.5, 0.7]));
  const ga = [],
    wa = [];
  for (let i = 0; i < 1900; i++) {
    const x = rr(-98, 98),
      z = rr(153, 252);
    if (offPress('farm', x, z) && nearest(x, z).dist > 6 && !C.some((c) => c.v && Math.hypot(c.x - x, c.z - z) < c.r + 0.3))
      (i % 5 ? ga : wa).push([x, z, rnd() * 6, rr(0.8, 1.5)]);
  }
  F.add(crops.gr.inst(ga, false), crops.wild.inst(wa, false));
  const rl = [];
  for (let x = -110; x < 120; x += rr(0.9, 2.6))
    if (Math.abs(x) > 8.5 && Math.abs(x + 36) > 5) rl.push([x, S2 + rr(-0.1, 0.7), rnd() * 6, rr(0.7, 1.15), -0.15]);
  F.add(crops.reed.inst(rl));
  F.add(new Build().add(box(520, 2.4, 1.2, 0.3, 2), ['#8a6a3a', '#9bc24c'], [0, -1.14, S2 + 0.1], 0, 1, 'matte').mesh(false));
  for (let i = C.length - 1; i >= 0; i--) if (C[i].soft) C.splice(i, 1);
  return near;
}
export const VIL_SMASH = [
  ['hay', -8.6, 178],
  ['hay', 58, 204.5, 0],
  ['bales', -57, 187.4, 0.8],
  ['bales', 25, 222.4, 1.2],
  ['pumpkins', 34.4, 160.6, Math.PI],
  ['stall', -16.5, 159.6, Math.PI],
  ['stall', 17, 159.4, Math.PI],
  ['crates', -28, 221.4, 0.3],
  ['leaves', 9.4, 191],
  ['balloons', 9.4, 176.6],
  ['hydrant', -9.6, 160],
];
