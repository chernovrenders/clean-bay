// Loose objects run on cannon-es; the truck is a kinematic pusher.
import * as C from './cannon.min.js';
import { THREE } from './kit.js';
import { deckY, deckS, BR, S2 } from './world.js';
export class Phys {
  constructor(W, SEA) {
    const w = (this.w = new C.World({ gravity: new C.Vec3(0, -16, 0) }));
    w.allowSleep = true;
    w.broadphase = new C.SAPBroadphase(w);
    w.defaultContactMaterial.friction = 0.45;
    w.defaultContactMaterial.restitution = 0.28;
    w.solver.iterations = 7;
    const g = new C.Body({ mass: 0, shape: new C.Plane() });
    g.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    g.position.y = 0.05;
    w.addBody(g);
    this.S = [];
    this.o = [];
    this.offset = new THREE.Vector3();
    const t = (this.t = new C.Body({ type: C.Body.KINEMATIC, mass: 0 }));
    t.addShape(new C.Box(new C.Vec3(1.18, 1.1, 3.25)), new C.Vec3(0, 1.35, 0));
    w.addBody(t);
    this.C = C;
  }
  place(W, SEA) {
    this.S.forEach((b) => b.on && this.w.removeBody(b));
    this.S = [];
    const C2 = C;
    const st = (x, y, z, a, b, c, rx = 0, r = 0) => {
      const q = new C2.Body({ mass: 0, shape: new C2.Box(new C2.Vec3(a, b, c)) });
      q.position.set(x, y, z);
      q.quaternion.setFromEuler(rx, r, 0, 'YXZ');
      q.R = Math.hypot(a, c) + 1;
      this.S.push(q);
    };
    this.near = null;
    this.S.forEach((b) => (b.on = 0));
    W.boxes.forEach((b) => (b.rail ? 0 : b.low ? st(b.x, b.low, b.z, b.hx, b.low, b.hz) : st(b.x, 3, b.z, b.hx, 3, b.hz)));
    W.circles.forEach((c) => st(c.x, 1, c.z, c.r * 0.8, 1, c.r * 0.8));
    if (W.paths.bridge) {
      const n = 30,
        L = (BR.z1 - BR.z0) / n;
      st(104, 1, SEA + 0.5, 97, 1.4, 0.6);
      st(-104, 1, SEA + 0.5, 97, 1.4, 0.6);
      st(104, 1, S2 - 0.5, 97, 1.4, 0.6);
      st(-104, 1, S2 - 0.5, 97, 1.4, 0.6);
      for (let i = 0; i < n; i++) {
        const z = BR.z0 + (i + 0.5) * L,
          y = deckY(0, z),
          a = Math.atan(deckS(0, z));
        st(0, y - 0.45, z, 6.4, 0.5, L / 2 / Math.cos(a) + 0.1, -a);
        for (const s of [1, -1]) st(s * 6.1, y + 0.6, z, 0.15, 0.7, L / 2, -a);
      }
    } else st(30, 1, SEA + 0.5, 200, 1.4, 0.6);
    W.ramps.forEach((r) => {
      const a = Math.atan2(r.H, r.L),
        m = r.L / 2;
      st(r.x + Math.sin(r.h) * m, r.H / 2 - 0.18, r.z + Math.cos(r.h) * m, r.w / 2, 0.2, m, -a, r.h);
      if (r.D) {
        st(
          r.x + Math.sin(r.h) * (r.L + r.P / 2),
          r.H / 2,
          r.z + Math.cos(r.h) * (r.L + r.P / 2),
          r.w / 2,
          r.H / 2,
          r.P / 2,
          0,
          r.h,
        );
        const a2 = Math.atan2(r.H, r.D),
          m2 = r.L + r.P + r.D / 2;
        st(r.x + Math.sin(r.h) * m2, r.H / 2 - 0.18, r.z + Math.cos(r.h) * m2, r.w / 2, 0.2, r.D / 2, a2, r.h);
      }
    });
  }
  add(mesh, o = {}) {
    const h = o.half || [0.17, 0.17, 0.17],
      b = new C.Body({
        mass: o.mass ?? 0.4,
        linearDamping: o.damp ?? 0.12,
        angularDamping: 0.25,
        allowSleep: true,
        sleepSpeedLimit: 0.25,
        sleepTimeLimit: 0.6,
      });
    b.addShape(o.r ? new C.Sphere(o.r) : new C.Box(new C.Vec3(...h)), new C.Vec3(0, 0, 0));
    b.position.copy(mesh.position);
    b.quaternion.copy(mesh.quaternion);
    {
      const q = new THREE.Vector3(0, o.r || h[1], 0).applyQuaternion(mesh.quaternion);
      b.position.x += q.x;
      b.position.y += q.y;
      b.position.z += q.z;
    }
    if (o.v) b.velocity.set(...o.v);
    if (o.w) b.angularVelocity.set(...o.w);
    if (o.bounce) {
      b.material = new C.Material({ friction: 0.3, restitution: o.bounce });
    }
    const bit = !o.r ? h[0] * h[1] * h[2] < 0.02 : o.r < 0.3;
    if (bit && o.tag === 'part') {
      b.collisionFilterGroup = 2;
      b.collisionFilterMask = ~2;
    }
    this.w.addBody(b);
    const e = {
      calm: o.tag === 'part' ? (bit ? 2.6 : 5) : 0,
      m: mesh,
      b,
      oy: o.r || h[1],
      life: o.life ?? 1e9,
      t: 0,
      tag: o.tag,
    };
    this.o.push(e);
    if (o.sleep) b.sleep();
    return e;
  }
  // walls and trees that are far from the car take no part in the counting
  around(x, z) {
    const n = this.near;
    if (n && Math.hypot(n[0] - x, n[1] - z) < 8) return;
    this.near = [x, z];
    for (const b of this.S) {
      const on = Math.hypot(b.position.x - x, b.position.z - z) - b.R < 42;
      if (on && !b.on) {
        b.on = 1;
        this.w.addBody(b);
      } else if (!on && b.on) {
        b.on = 0;
        this.w.removeBody(b);
      }
    }
  }
  remove(e) {
    const i = this.o.indexOf(e);
    if (i >= 0) {
      this.o.splice(i, 1);
      this.w.removeBody(e.b);
    }
  }
  step(dt, S) {
    const t = this.t,
      s = Math.sin(S.h),
      c = Math.cos(S.h);
    t.velocity.set((S.x - t.position.x) / Math.max(dt, 0.004), 0, (S.z - t.position.z) / Math.max(dt, 0.004));
    if (t.velocity.length() > 40) t.velocity.setZero();
    const vx = t.velocity.x,
      vz = t.velocity.z;
    t.quaternion.setFromEuler(0, S.h, 0);
    if (Math.abs(vx) + Math.abs(vz) > 0.05)
      for (const e of this.o)
        if (
          e.b.sleepState === 2 &&
          Math.abs((e.b.position.x - S.x) * c - (e.b.position.z - S.z) * s) < 1.65 + e.b.boundingRadius &&
          Math.abs((e.b.position.x - S.x) * s + (e.b.position.z - S.z) * c) < 3.9 + e.b.boundingRadius
        )
          e.b.wakeUp();
    this.around(S.x, S.z);
    this.w.step(1 / 60, Math.min(dt, 1 / 30), 2);
    t.position.set(S.x, (S.y || 0) + (S.hl || 0), S.z);
    const off = this.offset;
    for (let i = this.o.length - 1; i >= 0; i--) {
      const e = this.o[i];
      e.t += dt;
      if (e.b.sleepState === 2) {
        if (e.st && e.t <= e.life) continue;
        e.st = 1;
      } else {
        e.st = 0;
        e.aw = (e.aw || 0) + dt;
        if (e.calm && e.aw > e.calm && e.b.position.y < 1.6 && e.b.velocity.lengthSquared() < 1.2) {
          e.aw = 0;
          e.b.sleep();
        }
      }
      off.set(0, -e.oy, 0).applyQuaternion(e.b.quaternion);
      e.m.position.copy(e.b.position).add(off);
      e.m.quaternion.copy(e.b.quaternion);
      if (e.t > e.life || e.b.position.y < -4) {
        e.end?.();
        this.remove(e);
      }
    }
  }
}
