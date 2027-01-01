// Most of the place never moves. What stands still is not counted again every frame and is passed over at once when it is out of sight.
import * as THREE from 'three';
import { RL, alt } from './relief.js';
const c = new THREE.Vector3(),
  sp = new THREE.Sphere(),
  EV = 24;
export class Still {
  constructor(scene) {
    this.scene = scene;
    this.n = 0;
    this.U = new Map();
    this.hub = new Set();
    this.list = [];
    this.t = 0;
  }
  // the units are: everything lying in the scene, and for the big heaps (a whole town) everything lying in them
  gather() {
    this.list = [];
    this.hub.clear();
    const go = (o, d) => {
      for (const q of o.children) {
        if (
          d < 2 &&
          q.type === 'Group' &&
          q.children.length > 24 &&
          !Object.keys(q.userData).some((k) => !['packed', 'packInfo', 'piled', 'own', 'palm'].includes(k))
        ) {
          this.hub.add(q);
          go(q, d + 1);
        } else {
          this.list.push(q);
          if (!this.U.has(q)) this.U.set(q, { s: NaN, live: 50, k: 0 });
        }
      }
    };
    go(this.scene, 0);
    if (this.U.size > this.list.length * 1.5) {
      const S = new Set(this.list);
      for (const q of this.U.keys())
        if (!S.has(q)) {
          q.cullS = undefined;
          this.U.delete(q);
        }
    }
  }
  sign(o) {
    let s = 0,
      i = 1;
    const go = (q) => {
      const e = q.matrixWorld.elements;
      s +=
        (e[12] +
          e[13] * 1.7 +
          e[14] * 2.3 +
          e[0] * 3.1 +
          e[2] * 5.3 +
          e[5] * 7.7 +
          e[4] * 9.1 +
          e[6] * 4.7 +
          (q.visible ? 0.37 : 0)) *
        (1 + (i++ % 97) * 0.013);
      for (const k of q.children) go(k);
    };
    go(o);
    return s;
  }
  ball(o) {
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9,
      z0 = 1e9,
      z1 = -1e9,
      bad = false,
      any = 0;
    const go = (q) => {
      if (bad) return;
      if (q.isLight || q.isSprite || q.isSkinnedMesh || q.isPoints || q.isLine) {
        bad = true;
        return;
      }
      if (q.userData.store) return;
      if (q.isMesh) {
        if (!q.frustumCulled || q.userData.bump) {
          bad = true;
          return;
        }
        let s;
        if (q.isInstancedMesh) {
          if (!q.boundingSphere) q.computeBoundingSphere();
          s = q.boundingSphere;
        } else {
          q.geometry.boundingSphere || q.geometry.computeBoundingSphere();
          s = q.geometry.boundingSphere;
        }
        sp.copy(s).applyMatrix4(q.matrixWorld);
        let r = sp.radius;
        if (!(r < 45)) {
          bad = true;
          return;
        }
        const p = sp.center;
        if (RL.on && !q.userData.pack) {
          p.y += alt(p.x, p.z);
          r = r * 1.35 + 2.5;
        }
        any = 1;
        x0 = Math.min(x0, p.x - r);
        x1 = Math.max(x1, p.x + r);
        y0 = Math.min(y0, p.y - r);
        y1 = Math.max(y1, p.y + r);
        z0 = Math.min(z0, p.z - r);
        z1 = Math.max(z1, p.z + r);
      }
      q.children.forEach(go);
    };
    go(o);
    if (bad || !any) return undefined;
    const s = new THREE.Sphere();
    s.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    s.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 0.3;
    return s.radius < 70 ? s : undefined;
  }
  update(x, z) {
    const n = ++this.n;
    if (n % 30 === 1 || this.rl !== RL.on) this.gather();
    if (this.rl !== RL.on) {
      this.rl = RL.on;
      for (const [q, u] of this.U) {
        u.live = 40;
        q.cullS = undefined;
      }
    }
    if (this.scene.matrixAutoUpdate) this.scene.updateMatrix();
    this.scene.matrixWorld.copy(this.scene.matrix);
    for (const h of this.hub) {
      if (!h.parent) continue;
      h.updateMatrix();
      h.matrixWorld.multiplyMatrices(h.parent.matrixWorld, h.matrix);
    }
    const vis = (o) => {
        for (; o; o = o.parent) if (!o.visible) return false;
        return true;
      },
      shown = (this.shown ||= new Map()),
      L = this.list;
    shown.clear();
    for (let i = 0; i < L.length; i++) {
      const q = L[i],
        u = this.U.get(q),
        p = q.parent;
      if (!p) continue;
      let v = shown.get(p);
      if (v === undefined) shown.set(p, (v = vis(p)));
      if (!v || !q.visible) {
        if (u.live < 3) u.live = 3;
        continue;
      }
      const turn = (n + i) % EV === 0,
        e = q.matrixWorld.elements,
        near = !u.big && Math.abs(e[12] - x) + Math.abs(e[14] - z) < 24 && (e[12] || e[14]);
      if (u.live > 0 || near) {
        q.updateMatrixWorld();
        if (near && q.cullS) q.cullS = undefined;
        if (u.live > 0) u.live--;
        if (!turn && u.live !== 0) continue;
      } else if (turn) q.updateMatrixWorld();
      else continue;
      const s = this.sign(q);
      if (s !== u.s) {
        u.s = s;
        u.live = 90;
        q.cullS = undefined;
      } else if (!near && u.live <= 0 && !q.cullS && !u.no) {
        q.cullS = this.ball(q);
        if (!q.cullS) u.no = 1;
      }
    }
  }
}
