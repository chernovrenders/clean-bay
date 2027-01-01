// Shadows of things that stand still are drawn once and kept; every frame only what moves is drawn anew.
// The kept picture is a little wider than what is seen. When the car comes near its edge the next one is made, a slice per frame, and put in place when it is ready.
import * as THREE from 'three';
import { LK } from './look.js';
const HALF = 38,
  SLICES = 5,
  FRESH = 150;
let stamp = 0,
  on = null,
  KEEP = null,
  SL = -1,
  SN = 1,
  LIST = null,
  moved = 0;
const same = (o, q) => {
  const a = o.matrixWorld.elements,
    b = q.m;
  let k = 1;
  for (let i = 0; i < 16; i++)
    if (a[i] !== b[i]) {
      b[i] = a[i];
      k = 0;
    }
  const v =
    (o.instanceMatrix ? o.instanceMatrix.version * 64 + o.count : 0) +
    (o.geometry.lod0 || o.geometry.id) * 1e7 +
    (o.geometry.attributes.position.version || 0) * 0.125;
  if (v !== q.v) {
    q.v = v;
    k = 0;
  }
  return k;
};
// 1: the thing has not moved for a while
function calm(o) {
  let q = o._sh;
  if (!q) {
    q = o._sh = {
      m: new Float64Array(16),
      v: 0,
      t: -1e9,
      f: stamp,
      wait: FRESH,
      live: o.isSkinnedMesh || o.userData.moves || o.name === 'crowd',
    };
    same(o, q);
    return !q.live;
  }
  if (q.live) return false;
  if (q.f !== stamp) {
    q.f = stamp;
    if (!same(o, q)) {
      if (stamp - q.t > q.wait) {
        if (q.t > 0) q.wait = Math.min(3000, q.wait * 2);
      }
      q.t = stamp;
    }
  }
  return stamp - q.t > q.wait;
}
const sift = (o) => {
  const c = calm(o);
  if (on === 'keep') {
    if (!c || (SN > 1 && o.id % SN !== SL)) return false;
    LIST.add(o);
    return true;
  }
  if (c && KEEP.has(o)) {
    o._sh.s = stamp;
    return false;
  }
  if (KEEP.has(o)) moved = 1;
  else if (c) fresh++;
  return true;
};
let fresh = 0;
const shown = (o) => {
  if (!o.castShadow) return false;
  for (; o; o = o.parent) {
    if (!o.visible) return false;
    if (o.isScene) return true;
  }
  return false;
};
export class Shade {
  constructor(R, sun, V) {
    this.R = R;
    this.sun = sun;
    this.V = V;
    this.Z = V.clone().normalize();
    this.X = new THREE.Vector3(0, 1, 0).cross(this.Z).normalize();
    this.Y = this.Z.clone().cross(this.X);
    this.p = new THREE.Vector3();
    this.last = new THREE.Vector3(1e9, 0, 0);
    this.idle = 0;
    this.n = { full: 0, slice: 0, move: 0 };
    const mk = () => {
      const l = new THREE.DirectionalLight();
      l.castShadow = true;
      const c = l.shadow.camera;
      Object.assign(c, { left: -HALF, right: HALF, top: HALF, bottom: -HALF, near: 1, far: 140 });
      c.updateProjectionMatrix();
      l.has = new Set();
      return l;
    };
    this.a = mk();
    this.b = mk();
    this.d = mk();
    this.size(2048);
    const f = R.shadowMap.render,
      me = this;
    this.f = (l, s, c) => {
      R.shadowMap.needsUpdate = true;
      f.call(R.shadowMap, [l], s, c);
    };
    R.shadowMap.render = function (L, s, c) {
      if (!L.includes(sun)) return f.call(this, L, s, c);
      if (this.enabled === false || (this.autoUpdate === false && this.needsUpdate === false)) return;
      me.see(s, c);
      this.needsUpdate = false;
    };
  }
  size(n) {
    if (this.N === n) return;
    this.N = n;
    for (const l of [this.a, this.b, this.d]) {
      l.shadow.map?.depthTexture?.dispose();
      l.shadow.map?.dispose();
      l.shadow.map = null;
      const k = l === this.d ? n * 0.75 : n;
      l.shadow.mapSize.set(k, k);
      l.has.clear();
    }
    this.job = null;
    this.ok = 0;
    this.sun.shadow.mapSize.set(n, n);
    this.sun.shadow.radius = (((2.4 * 30) / HALF) * n) / 2048;
    this.sun.shadow.map = null;
    LK.dynOn.value = 0;
  }
  reset() {
    this.ok = 0;
    this.job = null;
  }
  // whole dots only, seen from the sun: edges do not crawl
  put(l, c) {
    const g = (HALF * 2) / this.d.shadow.mapSize.x,
      r = (v, s) => Math.round(v / s) * s;
    l.target.position
      .set(0, 0, 0)
      .addScaledVector(this.X, r(c.dot(this.X), g))
      .addScaledVector(this.Y, r(c.dot(this.Y), g))
      .addScaledVector(this.Z, r(c.dot(this.Z), 0.5));
    l.position.copy(l.target.position).add(this.V);
    l.updateMatrixWorld();
    l.target.updateMatrixWorld();
    l.c = (l.c || new THREE.Vector3()).copy(c);
  }
  keep(l, s, c, i, n) {
    on = 'keep';
    SL = i;
    SN = n;
    LIST = l.has;
    if (!i) l.has.clear();
    globalThis.__sf = sift;
    globalThis.__sc = i ? 0 : 1;
    this.f(l, s, c);
    globalThis.__sf = null;
    globalThis.__sc = 1;
  }
  show(l) {
    if (l !== this.a) {
      this.b = this.a;
      this.a = l;
    }
    this.sun.shadow.map = l.shadow.map;
    this.sun.shadow.matrix = l.shadow.matrix;
  }
  see(s, c) {
    stamp++;
    const P = this.sun.target.position,
      v = this.p.copy(P).sub(this.last);
    if (v.lengthSq() > 9) v.set(0, 0, 0);
    this.last.copy(P);
    const lead = v.multiplyScalar(22);
    if (lead.length() > 6) lead.setLength(6);
    lead.add(P);
    if (!this.ok || !this.a.c || this.a.c.distanceTo(P) > 13) {
      this.put(this.a, lead);
      this.keep(this.a, s, c, 0, 1);
      this.show(this.a);
      this.ok = 1;
      this.job = null;
      this.n.full++;
    } else if (this.job) {
      const j = this.job;
      this.keep(this.b, s, c, j.i, SLICES);
      this.n.slice++;
      if (++j.i >= SLICES) {
        this.show(this.b);
        this.job = null;
      }
    } else if (this.a.c.distanceTo(P) > 4.5 || this.idle > 40) {
      this.idle = 0;
      this.put(this.b, lead);
      this.job = { i: 0 };
    }
    // what moves, seen in exactly the same frame
    const d = this.d;
    d.position.copy(this.a.position);
    d.target.position.copy(this.a.target.position);
    d.updateMatrixWorld();
    d.target.updateMatrixWorld();
    on = 'move';
    KEEP = this.a.has;
    moved = fresh = 0;
    globalThis.__sf = sift;
    this.f(d, s, c);
    globalThis.__sf = null;
    this.idle = fresh > 6 ? this.idle + 1 : 0;
    if (!moved && stamp % 3 === 0)
      for (const o of KEEP)
        if (o._sh.s !== stamp && !shown(o)) {
          moved = 1;
          break;
        }
    if (moved && !this.job) {
      // Keep sampling A until the five slices of B are complete.
      // Never restart a running job on a second hit.
      this.put(this.b, lead);
      this.job = { i: 0 };
      this.idle = 0;
      this.n.move++;
    }
    LK.dyn.value = d.shadow.map.depthTexture;
    LK.dynOn.value = 1;
  }
}
