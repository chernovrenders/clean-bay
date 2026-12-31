// Light and fun: soft halos round lamps, glowing wheel discs, and what flies out from under each machine when its turbo is on.
import { inject } from './relief.js';
import { THREE, MAT, Build, box, cyl, lathe, ball, cap, tube, torus, loft, ext, poly, lerp, clamp } from './kit.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  R = (a, b) => a + Math.random() * (b - a),
  HP = Math.PI / 2;
const radial = (stops, S = 128) => {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  for (const [k, a] of stops) g.addColorStop(k, `rgba(255,255,255,${a})`);
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
let TX = null,
  RT = null;
const spot = () =>
    (TX ||= radial([
      [0, 1],
      [0.1, 0.8],
      [0.24, 0.34],
      [0.48, 0.11],
      [0.75, 0.025],
      [1, 0],
    ])),
  ringT = () =>
    (RT ||= radial([
      [0, 0.1],
      [0.4, 0.16],
      [0.6, 0.55],
      [0.66, 0.95],
      [0.72, 0.55],
      [0.86, 0.12],
      [1, 0],
    ]));
// a halo is drawn a little nearer to the eye than its lamp, so that the lamp's own body never cuts it
const near = (m) => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      'gl_Position = projectionMatrix * mvPosition;',
      'mvPosition.xyz *= 1. - .20 / max(length(mvPosition.xyz), .5);\ngl_Position = projectionMatrix * mvPosition;',
    );
    inject(s);
  };
  m.customProgramCacheKey = () => 'halo';
  return m;
};
export function halo(par, x, y, z, c, size) {
  const m = near(
      new THREE.SpriteMaterial({
        map: spot(),
        color: new THREE.Color(c),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false,
      }),
    ),
    s = new THREE.Sprite(m);
  s.position.set(x, y, z);
  s.scale.setScalar(size);
  s.renderOrder = 6;
  s.userData.noAO = true;
  s.userData.skip = 1;
  s.visible = false;
  par.add(s);
  return {
    s,
    set(k, col) {
      s.visible = k > 0.02;
      m.opacity = Math.min(1, k);
      if (col) m.color.copy(col);
      s.scale.setScalar(size * (0.75 + 0.25 * k));
    },
  };
}
export function pool(par, w, l, y = 0.07) {
  const m = new THREE.MeshBasicMaterial({
      map: spot(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false,
      opacity: 0,
    }),
    q = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-HP), m);
  q.position.y = y;
  q.renderOrder = 3;
  q.userData.noAO = true;
  q.userData.skip = 1;
  q.visible = false;
  par.add(q);
  return q;
}
// ---- glowing discs: a bright ring in the rim, its light on the tyre and a pool of light on the road
const NC = {
  0: ['#38e8ff'],
  1: ['#ffffff', '#58c8ff'],
  2: ['#ffc53a'],
  3: null,
  5: ['#ff7ad0'],
  6: ['#49b8ff'],
  7: ['#5dff6a'],
  8: ['#ff6fc4', '#ffd23d'],
  9: ['#ff4d6a', '#6dff7a'],
  10: ['#ffe14a', '#58c8ff'],
};
export function neon(T, l) {
  const on = l >= 20,
    k = l % 20;
  if (T.neon && (T.neon.k !== k || !on)) {
    T.neon.L.forEach((q) => q.removeFromParent());
    T.neon.m.forEach((q) => q.dispose());
    T.neon = null;
  }
  T.hubMats?.forEach((m, i) => {
    const g = on && k === i + 5;
    if (g) {
      m.emissiveMap = m.map;
      m.emissive.set('#ffffff');
      m.emissiveIntensity = 0.75;
    } else if (m.emissiveIntensity && m.emissiveMap) {
      m.emissiveMap = null;
      m.emissive.set('#000000');
    }
    m.needsUpdate = true;
  });
  if (!on || T.neon) return;
  const N = (T.neon = { k, L: [], m: [] }),
    a = new THREE.MeshBasicMaterial({ toneMapped: false }),
    h = new THREE.MeshBasicMaterial({
      map: ringT(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      side: THREE.DoubleSide,
      fog: false,
    });
  N.m.push(a, h);
  T.root.updateWorldMatrix(true, true);
  for (const w of T.wheels) {
    const s = Math.sign(w.st.position.x) || 1,
      B = new THREE.Box3(),
      inv = w.sp.matrixWorld.clone().invert(),
      v = V();
    let r = 0,
      x = 0;
    w.sp.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      let q = o;
      while (q && q !== w.sp) {
        if (!q.visible) return;
        q = q.parent;
      }
      const M = inv.clone().multiply(o.matrixWorld),
        P = o.geometry.attributes.position;
      for (let i = 0; i < P.count; i += 3) {
        v.fromBufferAttribute(P, i).applyMatrix4(M);
        r = Math.max(r, Math.hypot(v.y, v.z));
        x = Math.max(x, v.x * s);
      }
    });
    const rr = r * (w.nr || 0.66),
      g = new THREE.Group();
    g.userData.skip = 1;
    g.position.x = s * (x + 0.004);
    const t = new THREE.Mesh(new THREE.TorusGeometry(rr, r * 0.04, 12, 64).rotateY(HP), a),
      d = new THREE.Mesh(new THREE.PlaneGeometry(rr * 3.0, rr * 3.0).rotateY(HP), h);
    d.position.x = s * 0.02;
    d.renderOrder = 5;
    d.userData.noAO = true;
    t.userData.noAO = true;
    g.add(t, d);
    w.sp.add(g);
    N.L.push(g);
  }
  const p = pool(T.root, 5.2, 8.6, 0.09);
  N.L.push(p);
  N.p = p;
  N.m.push(p.material);
  N.a = a;
  N.h = h;
  N.c = NC[k]?.map((c) => new THREE.Color(c));
  N.q = new THREE.Color();
}
export function neonTick(T, t, night) {
  const N = T.neon;
  if (!N) return;
  const q = N.q;
  if (!N.c) q.setHSL((t * 0.22) % 1, 1, 0.58);
  else if (N.c.length > 1) q.copy(N.c[0]).lerp(N.c[1], 0.5 + 0.5 * Math.sin(t * 2.2));
  else q.copy(N.c[0]);
  const k = 0.9 + 0.1 * Math.sin(t * 5);
  N.a.color.copy(q).multiplyScalar(1.5 * k);
  N.h.color.copy(q);
  N.h.opacity = 0.8 * k;
  N.p.visible = !T.hover;
  N.p.material.color.copy(q);
  N.p.material.opacity = night ? 0.5 : 0.26;
}

// ---- turbo: every machine throws out its own things
const heart = () => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.2);
  s.bezierCurveTo(-0.3, 0.02, -0.2, 0.24, 0, 0.1);
  s.bezierCurveTo(0.2, 0.24, 0.3, 0.02, 0, -0.2);
  return ext(s, 0.07, 0.03, 4, 14);
};
const gear = (n, r, w, c, b, y = 0) => {
  const p = [];
  for (let i = 0; i < n * 4; i++) {
    const a = (i / (n * 4)) * 6.2832,
      q = i % 4 < 2 ? r : r * 0.78;
    p.push([Math.cos(a) * q, Math.sin(a) * q]);
  }
  b.add(ext(poly(p, 0.01), w, 0.012, 2), c, [0, y, 0]).add(
    cyl(r * 0.3, r * 0.3, w + 0.05, 20, 0.01),
    '#ffffff',
    [0, y, 0],
    [HP, 0, 0],
  );
};
