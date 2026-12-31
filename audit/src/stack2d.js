// Small rigid-box solver for the stacking games: everything happens in one plane, so tall piles stay calm and fall honestly.
export class Stack {
  constructor(o = {}) {
    Object.assign(
      this,
      {
        g: 20,
        it: 16,
        mu: 0.62,
        B: [],
        A: new Map(),
        id: 1,
        hit: null,
        force: null,
        h: 1 / 120,
        acc: 0,
        slop: 0.001,
        fall: 0.9,
        lev: 1.5,
      },
      o,
    );
  }
  add(x, y, w, h, o = {}) {
    const m = o.m ?? w * h,
      I = (m * (w * w + h * h)) / 12,
      b = {
        x,
        y,
        a: 0,
        vx: 0,
        vy: 0,
        w: 0,
        bx: 0,
        by: 0,
        bw: 0,
        hw: w / 2,
        hh: h / 2,
        m,
        m0: m,
        I0: I,
        im: m ? 1 / m : 0,
        ii: m ? 1 / I : 0,
        I,
        mu: this.mu,
        id: this.id++,
        r: Math.hypot(w, h) / 2,
        V: new Float64Array(8),
        N: new Float64Array(8),
        ...o,
      };
    this.B.push(b);
    return b;
  }
  remove(b) {
    const i = this.B.indexOf(b);
    if (i >= 0) this.B.splice(i, 1);
    for (const [k, a] of this.A) if (a.a === b || a.b === b) this.A.delete(k);
  }
  tick(dt) {
    this.acc = Math.min(this.acc + dt, 0.07);
    while (this.acc >= this.h) {
      this.acc -= this.h;
      this.step(this.h);
    }
  }
  // the higher a box lies the lighter it is: the pile below never feels more than a dozen of them, so even a very tall one is firm
  light() {
    for (const b of this.B)
      if (b.im && b.m0) {
        const k = Math.pow(this.fall, Math.max(0, b.y) / this.lev);
        b.m = b.m0 * k;
        b.im = 1 / b.m;
        b.I = b.I0 * k;
        b.ii = 1 / b.I;
      }
  }
  step(h) {
    if (this.fall && !(this.n = ((this.n || 0) + 1) & 7)) this.light();
    const B = this.B,
      n = B.length;
    for (const b of B) {
      const c = Math.cos(b.a),
        s = Math.sin(b.a),
        x = b.hw,
        y = b.hh,
        V = b.V,
        N = b.N;
      let k = 0;
      for (const [p, q] of [
        [-x, -y],
        [x, -y],
        [x, y],
        [-x, y],
      ]) {
        V[k++] = b.x + c * p - s * q;
        V[k++] = b.y + s * p + c * q;
      }
      N[0] = s;
      N[1] = -c;
      N[2] = c;
      N[3] = s;
      N[4] = -s;
      N[5] = c;
      N[6] = -c;
      N[7] = -s;
    }
    for (const a of this.A.values()) a.live = 0;
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const a = B[i],
          b = B[j];
        if (!a.im && !b.im) continue;
        const dx = b.x - a.x,
          dy = b.y - a.y,
          R = a.r + b.r;
        if (dx > R || dx < -R || dy > R || dy < -R) continue;
        const P = collide(a, b);
        if (!P) continue;
        const key = a.id * 65536 + b.id;
        let q = this.A.get(key);
        const fresh = !q;
        if (!q) this.A.set(key, (q = { a, b, P: [], mu: Math.sqrt(a.mu * b.mu) }));
        q.live = 1;
        for (const p of P) {
          const o = q.P.find((z) => Math.abs(z.x - p.x) + Math.abs(z.y - p.y) < 0.12) || q.P.find((z) => z.id === p.id);
          if (o) {
            p.pn = o.pn;
            p.pt = o.pt;
          }
        }
        q.P = P;
        q.fresh = fresh;
      }
    for (const [k, a] of this.A) if (!a.live) this.A.delete(k);
    for (const b of B)
      if (b.im) {
        b.vy -= this.g * h;
        this.force?.(b, h);
      }
    for (const q of this.A.values()) {
      const { a, b } = q;
      let hard = 0;
      for (const p of q.P) {
        const nx = p.nx,
          ny = p.ny;
        p.ax = p.x - a.x;
        p.ay = p.y - a.y;
        p.cx = p.x - b.x;
        p.cy = p.y - b.y;
        const an = p.ax * ny - p.ay * nx,
          bn = p.cx * ny - p.cy * nx,
          at = p.ax * nx + p.ay * ny,
          bt = p.cx * nx + p.cy * ny;
        p.an = an;
        p.bn = bn;
        p.at = -at;
        p.bt = -bt;
        const M = a.im + b.im;
        p.mn = 1 / (M + an * an * a.ii + bn * bn * b.ii);
        p.mt = 1 / (M + at * at * a.ii + bt * bt * b.ii);
        p.bias = (0.16 / h) * Math.min(3 * h + 0.02, Math.max(0, -p.s - this.slop));
        const vn = (b.vx - b.w * p.cy - a.vx + a.w * p.ay) * nx + (b.vy + b.w * p.cx - a.vy - a.w * p.ax) * ny;
        hard = Math.max(hard, -vn);
        p.e = p.s > 0 ? -p.s / h : vn < -3 ? -vn * 0.1 : 0;
        p.pb = 0;
      }
      if (q.fresh && hard > 1.2) this.hit?.(a, b, hard, q.P[0]);
      for (const p of q.P) {
        const px = p.pn * p.nx + p.pt * -p.ny,
          py = p.pn * p.ny + p.pt * p.nx;
        a.vx -= px * a.im;
        a.vy -= py * a.im;
        a.w -= (p.ax * py - p.ay * px) * a.ii;
        b.vx += px * b.im;
        b.vy += py * b.im;
        b.w += (p.cx * py - p.cy * px) * b.ii;
      }
    }
    const L = [...this.A.values()].sort((p, q) => p.P[0].y - q.P[0].y);
    for (let k = 0; k < this.it; k++)
      for (let z = 0; z < L.length; z++) {
        const q = L[k & 1 ? L.length - 1 - z : z],
          a = q.a,
          b = q.b;
        for (const p of q.P) {
          const nx = p.nx,
            ny = p.ny,
            tx = -ny,
            ty = nx;
          let d = p.mn * (p.e - ((b.vx - b.w * p.cy - a.vx + a.w * p.ay) * nx + (b.vy + b.w * p.cx - a.vy - a.w * p.ax) * ny));
          let o = p.pn;
          p.pn = Math.max(0, o + d);
          d = p.pn - o;
          ap(a, b, p, d * nx, d * ny);
          d = -p.mt * ((b.vx - b.w * p.cy - a.vx + a.w * p.ay) * tx + (b.vy + b.w * p.cx - a.vy - a.w * p.ax) * ty);
          const m = q.mu * p.pn;
          o = p.pt;
          p.pt = Math.max(-m, Math.min(m, o + d));
          d = p.pt - o;
          ap(a, b, p, d * tx, d * ty);
          d = p.mn * (p.bias - ((b.bx - b.bw * p.cy - a.bx + a.bw * p.ay) * nx + (b.by + b.bw * p.cx - a.by - a.bw * p.ax) * ny));
          o = p.pb;
          p.pb = Math.max(0, o + d);
          d = p.pb - o;
          const px = d * nx,
            py = d * ny;
          a.bx -= px * a.im;
          a.by -= py * a.im;
          a.bw -= (p.ax * py - p.ay * px) * a.ii;
          b.bx += px * b.im;
          b.by += py * b.im;
          b.bw += (p.cx * py - p.cy * px) * b.ii;
        }
      }
    for (const b of B)
      if (b.im) {
        b.x += (b.vx + b.bx) * h;
        b.y += (b.vy + b.by) * h;
        b.a += (b.w + b.bw) * h;
        b.bx = b.by = b.bw = 0;
      } else if (b.vx || b.vy || b.w) {
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.a += b.w * h;
      } else b.bx = b.by = b.bw = 0;
  }
}
const ap = (a, b, p, px, py) => {
  a.vx -= px * a.im;
  a.vy -= py * a.im;
  a.w -= (p.ax * py - p.ay * px) * a.ii;
  b.vx += px * b.im;
  b.vy += py * b.im;
  b.w += (p.cx * py - p.cy * px) * b.ii;
};
let E = 0;
const sep = (a, b) => {
  let best = -1e9;
  for (let i = 0; i < 4; i++) {
    const nx = a.N[i * 2],
      ny = a.N[i * 2 + 1],
      vx = a.V[i * 2],
      vy = a.V[i * 2 + 1];
    let m = 1e9;
    for (let j = 0; j < 8; j += 2) {
      const d = (b.V[j] - vx) * nx + (b.V[j + 1] - vy) * ny;
      if (d < m) m = d;
    }
    if (m > best) {
      best = m;
      E = i;
      if (m > 0) return m;
    }
  }
  return best;
};
function collide(a, b) {
  const s1 = sep(a, b),
    e1 = E;
  if (s1 > 0) return null;
  const s2 = sep(b, a),
    e2 = E;
  if (s2 > 0) return null;
  const flip = s2 > s1 * 0.95 + 0.008,
    r = flip ? b : a,
    q = flip ? a : b,
    e = flip ? e2 : e1,
    nx = r.N[e * 2],
    ny = r.N[e * 2 + 1];
  let ie = 0,
    m = 1e9;
  for (let i = 0; i < 4; i++) {
    const d = q.N[i * 2] * nx + q.N[i * 2 + 1] * ny;
    if (d < m) {
      m = d;
      ie = i;
    }
  }
  const i2 = (ie + 1) % 4,
    f = (e + 1) % 4;
  let P = [
    [q.V[ie * 2], q.V[ie * 2 + 1]],
    [q.V[i2 * 2], q.V[i2 * 2 + 1]],
  ];
  const x0 = r.V[e * 2],
    y0 = r.V[e * 2 + 1],
    x1 = r.V[f * 2],
    y1 = r.V[f * 2 + 1],
    tx = -ny,
    ty = nx;
  for (const [ox, oy, sx, sy] of [
    [x0, y0, -tx, -ty],
    [x1, y1, tx, ty],
  ]) {
    const d0 = (P[0][0] - ox) * sx + (P[0][1] - oy) * sy,
      d1 = (P[1][0] - ox) * sx + (P[1][1] - oy) * sy;
    if (d0 > 0 && d1 > 0) return null;
    if (d0 > 0 || d1 > 0) {
      const u = d0 / (d0 - d1),
        c = [P[0][0] + (P[1][0] - P[0][0]) * u, P[0][1] + (P[1][1] - P[0][1]) * u];
      if (d0 > 0) P[0] = c;
      else P[1] = c;
    }
  }
  const R = [];
  for (let k = 0; k < 2; k++) {
    const s = (P[k][0] - x0) * nx + (P[k][1] - y0) * ny;
    if (s <= 0.012)
      R.push({
        x: P[k][0] - nx * s * 0.5,
        y: P[k][1] - ny * s * 0.5,
        s,
        nx: flip ? -nx : nx,
        ny: flip ? -ny : ny,
        id: (flip ? 64 : 0) + e * 16 + ie * 4 + k,
        pn: 0,
        pt: 0,
      });
  }
  return R.length ? R : null;
}
