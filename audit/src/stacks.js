import { vp } from './view.js';
// Two endless stacking games with one real solver underneath: white cubes with animals on a play mat, and containers on a rocking barge.
import { THREE, MAT, Build, poly, ext, box, cyl, lathe, ball, cap, tube, torus, loft, mtx, clamp, lerp } from './kit.js';
import { Stack } from './stack2d.js';
import { BEASTS, LABELS, cubeAtlas, labelAtlas, face } from './zoo.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  R = (a, b) => a + Math.random() * (b - a),
  HP = Math.PI / 2;
const word = (n, a, b, c) =>
  n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c;
const atlas = (c) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const pic = (c, e) => {
  const t = atlas(c);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: e });
};
// A crowd of equal things: every kind is one instanced draw, whatever its number
function crowd(parts, CAP = 26) {
  const g = new THREE.Group(),
    m = parts.map((L) =>
      L.map(([geo, mat]) => {
        const q = new THREE.InstancedMesh(geo, mat, CAP);
        q.count = 0;
        q.castShadow = q.receiveShadow = true;
        q.frustumCulled = false;
        g.add(q);
        return q;
      }),
    );
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    P = V(),
    S = V();
  return {
    g,
    begin() {
      m.forEach((L) => L.forEach((q) => (q.count = 0)));
    },
    put(k, x, y, z, a, s = 1, tint) {
      E.set(0, 0, a);
      M.compose(P.set(x, y, z), Q.setFromEuler(E), S.setScalar(s));
      for (const q of m[k])
        if (q.count < CAP) {
          q.setMatrixAt(q.count, M);
          if (tint && q.instanceColor !== undefined && q.userData.tint) q.setColorAt(q.count, tint);
          q.count++;
        }
    },
    end() {
      m.forEach((L) =>
        L.forEach((q) => {
          q.visible = q.count > 0;
          q.instanceMatrix.needsUpdate = true;
        }),
      );
    },
  };
}
const CS = 1.5;
function cubes() {
  const mat = pic(cubeAtlas(), 0.1);
  return crowd(
    BEASTS.map((_, k) => {
      const g = box(CS, CS, CS, 0.13, 4),
        u = g.attributes.uv,
        a = k % 5,
        b = Math.floor(k / 5);
      for (let i = 0; i < u.count; i++)
        u.setXY(i, (a + clamp(u.getX(i), 0.01, 0.99)) / 5, 1 - (b + 1 - clamp(u.getY(i), 0.01, 0.99)) / 6);
      return [[g, mat]];
    }),
  );
}
export const CW = 3.3,
  CH = 1.5;
const CC = [
  ['#7a6fd0', '#9b91e6'],
  ['#f08a2c', '#ffa94f'],
  ['#c763c9', '#e08be0'],
  ['#4fae3a', '#76cf5c'],
  ['#2fa9c9', '#5ccbe6'],
  ['#3f78b8', '#6299d6'],
  ['#2b5fae', '#4f86d3'],
  ['#e0557f', '#f57fa2'],
  ['#22a38c', '#4cc8b0'],
  ['#eab021', '#ffd052'],
  ['#3d9450', '#62b974'],
  ['#cf4f3c', '#ee7460'],
];
function containers() {
  const mat = pic(labelAtlas(), 0.34);
  return crowd(
    CC.map(([c, c2], k) => {
      const b = new Build(),
        D = 1.5;
      b.add(box(CW - 0.06, CH - 0.08, D - 0.08, 0.03), c, [0, 0, 0]);
      for (const y of [-1, 1])
        for (const z of [-1, 1]) b.add(box(CW, 0.13, 0.13, 0.03, 2), c2, [0, y * (CH / 2 - 0.065), z * (D / 2 - 0.065)]);
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          b.add(box(0.15, CH, 0.15, 0.03, 2), c2, [x * (CW / 2 - 0.075), 0, z * (D / 2 - 0.075)]).add(
            box(0.19, 0.12, 0.19, 0.02, 1),
            '#e8ecf1',
            [x * (CW / 2 - 0.09), CH / 2 - 0.055, z * (D / 2 - 0.09)],
          );
      for (const s of [1, -1])
        for (let i = 0; i < 5; i++)
          b.add(box(0.1, CH - 0.3, 0.06, 0.02, 1), c2, [
            -CW / 2 + 0.28 + i * 0.035 + (s > 0 ? 0 : 0) + (i > 1 ? CW - 0.72 : 0) + (i - (i > 1 ? 2 : 0)) * 0.13,
            0,
            s * (D / 2 - 0.045),
          ]);
      for (const z of [-0.33, 0.33])
        b.add(box(0.04, CH - 0.3, 0.54, 0.02, 1), c2, [CW / 2 - 0.02, 0, z]).add(cyl(0.025, 0.025, CH - 0.25, 10), '#e8ecf1', [
          CW / 2 + 0.005,
          0,
          z * 0.5,
        ]);
      const M = b.mesh(),
        L = M.children.map((q) => [q.geometry, q.material]);
      const W = CW - 0.92,
        H = (W * 260) / 640,
        pl = (s) => {
          const g = new THREE.PlaneGeometry(W, H),
            u = g.attributes.uv;
          for (let i = 0; i < u.count; i++)
            u.setXY(
              i,
              ((k % 2) + clamp(u.getX(i), 0.004, 0.996)) / 2,
              1 - (Math.floor(k / 2) + 1 - clamp(u.getY(i), 0.006, 0.994)) / 6,
            );
          if (s < 0) g.rotateY(Math.PI);
          return g.translate(0, 0, s * (D / 2 + 0.005));
        };
      L.push([pl(-1), mat], [pl(1), mat]);
      return L;
    }),
  );
}

// everything both games share: hoist, clouds, balloon, light, score plate, dropping, falling and starting again
function base(c, o) {
  const { scene, cam, sound, tween, wait } = c,
    { X, Z, w: BW, h: BH } = o,
    g = new THREE.Group();
  g.position.set(X, 0, Z);
  g.userData.rlAt = [X, Z - 2];
  const hoist = new THREE.Group();
  hoist.visible = false;
  g.add(hoist);
  const rope = new Build().add(cyl(0.035, 0.035, 1, 12).translate(0, 0.5, 0), '#37415a').mesh(false);
  hoist.add(rope);
  const hook = new Build()
    .add(box(0.46, 0.34, 0.26, 0.09, 4), '#e5342b', [0, 0.62, 0])
    .add(cyl(0.13, 0.13, 0.32, 24, 0.02), '#ffc21f', [0, 0.62, 0], [HP, 0, 0])
    .add(torus(0.09, 0.028, 6.2832, 24, 10), '#c3c9d2', [0, 0.36, 0], 0, 1, 'metal');
  for (const s of [1, -1])
    for (const z of [0.72, -0.72])
      hook.add(
        tube(
          [
            [0, 0.36, 0],
            [s * o.sl[0], 0.0, z * o.sl[1]],
          ],
          0.022,
          8,
          1,
        ),
        '#5a6478',
      );
  const hk = hook.mesh();
  hoist.add(hk);
  const clouds = new THREE.Group();
  clouds.visible = false;
  scene.add(clouds);
  const CL = [];
  const bal = (() => {
    const b = new Build(),
      C = ['#ff5f6d', '#ffc21f', '#4cd07d', '#37a7f0', '#a77be0', '#ff8ac0'];
    for (let i = 0; i < 12; i++)
      b.add(
        new THREE.LatheGeometry(
          [
            [0.3, -1.75],
            [0.75, -1.35],
            [1.35, -0.5],
            [1.55, 0.25],
            [1.35, 1.0],
            [0.8, 1.5],
            [0.02, 1.68],
          ].map((p) => new THREE.Vector2(...p)),
          6,
          (i / 12) * 6.2832,
          6.2832 / 12,
        ),
        C[i % 6],
        0,
      );
    b.add(box(0.62, 0.46, 0.62, 0.09, 3), ['#a5692f', '#d09355'], [0, -2.75, 0]).add(
      box(0.7, 0.1, 0.7, 0.04, 3),
      '#7d4a20',
      [0, -2.51, 0],
    );
    for (const [x, z] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      b.add(
        tube(
          [
            [x * 0.27, -2.5, z * 0.27],
            [x * 0.24, -1.72, z * 0.24],
          ],
          0.016,
          8,
          1,
        ),
        '#5a4632',
      );
    return b.mesh(false);
  })();
  clouds.add(bal);
  const hud = document.createElement('div');
  hud.style.cssText =
    'position:fixed;left:50%;top:14px;translate:-50% 0;display:none;gap:14px;align-items:center;background:#fffaf0;border-radius:99px;padding:7px 24px;font-weight:900;font-size:clamp(18px,4.4vmin,30px);color:#173d3a;box-shadow:0 4px 0 #0b4a4433;z-index:3;pointer-events:none;white-space:nowrap';
  hud.className = 'stk';
  document.body.append(hud);
  let pack = null;
  const T = { x: X, z: o.z, name: o.name, tip: o.tip, g, icon: o.icon, w: null, B: [], place: o.place || ['town'], park: o.park };
  const mine = (r) => c.on() === T && T.run === r,
    solid = () => T.B.filter((b) => !b.gone),
    rec = () => c.save[o.key] || 0;
  const show = () => {
    hud.innerHTML = o.hud(T, Math.max(rec(), T.max));
  };
  // height of the pile that has come to rest
  const top = () => {
    let y = T.y0;
    for (const b of T.B) if (!b.gone && b.on && Math.hypot(b.vx, b.vy) < 2.4) y = Math.max(y, b.y + Math.min(BH, BW) / 2);
    return y;
  };
  const next = () => {
    T.k = o.pick(T);
    T.b = { k: T.k };
    T.low = 1;
    tween(0.32, (u) => (T.low = 1 - u));
  };
  Object.assign(T, {
    start() {
      pack ||= (() => {
        const p = o.pack();
        g.add(p.g);
        return p;
      })();
      T.pack = pack;
      Object.assign(T, {
        run: (T.run || 0) + 1,
        B: [],
        s: 0,
        sv: 0,
        ph: -1.3,
        dead: 0,
        max: 0,
        n: 0,
        lost: 0,
        combo: 0,
        hy: 0,
        cy: null,
        ct: 0,
        bag: [],
      });
      T.w = new Stack({ it: 12, h: 1 / 180, fall: 0.86, lev: BH, mu: o.mu });
      T.w.hit = (a, b, v, p) => T.knock(a, b, v, p);
      pack.g.visible = true;
      o.start(T, g);
      hoist.visible = clouds.visible = true;
      hud.style.display = 'flex';
      hud.style.top = vp.h > vp.w ? '84px' : '14px';
      tween(0.5, (u) => (scene.userData.fill = Math.max(scene.userData.fill || 0, (o.sun || 0.7) * 0.55 * u)));
      wait(0.1).then(() => {
        if (vp.h > vp.w) document.getElementById('say').style.top = '140px';
      });
      if (!CL.length) {
        const M = c.clouds();
        for (let i = 0; i < 12; i++) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), M[i % 3]);
          const z = R(4.5, 9);
          m.scale.set(z, z, 1);
          m.userData = { x: (i % 2 ? 1 : -1) * R(6, 26), y: 20 + i * 7.5, z: R(9, 32), noAO: true };
          m.renderOrder = -4;
          clouds.add(m);
          CL.push(m);
        }
      }
      T.h0 = T.hc = top();
      show();
      next();
    },
    stop() {
      T.run = (T.run || 0) + 1;
      T.w = null;
      T.B = [];
      T.b = null;
      if (pack) pack.g.visible = false;
      o.stop(T, g);
      hoist.visible = clouds.visible = false;
      hud.style.display = 'none';
      scene.userData.fill = 0;
      document.getElementById('say').style.top = '';
    },
    // the camera steps back while the pile grows, but only so far that the pictures stay easy to see
    cam(P1, P2, por) {
      const f = Math.tan(((por ? 58 : 46) * Math.PI) / 360),
        h = T.hc - T.y0,
        d = clamp((h + 9) / (2 * f) + 1.5, por ? o.far[0] + (o.pb || 6.5) : o.far[0], por ? o.far[1] + 5 : o.far[1]),
        e = d * f,
        y = Math.max(T.y0 + e * 0.72 - 1.0, T.hc + 6.4 - e * 0.94);
      P1.set(X + (por ? 0.3 : 1.1), y + (por ? 1.2 : 1.6), Z - d);
      P2.set(X, y - 0.1, Z);
    },
    knock(a, b, v, p) {
      const q = b.k != null ? b : a,
        w = b.k != null ? a : b;
      if (q.k == null) return;
      const first = !q.on;
      q.on = w.on = 1;
      if (v > 1.6) {
        const s = clamp(v / 9, 0.15, 1);
        if (T.t - (T.kt || 0) > 0.05) {
          T.kt = T.t;
          o.sound(s, q);
          if (v > 6) c.shake(0.05 + s * 0.11);
        }
        if (v > 3)
          for (let i = 0; i < 5; i++)
            c.flake(V(X + p.x + R(-0.6, 0.6), p.y + 0.05, Z - 0.85), ['#ffffff', '#ffe27a', '#ffb3cf'][i % 3], {
              up: 2.6,
              sp: 3.4,
              w: 0.1,
              h: 0.1,
              life: 0.8,
            });
      }
      if (first) T.land(q, w, v);
    },
    land(q, w, v) {
      const run = T.run;
      if (T.dead) return;
      if (q === T.last) wait(0.16).then(() => mine(run) && !T.dead && !T.b && next());
      const d = q.x - w.x;
      o.land(T, q, w, v);
      const near = w.k != null && Math.abs(d) < BW * 0.13 && Math.abs(q.a) < 0.2;
      if (near) {
        q.vx = -d * 5;
        q.pull = [w, 0.22];
        T.combo++;
        c.earn(1 + Math.min(3, T.combo));
        c.pop(T.combo > 1 ? 'Perfect ×' + T.combo : 'Perfect!');
        sound.sparkle();
      } else T.combo = 0;
      wait(0.09).then(() => mine(run) && !q.gone && sound.beast(o.key === 'barge' ? LABELS[q.k][0] : BEASTS[q.k]));
      T.sv += clamp(d / BW, -1, 1) * 0.5 + q.vx * 0.06;
      show();
    },
    down() {
      if (T.dead || !T.w) return;
      if (!T.b || T.low > 0.35) {
        T.tap = T.t;
        return;
      }
      T.tap = null;
      /* a tap that comes a little too early is not lost */ const q = T.w.add(T.hx, T.hy2, BW, BH, {
        k: T.b.k,
        a: T.ha,
        vx: T.hv * 0.22,
        w: -T.ha * 1.4,
        m: BW * BH * (o.den || 1),
      });
      q.y0 = q.y;
      T.B.push(q);
      T.last = q;
      T.b = null;
      T.n++;
      T.wait = 0;
      sound.whoosh();
      show();
    },
    sky(t) {
      CL.forEach((m, i) => {
        const q = m.userData,
          y = q.y + 90 * Math.max(0, Math.round((cam.position.y - q.y) / 90));
        m.position.set(X + q.x + Math.sin(t * 0.05 + i) * 3, y, Z + q.z);
        m.lookAt(cam.position.x, y, cam.position.z);
        m.visible = y > 12;
      });
      {
        const y = 26 + 60 * Math.max(0, Math.round((cam.position.y - 26) / 60));
        bal.position.set(X + 11 + Math.sin(t * 0.12) * 5, y + Math.sin(t * 0.5) * 0.5, Z + 15);
        bal.rotation.y = t * 0.15;
      }
    },
    tick(dt, t) {
      T.t = t;
      if (!T.w) return;
      T.sky(t);
      if (T.own) return T.own(dt, t);
      if (T.tap != null && T.b && T.low <= 0.35) {
        if (t - T.tap < 1.2) T.down();
        T.tap = null;
      }
      for (const b of T.B)
        if (b.pull && (b.pull[1] -= dt) > 0) b.vx += ((b.pull[0].x - b.x) * 7 - b.vx + b.pull[0].vx) * Math.min(1, dt * 14);
      o.before(T, dt, t);
      T.w.tick(dt);
      o.after(T, dt, t);
      const h = top(),
        n = Math.round((h - T.y0) / BH);
      T.h = h;
      if (!T.dead) {
        T.hc = lerp(T.hc, h, Math.min(1, dt * (h > T.hc ? 3 : 1.1)));
        T.peak = Math.max(T.peak || 0, 0);
      } else T.hc = lerp(T.hc, Math.max(T.y0 + 2, h - 1), Math.min(1, dt * 0.9));
      o.score(T, n, show);
      if (T.last && !T.last.on && !T.b && !T.dead && (T.wait += dt) > 1.6) {
        T.last = null;
        next();
      }
      // the hoist swings wider and quicker as the game goes on
      const w = 1.25 + Math.min(0.95, T.n * 0.016),
        A = o.amp[0] + Math.min(o.amp[1], T.n * 0.03);
      if (T.b) T.ph += dt * w;
      const y = Math.max(h, T.hc - 1) + BH / 2 + 2.3 + (T.low || 0) * 6,
        x = Math.sin(T.ph) * A,
        a = -Math.cos(T.ph) * 0.05 * w;
      if (T.b) {
        T.hx = x;
        T.hv = Math.cos(T.ph) * A * w;
        T.ha = a;
        T.hy2 = T.hy2 == null || T.low > 0.02 ? y : lerp(T.hy2, y, Math.min(1, dt * 5));
        hk.position.set(x, T.hy2 + BH / 2, 0);
        hk.rotation.z = a;
      } else hk.position.y += dt * 6;
      rope.position.copy(hk.position).add(V(0, 0.75, 0));
      rope.scale.y = 26;
      rope.rotation.z = hk.rotation.z;
      pack.begin();
      for (const b of T.B) {
        const [dx, da] = o.bend(T, b);
        pack.put(b.k, b.x + dx, b.y, o.zs || 0, b.a + da, b.sc ?? 1);
      }
      if (T.b) pack.put(T.b.k, T.hx, T.hy2, o.zs || 0, T.ha);
      pack.end();
    },
    over(text) {
      if (T.dead) return;
      T.dead = 1;
      const run = T.run;
      T.b = null;
      const m = T.max,
        best = m > rec();
      if (best) {
        c.save[o.key] = m;
        c.keep();
      }
      wait(3.6).then(() => {
        if (!mine(run)) return;
        if (best) {
          sound.yay();
          c.confetti(V(X, T.y0 + 4, Z - 2), 70);
        }
        c.say((best ? 'New record! ' : '') + text(m), 2.8);
        return wait(2.1).then(() => {
          if (mine(run)) T.start();
        });
      });
    },
  });
  Object.assign(T, { hk, rope, hoist, rec });
  T.show = show;
  T.hud = hud;
  hud.style.zIndex = 3;
  return T;
}

// ---- animal cubes: the whole pile sways like one springy column, and every cube really stands, slides and tumbles
export function makeCubes(c, crane, badge) {
  const X = -29.4,
    Z = 36.6,
    P0 = 0.16,
    HW = 5.7,
    { sound } = c;
  const T = base(c, {
    X,
    Z,
    z: 33.6,
    w: CS,
    h: CS,
    key: 'cubes',
    place: ['town', 'space', 'mount'],
    name: 'Animal Cubes',
    tip: 'Tap to drop a cube! Build a tall tower!',
    mu: 0.66,
    sl: [0.62, 0.85],
    amp: [2.9, 0.7],
    far: [14.5, 25],
    pack: cubes,
    icon: badge((x) => {
      for (const [k, a, b] of [
        ['frog', 92, 160],
        ['cat', 164, 160],
        ['hippo', 128, 90],
      ]) {
        x.fillStyle = '#ffffff';
        x.strokeStyle = '#ff8a3c';
        x.lineWidth = 5;
        x.beginPath();
        x.roundRect(a - 33, b - 33, 66, 66, 11);
        x.fill();
        x.stroke();
        face(x, k, a, b, 56);
      }
    }),
    pick: (T) => {
      if (!T.bag.length) T.bag = BEASTS.map((_, i) => i).sort(() => Math.random() - 0.5);
      return T.bag.pop();
    },
    sound: (s) => sound.wood(s),
    hud: (T, r) => `<span>Height ${T.max}</span><span style="opacity:.55;font-size:.72em">best ${r}</span>`,
    start(T) {
      T.y0 = P0;
      demo.visible = cr.visible = false;
      const w = T.w;
      w.add(0, P0 - 2, 60, 4, { m: 0 });
      for (const s of [1, -1]) w.add(s * (HW + 0.15), P0 + 0.45, 0.3, 0.9, { m: 0, mu: 0.2 });
      w.force = (b, h) => {
        const y = b.y - P0,
          H = Math.max(6, T.h1 || 6),
          k = clamp(y / H, 0, 1.1);
        b.vx += (-T.acc * Math.pow(k, 1.5) + ((20 * T.s * 1.5 * Math.sqrt(k)) / H) * 0.55) * h;
        b.w *= 1 - 0.25 * h;
      };
      T.acc = 0;
    },
    stop() {
      demo.visible = cr.visible = true;
    },
    before(T, dt, t) {
      const H = (T.h1 = lerp(T.h1 || 6, Math.max(6, T.h || 6), Math.min(1, dt * 2))),
        n = H / CS,
        w0 = 5.2 / (1 + 0.062 * n),
        wind = Math.sin(t * 0.7) * Math.sin(t * 0.31 + 1) * clamp((n - 5) * 0.017, 0, 0.3);
      let e = 0,
        m = 0;
      for (const b of T.B)
        if (b.on && b.y > H * 0.45) {
          e += b.x;
          m++;
        }
      const k = Math.max(1, Math.ceil(dt / 0.012)),
        d = dt / k;
      for (let i = 0; i < k; i++) {
        T.acc = -w0 * w0 * T.s - 2 * 0.07 * w0 * T.sv + w0 * w0 * wind;
        T.sv += T.acc * d;
        T.s = clamp(T.s + T.sv * d, -1.5, 1.5);
      }
      if (T.dead) {
        T.sv *= 0.97;
        T.s *= 0.985;
        T.acc = 0;
      }
    },
    after(T) {
      for (const b of T.B) if (b.y < -20) b.gone = 1;
    },
    bend: (T, b) => {
      if (!b.on) return [0, 0];
      const H = T.h1 || 6,
        k = clamp((b.y - P0) / H, 0, 1.1);
      return [T.s * Math.pow(k, 1.5), (-T.s * 1.5 * Math.sqrt(k)) / H];
    },
    land(T, q) {
      if (T.n % 10 === 0) {
        c.earn(5);
        c.pop(T.n + ' cubes! +5');
        sound.yay();
      }
    },
    score(T, n, show) {
      if (n > T.max && !T.dead) {
        const q = T.last;
        if (!q || Math.hypot(q.vx, q.vy) < 0.8) {
          T.max = n;
          show();
          if (n > 3 && n % 5 === 0) {
            c.earn(10);
            c.pop('Height ' + n + '! +10');
            c.confetti(V(X, T.h + 1, Z - 1), 40);
          }
        }
      }
      const low = T.max >= 4 && n <= Math.min(T.max - 3, T.max * 0.62);
      T.ct = low ? T.ct + c.dt() : 0;
      if (T.ct > 0.35 && !T.dead) {
        sound.crash();
        c.shake(0.35);
        T.over((m) => `A tower of ${m} ${m === 1 ? 'cube' : 'cubes'}! Build again?`);
      }
    },
  });
  const g = T.g,
    cr = crane(13.5, 6.6);
  cr.position.set(8.6, 0, 1.2);
  g.add(cr);
  cr.userData.at(-5.8, 7.4);
  {
    const b = new Build(),
      C = ['#ff7f6b', '#ffc94f', '#62bdf0', '#86d46a', '#ff93bd', '#b18cf0'];
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 2; j++)
        b.add(
          box(1.4, P0 - 0.02, 1.4, 0.05, 3),
          C[(i + j * 3) % 6],
          [(i - 3.5) * 1.42, P0 / 2 - 0.01, (j - 0.5) * 1.42],
          0,
          1,
          'matte',
        ); // a soft puzzle mat inside a low toy fence
    for (const z of [1.62]) {
      for (let i = 0; i < 17; i++)
        b.add(
          ext(
            poly(
              [
                [-0.27, 0],
                [0.27, 0],
                [0.27, 0.66],
                [0, 0.9],
                [-0.27, 0.66],
              ],
              0.09,
            ),
            0.1,
            0.03,
            2,
          ),
          C[i % 6],
          [(i - 8) * 0.7, P0 - 0.04, z],
        );
      b.add(box(12, 0.14, 0.08, 0.03), '#ffffff', [0, 0.38, z + 0.12]).add(box(12, 0.14, 0.08, 0.03), '#ffffff', [
        0,
        0.72,
        z + 0.12,
      ]);
    }
    for (const s of [1, -1]) {
      for (let i = 0; i < 4; i++)
        b.add(
          ext(
            poly(
              [
                [-0.27, 0],
                [0.27, 0],
                [0.27, 0.66],
                [0, 0.9],
                [-0.27, 0.66],
              ],
              0.09,
            ),
            0.1,
            0.03,
            2,
          ),
          C[(i + 2) % 6],
          [s * (HW + 0.18), P0 - 0.04, -1.05 + i * 0.7],
          [0, HP, 0],
        );
      b.add(box(0.08, 0.14, 3.0, 0.03), '#ffffff', [s * (HW + 0.32), 0.38, 0.02]).add(box(0.08, 0.14, 3.0, 0.03), '#ffffff', [
        s * (HW + 0.32),
        0.72,
        0.02,
      ]);
    }
    g.add(b.mesh());
  }
  const demo = new THREE.Group();
  g.add(demo);
  {
    const p = cubes();
    p.begin();
    [
      [0, -1.6, 0, 0.02],
      [2, -0.02, 0, 0],
      [4, 1.6, 0, -0.03],
      [1, -0.78, 1, 0.04],
      [6, 0.84, 1, -0.02],
      [9, 0.04, 2, 0.06],
    ].forEach(([k, x, y, a]) => p.put(k, x, P0 + CS / 2 + y * CS, 0, a));
    p.end();
    demo.add(p.g);
  }
  return T;
}

// ---- containers on a barge: it floats, heels under the load and rolls on the waves
export function makeBarge(c, crane, badge) {
  const X = -34,
    Z = 140.6,
    BL = 18.6,
    HD = 1.7,
    DECK = 1.05,
    WL = -0.95,
    { sound } = c;
  const T = base(c, {
    X,
    Z,
    z: 161,
    w: CW,
    h: CH,
    key: 'barge',
    name: 'Cargo Boat',
    tip: 'Load the boat! Careful, it rocks!',
    mu: 0.52,
    sl: [1.45, 0.85],
    amp: [4.6, 1.6],
    pb: 9.5,
    far: [18, 29],
    den: 0.55,
    zs: -0.3,
    pack: containers,
    park: 1,
    icon: badge((x) => {
      x.fillStyle = '#2f6aa6';
      x.beginPath();
      x.moveTo(50, 148);
      x.lineTo(206, 148);
      x.lineTo(184, 186);
      x.lineTo(72, 186);
      x.fill();
      [
        ['#f08a2c', 70, 112],
        ['#4fae3a', 130, 112],
        ['#7a6fd0', 100, 76],
      ].forEach(([k, a, b]) => {
        x.fillStyle = k;
        x.beginPath();
        x.roundRect(a, b, 56, 34, 5);
        x.fill();
      });
      face(x, 'hippo', 128, 93, 34);
    }),
    pick: (T) => {
      if (!T.bag.length) T.bag = CC.map((_, i) => i).sort(() => Math.random() - 0.5);
      return T.bag.pop();
    },
    sound: (s) => sound.tin(s),
    hud: (T, r) => {
      const n = T.B.filter((b) => !b.gone && b.on && !b.wet).length;
      return `<span>On board ${n}</span><span style="display:flex;gap:3px">${[0, 1, 2].map((i) => `<svg width="1.05em" height="1.05em" viewBox="0 0 32 32" style="opacity:${i < 3 - T.lost ? 1 : 0.22}"><circle cx="16" cy="16" r="10.500" fill="none" stroke="#fff" stroke-width="9"/><circle cx="16" cy="16" r="10.500" fill="none" stroke="#e5342b" stroke-width="8" stroke-dasharray="8.250 8.250"/><circle cx="16" cy="16" r="15" fill="none" stroke="#173d3a" stroke-width="1.500"/></svg>`).join('')}</span><span style="opacity:.55;font-size:.72em">best ${r}</span>`;
    },
    start(T) {
      T.y0 = DECK;
      T.lost = 0;
      if (c.ship()) c.ship().visible = false;
      barge.visible = true;
      const m = 60;
      T.hull = T.w.add(0, DECK - HD / 2, BL, HD, { m, mu: 0.55, m0: 0 });
      T.hull.k = null;
      T.wv = 0;
      T.w.force = (b, h) => {
        const s = T.t2 || 0;
        if (b === T.hull) {
          const n = T.B.length,
            A = 0.8 + Math.min(1.5, n * 0.05);
          const y = DECK - HD / 2 + Math.sin(s * 1.1) * 0.1 * A;
          b.vy += (20 + (y - b.y) * 26 - b.vy * 2.6) * h;
          b.vx += (-b.x * 9 - b.vx * 3) * h;
          const wa = (Math.sin(s * 0.83) * 0.6 + Math.sin(s * 1.37 + 1) * 0.4) * 0.05 * A;
          b.w += ((wa - b.a) * 15 - b.w * 1.5) * h;
          return;
        }
        const d = clamp((T.sea - (b.y - 0.5)) / 1.2, 0, 1);
        if (d > 0) {
          b.vy += (d * 34 - b.vy * 3.4 * d) * h;
          b.vx += (Math.sign(b.x) * 2.2 - b.vx * 1.4) * d * h;
          b.w -= (b.w * 2.2 + Math.sin(b.a) * 3) * d * h;
        }
      };
    },
    stop() {
      barge.visible = false;
      if (c.ship()) c.ship().visible = true;
    },
    before(T, dt, t) {
      T.t2 = t;
      T.sea = WL + Math.sin(t * 1.1 + 0.6) * 0.12;
    },
    after(T, dt) {
      const h = T.hull;
      T.y0 = lerp(T.y0, h.y + HD / 2, 0.1);
      barge.position.set(h.x, h.y - (DECK - HD / 2), 0);
      barge.rotation.z = h.a;
      barge.position.x += Math.sin(h.a) * (DECK - HD / 2);
      if (Math.abs(h.a) > 0.16 && T.t - (T.cr || 0) > 1.2 && !T.dead) {
        T.cr = T.t;
        sound.creak();
      }
      for (const b of T.B) {
        if (!b.wet && b.y < T.sea + 0.3) {
          b.wet = 1;
          b.on = 1;
          b.wt = 0;
          sound.splash();
          for (let i = 0; i < 34; i++)
            c.puff(V(X + b.x + R(-1.5, 1.5), T.sea + 0.2, Z - 0.3 + R(-0.8, 0.8)), i % 2 ? '#ffffff' : '#9fe0f0', {
              up: 7,
              sp: 4,
              size: 0.17,
              life: 0.9,
            });
          c.shake(0.12);
          if (!T.dead) {
            T.lost++;
            T.combo = 0;
            T.show();
            if (T.lost < 3) c.say(T.lost === 1 ? 'Splash!' : 'Oops, another one floated away!', 1.3);
            else {
              sound.no();
              T.over((m) => `${m} ${m === 1 ? 'container' : 'containers'} loaded! Sail again?`);
            }
          }
        }
        if (b.wet && !b.gone) {
          b.wt += dt;
          if (b.wt > 5) {
            b.sc = Math.max(0, 1 - (b.wt - 5) / 0.8);
            if (!b.sc) {
              b.gone = 1;
              T.w.remove(b);
            }
          }
        }
      }
      T.B = T.B.filter((b) => !b.gone);
    },
    bend: () => [0, 0],
    land(T, q, w) {},
    score(T, n, show) {
      const k = T.B.filter((b) => b.on && !b.wet && Math.hypot(b.vx, b.vy) < 1.6).length;
      if (k > T.max && !T.dead) {
        T.max = k;
        c.earn(1);
        show();
        if (k % 5 === 0) {
          c.earn(10);
          c.pop(k + ' on board! +10');
          sound.yay();
          c.confetti(V(X, T.h + 1, Z - 1), 40);
        }
      }
    },
  });
  const barge = new THREE.Group();
  barge.visible = false;
  T.g.add(barge);
  {
    const b = new Build(),
      s = new THREE.Shape();
    const hl = BL / 2;
    s.moveTo(-hl, DECK - 0.12);
    s.lineTo(-hl, DECK - 0.75);
    s.quadraticCurveTo(-hl + 0.1, DECK - 2.5, -hl + 1.5, DECK - 2.6);
    s.lineTo(hl - 1.7, DECK - 2.6);
    s.quadraticCurveTo(hl - 0.3, DECK - 2.3, hl, DECK - 0.75);
    s.lineTo(hl, DECK - 0.12);
    s.closePath();
    b.add(ext(s, 4.9, 0.06, 3), ['#2a5b93', '#3b7fc0'], [0, 0, 0.4])
      .add(box(BL + 0.1, 0.34, 5.12, 0.08, 3), '#ffffff', [0, DECK - 0.55, 0.4])
      .add(box(BL + 0.02, 0.1, 4.98, 0.03), '#c08a4c', [0, DECK - 0.05, 0.4]);
    for (let i = 0; i < Math.round((BL - 0.6) / 0.5); i++)
      b.add(box(0.03, 0.02, 4.7, 0.005, 1), '#93622f', [-BL / 2 + 0.5 + i * 0.5, DECK + 0.001, 0.4], 0, 1, 'matte');
    for (let i = 0; i < 7; i++) {
      const x = ((i - 3) * (BL - 2.4)) / 6;
      b.add(torus(0.4, 0.15, 6.2832, 28, 12), '#2a2d35', [x, DECK - 1.15, -2.22]).add(cyl(0.02, 0.02, 0.7, 8), '#d9c9a4', [
        x,
        DECK - 0.5,
        -2.2,
      ]);
    }
    for (let i = 0; i < 13; i++)
      b.add(cyl(0.035, 0.035, 0.74, 10), '#ffffff', [-BL / 2 + 0.4 + (i * (BL - 0.8)) / 12, DECK + 0.37, 2.62]);
    for (const y of [0.42, 0.74]) b.add(cyl(0.03, 0.03, BL - 0.7, 10), '#ffffff', [0, DECK + y, 2.62], [0, 0, HP]);
    // a small wheelhouse stands behind the cargo
    const x = -BL / 2 + 2;
    b.add(box(2.9, 2.3, 1.75, 0.16, 4), '#fffaf0', [x, DECK + 1.15, 1.72])
      .add(box(3.3, 0.2, 2.1, 0.08, 3), '#e5533f', [x, DECK + 2.36, 1.72])
      .add(box(2.0, 1.15, 1.4, 0.13, 4), '#fffaf0', [x, DECK + 3.0, 1.78])
      .add(box(2.4, 0.18, 1.8, 0.08, 3), '#e5533f', [x, DECK + 3.62, 1.76]);
    for (const q of [-0.55, 0.55])
      b.add(box(0.72, 0.6, 0.08, 0.08, 3), ['#2c7f9e', '#a9e6f5'], [x + q, DECK + 3.06, 1.08], 0, 1, 'window')
        .add(cyl(0.27, 0.27, 0.08, 26, 0.02), '#ffc21f', [x + q * 1.3, DECK + 1.3, 0.84], [HP, 0, 0])
        .add(cyl(0.2, 0.2, 0.08, 26, 0.01), ['#2c7f9e', '#a9e6f5'], [x + q * 1.3, DECK + 1.3, 0.81], [HP, 0, 0], 1, 'window');
    b.add(cyl(0.3, 0.27, 1.0, 26, 0.05), '#ffc21f', [x + 1.0, DECK + 2.9, 2.0])
      .add(cyl(0.31, 0.3, 0.22, 26, 0.02), '#2a5b93', [x + 1.0, DECK + 3.3, 2.0])
      .add(cyl(0.035, 0.03, 1.7, 10), '#ffffff', [x - 0.5, DECK + 4.5, 1.9])
      .add(ball(0.1, 2), '#e5342b', [x - 0.5, DECK + 5.4, 1.9]);
    b.add(torus(0.36, 0.1, 6.2832, 28, 12), '#ff5b4d', [BL / 2 - 0.9, DECK + 0.56, 2.5]);
    barge.add(b.mesh());
  }
  return T;
}

// ---- a tower of hay: many bales lie about, the hook takes any free one, carries it and lets go wherever the child likes
export function makeHay(c, crane, badge) {
  const X = -25.6,
    Z = 36.4,
    BW = 1.42,
    BH = 0.92,
    BD = 1.06,
    LX = 4.5,
    { sound } = c;
  const bales = () =>
    crowd(
      [0, 1, 2].map((k) => {
        const b = new Build(),
          C = [
            ['#d9a63c', '#f3cf6a'],
            ['#d2a03a', '#efc960'],
            ['#dfae47', '#f8d877'],
          ][k];
        b.add(box(BW, BH, BD, 0.13, 5), C, [0, 0, 0], 0, 1, 'matte');
        for (const x of [-0.36, 0.36])
          b.add(box(0.055, BH + 0.022, BD + 0.022, 0.02, 2), k === 1 ? '#3f8fd0' : '#e5533a', [x, 0, 0], 0, 1, 'matte');
        const F = ['#f7d97c', '#e6b94c', '#cf9a34', '#ffe79a'];
        for (let i = 0; i < 260; i++) {
          const q = i % 6,
            u = R(-0.62, 0.62),
            v = R(-0.38, 0.38),
            w = R(-0.44, 0.44),
            L = R(0.1, 0.2);
          const [p, d] =
            q < 2
              ? [
                  [u, v, (q ? 1 : -1) * (BD / 2 - 0.02)],
                  [R(-1, 1), R(-0.7, 0.7), (q ? 1 : -1) * 0.55],
                ]
              : q < 4
                ? [
                    [(q - 2.5) * 2 * (BW / 2 - 0.02), v, w],
                    [(q - 2.5) * 1.1, R(-0.8, 0.8), R(-1, 1)],
                  ]
                : [
                    [u, (q - 4.5) * 2 * (BH / 2 - 0.02), w],
                    [R(-1, 1), (q - 4.5) * 0.9, R(-1, 1)],
                  ];
          b.blade(p, d, L, 0.02, F[i % 4]);
        }
        return b.mesh().children.map((q) => [q.geometry, q.material]);
      }),
      110,
    );
  const T = base(c, {
    X,
    Z,
    z: 33.4,
    w: BW,
    h: BH,
    key: 'hay',
    place: ['farm'],
    name: 'Hay Tower',
    tip: 'Grab the bales and build a tower!',
    mu: 0.78,
    sl: [0.6, 0.42],
    amp: [0, 0],
    far: [12.6, 22],
    pack: bales,
    sun: 0.5,
    icon: badge((x) => {
      x.fillStyle = '#e6b94c';
      x.strokeStyle = '#a97a1c';
      x.lineWidth = 7;
      [
        [70, 128],
        [132, 128],
        [101, 84],
      ].forEach(([a, b]) => {
        x.beginPath();
        x.roundRect(a, b, 58, 40, 8);
        x.fill();
        x.stroke();
        x.beginPath();
        x.moveTo(a + 29, b);
        x.lineTo(a + 29, b + 40);
        x.stroke();
      });
    }),
    pick: () => 1,
    sound: (s) => sound.thud(s),
    hud: (T, r) => `<span>Height ${T.max}</span><span style="opacity:.55;font-size:.72em">best ${r}</span>`,
    start() {},
    stop() {},
    before() {},
    after() {},
    bend: () => [0, 0],
    land() {},
    score() {},
  });
  const g = T.g,
    cr = crane(7.6, 8.6);
  cr.position.set(6.6, 0, 1.6);
  g.add(cr);
  cr.userData.at(-5.2, 4.4);
  {
    const b = new Build();
    for (let i = 0; i < 9; i++)
      b.add(
        box(0.7, 0.12, 2.1, 0.035, 3),
        ['#c98f52', '#d9a566', '#bf8447'][i % 3],
        [-1.6 + (i - 4) * 0.72, 0.12, 0],
        [0, ((i % 3) - 1) * 0.008, 0],
        1,
        'matte',
      );
    for (const z of [-0.75, 0.75]) b.add(box(6.5, 0.1, 0.16, 0.03), '#8a5a34', [-1.6, 0.03, z], 0, 1, 'matte');
    g.add(b.mesh());
  }
  // a lift on two posts carries fresh bales up to the top of the tower
  const lift = new THREE.Group();
  {
    const b = new Build();
    for (let i = 0; i < 6; i++)
      b.add(box(0.6, 0.13, 1.7, 0.035, 3), ['#d9a566', '#c98f52'][i % 2], [(i - 2.5) * 0.62, -0.065, 0], 0, 1, 'matte');
    for (const z of [-0.86, 0.86]) b.add(box(3.86, 0.2, 0.12, 0.05, 3), '#3f7fc4', [0, -0.08, z]);
    for (const s of [1, -1]) b.add(box(0.14, 0.62, 1.72, 0.05, 3), '#3f7fc4', [s * 1.93, 0.12, 0]);
    lift.add(b.mesh());
  }
  g.add(lift);
  const post = new THREE.Group();
  {
    const b = new Build();
    for (const x of [-0.9, 0.9]) b.add(cyl(0.1, 0.1, 1, 28).translate(0, 0.5, 0), '#ffc21f', [x, 0, 0.74], 0, 1, 'metal');
    post.add(b.mesh());
  }
  g.add(post);
  const demo = new THREE.Group();
  g.add(demo);
  {
    const p = bales();
    p.begin();
    [
      [-2.6, 0, 0.02],
      [-1.05, 0, 0],
      [0.5, 0, -0.02],
      [-1.8, 1, 0],
      [-0.25, 1, 0.03],
      [-1.0, 2, -0.02],
      [3.7, 0, 0],
      [5.2, 0, 0.02],
      [4.4, 1, 0],
    ].forEach(([x, y, a], i) => p.put(i % 3, x, (x > 3 ? 0.3 : 0.18) + BH / 2 + y * BH, 0, a));
    p.end();
    demo.add(p.g);
  }
  const setLift = (y) => {
    lift.position.set(LX, y, 0);
    post.position.set(LX, 0, 0);
    post.scale.y = Math.max(0.05, y - 0.1);
  };
  setLift(0.3);
  const free = (q) => {
    for (const e of T.w.A.values()) {
      if (e.a !== q && e.b !== q) continue;
      const o = e.a === q ? e.b : e.a;
      if (o.k != null && o.y > q.y + BH * 0.55 && Math.abs(o.x - q.x) < BW * 0.9) return false;
    }
    return true;
  };
  const onLift = (q) => q.x > LX - 1.95 && q.x < LX + 1.95 && q.y > T.L.y - 0.2,
    plane = (x, y) => {
      const v = V((x / vp.w) * 2 - 1, 1 - (y / vp.h) * 2, 0.5)
          .unproject(c.cam)
          .sub(c.cam.position),
        k = (Z - c.cam.position.z) / v.z;
      return [c.cam.position.x + v.x * k - X, c.cam.position.y + v.y * k];
    };
  const fresh = (x, y) => {
    const q = T.w.add(x, y, BW, BH, { k: T.n++ % 3, m: BW * BH * 0.5, a: R(-0.05, 0.05) });
    T.B.push(q);
    return q;
  };
  const start = T.start,
    stop = T.stop;
  T.y0 = 0.18;
  Object.assign(T, {
    start() {
      start();
      T.b = null;
      T.n = 0;
      T.held = null;
      demo.visible = cr.visible = false;
      const w = T.w;
      w.mu = 0.78;
      w.add(0, -2, 40, 4, { m: 0 });
      w.add(-1.6, 0.08, 6.4, 0.2, { m: 0 });
      for (const s of [1, -1]) w.add(s * 7.6, 3, 0.4, 30, { m: 0, mu: 0.2 });
      T.L = {
        y: 0.3,
        b: w.add(LX, 0.3 - 0.1, 3.9, 0.2, { m: 0 }),
        e: [-1, 1].map((s) => w.add(LX + s * 1.93, 0.46, 0.14, 0.5, { m: 0 })),
      };
      for (const [x, y] of [
        [-1.15, 0],
        [0.35, 0],
        [-0.4, 1],
      ])
        fresh(LX + x + 0.4, 0.3 + BH / 2 + y * (BH + 0.01));
      fresh(0.6, 0.18 + BH / 2);
      fresh(-4.0, 0.18 + BH / 2);
      T.s = T.sA = 0;
      T.w.force = (b, h) => {
        if (b !== T.held) {
          if (b.sw > 0.5) {
            const k = clamp((b.y - T.y0) / T.sH, 0, 1.1);
            b.vx -= (T.sAcc || 0) * Math.pow(k, 1.5) * 0.22 * h;
          }
          return;
        }
        b.vy += w.g * h;
        const k = Math.min(1, h * 22),
          S = 8.5,
          l = (v, m) => clamp(v, -m, m);
        b.vx += (l((T.tx - b.x) * 9, S) - b.vx) * k;
        b.vy += (l((T.ty - b.y) * 9, S) - b.vy) * k;
        b.w += (clamp(-b.a * 9, -5, 5) - b.w) * k;
      };
      T.tx = 0;
      T.ty = 4;
      T.hx1 = 1;
      T.hy1 = 4.2;
      T.max = 0;
      T.calm = 0;
      T.rst = 1;
      T.show();
    },
    stop() {
      stop();
      T.held = null;
      demo.visible = cr.visible = true;
      setLift(0.3);
    },
    knock(a, b, v, p) {
      if (v > 1.4 && T.t - (T.kt || 0) > 0.06) {
        T.kt = T.t;
        const s = clamp(v / 9, 0.2, 0.9);
        sound.thud(s);
        sound.rustle?.();
        if (v > 7) c.shake(0.1);
        for (let i = 0; i < 6; i++)
          c.flake(V(X + p.x + R(-0.6, 0.6), p.y + 0.05, Z - 0.6), ['#f0c862', '#ffe79a', '#cf9a34'][i % 3], {
            up: 2.2,
            sp: 3,
            w: 0.035,
            h: 0.24,
            life: 1.1,
          });
      }
    },
    down(x, y) {
      if (!T.w || T.held) return;
      const [px, py] = plane(x, y);
      let b = null,
        d = 1.25;
      for (const q of T.B) {
        const r = Math.max(Math.abs(q.x - px) - BW / 2, Math.abs(q.y - py) - BH / 2, 0);
        if (r < d || (r === d && b && Math.hypot(q.x - px, q.y - py) < Math.hypot(b.x - px, b.y - py))) {
          d = r;
          b = q;
        }
      }
      if (!b) return;
      if (!free(b)) {
        const up = T.B.filter((q) => q.y > b.y + BH * 0.5 && Math.abs(q.x - b.x) < BW * 0.9 && free(q)).sort(
          (p, q) => p.y - q.y,
        )[0];
        if (up && Math.hypot(up.x - px, up.y - py) < 1.5) b = up;
        else {
          sound.no();
          c.say('Take the top one first!', 1.4);
          return;
        }
      }
      T.held = b;
      if (!b.im) {
        b.m = b.m0;
        b.im = 1 / b.m;
        b.ii = 1 / b.I0;
      }
      T.gx = b.x - px;
      T.gy = b.y - py;
      T.tx = b.x;
      T.ty = b.y;
      sound.clack();
    },
    up() {
      const q = T.held;
      if (!q) return;
      T.held = null;
      q.vx = clamp(q.vx, -4, 4) * 0.5;
      q.vy = Math.min(0, q.vy);
      q.w *= 0.4;
      sound.hydra(0.2);
    },
    own(dt, t) {
      const w = T.w;
      // an even pile stands still; the more crooked and the taller it is, the more it sways
      {
        const L = T.B.filter((q) => q !== T.held && q.x < LX - 1.95 && q.y > T.y0).sort((p, q) => p.y - q.y),
          H = Math.max(4, T.h - T.y0);
        let cr = 0,
          n = 0,
          mx = 0,
          tl = 0;
        for (const q of L) {
          let u = null;
          for (const p of L)
            if (p.y < q.y - BH * 0.6 && p.y > q.y - BH * 1.4 && (!u || Math.abs(p.x - q.x) < Math.abs(u.x - q.x))) u = p;
          if (u) {
            const d = Math.abs(u.x - q.x) > BW * 0.45 ? BW - Math.min(BW, Math.abs(u.x - q.x)) : Math.abs(u.x - q.x);
            cr += d;
            tl += Math.abs(q.a);
            n++;
          }
        }
        cr = n ? cr / n + (tl / n) * 1.5 : 0;
        const N2 = H / BH,
          k = clamp((N2 - 4) / 9, 0, 1),
          A = k * clamp(0.02 + cr * 0.95 + (N2 - 6) * 0.004, 0, 0.5);
        T.sA = lerp(T.sA || 0, A, Math.min(1, dt * 1.2));
        T.sH = lerp(T.sH || 4, H, Math.min(1, dt * 1.5));
        const w0 = 4.6 / (1 + 0.05 * N2);
        T.sP = (T.sP || 0) + dt * w0;
        T.s = Math.sin(T.sP) * T.sA * (0.8 + 0.2 * Math.sin(T.sP * 0.37));
        T.sAcc = -w0 * w0 * T.s;
        if (T.sA > 0.22 && t - (T.cw || 0) > 5 && Math.cos(T.sP) > 0.95) {
          T.cw = t;
          sound.creak();
        }
        for (const q of T.B)
          q.sw = lerp(q.sw || 0, q !== T.held && q.x < LX - 1.95 && Math.hypot(q.vx, q.vy) < 1.5 ? 1 : 0, Math.min(1, dt * 5));
      }
      if (T.held) {
        if (!c.ptr.on) T.up();
        else {
          const [px, py] = plane(c.ptr.x, c.ptr.y),
            k = Math.min(1, dt * 9);
          T.gx = lerp(T.gx, 0, k * 0.4);
          T.gy = lerp(T.gy, 0, k * 0.4);
          T.tx = clamp(px + T.gx, -6.6, 6.6);
          T.ty = clamp(py + T.gy, 0.5, 400);
        }
      }
      // the lift follows the height of the tower, slowly, and never moves while somebody lifts a bale off it
      {
        const L = T.L,
          y = Math.max(0.3, T.hc - 2.6),
          v = Math.abs(y - L.y) < 0.15 ? 0 : clamp((y - L.y) * 1.2, -2.2, 1.6),
          k = Math.min(1, dt * 3);
        L.v = lerp(L.v || 0, v, k);
        if (Math.abs(L.v) < 0.01) L.v = 0;
        L.b.vy = L.v;
        L.e.forEach((q) => (q.vy = L.v));
      }
      w.tick(dt);
      T.L.y = T.L.b.y + 0.1;
      setLift(T.L.y);
      const own = T.B.filter(onLift).filter((q) => q !== T.held).length;
      T.rst += dt;
      if (own < 3 && T.rst > 0.9 && Math.abs(T.L.v) < 1.7 && T.B.length < 108) {
        T.rst = 0;
        const X1 = LX + [-0.9, 0.9, 0][T.n % 3];
        let y = T.L.y + 5.2;
        fresh(X1, y).vy = -2;
      }
      // the tower is whatever stands to the left of the lift and has come to rest
      let h = T.y0;
      for (const q of T.B)
        if (q !== T.held && !onLift(q) && q.x < LX - 1.9 && Math.hypot(q.vx, q.vy) < 0.8) h = Math.max(h, q.y + BH / 2);
      const n = Math.max(0, Math.round((h - T.y0) / BH));
      T.h = h;
      T.hc = lerp(T.hc, h, Math.min(1, dt * (h > T.hc ? 2 : 1.4)));
      if (n > T.max) {
        if ((T.calm += dt) > 0.5 && !T.held) {
          T.calm = 0;
          T.max = n;
          if (n > 1) {
            sound.pop(Math.min(12, n));
            c.earn(1);
          }
          if (n > 4 && n % 5 === 0) {
            c.earn(10);
            c.pop('Height ' + n + '! +10');
            sound.yay();
            c.confetti(V(X + (T.held?.x || -1.6), h + 1, Z - 1), 40);
          }
          if (n > T.rec()) {
            c.save.hay = n;
            c.keep();
          }
          T.show();
        }
      } else T.calm = 0;
      if (T.max >= 4 && n <= Math.min(T.max - 2, T.max * 0.65)) {
        if ((T.ct += dt) > 1.2) {
          T.ct = 0;
          const m = T.max;
          T.max = n;
          T.show();
          sound.crash();
          c.say('The tower fell! It was ' + m, 2.4);
        }
      } else T.ct = 0;
      // very tall: what lies deep below becomes solid, the deepest is out of sight and goes
      for (const q of T.B)
        if (q.im && q !== T.held && q.y < T.hc - 11 && Math.hypot(q.vx, q.vy) < 0.05) {
          q.im = q.ii = q.m = 0;
          q.m0 = q.m0;
          q.vx = q.vy = q.w = 0;
        }
      if (T.B.length > 96) {
        let i = -1,
          y = T.hc - 15;
        T.B.forEach((q, j) => {
          if (q.y < y) {
            y = q.y;
            i = j;
          }
        });
        if (i >= 0) {
          w.remove(T.B[i]);
          T.B.splice(i, 1);
        }
      }
      const q = T.held,
        k = Math.min(1, dt * 14);
      if (q) {
        T.hx1 = lerp(T.hx1, q.x, k);
        T.hy1 = lerp(T.hy1, q.y + BH / 2, k);
      } else {
        T.hx1 = lerp(T.hx1, 1.2, k * 0.1);
        T.hy1 = lerp(T.hy1, T.hc + 3.2, k * 0.1);
      }
      T.hk.position.set(T.hx1, T.hy1, 0);
      T.hk.rotation.z = q ? q.a * 0.5 : Math.sin(t * 1.6) * 0.03;
      T.rope.position.copy(T.hk.position).add(V(0, 0.75, 0));
      T.rope.scale.y = 26;
      T.rope.rotation.z = 0;
      const P = T.pack;
      P.begin();
      for (const b of T.B) {
        const k = clamp((b.y - T.y0) / (T.sH || 4), 0, 1.1),
          e = b.sw || 0;
        P.put(b.k, b.x + e * (T.s || 0) * Math.pow(k, 1.5), b.y, 0, b.a - (e * (T.s || 0) * 1.5 * Math.sqrt(k)) / (T.sH || 4));
      }
      P.end();
    },
  });
  return T;
}
