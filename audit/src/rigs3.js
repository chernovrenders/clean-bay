// Three guests from space: a pink jellyfish on wheels, a glowing caterpillar that bends round corners, and the flying saucer.
import { THREE, MAT, Build, poly, ext, side, box, cyl, lathe, ball, cap, tube, torus, mtx, clamp, lerp, rnd, rr } from './kit.js';
import { Hull, limb, paint } from './hull.js';
import { B, Flex, motion, rig, wells, mud, wheel, lamp, tail, sides, rim, hot, uncap } from './rigs.js';
import { eye, look, mover, chase, legs, nose, ends } from './rigs2.js';
import { halo, pool } from './fx.js';
import { RL, steep } from './relief.js';
const GQ1 = new THREE.Quaternion(),
  GQ2 = new THREE.Quaternion(),
  GV = new THREE.Vector3();
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  HP = Math.PI / 2,
  U = 1 / 0.82,
  TAU = Math.PI * 2,
  sm = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
const MT = '#d8dde5';
// rubbish that floats inside a glass tank: every piece drifts round its own place
const drift = (P, n, s, at, par) => {
  const J = P.junk(n, s).map((o, i) => {
    const g = P.grp(0, 0, 0, par);
    g.add(o);
    g.visible = false;
    g.userData.skip = 1;
    g.userData.a = at(i);
    return g;
  });
  P.fillK = (f) => J.forEach((g, i) => (g.visible = f * n > i + 0.1));
  return (t, m) =>
    J.forEach((g, i) => {
      if (!g.visible) return;
      const a = g.userData.a;
      g.position.set(
        a[0] + Math.sin(t * 0.9 + i * 2.1) * 0.05 + (m ? m.x * 0.01 : 0),
        a[1] + Math.sin(t * 1.3 + i * 1.7) * 0.06,
        a[2] + Math.cos(t * 0.8 + i) * 0.05 + (m ? m.z * 0.012 : 0),
      );
      g.rotation.set(t * 0.3 + i, t * 0.23 + i * 2, 0);
    });
};

// ============ Jellyfish
export function jelly(rims) {
  const PK = '#ff8cc6',
    VI = '#b77bff',
    CR = '#fff0fa',
    DK = '#7a4bc2',
    tn = { [PK]: 'm1', [VI]: 'm2' },
    P = rig(PK, VI, tn, rims),
    b = new B(tn);
  P.stat = [];
  // the boat: a soft shell with a smiling nose
  const h = new Hull([
    [-2.62, 1.04, 0.05, 0.04, 2.2],
    [-2.56, 1.04, 0.42, 0.16, 2.3],
    [-2.36, 1.04, 0.78, 0.26, 2.6],
    [-1.9, 1.04, 0.94, 0.32, 2.9],
    [0, 1.06, 0.97, 0.34, 3],
    [1.1, 1.1, 0.98, 0.38, 2.9],
    [1.75, 1.14, 0.98, 0.43, 2.7],
    [2.05, 1.15, 0.95, 0.44, 2.6],
    ...nose(2.05, 2.66, 1.15, 1.1, 0.95, 0.44, 2.6),
  ]);
  b.put(h.geo(0, h.n, PK, 7, 96), 'car');
  sides(
    b,
    h,
    [
      [-2.2, 1.0],
      [1.5, 1.0],
      [1.5, 1.13],
      [-2.2, 1.13],
    ],
    CR,
    { n: 6, off: 0.014, sk: 0.02 },
  );
  const X = P.grp(0, 0, 0);
  X.userData.skip = 1;
  for (const s of [1, -1]) {
    const [et, ea] = h.loc('front', s * 0.37, 1.4),
      E0 = h.pt(et, ea).addScaledVector(h.nor(et, ea), -0.05);
    eye(P, tn, X, [E0.x, E0.y + 0.06, E0.z], 0.235, {
      ry: s * 0.22,
      rx: -0.1,
      lid: PK,
      tall: 1.16,
      iris: '#8a5cf0',
      iris2: '#4a2a9a',
    });
    const [t, a] = h.loc('front', s * 0.66, 1.1),
      p = h.pt(t, a),
      n = h.nor(t, a);
    b.add(
      ball(0.12, 4),
      '#ff5f9e',
      [p.x - n.x * 0.03, p.y, p.z - n.z * 0.03],
      [0, Math.atan2(n.x, n.z), 0],
      [1.1, 0.75, 0.35],
      'car',
    );
  }
  b.put(
    paint(
      tube(
        [
          [-0.16, 1.1, 2.62],
          [-0.09, 1.045, 2.655],
          [0, 1.025, 2.665],
          [0.09, 1.045, 2.655],
          [0.16, 1.1, 2.62],
        ],
        0.02,
        12,
        40,
      ),
      '#a02a68',
    ),
    'car',
  );
  // the bell with the pilot inside: glass dome, wavy skirt, glowing spots, a pearl on top
  const Z = 0.86,
    R = 1.06,
    Y = 1.52;
  b.add(cyl(0.93, 0.97, 0.1, 64, 0.03), CR, [0, Y - 0.06, Z], 0, 1, 'car');
  const skirt = (r0, r1, y0, y1, n, am) => {
    const N = 180,
      M = 12,
      pos = [],
      ix = [];
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        const u = j / M,
          a = (i / N) * TAU,
          w = am * u * u * Math.cos(a * n),
          r = lerp(r0, r1, Math.sin(u * HP)) + w * 0.35;
        pos.push(Math.cos(a) * r, lerp(y0, y1, u * u) + w * 0.5, Math.sin(a) * r);
        if (i && j) {
          const p = j * (N + 1) + i,
            o = p - N - 1;
          ix.push(o - 1, o, p - 1, o, p, p - 1);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const q = g.clone();
    q.setIndex([...ix].reverse());
    q.computeVertexNormals();
    return [g.toNonIndexed(), q.toNonIndexed()];
  };
  const bl = P.grp(0, Y, Z),
    sk = new B(tn);
  for (const g of skirt(1.02, 1.2, 0.1, -0.26, 14, 0.1)) sk.put(paint(g, VI), 'car');
  for (const g of skirt(1.0, 1.11, 0.11, -0.12, 14, 0.07)) sk.put(paint(g, CR), 'car', [[0, 0.035, 0], [0, 0.22, 0], 1]);
  sk.add(torus(1.01, 0.055, TAU, 96, 14), PK, [0, 0.11, 0], [HP, 0, 0], 1, 'car');
  P.make(sk, bl);
  bl.userData.skip = 1;
  const dm = P.grp(0, 0.1, -0.98, bl),
    db = new B(tn);
  db.add(new THREE.SphereGeometry(1.0, 80, 40, 0, TAU, 0, HP), '#ffd3f0', [0, 0, 0.98], 0, [1, 1.12, 1], 'clear');
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + 0.3,
      e = i % 2 ? 0.52 : 0.86,
      q = V3(Math.cos(a) * Math.cos(e), Math.sin(e) * 1.12, Math.sin(a) * Math.cos(e));
    db.put(
      paint(new THREE.SphereGeometry(1.012, 28, 8, 0, TAU, 0, i % 2 ? 0.13 : 0.095), i % 2 ? '#ff9fd6' : '#d6a5ff'),
      'car',
      mtx([0, 0, 0.98], 0, [1, 1.12, 1]).multiply(
        new THREE.Matrix4().makeRotationFromQuaternion(
          new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(q.x, q.y / 1.12, q.z).normalize()),
        ),
      ),
    );
  }
  db.add(ball(0.15, 4), CR, [0, 1.17, 0.98], 0, [1, 0.9, 1], 'metal').add(
    torus(0.12, 0.035, TAU, 40, 12),
    VI,
    [0, 1.09, 0.98],
    [HP, 0, 0],
    1,
    'car',
  );
  P.make(db, dm);
  P.doorK = (k) => (dm.rotation.x = -1.25 * k);
  dm.userData.skip = 1;
  {
    const q = P.grp(0, Y + 0.3, Z + 0.42);
    q.rotation.x = -0.95;
    P.swheel = P.grp(0, 0, 0, q);
    P.make(
      new B(tn).add(torus(0.15, 0.022, TAU, 40, 12), VI, 0, 0, 1, 'car').add(box(0.28, 0.024, 0.022, 0.008), VI, 0, 0, 1, 'car'),
      P.swheel,
    );
    b.add(cyl(0.05, 0.09, 0.26, 24, 0.01), DK, [0, Y + 0.16, Z + 0.48], [0.4, 0, 0], 1, 'car');
  }
  // the tank: a bubble full of floating rubbish
  const tk = new Hull([
      [-2.46, 1.94, 0.05, 0.04, 2],
      [-2.42, 1.94, 0.32, 0.27, 2],
      [-2.26, 1.94, 0.6, 0.5, 2.1],
      [-1.95, 1.94, 0.82, 0.68, 2.2],
      [-1.45, 1.95, 0.93, 0.76, 2.2],
      [-0.95, 1.95, 0.9, 0.74, 2.2],
      [-0.55, 1.94, 0.74, 0.6, 2.1],
      [-0.34, 1.93, 0.5, 0.4, 2],
      [-0.26, 1.93, 0.06, 0.05, 2],
    ]),
    zd = -2.12;
  b.put(tk.geo(tk.tz(zd), tk.tz(-0.6), '#ffe0f6', 9, 96), 'clear').put(tk.geo(tk.tz(-0.6), tk.n, VI, 9, 72), 'car');
  for (const z of [zd, -0.6]) b.put(tk.ring(z, 0.05, CR, 1.012), 'car');
  for (const s of [1, -1])
    b.put(
      limb(
        [
          [s * 0.55, 1.28, -0.75],
          [s * 0.72, 1.36, -1.4],
          [s * 0.55, 1.28, -2.05],
        ],
        [0.1, 0.13, 0.1],
        VI,
        20,
        30,
      ),
      'car',
    );
  {
    const y = 1.94 + 0.62,
      dg = P.grp(0, y, zd),
      dr = new B(tn);
    dr.put(tk.geo(0, tk.tz(zd), VI, 12, 96), 'car').add(ball(0.1, 4), CR, [0, 1.94, -2.48], 0, [1, 1, 0.7], 'metal');
    P.make(dr, dg, 0, -y, -zd);
    P.gateK = (k) => (dg.rotation.x = 1.5 * k);
    P.stT.push(dg);
  }
  const dr = drift(P, 18, 0.92, (i) => {
    const a = i * 2.4,
      r = 0.16 + (i % 3) * 0.17;
    return [Math.cos(a) * r * 1.2, 1.8 + (((i * 5) % 7) - 3) * 0.1, -1.38 + Math.sin(a) * r * 1.25];
  });
  P.shelf(
    [
      [-0.38, 1.66, -1.65, 0.3],
      [0.36, 1.7, -1.2, 0.9],
      [-0.34, 1.74, -1.02, 0.2],
      [0.1, 1.62, -1.8, 1.2],
      [0.0, 2.14, -1.4, 0.6],
    ],
    0.5,
  );
  // a shell on top opens like an oyster
  const HZ = -1.42,
    hy = 2.7;
  b.add(
    lathe(
      [
        [0.36, -0.06],
        [0.44, -0.05],
        [0.5, 0.02],
        [0.47, 0.08],
        [0.38, 0.07],
        [0.34, 0],
      ],
      64,
    ),
    VI,
    [0, hy, HZ],
    0,
    1,
    'car',
  );
  const sh = P.grp(0, hy + 0.05, HZ - 0.44),
    sq = new B(tn),
    shell = (() => {
      const N = 72,
        M = 14,
        pos = [],
        ix = [];
      for (let j = 0; j <= M; j++)
        for (let i = 0; i <= N; i++) {
          const u = j / M,
            a = (i / N) * TAU,
            r = 0.46 * Math.sin(u * HP) * (1 + 0.035 * Math.cos(a * 11) * u);
          pos.push(Math.cos(a) * r, 0.2 * Math.cos(u * HP) + 0.012 * Math.cos(a * 11) * u, Math.sin(a) * r);
          if (i && j) {
            const p = j * (N + 1) + i,
              o = p - N - 1;
            ix.push(o - 1, o, p - 1, o, p, p - 1);
          }
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      const q = g.clone();
      q.setIndex([...ix].reverse());
      q.computeVertexNormals();
      return [g.toNonIndexed(), q.toNonIndexed().scale(0.97, 0.93, 0.97)];
    })();
  sq.put(paint(shell[0], CR), 'car', [[0, 0, 0.44], 0, 1]).put(paint(shell[1], '#ff9fd6'), 'car', [[0, 0, 0.44], 0, 1]);
  P.make(sq, sh);
  P.hatchK = (k) => (sh.rotation.x = -1.95 * k);
  P.stT.push(sh);
  legs(b, [1.45, -0.42, -1.55], VI);
  for (const s of [1, -1]) lamp(b, [s * 0.8, 0.84, 2.18], 0.12, CR);
  tail(b, 0.5, 0.8, -2.5);
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat.push(P.inner.children.at(-1));
  // tentacles that stream back from the skirt
  const TT = [];
  for (const s of [1, -1])
    for (let i = 0; i < 3; i++) {
      const f = new Flex(
        34,
        14,
        (u) => 0.062 * (1 - u * 0.72) + 0.01 * Math.sin(u * 40),
        (u, c) => c.set(u > 0.9 ? '#fff0fa' : (u * 9) % 1 < 0.5 ? '#ff9fd6' : '#d6a5ff'),
        MAT.car,
      );
      P.inner.add(f.mesh);
      f.mesh.userData.skip = 1;
      const a = [0.15, 0.62, 1.05][i];
      TT.push([f, V3(s * Math.cos(a) * 1.08, Y - 0.05, Z - Math.sin(a) * 1.08), s, i]);
    }
  const mt = (P.hose = new Flex(
    90,
    24,
    (u) => lerp(0.15, 0.085, u) + 0.012 * Math.sin(u * 60),
    (u, c) => c.set(u > 0.93 ? '#fff0fa' : (u * 11) % 1 < 0.5 ? '#ff8cc6' : '#d6a5ff'),
    MAT.car,
  ));
  P.inner.add(mt.mesh);
  mt.mesh.userData.skip = 1;
  b.t;
  P.make(new B(tn).add(torus(0.17, 0.05, TAU, 40, 14), CR, [0, 2.3, -0.3], [HP - 0.5, 0, 0], 1, 'car'));
  const tip = mover(P, [0.55, 3.05, -0.1], 8);
  P.make(new B(tn).add(ball(0.13, 4), CR, 0, 0, [1.1, 1, 1.1], 'car'), tip);
  P.hang = P.grp(0, 0, 0, tip);
  P.mouthAt = V3();
  chase(
    P,
    Array.from({ length: 14 }, (_, i) => {
      const a = ((i + 0.5) / 14) * TAU;
      return [Math.cos(a) * 1.075, Y + 0.145, Z + Math.sin(a) * 1.075, ['#ff6fc4', '#ffd23d', '#8df3ff', '#c08bff'][i % 4], i];
    }),
    0.05,
    11,
    7,
  );
  const A = V3(1.66, 0.98, -0.86),
    O = V3(0.3, 3.75, HZ - 0.18),
    a0 = V3(0, 2.26, -0.32),
    w0 = V3(),
    w1 = V3(),
    up = V3(1, 0, 0);
  P.grab = [2.08 * U, 0, -0.86 * U];
  let sw = 0,
    front = 0;
  P.fr = 0;
  P.reachK = (k) => {
    P.tt.copy(P.rest).lerp(A, k);
    if (k) {
      P.tt.x += Math.sin(k * Math.PI) * 0.6;
      P.tt.y += Math.sin(k * Math.PI) * 0.3;
    }
    front = 0;
  };
  P.pose = (u, k, w) => {
    P.tt.lerpVectors(A, V3(1.5, 3.05, -0.96), u);
    if (k) {
      P.tt.lerp(O, k);
      P.tt.y += Math.sin(k * Math.PI) * 0.35 + w * 0.22;
    }
    P.hang.rotation.z = 2.35 * sm(0.4, 1, k);
  };
  P.aim = (p) => {
    if (!p) {
      P.reachK(0);
      return;
    }
    front = 1;
    P.tt.copy(p);
    P.tt.y += 0.16;
  };
  P.overHop = () => {
    P.tt.set(0, 3.2, HZ);
    front = 0.3;
  };
  P.tick = (dt, t, S) => {
    P.go(dt);
    look(P, dt, t, S);
    const m = motion(P, dt, S);
    dr(t, m);
    P.fr += (front - P.fr) * Math.min(1, dt * 6);
    const id = P.tt.distanceTo(P.rest) < 0.01;
    if (id) {
      sw += (clamp(-(S.st || 0) * 1.5, -0.7, 0.7) - sw) * Math.min(1, dt * 4);
      tip.position.x += Math.sin(t * 1.6) * 0.42 - 0.55 + sw;
      tip.position.y += Math.sin(t * 2.4) * 0.12;
      tip.position.z += Math.cos(t * 1.2) * 0.2;
    }
    bl.scale.set(1 + Math.sin(t * 3.2) * 0.012, 1 - Math.sin(t * 3.2) * 0.018, 1 + Math.sin(t * 3.2) * 0.012);
    const v = clamp(Math.abs(S.v || 0) / 14, 0, 1);
    for (const [f, a, s, i] of TT) {
      const L = [1.15, 1.5, 1.35][i],
        e = V3(
          a.x + s * (0.1 + 0.1 * Math.sin(t * 2.1 + i + s) + 0.06 * v),
          a.y - lerp(0.34, 0.1, v) + Math.sin(t * 2.6 + i * 1.3) * 0.08,
          a.z - L * lerp(0.8, 1.05, v),
        );
      w0.copy(a);
      w0.y -= 0.28;
      w0.x += s * 0.14;
      w0.z -= 0.1;
      w1.copy(e);
      w1.y += 0.16 * Math.sin(t * 3 + i * 2 + s);
      w1.x += s * 0.12 * Math.cos(t * 2.3 + i);
      w1.z += 0.45;
      f.set(a, w0, e, w1, V3(0, 1, 0));
    }
    const d = tip.position.distanceTo(a0);
    w0.copy(a0);
    w0.z -= 0.22 - P.fr * 0.1;
    w0.y += 0.42 + d * 0.2 + P.fr * 1.4;
    w1.copy(tip.position);
    if (id) {
      w1.y -= 0.6;
      w1.x += 0.25;
    } else {
      w1.y += 0.5 + d * 0.12 + P.fr * 1.0;
      w1.x += (tip.position.x - a0.x) * 0.2 * (1 - P.fr);
      w1.z -= 0.1;
    }
    mt.set(a0, w0, tip.position, w1, up);
  };
  P.hop = [0, 2.72 * U, HZ * U];
  P.cam = [1.2, 2.4, -0.4];
  P.out = [1.5, -2.7];
  P.tail = 3.0;
  P.reach = 4.9;
  P.seat = [0, 1.14 * U, Z * U - 0.12];
  P.exit = [2.1, 0, 2.2];
  P.who = 'alien';
  P.jump = 0.8;
  return ends(P, wheel(0.46, 0.36, { rim: CR, hub: PK }, tn), 1.45, [-0.42, -1.55]);
}

// ============ Caterpillar: five round segments, each one follows the one before it
export function bug(rims) {
  const LM = '#8fe04a',
    TE = '#18b7a8',
    YE = '#ffe14a',
    DK = '#1d5f66',
    PU = '#8a5cf0',
    tn = { [LM]: 'm1', [TE]: 'm2' },
    P = rig(LM, TE, tn, rims),
    b = new B(tn);
  P.stat = [];
  // head
  const h = new Hull([
    [1.02, 1.42, 0.3, 0.28, 2],
    [1.08, 1.42, 0.58, 0.54, 2],
    [1.26, 1.44, 0.84, 0.78, 2.1],
    [1.55, 1.45, 0.99, 0.92, 2.2],
    [1.85, 1.44, 1.02, 0.94, 2.2],
    ...nose(1.85, 2.66, 1.44, 1.38, 1.02, 0.94, 2.2),
  ]);
  b.put(h.geo(0, h.n, LM, 8, 96), 'car');
  const X = P.grp(0, 0, 0);
  X.userData.skip = 1;
  for (const s of [1, -1]) {
    const [et, ea] = h.loc('front', s * 0.37, 1.7),
      E0 = h.pt(et, ea).addScaledVector(h.nor(et, ea), -0.09);
    eye(P, tn, X, E0.toArray(), 0.3, { ry: s * 0.24, rx: -0.16, lid: LM, tall: 1.14, iris: '#ff9a2e', iris2: '#c2521a' });
    const [t, a] = h.loc('front', s * 0.6, 1.24),
      p = h.pt(t, a),
      n = h.nor(t, a);
    b.add(
      ball(0.13, 4),
      '#ff8fb0',
      [p.x - n.x * 0.03, p.y, p.z - n.z * 0.03],
      [0, Math.atan2(n.x, n.z), 0],
      [1.1, 0.75, 0.35],
      'car',
    );
  }
  {
    const Q = [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3].map((x) => {
      const [t, a] = h.loc('front', x, 1.1 + x * x * 1.3),
        p = h.pt(t, a);
      return [p.x, p.y, p.z + 0.004];
    });
    b.put(paint(tube(Q, 0.024, 12, 50), '#2f6b1a'), 'car');
  }
  // antennae with lamps
  P.ant = [1, -1].map((s) => {
    const g = P.grp(s * 0.42, 2.28, 1.62),
      q = new B(tn);
    q.put(
      limb(
        [
          [0, -0.1, 0],
          [s * 0.1, 0.22, -0.02],
          [s * 0.3, 0.5, 0.06],
          [s * 0.54, 0.64, 0.2],
        ],
        [0.055, 0.04, 0.034, 0.03],
        TE,
        18,
        34,
      ),
      'car',
    ).add(ball(0.125, 4), YE, [s * 0.58, 0.66, 0.23], 0, 1, 'lit');
    P.make(q, g);
    g.userData.skip = 1;
    return [g, s, halo(g, s * 0.58, 0.66, 0.23, '#ffe14a', 1.1)];
  });
  // body segments: glass balls held by two rings; between them soft necks
  const J = [1.1, 0.02, -1.02, -2.02],
    SEG = [],
    LEN = [1.08, 1.04, 1.0, 0.92],
    C = [TE, LM, TE, LM];
  let par = P.inner,
    pz = 0;
  for (let i = 0; i < 4; i++) {
    const g = P.grp(0, 0, J[i] - pz, par);
    par = g;
    pz = J[i];
    SEG.push(g);
  }
  const Hs = LEN.map((L, i) => {
    const w = [0.94, 0.93, 0.9, 0.8][i],
      z1 = -0.1,
      z0 = -L,
      st = [];
    for (let k = 0; k <= 10; k++) {
      const u = -1 + k / 5,
        s = Math.pow(Math.max(0.0004, 1 - Math.pow(Math.abs(u), 2.6)), 1 / 2.6);
      st.push([lerp(z0, z1, (u + 1) / 2), 1.42, Math.max(0.02, w * s), Math.max(0.02, w * 0.9 * s), 2.2]);
    }
    return new Hull(st);
  });
  P.jn = [];
  SEG.forEach((g, i) => {
    const q = new B(tn),
      H = Hs[i],
      L = LEN[i],
      zc = -(L + 0.1) / 2,
      a = H.tz(zc - 0.27),
      c = H.tz(zc + 0.27),
      w = [0.94, 0.93, 0.9, 0.8][i];
    if (i < 3) {
      q.put(H.geo(c, H.n, C[i], 10, 80), 'car')
        .put(H.geo(0, a, C[i], 10, 80), 'car')
        .put(H.geo(a, c, '#e4ffd6', 12, 80), 'clear');
      for (const z of [zc - 0.27, zc + 0.27]) q.put(H.ring(z, 0.05, YE, 1.01), 'car');
      q.add(box(1.3, 0.1, 0.62, 0.04, 3), DK, [0, 0.82, zc], 0, 1, 'car');
    }
    // neck in front, back plate, feet over the wheels
    q.add(ball(0.5, 4), DK, [0, 1.4, -0.02], 0, [1.05, 1.0, 0.42], 'matte');
    if (i)
      for (const s of [1, -1])
        q.put(
          paint(new THREE.TorusGeometry(0.56, 0.085, 18, 48, Math.PI * 0.78).rotateZ(Math.PI * 0.11).rotateY(HP), C[i]),
          'car',
          [[s * 0.92, 0.46, zc], 0, [1.9, 1, 1]],
        );
    // little horns along the back
    if (i !== 0)
      for (const s of [1, -1])
        q.put(
          limb(
            [
              [s * 0.18, 1.42 + w * 0.84, zc - 0.32],
              [s * 0.22, 1.42 + w * 0.9 + 0.12, zc - 0.36],
              [s * 0.26, 1.42 + w * 0.9 + 0.22, zc - 0.44],
            ],
            [0.055, 0.035, 0.012],
            PU,
            16,
            14,
          ),
          'car',
        );
    if (i === 3) {
      const td = H.tz(zc + 0.05);
      q.put(H.geo(td, H.n, LM, 12, 80), 'car').put(H.ring(zc + 0.05, 0.045, YE, 1.01), 'car');
      const y = 1.42 + 0.7,
        dg = P.grp(0, y, zc + 0.05, g),
        dq = new B(tn);
      dq.put(H.geo(0, td, TE, 12, 80), 'car')
        .put(
          limb(
            [
              [0, 1.42, -0.86],
              [0, 1.52, -1.1],
              [0, 1.78, -1.24],
            ],
            [0.16, 0.1, 0.05],
            LM,
            22,
            26,
          ),
          'car',
        )
        .add(ball(0.1, 4), YE, [0, 1.84, -1.25], 0, 1, 'lit');
      P.make(dq, dg, 0, -y, -zc - 0.05);
      P.gateK = (k) => (dg.rotation.x = 1.35 * k);
      P.stT.push(dg);
      q.add(cyl(0.62, 0.62, 0.02, 48, 0.005), '#20343a', [0, 1.42, zc + 0.06], [HP, 0, 0], 1, 'matte');
      tail(q, 0.4, 0.92, -0.8);
    }
    P.make(q, g);
    P.stT.push(g);
  });
  // what is inside: a few things in every segment; what has just been eaten runs along the body as a lump
  const JJ = P.junk(21, 0.82).map((o, i) => {
    const s = i % 3,
      k = Math.floor(i / 3),
      a = k * 2.2 + s,
      g = P.grp(Math.cos(a) * 0.38, 1.1 + ((k * 3) % 7) * 0.085, -(LEN[s] + 0.1) / 2 + Math.sin(a) * 0.15, SEG[s]);
    g.add(o);
    g.visible = false;
    g.userData.skip = 1;
    g.userData.y = g.position.y;
    return g;
  });
  P.fillK = (f) =>
    JJ.forEach((g, i) => {
      const s = i % 3,
        k = Math.floor(i / 3);
      g.visible = f * 21 > (2 - s) * 1 + k * 3 + 0.1;
    });
  P.shelf(
    [
      [-0.36, 1.08, -0.58, 0.3],
      [0.34, 1.08, -0.56, 0.9],
      [0, 1.44, -0.58, 0.2],
    ],
    0.48,
    SEG[2],
  );
  // the funnel on the first segment
  const HZ = J[0] - 0.58;
  {
    const q = new B(tn);
    q.add(
      lathe(
        [
          [0.3, 0],
          [0.34, -0.02],
          [0.4, 0.1],
          [0.6, 0.3],
          [0.63, 0.34],
          [0.58, 0.36],
          [0.36, 0.14],
          [0.29, 0.04],
        ],
        72,
      ),
      YE,
      [0, 2.22, -0.58],
      0,
      1,
      'car',
    ).add(cyl(0.31, 0.31, 0.02, 48, 0.005), '#20343a', [0, 2.27, -0.58], 0, 1, 'matte');
    P.make(q, SEG[0]);
    const fl = [1, -1].map((s) => {
      const g = P.grp(s * 0.6, 2.57, -0.58, SEG[0]),
        e = new B(tn),
        S1 = new THREE.Shape();
      S1.absarc(0, 0, 0.6, HP, -HP, true);
      S1.closePath();
      e.put(
        paint(
          ext(S1, 0.035, 0.015, 3, 24)
            .rotateX(-HP)
            .rotateY(s > 0 ? 0 : Math.PI),
          PU,
        ),
        'car',
        [[-s * 0.6, 0.02, 0], 0, 1],
      );
      P.make(e, g);
      g.userData.skip = 1;
      return [g, s];
    });
    P.hatchK = (k) => fl.forEach(([g, s]) => (g.rotation.z = -s * 2.0 * k));
  }
  legs(b, [1.55], TE);
  for (const s of [1, -1]) lamp(b, [s * 0.78, 0.92, 2.26], 0.12, YE);
  b.add(box(1.2, 0.2, 1.3, 0.08, 4), DK, [0, 0.66, 1.62], 0, 1, 'car');
  {
    const bp = new Hull([
      [1.98, 0.62, 0.82, 0.15, 3],
      [2.16, 0.62, 0.9, 0.18, 3],
      ...nose(2.16, 2.56, 0.62, 0.6, 0.9, 0.18, 2.8),
    ]);
    b.put(bp.geo(0, bp.n, TE, 7, 64), 'car');
  }
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat.push(P.inner.children.at(-1));
  // the trunk: a springy yellow proboscis
  const tr = (P.hose = new Flex(
    70,
    22,
    (u) => 0.105 + 0.018 * Math.sin(u * 95) + 0.05 * sm(0.93, 1, u),
    (u, c) => c.set((u * 15) % 1 < 0.5 ? '#ffe14a' : '#ffb52e'),
    MAT.car,
  ));
  P.inner.add(tr.mesh);
  tr.mesh.userData.skip = 1;
  const tip = mover(P, [0, 1.18, 2.72], 9);
  P.make(new B(tn).add(ball(0.15, 4), '#ffb52e', 0, 0, [1, 1, 1], 'car'), tip);
  P.hang = P.grp(0, 0, 0, tip);
  P.mouthAt = V3(0, 0, 0.1);
  chase(
    P,
    [0, 1, 2, 3]
      .flatMap((i) =>
        [1, -1].map((s) => {
          const w = [0.94, 0.93, 0.9, 0.8][i];
          return [s * w * 0.62, 1.42 + w * 0.7, J[i] - (LEN[i] + 0.1) / 2, [YE, '#ff6fc4', '#8df3ff', '#c08bff'][i], i];
        }),
      )
      .slice(0, 2),
    0.055,
    9,
    4,
  );
  const BL = SEG.flatMap((g, i) => {
      const w = [0.94, 0.93, 0.9, 0.8][i],
        zc = -(LEN[i] + 0.1) / 2;
      return [1, -1].map((s) => ({
        q: P.bulbs(
          [
            [
              s * (w * 0.72 + 0.02),
              1.42 + w * 0.62,
              zc + (i === 3 ? 0.15 : 0.335),
              ['#ffe14a', '#ff6fc4', '#8df3ff', '#c08bff'][i],
            ],
          ],
          0.058,
          g,
        )[0],
        i,
      }));
    }),
    f0 = P.flash;
  P.flash = (t, on, dt) => {
    BL.forEach(({ q, i }) => {
      const w = (((t * 7 - i) % 4) + 4) % 4;
      P.lit(q, on ? Math.max(0.08, 1.15 - w * 0.5) : 0, dt);
    });
    f0(t, on, dt);
    P.ant.forEach(([, , hl], i) => hl.set(on ? 0.5 + 0.5 * Math.sin(t * 9 + i * Math.PI) : 0.22));
  };
  // lump of food
  const lump = P.junk(3, 1.0).map((o) => {
    const g = P.grp(0, 0, 0);
    g.add(o);
    g.visible = false;
    g.userData.skip = 1;
    return { g, t: 9 };
  });
  P.gulp = () => {
    lump.forEach((q, i) => (q.t = -i * 0.28));
  };
  const A = V3(0, 0.74, 3.34),
    a0 = V3(0, 1.16, 2.3),
    w0 = V3(),
    w1 = V3(),
    up = V3(1, 0, 0);
  P.grab = [0, 0, 3.82 * U];
  P.binRot = HP;
  P.binFar = 5.2;
  P.reachK = (k) => {
    P.tt.copy(P.rest).lerp(A, k);
    if (k) P.tt.y += Math.sin(k * Math.PI) * 0.2;
  };
  P.pose = (u, k, w) => {
    P.tt.lerpVectors(A, V3(0, 2.1, 3.66), u);
    if (k) {
      const a = sm(0, 0.72, k);
      P.tt.lerp(V3(0, 4.02, 2.35), a);
      P.tt.lerp(V3(0, 3.72, HZ + 0.98), sm(0.45, 1, k));
      P.tt.y += w * 0.2;
    }
    P.hang.rotation.x = -2.15 * sm(0.35, 1, k);
  };
  P.aim = (p) => {
    if (!p) {
      P.reachK(0);
      return;
    }
    P.tt.copy(p);
    P.tt.y += 0.1;
  };
  P.overHop = () => {
    P.tt.set(0, 3.35, HZ + 0.35);
  };
  // joints: each segment is towed by the one in front
  const an = [0, 0, 0, 0];
  let ph = 0,
    h0 = null;
  P.segs = SEG;
  P.tick = (dt, t, S) => {
    P.go(dt);
    look(P, dt, t, S);
    const drv = S.mode === 'drive',
      v = drv ? S.v || 0 : 0;
    if (h0 == null) h0 = S.h || 0;
    let dh = Math.atan2(Math.sin((S.h || 0) - h0), Math.cos((S.h || 0) - h0));
    h0 = S.h || 0;
    if (Math.abs(dh) > 0.4) dh = 0;
    let turn = dh;
    for (let i = 0; i < 4; i++) {
      const old = an[i];
      if (drv && v > 0.05) {
        an[i] += -turn + (v / 1.35) * Math.sin(-an[i]) * dt;
      } else an[i] *= 1 - Math.min(1, dt * 3);
      an[i] = clamp(an[i], -0.42, 0.42);
      turn = turn + (an[i] - old);
      SEG[i].rotation.y = an[i];
    }
    ph += Math.abs(v) * dt * 1.5;
    const am = clamp(Math.abs(v) / 8, 0, 1) * 0.055;
    SEG.forEach((g, i) => {
      g.position.y = am * (Math.sin(ph - i * 1.1) - (i ? Math.sin(ph - (i - 1) * 1.1) : 0));
    });
    P.wheels.forEach((w) => {
      if (w.sg == null) return;
      let x = w.x0,
        z = w.zl;
      for (let i = w.sg; i >= 0; i--) {
        const c = Math.cos(an[i]),
          s = Math.sin(an[i]),
          X = x * c + z * s,
          Z = -x * s + z * c;
        x = X;
        z = Z + (J[i] - (i ? J[i - 1] : 0)) * U;
      }
      let a = 0;
      for (let i = 0; i <= w.sg; i++) a += an[i];
      w.st.position.x = x;
      w.st.position.z = z;
      w.z0 = z;
      w.st.rotation.y = a;
    });
    P.ant.forEach(([g, s], i) => {
      g.rotation.set(Math.sin(t * 2.3 + i) * 0.07 - clamp((S.v || 0) * 0.012, -0.2, 0.3), 0, Math.sin(t * 1.9 + i * 2) * 0.09);
    });
    JJ.forEach((g, i) => {
      if (g.visible) {
        g.position.y = g.userData.y + Math.sin(t * 2 + i) * 0.02;
        g.rotation.y = i + Math.sin(t * 0.7 + i) * 0.3;
      }
    });
    lump.forEach((q) => {
      q.t += dt;
      q.g.visible = q.t > 0 && q.t < 1.25;
      if (!q.g.visible) return;
      const z = lerp(HZ, -2.1, q.t / 1.25),
        i = z > J[1] ? 0 : z > J[2] ? 1 : 2;
      if (q.g.parent !== SEG[i]) SEG[i].add(q.g);
      q.g.position.set(0, 1.5, z - J[i]);
      q.g.rotation.x += dt * 9;
    });
    const d = tip.position.distanceTo(a0),
      over = tip.position.y > 2.4 ? 1 : 0;
    w0.copy(a0);
    w0.z += 0.35 + d * 0.3;
    w0.y += over * 0.3;
    w1.copy(tip.position);
    w1.z += over ? 0.55 + d * 0.08 : -0.18 - d * 0.18;
    w1.y += over ? 0.3 : 0.1 + d * 0.05;
    const id = P.tt.distanceTo(P.rest) < 0.01;
    if (id) {
      tip.position.x += Math.sin(t * 2.1) * 0.05;
      tip.position.y += Math.sin(t * 3) * 0.03;
    }
    tr.set(a0, w0, tip.position, w1, up);
  };
  P.hop = [0, 2.36 * U, HZ * U];
  P.cam = [0.9, 2.3, 1.6];
  P.out = [1.5, -3.2];
  P.tail = 3.5;
  P.back = 3.75;
  P.reach = 4.8;
  const W = wheel(0.46, 0.34, { rim: YE, hub: PU }, tn),
    W2 = wheel(0.42, 0.32, { rim: YE, hub: PU }, tn);
  P.axle(W, 0.9, 1.55, 1);
  [1, 2, 3].forEach((i) => {
    const n = P.wheels.length,
      zc = -(LEN[i] + 0.1) / 2;
    P.axle(W2, [0, 0.9, 0.87, 0.78][i], J[i] + zc);
    for (let k = n; k < P.wheels.length; k++) {
      const w = P.wheels[k];
      w.sg = i;
      w.x0 = w.st.position.x;
      w.zl = zc * U;
      w.z0 = undefined;
    }
  });
  P.tick(0.01, 0, {});
  mud(P);
  return P;
}

// ============ Flying saucer: no wheels, no roads
export function saucer() {
  const SL = '#dfe8f2',
    AC = '#ff4fc3',
    tn = { [SL]: 'm1', [AC]: 'm2' },
    P = rig(SL, AC, tn, null),
    b = new B(tn);
  P.stat = [];
  P.hover = 1;
  P.disc = 2.0;
  P.lift = 0.62;
  P.metal = 1;
  {
    const m = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      metalness: 1,
      roughness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.15,
    });
    m.color.set(SL);
    P.cabMat = P.over.m1 = m;
  }
  const R = 2.02;
  b.tt = 1;
  // lower bowl, sharp rim, upper shell: one polished body
  b.add(
    lathe(
      [
        [0, 0.36],
        [0.42, 0.37],
        [0.62, 0.43],
        [0.98, 0.62],
        [1.3, 0.8],
        [1.34, 0.83],
        [1.34, 0.86],
        [0, 0.86],
      ],
      128,
    ),
    SL,
    0,
    0,
    1,
    'car',
  );
  b.add(
    lathe(
      [
        [1.36, 1.2],
        [1.62, 1.25],
        [1.86, 1.305],
        [R - 0.02, 1.345],
        [R, 1.375],
        [R - 0.02, 1.405],
        [1.86, 1.455],
        [1.52, 1.6],
        [1.22, 1.78],
        [1.02, 1.93],
        [0.96, 2.0],
        [0.9, 2.02],
        [0, 2.02],
      ],
      144,
    ),
    SL,
    0,
    0,
    1,
    'car',
  );
  b.add(torus(1.35, 0.055, TAU, 120, 14), AC, [0, 0.86, 0], [HP, 0, 0], 1, 'car')
    .add(torus(1.37, 0.055, TAU, 120, 14), AC, [0, 1.2, 0], [HP, 0, 0], 1, 'car')
    .add(torus(0.98, 0.06, TAU, 100, 16), AC, [0, 2.01, 0], [HP, 0, 0], 1, 'car');
  // glass belt with the rubbish going round inside, thin posts
  b.add(new THREE.CylinderGeometry(1.32, 1.32, 0.34, 120, 1, true), '#bff6ff', [0, 1.03, 0], 0, 1, 'clear').add(
    cyl(0.78, 0.78, 0.36, 80, 0.01),
    '#2a2350',
    [0, 1.03, 0],
    0,
    1,
    'car',
  );
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    b.add(cyl(0.028, 0.028, 0.34, 14), MT, [Math.cos(a) * 1.325, 1.03, Math.sin(a) * 1.325], 0, 1, 'metal');
  }
  // panel lines and port-holes on the upper shell
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU,
      c = Math.cos(a),
      s = Math.sin(a);
    b.put(
      limb(
        [
          [c * 1.06, 1.905, s * 1.06],
          [c * 1.34, 1.712, s * 1.34],
          [c * 1.66, 1.548, s * 1.66],
          [c * 1.9, 1.448, s * 1.9],
        ],
        [0.01, 0.012],
        '#8b97ad',
        8,
        16,
      ),
      'car',
    );
    if (i % 2) {
      const q = ((i - 0.5) / 16) * TAU,
        n = V3(Math.cos(q) * 0.55, 0.84, Math.sin(q) * 0.55).normalize(),
        M = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), n));
      M.setPosition(Math.cos(q) * 1.27, 1.752, Math.sin(q) * 1.27);
      b.put(paint(torus(0.115, 0.028, TAU, 40, 12).rotateX(HP), AC), 'car', M).put(
        paint(ball(0.105, 4), hot('#7df6ff', 1.1)),
        'lit',
        M.clone().multiply(mtx([0, -0.02, 0], 0, [1, 0.35, 1])),
      );
    }
  }
  // antigravity ring and the beam lens below
  b.add(torus(0.6, 0.055, TAU, 80, 14), '#ffffff', [0, 0.385, 0], [HP, 0, 0], 1, 'metal').put(
    paint(cyl(0.4, 0.34, 0.05, 64, 0.015), hot('#8dfbff', 1.35)),
    'lit',
    [[0, 0.345, 0], 0, 1],
  );
  P.stand = [0, 1, 2].map((i) => {
    const a = (i / 3) * TAU + 0.52,
      g = P.grp(Math.cos(a) * 0.92, 0.6, Math.sin(a) * 0.92),
      q = new B(tn);
    g.rotation.y = -a;
    q.put(
      limb(
        [
          [0, 0, 0],
          [0.16, -0.26, 0],
          [0.26, -0.52, 0],
        ],
        [0.055, 0.042],
        MT,
        18,
        18,
      ),
      'metal',
    ).add(cyl(0.15, 0.17, 0.06, 40, 0.02), AC, [0.27, -0.55, 0], 0, 1, 'car');
    P.make(q, g);
    g.userData.skip = 1;
    return g;
  });
  P.make(b);
  P.stT.push(P.inner.children.at(-1));
  P.stat.push(P.inner.children.at(-1));
  // dome
  const dm = P.grp(0, 2.02, -0.92),
    db = new B(tn);
  db.add(new THREE.SphereGeometry(0.92, 88, 44, 0, TAU, 0, HP), '#c9f6ff', [0, 0.02, 0.92], 0, [1, 1.22, 1], 'clear')
    .add(torus(0.93, 0.045, TAU, 90, 14), '#ffffff', [0, 0.02, 0.92], [HP, 0, 0], 1, 'metal')
    .add(cyl(0.1, 0.16, 0.07, 36, 0.02), AC, [0, 1.145, 0.92], 0, 1, 'car')
    .add(cyl(0.018, 0.014, 0.34, 14), MT, [0, 1.34, 0.92], 0, 1, 'metal')
    .add(ball(0.075, 4), '#ffe14a', [0, 1.54, 0.92], 0, 1, 'lit');
  P.make(db, dm);
  P.doorK = (k) => (dm.rotation.x = -1.2 * k);
  dm.userData.skip = 1;
  P.topL = halo(dm, 0, 1.54, 0.92, '#ffe14a', 1.1);
  {
    const q = new B(tn);
    q.add(box(1.05, 0.34, 0.3, 0.12, 5), '#3a2f78', [0, 2.1, 0.58], [-0.3, 0, 0], 1, 'car');
    for (let i = 0; i < 9; i++)
      q.put(paint(ball(0.03, 2), hot(['#ff5fd0', '#ffe14a', '#46f0ff', '#7dff6a'][i % 4], 1.2)), 'lit', [
        [((i % 5) - 2) * 0.17, 2.21 + (i > 4 ? 0.06 : 0), 0.5 + (i > 4 ? 0.08 : 0)],
        0,
        1,
      ]);
    P.make(q);
  }
  // lamps round the rim: three different runs
  const N = 24,
    L = P.bulbs(
      Array.from({ length: N }, (_, i) => {
        const a = ((i + 0.5) / N) * TAU;
        return [Math.cos(a) * 1.88, 1.475, Math.sin(a) * 1.88, ['#ff5fd0', '#46f0ff', '#ffe14a', '#7dff6a'][i % 4]];
      }),
      0.066,
    ),
    un = P.bulbs(
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * TAU;
        return [Math.cos(a) * 1.02, 0.61, Math.sin(a) * 1.02, i % 2 ? '#46f0ff' : '#ff5fd0'];
      }),
      0.06,
    ),
    gl = pool(P.inner, 6.4, 6.4, -0.5),
    Cc = L.map((q) => new THREE.Color(q.c)),
    mx = new THREE.Color();
  P.flash = (t, on, dt) => {
    const mode = Math.floor(t / 5) % 3;
    mx.setRGB(0, 0, 0);
    let e = 0;
    L.forEach((q, i) => {
      const k = on
        ? mode === 0
          ? Math.max(0.22, 1.2 - ((((t * 15 - i) % 8) + 8) % 8) * 0.3)
          : mode === 1
            ? (Math.floor(t * 5) + i) % 2
              ? 1.1
              : 0.2
            : 0.35 + 0.75 * Math.max(0, Math.sin(t * 4 + (i / N) * TAU * 3))
        : 0.34 + 0.16 * Math.sin(t * 2 + i);
      P.lit(q, k, dt);
      const f = q.k * q.k;
      mx.r += Cc[i].r * f;
      mx.g += Cc[i].g * f;
      mx.b += Cc[i].b * f;
      e += f;
    });
    un.forEach((q, i) => P.lit(q, 0.5 + 0.5 * Math.sin(t * 6 + i * HP), dt));
    gl.visible = true;
    if (e) gl.material.color.copy(mx.multiplyScalar(1.3 / e));
    gl.material.opacity = (on ? 0.6 : 0.34) * clamp(1.15 - (P.alt || 0) * 0.12, 0, 1);
    {
      // the glow lies flat on the ground whatever the saucer does: it never cuts into the road
      const o = P.inner,
        k = P.alt || 0,
        st = RL.on ? Math.hypot(...steep(P.gx || 0, P.gz || 0)) : 0;
      gl.material.opacity *= clamp(1.4 - st * 7, 0, 1);
      gl.visible = gl.material.opacity > 0.01;
      o.updateWorldMatrix(true, false);
      GQ1.copy(o.getWorldQuaternion(GQ2)).invert();
      gl.quaternion.copy(GQ1);
      GV.setFromMatrixPosition(o.matrixWorld);
      GV.y = (P.gy ?? GV.y - 0.5) + 0.075;
      o.worldToLocal(GV);
      gl.position.copy(GV);
    }
    P.topL.set(on ? 0.55 + 0.45 * Math.sin(t * 8) : 0.25);
  };
  // beam
  const bm = (P.ray = P.grp(0, 0.34, 0)),
    bb = new B();
  bb.add(new THREE.CylinderGeometry(0.36, 1.0, 1, 64, 1, true).translate(0, -0.5, 0), '#58e9ff', 0, 0, 1, 'soft');
  const cone = P.make(bb, bm),
    rings = [0, 1, 2, 3].map(() => P.make(new B().add(torus(1, 0.022, TAU, 64, 8), '#c8fbff', 0, [HP, 0, 0], 1, 'lit'), bm));
  bm.visible = false;
  bm.userData.skip = 1;
  P.rayL = 4;
  // rubbish on the carousel, a cow in the dome
  const JJ = P.junk(26, 0.66).map((o, i) => {
    const g = P.grp(0, 0, 0);
    g.add(o);
    g.visible = false;
    g.userData.skip = 1;
    return g;
  });
  P.fillK = (f) => JJ.forEach((g, i) => (g.visible = f * 26 > i + 0.1));
  P.shelf(
    Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * TAU;
      return [Math.cos(a) * 1.05, 0.9, Math.sin(a) * 1.05, -a];
    }),
    0.4,
  );
  {
    const g = P.grp(0, 1.33, -1.9),
      q = new B(tn);
    q.add(box(0.7, 0.16, 0.1, 0.05, 4), AC, 0, 0, 1, 'car');
    P.make(q, g);
    P.gateK = (k) => {
      g.rotation.x = -1.2 * k;
    };
  }
  P.hatchK = (k) => {
    P.lens = k;
  };
  P.tick = (dt, t, S) => {
    const m = motion(P, dt, S);
    P.sp0 = (P.sp0 || 0) + dt * (0.35 + Math.abs(S.v || 0) * 0.05);
    JJ.forEach((g, i) => {
      if (!g.visible) return;
      const a = P.sp0 + (i / 26) * TAU,
        y = P.nc ? 1.06 : 1.0;
      g.position.set(
        Math.cos(a) * (0.98 + (i % 3) * 0.035),
        y + Math.sin(t * 3 + i) * 0.04,
        Math.sin(a) * (0.98 + (i % 3) * 0.035),
      );
      g.rotation.set(t + i, a, 0);
    });
    P.cubeAt.forEach((g, i) => {
      const a = P.sp0 + (i / 6) * TAU;
      g.position.set(Math.cos(a) * 1.05, 0.98, Math.sin(a) * 1.05);
      g.rotation.y = -a;
    });
    P.alt = S.mode === 'garage' ? 0 : S.y || 0;
    P.gy = P.root.position.y - P.alt;
    P.gx = S.x;
    P.gz = S.z;
    const up = S.mode === 'garage' ? 0 : 1;
    P.st = lerp(P.st ?? up, up, Math.min(1, dt * 3));
    P.stand.forEach((g) => {
      g.rotation.z = P.st * 1.9;
      g.visible = P.st < 0.97;
    });
    P.lift = lerp(
      P.lift,
      S.mode === 'garage' ? 0 : 0.62 + Math.sin(t * 2.1) * 0.07 + Math.sin(t * 1.3) * 0.04,
      Math.min(1, dt * 3),
    );
    // banks into the turns, tips its nose when it picks up speed
    const v = S.v || 0,
      on = S.mode === 'drive';
    P.bk = lerp(P.bk || 0, on ? clamp((S.st || 0) * Math.min(1, Math.abs(v) / 6) * 0.62, -0.42, 0.42) : 0, Math.min(1, dt * 4));
    P.pt = lerp(P.pt || 0, on ? clamp(v * 0.01 + m.z * 0.006, -0.22, 0.26) : 0, Math.min(1, dt * 3));
    P.inner.rotation.set(P.pt, 0, P.bk);
    P.inner.position.y = 0;
    if (bm.visible) {
      const l = P.rayL / Math.max(0.2, 1);
      cone.scale.set(1, l, 1);
      rings.forEach((g, i) => {
        const u = 1 - ((t * 0.7 + i / 4) % 1);
        g.position.y = -l * u;
        const r = lerp(0.36, 0.99, u);
        g.scale.set(r, 1, r);
      });
    }
  };
  P.grab = [0, 0, 0];
  P.hop = [0, 0.5, 0];
  P.cam = [0, 1.4, 0];
  P.out = [0.7, -1.9];
  P.tail = 2.3;
  P.noLid = 1;
  P.back = 2.4;
  P.seat = [0, 1.36 * U, 0.12];
  P.exit = [2.6, 0, 0.4];
  P.who = 'alien';
  P.jump = 1.4;
  P.reach = 4.6;
  P.noArm = 1;
  P.tick(0.01, 0, {});
  mud(P);
  return P;
}
