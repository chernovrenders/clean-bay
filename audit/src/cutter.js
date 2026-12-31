// Makes the simpler twins of a shape. Runs beside the game, on a spare core of the phone; the same code works in the game itself if that is not possible.
import { MeshoptSimplifier as MS } from './meshopt_simplifier.js';
const E = [0.024, 0.05, 0.11, 0.26, 0.6],
  run = (I, P, A, w, W, err, leaf) => {
    try {
      return MS.simplifyWithAttributes(
        I,
        P,
        3,
        A,
        w,
        W,
        null,
        0,
        err,
        leaf ? ['ErrorAbsolute', 'Permissive'] : ['ErrorAbsolute', 'Prune', 'Permissive'],
      )[0];
    } catch {
      return I;
    }
  };
// a bush of small leaves must not melt away: what is left has to cover nearly as much as before
const area = (P, I) => {
  let s = 0;
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3,
      b = I[i + 1] * 3,
      c = I[i + 2] * 3,
      ux = P[b] - P[a],
      uy = P[b + 1] - P[a + 1],
      uz = P[b + 2] - P[a + 2],
      vx = P[c] - P[a],
      vy = P[c + 1] - P[a + 1],
      vz = P[c + 2] - P[a + 2];
    s += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
  }
  return s;
};
// gives a list of triangles for each distance; null: the same as the one before
export function chain({ kind, I, P, N, nw, C, cw, U, k, leaf }) {
  const n = P.length / 3;
  I = I ? Uint32Array.from(I) : Uint32Array.from({ length: n - (n % 3) }, (_, i) => i);
  const w = (kind === 'flat' ? 2 : 3) + (C ? 3 : 0),
    o = w - 3,
    A = new Float32Array(n * w);
  for (let i = 0; i < n; i++) {
    if (kind === 'flat') {
      A[i * w] = U[i * 2];
      A[i * w + 1] = U[i * 2 + 1];
    } else for (let j = 0; j < 3; j++) A[i * w + j] = N[i * nw + j];
    if (C) for (let j = 0; j < 3; j++) A[i * w + o + j] = C[i * cw + j];
  }
  if (kind === 'flat') {
    const J = run(I, P, A, w, C ? [0.05, 0.05, 0.2, 0.2, 0.2] : [0.05, 0.05], 0.02, 1);
    return [J.length > 2 && J.length < I.length * 0.8 ? J : null];
  }
  if (kind === 'hill') {
    const J = run(I, P, A, w, C ? [0.3, 0.3, 0.3, 0.6, 0.6, 0.6] : [0.3, 0.3, 0.3], 0.7, 1);
    return [J.length > 2 && J.length < I.length * 0.9 ? J : null];
  }
  const S = area(P, I),
    O = [];
  for (let i = 0; i < E.length; i++) {
    const e = E[i] / k,
      a = e * 0.55,
      c = e * 3.2,
      W = C ? [a, a, a, c, c, c] : [a, a, a],
      ok = S * (i < 3 ? 0.74 : i < 4 ? 0.6 : 0.35);
    let J = run(I, P, A, w, W, e, leaf);
    if (area(P, J) < ok) {
      J = leaf ? I : run(I, P, A, w, W, e * 0.6, 1);
      if (area(P, J) < ok) J = I;
    }
    if (J.length < I.length * 0.85) {
      I = J;
      O.push(J);
    } else O.push(null);
  }
  return O;
}
export const ready = MS.ready.then(
  () => MS.supported,
  () => false,
);
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  onmessage = async (e) => {
    await ready;
    const { id, job } = e.data;
    let r;
    try {
      r = chain(job);
    } catch {
      r = [];
    }
    postMessage(
      { id, r },
      r.filter(Boolean).map((a) => a.buffer),
    );
  };
  postMessage({ up: await ready });
}
