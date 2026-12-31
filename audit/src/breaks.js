// Lamps, flags and benches that fly off when hit, fences that burst into splinters, crystals that shatter.
// The debris can be collected; what was collected grows back clean, what was not lies there much longer.
import { THREE, Build, box, MAT, rr } from './kit.js';
const Z0 = new THREE.Matrix4().makeScale(0, 0, 0),
  M = new THREE.Matrix4(),
  V = new THREE.Vector3();
// hl: half length across, top: height that matters when the truck flies over, w: how much rubbish it makes
export const BR_KIND = {
  lamp: { hl: 0, half: [0.2, 2.0, 0.2], mass: 1.4, top: 4.4, w: 1 },
  flag: { hl: 0, half: [0.12, 2.5, 0.12], mass: 1, top: 4.8, w: 0.6 },
  post: { hl: 0, half: [0.15, 0.9, 0.15], mass: 0.8, top: 1.8, w: 0.5 },
  bench: { hl: 0.8, half: [0.85, 0.42, 0.3], mass: 1, top: 1.1, w: 1 },
  fence: { hl: 1.45, top: 1.1, w: 0.6 },
  tree: { hl: 0, half: [0.38, 2.1, 0.38], mass: 2.4, top: 99, w: 1, hard: 1 },
  sun: { hl: 0, half: [0.1, 0.8, 0.1], mass: 0.3, top: 1.8, w: 0, auto: 7 },
  cab: { hl: 0, r: 0.2, mass: 0.3, top: 0.5, w: 0, auto: 7 },
  crystal: { hl: 0, top: 2.6, w: 1, shards: 7, size: 1 },
  gate: { hl: 0, top: 8, w: 2, shards: 16, size: 2.1 },
  shroom: { hl: 0, half: [0.5, 1.3, 0.5], mass: 1, top: 3, w: 1, soft: 1 },
  plant: { hl: 0, half: [0.4, 1.9, 0.4], mass: 1.1, top: 3.6, w: 1, soft: 1 },
  nest: { hl: 0, top: 1, w: 1, eggs: 1 },
  umb: { hl: 0, half: [0.12, 1.3, 0.12], mass: 0.7, top: 2.4, w: 0.6 },
  thing: { hl: 0, half: [1.2, 1.3, 1.2], mass: 4, top: 99, w: 0, big: 1 },
};
// l is an entry of a list given to Build.inst: it remembers its own copies
export const breakable = (B, k, l, col, o) => {
  const b = { k, l, x: l[0], z: l[1], h: l[2] || 0, s: l[3] || 1, col, st: 0, t: 0, ...o };
  if (col) col.brk = b;
  B.push(b);
  return b;
};
const chips = {};
const chip = (c, w, h, d) =>
  (chips[c + w] ||= (() => {
    const b = new Build();
    b.add(box(w, h, d, 0.012, 1), c, 0, 0, 1, 'matte');
    return b.mesh();
  })());
const gems = {};
const shard = (c, i) =>
  (gems[c + i] ||= (() => {
    const g = new THREE.LatheGeometry(
      [
        [0, -0.5],
        [0.17 + i * 0.02, -0.22],
        [0.2, 0.1],
        [0, 0.5],
      ].map((q) => new THREE.Vector2(...q)),
      5 + i,
    );
    return new Build().add(g, c, 0, 0, 1, 'cry').mesh();
  })());
const shells = {};
const shell = (c) =>
  (shells[c] ||= (() => {
    const p = [],
      n = 18,
      m = 6,
      P = (i, j, r) => {
        const a = (i / n) * 6.2832,
          t = j / m,
          w = Math.sin(t * 1.5) * r;
        return [
          Math.cos(a) * w,
          (-0.3 * Math.cos(t * 1.5) * r) / 0.3 + (j === m ? (i % 2 ? 0.05 : -0.03) : 0) + 0.3,
          Math.sin(a) * w,
        ];
      };
    const q = (a, b, c2, d) => p.push(...a, ...b, ...c2, ...a, ...c2, ...d);
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        q(P(i, j, 0.3), P(i, j + 1, 0.3), P(i + 1, j + 1, 0.3), P(i + 1, j, 0.3));
        q(P(i, j, 0.27), P(i + 1, j, 0.27), P(i + 1, j + 1, 0.27), P(i, j + 1, 0.27));
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    const b = new Build();
    b.add(g, c, 0, 0, 1, 'paint');
    return b.mesh();
  })());
const yolk = () =>
  (shells.y ||= new Build()
    .add(new THREE.SphereGeometry(0.15, 18, 12), '#ffb52e', [0, 0.1, 0], 0, [1.15, 0.7, 1.15], 'gloss')
    .mesh());
export class Breaks {
  constructor(o) {
    Object.assign(this, o);
  } // scene, phys, sound, W, flake, onHit
  show(b, k) {
    for (const [m, i, s] of b.l.refs || []) {
      m.setMatrixAt(i, k ? M.copy(s).scale(V.setScalar(k)) : Z0);
      m.instanceMatrix.needsUpdate = true;
    }
    b.also?.(k);
  }
  solid(b, on) {
    const W = this.W,
      c = b.col;
    if (!c) return;
    const L = c.hx ? W.boxes : W.circles,
      i = L.indexOf(c);
    if (on && i < 0) L.push(c);
    if (!on && i >= 0) L.splice(i, 1);
    if (c.rail) return;
    const P = this.phys;
    if (!on) {
      const q = P.S.findIndex((s) => Math.hypot(s.position.x - c.x, s.position.z - c.z) < 0.05);
      if (q >= 0) {
        P.w.removeBody(P.S[q]);
        P.S.splice(q, 1);
      }
    } else {
      const C = P.C,
        q = new C.Body({ mass: 0, shape: new C.Box(c.hx ? new C.Vec3(c.hx, 1.5, c.hz) : new C.Vec3(c.r * 0.8, 1, c.r * 0.8)) });
      q.position.set(c.x, c.hx ? 1.5 : 1, c.z);
      P.w.addBody(q);
      P.S.push(q);
    }
  }
  hit(b, S) {
    if (b.st) return;
    b.st = 1;
    b.t = 0;
    b.g = 0;
    this.show(b, 0);
    this.solid(b, 0);
    b.parts = [];
    const sg = Math.sign(S.v) || 1,
      s = Math.sin(S.h) * sg,
      c = Math.cos(S.h) * sg,
      v = Math.max(4, Math.min(17, Math.abs(S.v))),
      K = BR_KIND[b.k],
      y0 = b.l[4] || 0,
      gr = this.W.grav < 1 ? 0.8 : 1,
      put = (m, o) => {
        m.castShadow = true;
        this.scene.add(m);
        const e = this.phys.add(m, { damp: 0.22, tag: 'junk', ...o });
        b.parts.push([m, e]);
        return e;
      };
    if (b.k === 'fence') {
      this.sound.crack?.();
      const col = b.l.wood || ['#fffaf0', '#f3e6cf'],
        ch = Math.cos(b.h),
        sh = Math.sin(b.h);
      for (let i = 0; i < 13; i++) {
        const big = i < 5,
          u = rr(-1.3, 1.3),
          w = big ? 0.62 + (i % 3) * 0.22 : 0.26,
          m = chip(col[i % col.length], w, big ? 0.12 : 0.035, big ? 0.05 : 0.03).clone();
        m.position.set(b.x + ch * u, y0 + rr(0.25, 1.0), b.z - sh * u);
        m.rotation.set(rr(-0.6, 0.6), b.h + rr(-0.5, 0.5), rr(-0.7, 0.7));
        put(m, {
          half: [w / 2, big ? 0.06 : 0.03, big ? 0.04 : 0.03],
          mass: 0.3,
          v: [s * v * rr(0.3, 0.95) + rr(-2, 2), rr(2.5, 6.5), c * v * rr(0.3, 0.95) + rr(-2, 2)],
          w: [rr(-9, 9), rr(-7, 7), rr(-9, 9)],
          damp: 0.25,
        });
      }
      for (let i = 0; i < 16; i++)
        this.flake(V.set(b.x + ch * rr(-1.3, 1.3), y0 + rr(0.3, 0.9), b.z - sh * rr(-1.3, 1.3)), col[i % col.length], {
          up: 6,
          sp: 6,
          w: 0.05,
          h: 0.24,
          life: 1.4,
          v: new THREE.Vector3(s * v * 0.5, 0, c * v * 0.5),
        });
    } else if (K.shards) {
      this.sound.glass?.(K.size > 1 ? 1 : 0.7);
      const C = b.cols || ['#2fd3e8', '#b8fbff'];
      for (let i = 0; i < K.shards; i++) {
        const m = shard(C[i % C.length], i % 3).clone(),
          k = K.size * b.s * rr(0.65, 1.35),
          a = i * 2.4,
          r = K.size * b.s * rr(0.1, 0.8);
        m.scale.set(k * 0.9, k * 1.35, k * 0.9);
        m.position.set(b.x + Math.cos(a) * r, rr(0.2, K.top * 0.55 * b.s), b.z + Math.sin(a) * r);
        m.rotation.set(rr(-1, 1), a, rr(-1, 1));
        put(m, {
          half: [0.15 * k, 0.5 * k, 0.15 * k],
          mass: 0.35,
          bounce: 0.35,
          v: [s * v * rr(0.25, 0.9) + Math.cos(a) * 3, rr(2.5, 7) * gr, c * v * rr(0.25, 0.9) + Math.sin(a) * 3],
          w: [rr(-8, 8), rr(-8, 8), rr(-8, 8)],
        });
      }
      for (let i = 0; i < 26 * K.size; i++)
        this.flake(V.set(b.x + rr(-0.8, 0.8), rr(0.3, 2.2), b.z + rr(-0.8, 0.8)), C[i % C.length], {
          up: 7,
          sp: 7,
          w: 0.1,
          h: 0.1,
          life: 1.5,
          v: new THREE.Vector3(s * v * 0.4, 0, c * v * 0.4),
        });
    } else if (K.eggs) {
      this.sound.crack?.();
      this.sound.splat?.();
      [
        ['#ffe08a', '#ff8a4a'],
        ['#b8f5ff', '#5bbdf0'],
        ['#ffc4e0', '#ff6fae'],
      ].forEach((C, i) => {
        const a = i * 2.1,
          X = b.x + Math.cos(a) * 0.48,
          Z = b.z + Math.sin(a) * 0.48;
        for (const u of [0, 1]) {
          const m = shell(C[u]).clone();
          m.position.set(X + (u ? 0.2 : -0.2), 0.35 + u * 0.4, Z);
          m.rotation.set(u ? 3 : 0, a, 0.2);
          put(m, {
            r: 0.24,
            mass: 0.25,
            bounce: 0.3,
            damp: 0.35,
            v: [s * v * rr(0.3, 0.8) + rr(-2, 2), rr(3, 6) * gr, c * v * rr(0.3, 0.8) + rr(-2, 2)],
            w: [rr(-8, 8), rr(-6, 6), rr(-8, 8)],
          });
        }
        const y = yolk().clone();
        y.position.set(X, 0.4, Z);
        put(y, {
          half: [0.14, 0.09, 0.14],
          mass: 0.3,
          damp: 0.5,
          v: [s * v * 0.3 + rr(-1, 1), 2.5 * gr, c * v * 0.3 + rr(-1, 1)],
        });
      });
      for (let i = 0; i < 18; i++)
        this.flake(V.set(b.x, 0.6, b.z), ['#fff3dc', '#ffc4e0', '#b8f5ff'][i % 3], { up: 5, sp: 5, w: 0.1, h: 0.08, life: 1.4 });
    } else {
      const g = new THREE.Group(),
        q0 = b.s;
      for (const [m, , , no] of b.l.refs || []) {
        if (no) continue;
        const q = new THREE.Mesh(m.geometry, m.material);
        q.castShadow = true;
        g.add(q);
      }
      b.dress?.(g);
      g.position.set(b.x, y0 + 0.06, b.z);
      g.rotation.y = b.h;
      g.scale.setScalar(q0);
      const side = rr(-0.25, 0.25);
      put(g, {
        ...(K.r ? { r: K.r * q0 } : { half: K.half.map((q) => q * q0) }),
        mass: K.mass,
        bounce: K.soft ? 0.55 : 0.25,
        v: [(s + c * side) * v * 0.85, (2.6 + v * 0.2) * gr, (c - s * side) * v * 0.85],
        w: [c * v * 0.34, rr(-2, 2), -s * v * 0.34],
      });
      if (K.hard && !S.strong) {
        S.v *= 0.3;
        S.shake = 0.4;
      }
      if (K.auto) {
        if ((this.qt || 0) < performance.now()) {
          this.qt = performance.now() + 90;
          this.sound.pop((3 + Math.random() * 4) | 0);
        }
      } else
        K.hard
          ? (this.sound.crack?.(), this.sound.thud(1.2))
          : K.soft
            ? (this.sound.boing?.(), this.sound.thud(0.7))
            : (this.sound.clatter(), this.sound.thud(0.9));
    }
    this.onHit?.(b, K);
  }
  // what a broken thing weighs as rubbish while it lies about
  dirt() {
    let n = 0;
    for (const b of this.W.breaks || []) if (b.st === 1 || b.st === 2) n += BR_KIND[b.k].w;
    return n;
  }
  lying(b) {
    return (b.st === 1 || b.st === 2) && b.parts.length > 0 && BR_KIND[b.k].w > 0;
  }
  near(S, R) {
    let q = null,
      d = R;
    for (const b of this.W.breaks || [])
      if (this.lying(b) && b.t > 0.8 && Math.abs(b.x - S.x) + Math.abs(b.z - S.z) < 60)
        for (const [m] of b.parts) {
          const r = Math.hypot(m.position.x - S.x, m.position.z - S.z);
          if (r < d) {
            d = r;
            q = b;
          }
        }
    return q && { b: q, d };
  }
  can(b, S) {
    return BR_KIND[b.k].big ? !!S.strong : !BR_KIND[b.k].hard || S.strong || Math.abs(S.v) > 18.4;
  }
  // the pieces are handed over to whoever collects them
  take(b, now) {
    const L = b.parts.map(([m, e]) => {
      this.phys.remove(e);
      return m;
    });
    b.parts = [];
    b.st = 3;
    b.g = 0;
    b.now = now;
    return L;
  }
  tick(dt, S, k) {
    const L = this.W.breaks;
    if (!L) return;
    const s = Math.sin(S.h),
      c = Math.cos(S.h);
    for (const b of L) {
      const dx = b.x - S.x,
        dz = b.z - S.z,
        d = Math.abs(dx) + Math.abs(dz);
      if (!b.st) {
        const K = BR_KIND[b.k];
        if (d > 10 || Math.abs(S.v) < 0.8 || S.mode !== 'drive' || S.y > K.top * b.s || (S.hov && S.y > 1.9)) continue;
        const hl = K.hl,
          ax = Math.cos(b.h) * hl,
          az = -Math.sin(b.h) * hl,
          w = 1.62 * k + (b.col?.r > 0.4 ? b.col.r * 0.8 : 0);
        for (const u of [-1, -0.5, 0, 0.5, 1]) {
          const X = dx + ax * u,
            Z = dz + az * u,
            f = X * s + Z * c,
            r = X * c - Z * s,
            e = b.col?.r > 0.4 ? b.col.r * 0.8 : 0,
            a = (S.v > 0 ? 4.2 : 2.6) * k + e,
            q = (S.v > 0 ? -2.6 : -4.2) * k - e;
          if (f < a && f > q && Math.abs(r) < w) {
            if (this.can(b, S)) this.hit(b, S);
            break;
          }
          if (!hl) break;
        }
        continue;
      }
      b.t += dt;
      if (b.st === 1 && b.t > 20) {
        b.st = 2;
        for (const [, e] of b.parts) this.phys.remove(e);
      } // calm: lies still from now on
      {
        const A = BR_KIND[b.k].big ? (d > 7.5 ? 4 : 0) : BR_KIND[b.k].auto;
        if (A && b.st < 3 && b.t > A) {
          b.st = 3;
          b.g = 0;
          for (const [m, e] of b.parts) {
            this.phys.remove(e);
            m.removeFromParent();
          }
          b.parts = [];
        }
      }
      if (b.st === 2 && b.t > 200 && d > 40) {
        b.st = 3;
        b.g = 0;
        for (const [m] of b.parts) m.removeFromParent();
        b.parts = [];
      }
      if (b.st === 3) {
        if (d < 7 && b.g === 0) continue;
        b.g = Math.min(1, b.g + dt * (b.now ? 1.6 : 0.9));
        const u = b.g;
        this.show(b, Math.max(0.01, u < 1 ? 1 - Math.pow(1 - u, 3) * Math.cos(u * 7) : 1));
        if (u === 1) {
          b.st = 0;
          this.solid(b, 1);
        }
      }
    }
  }
  reset() {
    for (const b of this.W.breaks || [])
      if (b.st) {
        for (const [m, e] of b.parts || []) {
          this.phys.remove(e);
          m.removeFromParent();
        }
        b.parts = [];
        b.st = 0;
        this.show(b, 1);
        this.solid(b, 1);
      }
  }
}
