// Litter and splinters: a hundred little things, but only a handful of shapes. Equal ones are drawn together in one go, wherever they fly.
import * as THREE from 'three';
import { aside, back } from './batch.js';
import { RL, alt } from './relief.js';
const M = new THREE.Matrix4(),
  KEEP = ['MeshStandardMaterial', 'MeshPhysicalMaterial'],
  CN = new WeakMap();
const size = (g) => {
  let r = CN.get(g);
  if (r === undefined) {
    g.boundingSphere || g.computeBoundingSphere();
    CN.set(g, (r = g.boundingSphere.radius));
  }
  return r;
};
export class Crowd {
  constructor(scene) {
    this.scene = scene;
    this.P = new Map();
    this.on = new Set();
    this.next = new Set();
    this.groups = new Map();
  }
  pool(g, m, cast, n) {
    const k = g.id + '|' + m.id + '|' + +cast;
    let q = this.P.get(k);
    if (q && q.instanceMatrix.count >= n) return q;
    if (q) {
      q.removeFromParent();
      q.dispose();
    }
    const i = new THREE.InstancedMesh(g, m, Math.max(24, n * 2));
    i.count = 0;
    i.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    i.frustumCulled = false;
    i.castShadow = cast;
    i.receiveShadow = true;
    i.userData.pack = 1;
    i.userData.lkSeen = 1;
    i.userData.moves = 1;
    i.raycast = () => {};
    i.name = 'crowd';
    this.scene.add(i);
    this.P.set(k, i);
    return i;
  }
  // L: everything loose just now
  update(L, cx, cz) {
    const { next, on } = this,
      G = (this.G ||= new Map());
    next.clear();
    G.clear();
    for (const o of L) {
      if (!o || o.parent !== this.scene || !o.visible) continue;
      // New debris is not in Still.list until its next periodic gather.
      if (o.matrixAutoUpdate) o.updateMatrixWorld();
      const p = o.matrixWorld.elements,
        far = Math.hypot(p[12] - cx, p[14] - cz) > 62,
        up = RL.on ? alt(p[12], p[14]) : 0;
      const go = (m) => {
        if (!m.visible) return;
        if (
          m.isMesh &&
          !m.isInstancedMesh &&
          !m.isSkinnedMesh &&
          !Array.isArray(m.material) &&
          KEEP.includes(m.material.type) &&
          !m.material.transparent &&
          !(m.matrixWorld.determinant() < 0)
        ) {
          next.add(m);
          if (!on.has(m)) {
            aside(m);
            on.add(m);
          }
          if (!far) {
            const s =
                Math.abs(m.matrixWorld.elements[0]) + Math.abs(m.matrixWorld.elements[1]) + Math.abs(m.matrixWorld.elements[2]),
              c = m.castShadow && size(m.geometry) * s > 0.12,
              k = m.geometry.id + '|' + m.material.id + '|' + +c;
            let e = G.get(k);
            if (!e) {
              e = this.groups.get(k);
              if (!e) this.groups.set(k, (e = [m.geometry, m.material, c, []]));
              G.set(k, e);
            }
            e[3].push(m, up);
          }
        }
        for (const q of m.children) go(q);
      };
      go(o);
    }
    for (const m of on)
      if (!next.has(m)) {
        back(m);
        on.delete(m);
      }
    for (const q of this.P.values()) q.visible = false;
    for (const [g, m, c, A] of G.values()) {
      const n = A.length / 2,
        q = this.pool(g, m, c, n);
      for (let i = 0; i < n; i++) {
        M.copy(A[i * 2].matrixWorld);
        M.elements[13] += A[i * 2 + 1];
        q.setMatrixAt(i, M);
      }
      A.length = 0;
      q.count = n;
      q.visible = true;
      q.instanceMatrix.clearUpdateRanges();
      q.instanceMatrix.addUpdateRange(0, n * 16);
      q.instanceMatrix.needsUpdate = true;
    }
  }
}
