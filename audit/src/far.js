// The farther a thing is, the fewer triangles it needs: a step of detail smaller than one dot of the screen is only work for the chip.
// Every shape gets up to three simpler twins that share its points; which one is drawn depends on the distance.
import * as THREE from 'three';
import { chain, ready } from './cutter.js';
import { PHONE } from './lite.js';
import { RL } from './relief.js';
export const REG = new Map(),
  MANY = new Map(),
  SEEN = new WeakSet();
export const DEP = { d: null };
const D = [21, 39, 65, 110, 190],
  NL = D.length,
  LV = new WeakMap(),
  _v = new THREE.Vector3(),
  _m = new THREE.Matrix4(),
  _w = new THREE.Matrix4(),
  cam = new THREE.Vector3(1e9, 0, 0);
let turn = 0;
export const farStat = { ms: 0, n: 0, a: 0, b: [0, 0, 0, 0, 0] };
const f32 = (a) => {
  if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) return a.array;
  const w = a.itemSize,
    o = new Float32Array(a.count * w);
  for (let i = 0; i < a.count; i++) for (let j = 0; j < w; j++) o[i * w + j] = a.getComponent(i, j);
  return o;
};
const count = (g) => ((g.index ? g.index.count : g.attributes.position.count) / 3) | 0;
const twin = (g, J, n) => {
  const q = new THREE.BufferGeometry();
  for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
  q.setIndex(new THREE.BufferAttribute(n > 65535 ? J : Uint16Array.from(J), 1));
  g.boundingSphere || g.computeBoundingSphere();
  g.boundingBox || g.computeBoundingBox();
  q.boundingSphere = g.boundingSphere;
  q.boundingBox = g.boundingBox;
  q.lod0 = g.lod0 || g.id;
  return q;
};
// spare cores do the counting; a silent one is replaced by the game itself
const JOBS = [],
  WAIT = new Map(),
  WK = [];
let jid = 0;
if (PHONE)
  for (let i = 0; i < Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2)); i++)
    try {
      const w = new Worker(new URL('./cutter.js', import.meta.url), { type: 'module' });
      w.busy = 1;
      const q = { w, busy: 1, bad: 0 };
      w.onmessage = (e) => {
        q.busy = 0;
        if (e.data.r) {
          const f = WAIT.get(e.data.id);
          WAIT.delete(e.data.id);
          f(e.data.r);
        } else if (!e.data.up) q.bad = 1;
        feed();
      };
      w.onerror = () => {
        // A worker can die while owning transferred buffers. Keep the original mesh.
        WAIT.get(q.id)?.([]);
        WAIT.delete(q.id);
        q.bad = 1;
        feed();
      };
      WK.push(q);
    } catch {}
function feed() {
  for (const q of WK) {
    if (q.busy || q.bad || !JOBS.length) continue;
    const [job, f] = JOBS.shift(),
      id = ++jid;
    q.busy = 1;
    WAIT.set(id, f);
    q.id = id;
    const data = job();
    q.w.postMessage(
      { id, job: data },
      [data.I, data.P, data.N, data.C, data.U].filter(Boolean).map((a) => a.buffer),
    );
  }
}
const alone = () => !WK.some((q) => !q.bad);
export const left = () => JOBS.length + WAIT.size + DONE.length;
const DONE = [];
// with no helpers the game does it, one shape at a time
async function self1() {
  if (!alone() || !JOBS.length) return;
  const [job, f] = JOBS.shift();
  if (await ready) {
    try {
      f(chain(job()));
    } catch {
      f([]);
    }
  } else f([]);
}
function ask(kind, g, k, leaf) {
  const A = g.attributes;
  return new Promise((ok) => {
    JOBS.push([
      () => ({
        kind,
        k,
        leaf,
        I: g.index && g.index.array.slice(),
        P: f32(A.position).slice(),
        N: A.normal && kind !== 'flat' ? f32(A.normal).slice() : null,
        nw: A.normal?.itemSize,
        C: A.color ? f32(A.color).slice() : null,
        cw: A.color?.itemSize,
        U: kind === 'flat' ? f32(A.uv).slice() : null,
      }),
      (r) => DONE.push([ok, r]),
    ]);
    feed();
  });
}
// k: how much the thing is enlarged in the scene. The list fills up when the answer comes
function twins(g, k, leaf, kind = 'far') {
  let e = LV.get(g);
  if (e) return e;
  const L = [g],
    n = g.attributes.position.count;
  e = { L, ok: null };
  LV.set(g, e);
  if (g.attributes.position.isInterleavedBufferAttribute || (!g.attributes.normal && kind !== 'flat')) {
    e.ok = Promise.resolve(L);
    return e;
  }
  farStat.n++;
  farStat.a += count(g);
  e.ok = ask(kind, g, k, leaf).then((R) => {
    let l = g;
    const O = R.map((J) => (l = J ? (J.length ? twin(g, J, n) : NONE) : l));
    if (kind === 'hill') L.push(...Array(NL).fill(O[0] || g));
    else {
      L.push(...O);
      while (L.length <= NL) L.push(L[L.length - 1]);
    }
    O.forEach((q, i) => (farStat.b[i] += count(q)));
    return L;
  });
  return e;
}
const NONE = new THREE.BufferGeometry();
NONE.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
NONE.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0], 3));
NONE.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1], 3));
NONE.setIndex([]);
NONE.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.01);
NONE.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3());
const scale = (o) => {
  const e = o.matrixWorld.elements;
  return Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[8], e[9], e[10]));
};
function near(q) {
  const { o } = q;
  if (q.box) return q.box.distanceToPoint(cam);
  if (o.isInstancedMesh) {
    let b = 1e9;
    const s = q.L[0].boundingSphere;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, _m);
      b = Math.min(b, _v.copy(s.center).applyMatrix4(_m).applyMatrix4(o.matrixWorld).distanceTo(cam));
    }
    return b - s.radius * q.k;
  }
  const g = q.L[0];
  if (q.hill) return 1e4;
  _v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
  return _v.distanceTo(cam) - g.boundingSphere.radius * q.k;
}
export const step = (d, was) => {
  let i = 0;
  while (i < NL && d > D[i] + (was > i ? -1.5 : 1.5)) i++;
  return i;
};
function choose(q) {
  const { o } = q;
  if (o.layers.was != null) return;
  if (q.flat) {
    const g = q.L[RL.on || q.L.length < 2 || near(q) < 28 ? 0 : 1];
    if (o.geometry !== g) o.geometry = g;
    return;
  }
  let i = step(near(q), q.i);
  if (RL.on && q.big && (q.wide || i < 2)) i = 0;
  if (i !== q.i) {
    q.i = i;
    if (q.L.includes(o.geometry)) o.geometry = q.L[i];
  }
}
// many copies of one thing: near ones, farther ones and far ones are drawn as separate groups
class Many {
  constructor(o, k, L) {
    this.o = o;
    this.k = k;
    this.v = -1;
    this.c = new THREE.Vector3(1e9, 0, 0);
    this.L = L;
    this.G = this.L.map((g, i) =>
      i && g === this.L[i - 1] ? null : new THREE.InstancedMesh(g, o.material, o.instanceMatrix.count),
    );
    this.sun = o.castShadow;
    this.G.forEach((m) => {
      if (!m) return;
      m.count = 0;
      m.frustumCulled = !RL.on;
      m.castShadow = false;
      m.receiveShadow = o.receiveShadow;
      m.renderOrder = o.renderOrder;
      m.userData.twin = 1;
      m.userData.pack = 1;
      m.userData.lkSeen = 1;
      m.raycast = () => {};
      m.name = 'near';
      m.matrixAutoUpdate = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (o.instanceColor) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count * 3), 3);
      o.add(m);
      m.updateMatrixWorld(true);
    });
    o.layers.set(6);
    o.frustumCulled = false;
  }
  update() {
    const { o, G } = this;
    const v = o.instanceMatrix.version * 1024 + o.count + (o.instanceColor ? o.instanceColor.version * 0.001 : 0),
      far = this.c.distanceToSquared(cam) > 4;
    if (v === this.v && !far && this.relief === RL.on) return;
    this.relief = RL.on;
    this.v = v;
    this.c.copy(cam);
    if (o.instanceColor && !G[0].instanceColor) return this.redo();
    const a = o.instanceMatrix.array,
      col = o.instanceColor?.array,
      w = o.matrixWorld.elements,
      s = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere),
      r = s.radius * this.k,
      at = G.map(() => 0);
    for (let i = 0; i < o.count; i++) {
      const e = i * 16,
        x = a[e + 12],
        y = a[e + 13],
        z = a[e + 14];
      if (!a[e] && !a[e + 1] && !a[e + 2]) continue;
      const d =
        Math.hypot(
          w[0] * x + w[4] * y + w[8] * z + w[12] - cam.x,
          w[1] * x + w[5] * y + w[9] * z + w[13] - cam.y,
          w[2] * x + w[6] * y + w[10] * z + w[14] - cam.z,
        ) - r;
      let j = step(d, 0);
      if (RL.on && this.big && (this.wide || j < 2)) j = 0;
      while (!G[j]) j--;
      const m = G[j],
        n = at[j]++,
        b = m.instanceMatrix.array;
      for (let q = 0; q < 16; q++) b[n * 16 + q] = a[e + q];
      if (col) {
        const c = m.instanceColor.array;
        c[n * 3] = col[i * 3];
        c[n * 3 + 1] = col[i * 3 + 1];
        c[n * 3 + 2] = col[i * 3 + 2];
      }
    }
    G.forEach((m, j) => {
      if (!m) return;
      m.count = at[j];
      m.visible = at[j] > 0 && m.geometry !== NONE;
      m.frustumCulled = !RL.on;
      if (!m.visible) return;
      if (m.frustumCulled) {
        m.computeBoundingSphere();
        m.boundingSphere.radius += 0.1;
      }
      const b = m.instanceMatrix;
      b.clearUpdateRanges();
      b.addUpdateRange(0, at[j] * 16);
      b.needsUpdate = true;
      if (col) {
        const c = m.instanceColor;
        c.clearUpdateRanges();
        c.addUpdateRange(0, at[j] * 3);
        c.needsUpdate = true;
      }
    });
  }
  redo() {
    this.G.forEach((m) => {
      if (m && !m.instanceColor)
        m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.o.instanceMatrix.count * 3), 3);
      if (m) {
        m.material = this.o.material;
      }
    });
    this.v = -1;
    this.update();
  }
}
// skip: what is put together from parts in its own way (the car, animals)
export function plan(scene, skip, single = false, tasks = []) {
  if (!PHONE) return [];
  const T = tasks,
    no = single ? skip : new Set(skip);
  const go = (o) => {
    if (no.has(o) || o.userData.store) return;
    if (!single) for (const c of o.children) go(c);
    if (
      !o.isMesh ||
      o.isSkinnedMesh ||
      o.userData.twin ||
      o.name === 'crowd' ||
      o.name === 'packsun' ||
      o.name === 'packfar' ||
      SEEN.has(o) ||
      o.layers.was != null
    )
      return;
    const wd = DEP.d && o.geometry.attributes.position ? DEP.d.wants(o, count(o.geometry)) : 0;
    if (wd === 2) return;
    if (wd) {
      SEEN.add(o);
      const g = o.geometry,
        n = count(g);
      T.push(() => {
        let k = 0;
        if (o.isInstancedMesh) {
          for (let i = 0; i < Math.min(8, o.count); i++) {
            o.getMatrixAt(i, _m);
            _w.multiplyMatrices(o.matrixWorld, _m);
            k = Math.max(k, scale({ matrixWorld: _w }));
          }
        } else k = scale(o);
        if (k < 0.05) k = 1;
        if (n < 100) DEP.d.take(o, [g]);
        else return twins(g, k, 0).ok.then((L) => DEP.d.take(o, L));
      });
      return;
    }
    const m = o.material;
    if (
      Array.isArray(m) ||
      !(m.isMeshStandardMaterial || m.isMeshBasicMaterial) ||
      o.geometry.groups.length ||
      Object.keys(o.geometry.morphAttributes).length
    )
      return;
    const g = o.geometry,
      n = count(g);
    if (m.map) {
      if (!g.attributes.uv) return;
      SEEN.add(o);
      T.push(() =>
        twins(g, 1, 0, 'flat').ok.then((L) => {
          if (L[1] && L[1] !== g) REG.set(o, { o, L, flat: 1, k: scale(o) });
        }),
      );
      return;
    }
    const leaf = m.side === 2;
    if (!g.attributes.normal || Object.prototype.hasOwnProperty.call(o, 'onBeforeRender')) return;
    g.boundingSphere || g.computeBoundingSphere();
    if (o.isInstancedMesh) {
      if (n * Math.max(o.count, 1) < 1200 || n < 24 || o.children.length) return;
      const few = o.instanceMatrix.count < 4;
      if (!few && o.userData.lod) return;
      SEEN.add(o);
      T.push(() => {
        let k = 0;
        for (let i = 0; i < Math.min(8, o.instanceMatrix.count); i++) {
          o.getMatrixAt(i, _m);
          _w.multiplyMatrices(o.matrixWorld, _m);
          const e = _w.elements;
          k = Math.max(k, Math.hypot(e[0], e[1], e[2]));
        }
        if (k < 0.05) k = 1;
        const big = g.boundingSphere.radius * k > 5;
        return twins(g, k, leaf).ok.then((L) => {
          if (o.geometry !== g || L.every((x) => x === g)) return;
          if (few) return void REG.set(o, { o, L, k, i: 0, big, wide: g.boundingSphere.radius * k > 24 });
          if (o.layers.was != null || o.children.length) return;
          const q = new Many(o, k, L);
          q.big = big;
          q.wide = g.boundingSphere.radius * k > 24;
          MANY.set(o, q);
        });
      });
      return;
    }
    if (n < 160) return;
    SEEN.add(o);
    T.push(() => {
      let k = scale(o);
      if (k < 0.05) k = 1;
      const r = g.boundingSphere.radius * k;
      const H = r > 300;
      return twins(g, k, leaf, H ? 'hill' : 'far').ok.then((L) => {
        if (L.every((x) => x === g) || o.geometry !== g) return;
        if (H) return void REG.set(o, { o, L, k, i: 0, hill: 1, big: 0 });
        const q = { o, L, k, i: 0, big: r > 5 && !o.userData.pack, wide: r > 24 };
        if (o.userData.pack || (!o.userData.moves && r > 12)) {
          g.boundingBox || g.computeBoundingBox();
          q.box = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
        }
        REG.set(o, q);
      });
    });
  };
  go(scene);
  return T;
}
// while the bar runs: hand everything out, take back what is ready, but do not keep the player waiting for the rest
const frame = () => new Promise((r) => setTimeout(r, 0));
const take = (ms) => {
  const t = performance.now();
  while (DONE.length && performance.now() - t < ms) {
    const [f, r] = DONE.shift();
    f(r);
  }
};
export async function farSlowly(scene, skip, tick) {
  scan = null;
  const L = plan(scene, skip),
    t0 = performance.now();
  let t = t0;
  for (const f of L) {
    f();
    if (performance.now() - t > 60) {
      await tick(0.1);
      t = performance.now();
    }
  }
  const all = left();
  while (left() && performance.now() - t0 < (window.__farall ? 6e4 : alone() ? 12000 : 9000)) {
    take(40);
    await self1();
    await frame();
    if (performance.now() - t > 90) {
      await tick(Math.max(0.1, 1 - left() / all));
      t = performance.now();
    }
  }
  farStat.ms += performance.now() - t0;
  farStat.left = left();
}
let LS = [],
  ln = 0;
const up = (o) => {
  for (; o; o = o.parent) if (!o.visible) return false;
  return true;
};
let tick = 0,
  scan = null;
const pending = [];
export const freeAll = () => DEP.d?.clear((o) => SEEN.delete(o));
export const late = (scene, skip) => {
  if (!PHONE) return;
  const end = performance.now() + 0.55;
  take(0.25);
  if (++tick % 12 === 0) self1();
  if (tick % 180 === 0) {
    // Drop references to removed debris. Hidden maps remain attached to scene.
    for (const [o, q] of REG) {
      let root = o;
      while (root.parent) root = root.parent;
      if (root === scene) continue;
      if (q.L.includes(o.geometry)) o.geometry = q.L[0];
      REG.delete(o);
      SEEN.delete(o);
      ln = -1;
    }
  }
  if (!scan && tick % 50 === 0) scan = { stack: [scene], no: new Set(skip()) };
  while (performance.now() < end) {
    if (pending.length) {
      pending.pop()();
      continue;
    }
    if (!scan) break;
    const { stack, no } = scan;
    for (let j = 0; j < 32 && stack.length; j++) {
      const o = stack.pop();
      if (no.has(o) || o.userData.store || (o !== scene && !o.parent)) continue;
      for (let i = o.children.length - 1; i >= 0; i--) stack.push(o.children[i]);
      if (o.isMesh) plan(o, no, true, pending);
    }
    if (!stack.length) scan = null;
  }
  if (DEP.d && !DEP.d.late && DEP.d.L.length && !left() && !pending.length) DEP.d.seal();
};
export function far(c) {
  if (!PHONE) return;
  const jump = cam.distanceToSquared(c) > 100;
  cam.copy(c);
  if (REG.size !== ln) {
    LS = [...REG.values()];
    ln = REG.size;
  }
  turn = (turn + 1) % 8;
  for (let i = jump ? 0 : turn; i < LS.length; i += jump ? 1 : 8) choose(LS[i]);
  for (const q of MANY.values()) if (up(q.o)) q.update();
}
