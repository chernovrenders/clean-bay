// Everything that can turn up later is sent to the graphics chip while the bar is still running. Otherwise a pile of crates is "loaded" at the very moment it is hit, and the picture stands still.
import * as THREE from 'three';
export async function warm({ scene, draw, extra, tick, big = 90 }) {
  const box = new THREE.Group();
  box.position.y = -60;
  for (const o of extra) box.add(o);
  scene.add(box);
  box.updateMatrixWorld(true);
  const L = [];
  const up = (o) => {
    for (let p = o.parent; p; p = p.parent) if (!p.visible) return false;
    return true;
  };
  scene.traverse((o) => {
    if ((o.isMesh || o.isSprite) && (o.visible || o.userData.lod) && o.material && !o.userData.stored && up(o)) L.push(o);
  });
  window.__wl = L.length;
  const held = new Map();
  scene.traverse((o) => {
    if (o.cullS) {
      held.set(o, o.cullS);
      o.cullS = undefined;
    }
  });
  for (let i = 0; i < L.length; i += big) {
    const A = L.slice(i, i + big),
      was = A.map((o) => [o.frustumCulled, o.visible]);
    for (const o of A) {
      o.frustumCulled = false;
      o.visible = true;
    }
    try {
      draw();
    } finally {
      A.forEach((o, k) => {
        [o.frustumCulled, o.visible] = was[k];
      });
    }
    await tick(Math.min(1, (i + big) / L.length));
  }
  for (const [o, s] of held) o.cullS = s;
  box.removeFromParent();
}
