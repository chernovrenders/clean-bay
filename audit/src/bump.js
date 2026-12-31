// The flying saucer may nudge boats and other saucers: they rock like a roly-poly toy, come upright again and go on their way.
import * as THREE from 'three';
const Q = new THREE.Quaternion(),
  A = new THREE.Vector3(),
  box = new THREE.Box3(),
  sz = new THREE.Vector3();
export function makeBump({ S, W, sound, flake, place, alt, active }) {
  const nudge = (o, boat, dt, t) => {
    const u = o.userData,
      b = (u.bump ||= (() => {
        box.setFromObject(o);
        box.getSize(sz);
        return {
          a: 0,
          v: 0,
          ox: 0,
          oz: 0,
          vx: 0,
          vz: 0,
          dx: 0,
          dz: 1,
          h: -9,
          r: boat ? Math.min(3.2, Math.max(sz.x, sz.z) * 0.42) : 2.3,
          up: boat ? sz.y * 0.62 : 1.3,
        };
      })());
    const X = o.position.x + b.ox,
      Z = o.position.z + b.oz,
      dx = X - S.x,
      dz = Z - S.z,
      d = Math.hypot(dx, dz),
      y = S.y + (S.hl || 0) + alt(S.x, S.z) + 0.9,
      R = b.r + 1.75;
    if (active() && d < R && Math.abs(y - o.position.y - (boat ? b.up * 0.6 : 0)) < b.up + 1.1) {
      const n = d || 1;
      b.dx = dx / n;
      b.dz = dz / n;
      const back = R - d;
      S.x -= b.dx * back;
      S.z -= b.dz * back;
      if (t - b.h > 0.45) {
        b.h = t;
        const f = Math.min(20, Math.abs(S.v)),
          p = 1.6 + f * 0.16;
        b.v += Math.min(4.6, p);
        b.vx += b.dx * (2 + f * 0.45);
        b.vz += b.dz * (2 + f * 0.45);
        S.v *= -0.32;
        S.shake = Math.max(S.shake || 0, 0.16);
        sound.thud(0.8);
        sound.boing?.();
        if (!boat) sound.sparkle?.();
        A.set(X - b.dx * b.r, y, Z - b.dz * b.r);
        for (let i = 0; i < 12; i++)
          flake(A, boat ? ['#ffffff', '#9fe0f0', '#ffe27a'][i % 3] : ['#ffe66b', '#7dfff0', '#ff9be0'][i % 3], {
            up: 3,
            sp: 4,
            w: 0.1,
            h: 0.1,
            life: 0.9,
          });
      }
    }
    if (Math.abs(b.a) + Math.abs(b.v) + Math.abs(b.ox) + Math.abs(b.oz) + Math.abs(b.vx) + Math.abs(b.vz) < 0.004) return;
    const n = Math.max(1, Math.ceil(dt / 0.016)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      b.v += (-b.a * (boat ? 17 : 26) - b.v * 1.15) * h;
      b.a += b.v * h;
      b.vx += (-b.ox * 0.8 - b.vx * 1.5) * h;
      b.vz += (-b.oz * 0.8 - b.vz * 1.5) * h;
      b.ox += b.vx * h;
      b.oz += b.vz * h;
    }
    b.a = Math.max(-0.95, Math.min(0.95, b.a));
    o.position.x += b.ox;
    o.position.z += b.oz;
    o.quaternion.premultiply(Q.setFromAxisAngle(A.set(b.dz, 0, -b.dx), b.a)); // leans away from the push
  };
  return (dt, t) => {
    if (W.sea) for (const o of W.boats || []) if (o.visible) nudge(o, 1, dt, t);
    const P = place();
    for (const o of P?.saucer || []) nudge(o, 0, dt, t);
  };
}
