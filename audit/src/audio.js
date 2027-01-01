// Everything is synthesised. The engine is a looped diesel cycle built sample by sample.
let C,
  M,
  MO,
  mus,
  on = true,
  noiseB,
  E = {};
const N = () => C.currentTime;
function diesel(sr) {
  // four seconds of six-cylinder idle: soft thumps, valve clatter, low rumble
  const L = sr * 4,
    b = C.createBuffer(1, L, sr),
    d = b.getChannelData(0),
    F = 15.5,
    n = Math.round(4 * F),
    amp = [1, 0.78, 0.92, 0.7, 0.96, 0.82];
  let lp = 0,
    l2 = 0;
  for (let k = 0; k < n; k++) {
    const s0 = Math.floor(((k + (Math.random() - 0.5) * 0.035) / n) * L),
      a = amp[k % 6] * (0.88 + Math.random() * 0.24),
      f0 = 58 + (k % 3) * 3;
    for (let i = 0; i < sr * 0.13; i++) {
      const t = i / sr,
        e = Math.exp(-t * 26) * Math.min(1, t * 420),
        v =
          a *
          e *
          (Math.sin(6.2832 * f0 * t * (1 - t * 1.6)) +
            0.42 * Math.sin(6.2832 * f0 * 2.03 * t) +
            0.16 * Math.sin(6.2832 * f0 * 3.9 * t));
      d[(s0 + i + L) % L] += v * 0.62;
    }
    for (let i = 0; i < sr * 0.02; i++) {
      const t = i / sr;
      d[(s0 + i + Math.floor(sr * 0.008) + L) % L] += (Math.random() * 2 - 1) * Math.exp(-t * 260) * 0.1 * a;
    }
  }
  for (let i = 0; i < L; i++) {
    lp += (Math.random() * 2 - 1 - lp) * 0.02;
    l2 += (lp - l2) * 0.05;
    d[i] += l2 * 2.2 * (1 + 0.4 * Math.sin((i / L) * 6.2832 * n));
  }
  let m = 0;
  for (let i = 0; i < L; i++) m = Math.max(m, Math.abs(d[i]));
  for (let i = 0; i < L; i++) d[i] = Math.tanh((d[i] / m) * 1.5) * 0.8;
  return b;
}
// old tractor: slow round strokes, every one swells and fades, nothing in it clicks
function putt(sr) {
  const L = sr * 4,
    b = C.createBuffer(1, L, sr),
    d = b.getChannelData(0),
    n = 28;
  let lp = 0,
    l2 = 0;
  for (let k = 0; k < n; k++) {
    const s0 = Math.floor((k / n) * L),
      a = [1, 0.74, 0.88, 0.7][k % 4] * (0.94 + Math.random() * 0.12),
      f = 86 + (k % 2) * 5;
    for (let i = 0; i < sr * 0.3; i++) {
      const t = i / sr,
        e = (t < 0.035 ? 0.5 - 0.5 * Math.cos((t / 0.035) * Math.PI) : 1) * Math.exp(-t * 13) * Math.min(1, (0.3 - t) * 20);
      d[(s0 + i) % L] +=
        a *
        e *
        (Math.sin(6.2832 * f * t * (1 - t * 0.5)) + 0.55 * Math.sin(6.2832 * f * 2 * t) + 0.26 * Math.sin(6.2832 * f * 3 * t));
    }
  }
  for (let i = 0; i < 2 * L; i++) {
    lp += (Math.random() * 2 - 1 - lp) * 0.02;
    l2 += (lp - l2) * 0.03;
    if (i >= L) d[i - L] += l2 * 1.6;
  }
  let m = 0;
  for (const v of d) m = Math.max(m, Math.abs(v));
  for (let i = 0; i < L; i++) d[i] = (d[i] / m) * 0.8;
  return b;
}
const loopNoise = (f, q, type = 'bandpass') => {
  const s = C.createBufferSource(),
    l = C.createBiquadFilter(),
    g = C.createGain();
  s.buffer = noiseB;
  s.loop = true;
  l.type = type;
  l.frequency.value = f;
  l.Q.value = q;
  g.gain.value = 0;
  s.connect(l).connect(g).connect(M);
  s.start();
  return { l, g };
};
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
let el = null;
const hushWav = () => {
  const n = 8000,
    b = new Uint8Array(44 + n),
    v = new DataView(b.buffer),
    w = (o, s) => [...s].forEach((c, i) => (b[o + i] = c.charCodeAt(0)));
  w(0, 'RIFF');
  v.setUint32(4, 36 + n, true);
  w(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  w(36, 'data');
  v.setUint32(40, n, true);
  b.fill(128, 44);
  let s = '';
  for (const q of b) s += String.fromCharCode(q);
  return 'data:audio/wav;base64,' + btoa(s);
};
for (const n of ['touchend', 'pointerup', 'click', 'keydown'])
  addEventListener(
    n,
    () => {
      if (C) sound.wake();
    },
    { capture: true, passive: true },
  );
const BF = {},
  LS = {};
let JS;
// Cache the game's own effects for the current vehicle. Schedule the synthesis
// synchronously into a private graph, then render asynchronously off the live bus.
const phoneFX = matchMedia('(pointer:coarse)').matches;
const fxCache = new Map(),
  voices = new Set();
let fxCar = -1;
function bakeFX(key, car, method, args, duration) {
  if (!C || !window.OfflineAudioContext || fxCache.has(key)) return;
  const live = C,
    bus = M;
  let offline;
  try {
    offline = new OfflineAudioContext(1, Math.ceil(live.sampleRate * duration), live.sampleRate);
    C = offline;
    M = offline.destination;
    const synth = Object.assign(Object.create(sound), { car, baking: true, hard: null, deck: null, dip: null });
    synth[method](...args);
  } catch {
    return;
  } finally {
    C = live;
    M = bus;
  }
  offline
    .startRendering()
    .then((buf) => {
      if (car === fxCar || car < 0) fxCache.set(key, buf);
    })
    .catch(() => {});
}
function primeFX(car) {
  if (!phoneFX || !C || car === fxCar) return;
  fxCar = car;
  fxCache.delete('hit');
  fxCache.delete('land');
  const list = [
    ['hit', car, 'boof', [1, 1], 1.45],
    ['land', car, 'boof', [1, 0], 1.45],
    ['coin', -1, 'coin', [0], 0.35],
    ['jump', -1, 'spring', [], 0.35],
  ];
  function work() {
    if (car !== fxCar || !list.length) return;
    try {
      bakeFX(...list.shift());
    } catch {}
    if (list.length) setTimeout(work, 24);
  }
  setTimeout(work, 0);
}
function playFX(key, rate = 1, gain = 1) {
  if (!C || !on || !sound.vs) return true;
  const buffer = fxCache.get(key);
  if (!buffer) return false;
  if (voices.size >= 12) {
    const oldest = voices.values().next().value;
    voices.delete(oldest);
    oldest.stop();
  }
  const source = C.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  let out = M;
  if (gain !== 1) {
    out = C.createGain();
    out.gain.value = gain;
    out.connect(M);
  }
  source.connect(out);
  voices.add(source);
  source.onended = () => {
    voices.delete(source);
    source.disconnect();
    if (out !== M) out.disconnect();
  };
  source.start();
  return true;
}
export const sound = {
  start() {
    this.wake();
    if (C) {
      C.resume();
      return;
    }
    try {
      C = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return;
    }
    M = C.createGain();
    M.gain.value = on ? 0.85 * this.vs : 0;
    const cp = C.createDynamicsCompressor();
    M.connect(cp).connect(C.destination);
    const sr = C.sampleRate;
    noiseB = C.createBuffer(1, sr * 2, sr);
    const d = noiseB.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    E.s = C.createBufferSource();
    E.s.buffer = diesel(sr);
    E.s.loop = true;
    E.f = C.createBiquadFilter();
    E.f.type = 'lowpass';
    E.f.frequency.value = 300;
    E.f.Q.value = 0.4;
    E.b = C.createBiquadFilter();
    E.b.type = 'lowshelf';
    E.b.frequency.value = 110;
    E.b.gain.value = 5;
    E.g = C.createGain();
    E.g.gain.value = 0;
    E.s.connect(E.f).connect(E.b).connect(E.g).connect(M);
    E.s.start();
    E.air = loopNoise(420, 0.5);
    E.tyre = loopNoise(260, 0.6, 'lowpass');
    E.sea = loopNoise(480, 0.3, 'lowpass');
    mus = C.createGain();
    mus.gain.value = this.vm * 0.5;
    const ml = C.createBiquadFilter();
    ml.type = 'lowpass';
    ml.frequency.value = 2600;
    MO = C.createGain();
    MO.gain.value = on ? 0.85 : 0;
    mus.connect(ml).connect(MO).connect(C.destination);
    this.next = N() + 0.3;
    this.bar = 0;
    primeFX(this.car || 0);
  },
  vm: 0.5,
  vs: 1,
  volume(m, s) {
    this.vm = m;
    this.vs = s;
    if (!C) return;
    mus?.gain.setTargetAtTime(m * 0.5, N(), 0.04);
    M.gain.setTargetAtTime(on ? 0.85 * s : 0, N(), 0.04);
  },
  toggle() {
    on = !on;
    if (M) {
      M.gain.setTargetAtTime(on ? 0.85 * this.vs : 0, N(), 0.05);
      MO?.gain.setTargetAtTime(on ? 0.85 : 0, N(), 0.05);
    }
    return on;
  },
  hush(h) {
    if (h) el?.pause();
    if (C) h ? C.suspend() : C.resume().catch(() => {});
  },
  // iPhone: the ring switch mutes Web Audio, unless the page is also playing an ordinary (here: silent) track; and after a call or a switch of apps the sound has to be woken by a touch
  wake() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch {}
    if (IOS) {
      if (!el) {
        el = document.createElement('audio');
        el.loop = true;
        el.setAttribute('playsinline', '');
        el.preload = 'auto';
        el.disableRemotePlayback = true;
        el.src = hushWav();
      }
      if (el.paused) el.play().catch(() => {});
    }
    if (C && C.state !== 'running') C.resume().catch(() => {});
  },
  // k = vehicle: every one mixes the motor loop, two oscillators and air in its own way
  voice(k, v, gas, boost, t) {
    const V = (E.v ||= (() => {
        const f = C.createBiquadFilter(),
          g = C.createGain(),
          am = C.createGain(),
          o = [0, 1].map(() => {
            const q = C.createOscillator(),
              a = C.createGain();
            a.gain.value = 0;
            q.connect(a).connect(f);
            q.start();
            return [q, a];
          }),
          l = C.createOscillator(),
          lg = C.createGain();
        l.type = 'sine';
        l.frequency.value = 6;
        lg.gain.value = 0;
        l.connect(lg);
        lg.connect(o[0][0].detune);
        lg.connect(o[1][0].detune);
        const b = C.createBufferSource(),
          bf = C.createBiquadFilter(),
          bg = C.createGain();
        b.buffer = noiseB;
        b.loop = true;
        bf.type = 'lowpass';
        bg.gain.value = 0;
        b.connect(bf).connect(bg).connect(M);
        b.start();
        f.type = 'lowpass';
        g.gain.value = 0;
        am.gain.value = 1;
        f.connect(am).connect(g).connect(M);
        return { f, g, o, l, lg, bf, bg, am, k: -1, n: 0, c: 0 };
      })()),
      s = Math.min(1.4, v / 14),
      T1 = (p, x, d = 0.12) => p.setTargetAtTime(x, t, d);
    const D = [
      null,
      ['triangle', 'sine', 190, 1.5, 0.05, 1500, 5, 6],
      ['triangle', 'sine', 86, 1.5, 0.03, 420, 0, 0],
      ['sawtooth', 'triangle', 52, 1.01, 0.06, 300, 4, 22],
      ['sawtooth', 'sine', 60, 0.5, 0.02, 260, 0, 0],
      ['sine', 'sine', 74, 1.5, 0.05, 420, 0.35, 9],
      ['sine', 'triangle', 262, 1.5, 0.022, 2200, 5, 10],
      ['triangle', 'sine', 98, 2, 0.03, 900, 0, 0],
      ['square', 'sawtooth', 110, 1.5, 0.018, 1300, 9, 8],
      null,
      null,
      ['triangle', 'sine', 172, 1.5, 0.034, 1100, 7, 10],
      ['triangle', 'sine', 48, 1.5, 0.095, 330, 2.4, 16],
      ['sawtooth', 'triangle', 47, 2, 0.046, 340, 23, 60],
      null,
      null,
      null,
      ['sine', 'triangle', 220, 1.5, 0.04, 900, 2.6, 26],
      ['triangle', 'square', 88, 1.5, 0.03, 620, 7, 18],
      ['sine', 'sine', 156, 1.504, 0.062, 1200, 4.6, 34],
    ][k];
    if (V.k !== k) {
      V.k = k;
      if (D) {
        V.o[0][0].type = D[0];
        V.o[1][0].type = D[1];
      }
    }
    if (k === 2 && !V.p) {
      V.p = C.createBufferSource();
      V.p.buffer = putt(C.sampleRate);
      V.p.loop = true;
      V.pg = C.createGain();
      V.pg.gain.value = 0;
      V.p.connect(V.pg).connect(M);
      V.p.start();
    }
    if (V.p) {
      T1(V.pg.gain, k === 2 ? 0.3 + gas * 0.08 + Math.min(1, s) * 0.05 : 0);
      T1(V.p.playbackRate, 0.92 + s * 0.62 + gas * 0.08 + boost * 0.25, 0.2);
    }
    if (!D) {
      if (V.p) T1(V.pg.gain, 0);
      T1(V.g.gain, 0);
      T1(V.bg.gain, 0);
      return 1;
    }
    const p =
      D[2] *
      (1 +
        s * [0, 1.5, 0.7, 0.55, 0.6, 1.1, 0.5, 1.2, 1.6, 0, 0, 1.1, 0.7, 0.6, 0, 0, 0, 0.8, 1.0, 0.9][k] +
        boost * 0.25 +
        gas * 0.06);
    T1(V.o[0][0].frequency, p);
    T1(V.o[1][0].frequency, p * D[3]);
    T1(V.o[0][1].gain, 0.7, 0.05);
    T1(V.o[1][1].gain, 0.45, 0.05);
    V.l.frequency.value = D[6] || 1;
    V.lg.gain.value = D[7];
    T1(V.f.frequency, D[5] * (1 + s * 0.8));
    T1(V.g.gain, D[4] * (0.35 + 0.65 * Math.min(1, s * 2.2) + gas * 0.15));
    T1(
      V.bg.gain,
      [
        0,
        0.03 + s * 0.06,
        0,
        0,
        0.05 + s * 0.16 + boost * 0.16,
        0.01 + s * 0.05,
        0.004,
        0.004,
        0.006,
        0,
        0,
        0.006,
        0.012,
        0.004,
        0,
        0,
        0,
        0.005,
        0.005,
        0.012 + s * 0.03,
      ][k],
    );
    T1(
      V.bf.frequency,
      [
        0,
        2600,
        400,
        300,
        520 + s * 900 + boost * 1500,
        380 + s * 700,
        1800,
        1200,
        1500,
        400,
        400,
        1400,
        300,
        500,
        400,
        400,
        400,
        1500,
        900,
        900 + s * 900,
      ][k],
    );
    // rhythmic parts: dino steps, bells of the unicorn, music box of the van, robot chirps
    if (t > V.n && v > 0.6) {
      V.c++;
      const c = V.c;
      if (k === 3) {
        V.n = t + Math.max(0.2, 0.52 - s * 0.26);
        this.tone(66, 0.13, 'sine', 0.2, 0, 38);
        this.noise(0.06, 200, 0.08, 0, 1, 'lowpass');
      } else if (k === 11) {
        V.n = t + 0.55 + Math.random() * 1.5;
        this.tone(430 + Math.random() * 120, 0.07, 'triangle', 0.05, 0, 620);
      } else if (k === 12) {
        V.n = t + Math.max(0.26, 0.6 - s * 0.28);
        this.tone(58, 0.22, 'sine', 0.34, 0, 32);
        this.noise(0.1, 150, 0.16, 0, 0.8, 'lowpass');
      } else if (k === 17) {
        V.n = t + Math.max(0.22, 0.62 - s * 0.3);
        this.tone(
          [392, 523, 440, 587, 494, 659][c % 6] * (1 + Math.random() * 0.02),
          0.16,
          'sine',
          0.045,
          0,
          [784, 698, 880, 784][c % 4],
        );
      } else if (k === 18) {
        V.n = t + Math.max(0.09, 0.22 - s * 0.1);
        this.tone(170 + (c % 4) * 26, 0.05, 'triangle', 0.07, 0, 120);
      } else if (k === 6) {
        V.n = t + Math.max(0.13, 0.4 - s * 0.2);
        this.tone([1047, 1319, 1568, 2093, 1760, 1568][c % 6], 0.34, 'sine', 0.03);
        this.noise(0.03, 1500, 0.035, 0, 4);
      } else if (k === 8) {
        V.n = t + 0.5 + Math.random() * 1.1;
        this.tone(620 + Math.random() * 500, 0.06, 'square', 0.016, 0, 900 + Math.random() * 500);
      } else if (k === 5) {
        const f = [196, 247, 294, 370, 294, 247][c % 6] * (1 + s * 0.35);
        V.n = t + Math.max(0.3, 0.72 - s * 0.36);
        this.tone(f, 0.42, 'sine', 0.022, 0, f * 1.26);
      } else V.n = t + 9;
    }
    return [1, 0.3, 0.1, 0.3, 0.22, 0, 0.16, 0.42, 0.34, 1, 1, 0.36, 0.3, 0.26, 1, 1, 1, 0.14, 0.3, 0][k] ?? 1;
  },
  engine(v, gas, boost, sea, car = 0) {
    if (!C || !E.s) return;
    if (phoneFX && car === this.car && N() < this.engineAt) return;
    this.engineAt = N() + 0.029;
    this.car = car;
    primeFX(car);
    const vk = this.voice(car, v, gas, boost, N()),
      vr = [1, 1.25, 0.62, 0.7, 0.6, 1.4, 1.35, 1.3, 1.15, 0.74, 0.86, 1.3, 0.72, 1.12, 0.8, 1.05, 0.92, 1.4, 1.1, 1][car] ?? 1;
    const t = N(),
      gear = v < 3.2 ? v / 3.2 : v < 7 ? 0.32 + ((v - 3.2) / 3.8) * 0.68 : 0.42 + ((v - 7) / 8) * 0.6,
      r = 0.82 + gear * 0.72 + gas * 0.1 + boost * 0.3;
    E.s.playbackRate.setTargetAtTime(r * vr, t, 0.16);
    E.f.frequency.setTargetAtTime(230 + gear * 260 + gas * 330 + boost * 500, t, 0.12);
    E.g.gain.setTargetAtTime((0.34 + gas * 0.2 + boost * 0.1) * vk, t, 0.1);
    E.air.g.gain.setTargetAtTime(gas * 0.02 + boost * 0.07, t, 0.2);
    E.air.l.frequency.setTargetAtTime(500 + gear * 900 + boost * 1500, t, 0.2);
    E.tyre.g.gain.setTargetAtTime(Math.min(0.085, v * 0.008), t, 0.15);
    E.sea.g.gain.setTargetAtTime(sea * 0.06 * (1 + 0.5 * Math.sin(t * 0.8)), t, 0.4);
  },
  tone(f, t = 0.15, type = 'sine', g = 0.2, when = 0, f2, out) {
    if (!C) return;
    const o = C.createOscillator(),
      a = C.createGain(),
      s = N() + when;
    o.type = type;
    o.frequency.setValueAtTime(f, s);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + t);
    a.gain.setValueAtTime(0, s);
    a.gain.linearRampToValueAtTime(g, s + 0.012);
    a.gain.exponentialRampToValueAtTime(0.001, s + t);
    o.connect(a).connect(out || M);
    o.start(s);
    o.stop(s + t + 0.05);
  },
  noise(t = 0.2, f = 1200, g = 0.2, when = 0, q = 1, type = 'bandpass') {
    if (!C) return;
    const b = C.createBufferSource(),
      a = C.createGain(),
      l = C.createBiquadFilter(),
      s = N() + when;
    b.buffer = noiseB;
    b.loop = true;
    l.type = type;
    l.frequency.value = f;
    l.Q.value = q;
    a.gain.setValueAtTime(g, s);
    a.gain.exponentialRampToValueAtTime(0.001, s + t);
    b.connect(l).connect(a).connect(M);
    b.start(s, Math.random());
    b.stop(s + t);
  },
  // every vehicle has a voice of its own: some hold while the button is down, some play a short call
  horn(d, k = 0, again = 0) {
    if (!C) return;
    if (!d && this.hr) {
      clearInterval(this.hr);
      this.hr = 0;
    }
    if (d && !again && !this.hr) {
      const T = [0, 0.34, 0, 0.74, 0, 0, 0.6, 0, 0.5, 0, 0, 0.74, 1.72, 0.76, 0, 0, 0, 0.7, 0.6, 0][k];
      if (T) this.hr = setInterval(() => this.horn(1, k, 1), T * 1000);
    }
    const P = 'triangle',
      Q = 'sine',
      W = 'sawtooth';
    if (!d) {
      if (this.h) {
        const t = N();
        for (const [o, a] of this.h) {
          a.gain.cancelScheduledValues(t);
          a.gain.setTargetAtTime(0, t, 0.06);
          o.stop(t + 0.5);
        }
        this.h = null;
      }
      return;
    }
    if (this.h) return;
    if ([3, 6, 8, 11, 12, 13, 17, 18].includes(k)) {
      if (N() < (this.hw || 0) - 0.3) return;
    }
    // held: [note, wave, loudness], muffling, how the note begins, trembling [per second, cents]
    const hold = (F, lp, from = 1, lfo, att = 0.025) => {
      const t = N(),
        l = C.createBiquadFilter();
      l.type = 'lowpass';
      l.frequency.setValueAtTime(lp * 0.45, t);
      l.frequency.linearRampToValueAtTime(lp, t + 0.09);
      l.connect(M);
      this.h = F.map(([f, w, g]) => {
        const o = C.createOscillator(),
          a = C.createGain();
        o.type = w;
        o.frequency.setValueAtTime(f * from, t);
        o.frequency.exponentialRampToValueAtTime(f, t + 0.11);
        a.gain.setValueAtTime(0, t);
        a.gain.setTargetAtTime(g, t, att);
        o.connect(a).connect(l);
        o.start();
        return [o, a];
      });
      if (lfo) {
        const o = C.createOscillator(),
          a = C.createGain();
        o.frequency.value = lfo[0];
        a.gain.value = lfo[1];
        o.connect(a);
        for (const q of this.h) a.connect(q[0].detune);
        o.start();
        this.h.push([o, a]);
      }
    };
    if (k === 0)
      hold(
        [
          [147, W, 0.11],
          [185, W, 0.1],
          [220, W, 0.1],
          [147.8, W, 0.07],
        ],
        1150,
        0.93,
      ); // big lorry: a deep three-note air horn
    else if (k === 9)
      hold(
        [
          [104, W, 0.13],
          [131, W, 0.1],
          [156, W, 0.07],
          [52, P, 0.16],
        ],
        760,
        0.9,
      ); // bulldozer: the deepest one
    else if (k === 1) {
      for (const w of [0, 0.17]) {
        this.tone(740, 0.12, P, 0.24, w, 760);
        this.tone(1480, 0.1, Q, 0.07, w);
      }
      this.hw = N() + 0.3;
    } // little vacuum: pip-pip
    else if (k === 2)
      hold(
        [
          [196, W, 0.13],
          [98, P, 0.16],
          [294, 'square', 0.035],
        ],
        820,
        0.8,
        [6.5, 22],
        0.04,
      ); // tractor: a hoarse old "toooot"
    else if (k === 3) {
      this.growl(1.05, 0.95);
      this.tone(210, 0.9, W, 0.055, 0.02, 92);
      this.hw = N() + 0.95;
    } // dinosaur roars
    else if (k === 4)
      hold(
        [
          [520, P, 0.16],
          [522, W, 0.035],
        ],
        1900,
        0.55,
        [1.1, 420],
        0.05,
      ); // rocket: a slow siren
    else if (k === 5)
      hold(
        [
          [660, Q, 0.16],
          [990, Q, 0.05],
        ],
        3000,
        1.6,
        [5.5, 130],
        0.06,
      ); // saucer: a singing wobble
    else if (k === 6) {
      [
        [523, 0],
        [659, 0.11],
        [784, 0.22],
        [1047, 0.33],
        [1319, 0.46],
      ].forEach(([f, w], i) => {
        this.tone(f, i > 3 ? 0.7 : 0.28, P, 0.17, w);
        this.tone(f * 2, i > 3 ? 0.6 : 0.2, Q, 0.06, w);
      });
      this.hw = N() + 0.75;
    } // unicorn: a magic run upwards
    else if (k === 7)
      hold(
        [
          [587, P, 0.15],
          [740, P, 0.1],
          [1174, Q, 0.03],
        ],
        2400,
        0.94,
        0,
        0.02,
      ); // ice cream van: one friendly toot
    else if (k === 10)
      hold(
        [
          [165, W, 0.12],
          [247, W, 0.1],
          [82, P, 0.15],
        ],
        900,
        0.88,
      ); // crane: a low site horn
    else if (k === 11) {
      [
        [0, 560, 700],
        [0.13, 620, 520],
        [0.27, 640, 820],
        [0.42, 900, 1180],
      ].forEach(([w, f, g], i) => {
        this.tone(f, i === 3 ? 0.34 : 0.09, W, 0.1, w, g);
        this.tone(f * 1.5, i === 3 ? 0.3 : 0.07, P, 0.07, w, g * 1.4);
      });
      this.hw = N() + 0.72;
    } // hen: ko-ko-ko-kee!
    else if (k === 12) {
      [
        [0, 0.62, 92, 58, 0.5],
        [0.66, 0.26, 104, 66, 0.42],
        [0.96, 0.26, 98, 60, 0.4],
        [1.26, 0.44, 88, 46, 0.46],
      ].forEach(([w, t, f, g, p]) => {
        this.syl(f, g, t, 250, 420, p, w, { vib: 23, dep: 0.16, q: 1.7 });
        this.syl(f * 1.5, g * 1.5, t * 0.9, 180, 300, p * 0.7, w, { vib: 19, dep: 0.12, q: 2 });
        this.tone(f * 0.5, t, Q, 0.34, w, g * 0.5);
        this.noise(t * 0.8, 210, 0.14, w, 0.8, 'lowpass');
      });
      this.hw = N() + 1.7;
    } // hippo: a deep bellow and three heavy grunts
    else if (k === 13) {
      this.tone(520, 0.2, W, 0.06, 0, 860);
      this.tone(860, 0.46, W, 0.07, 0.18, 470);
      this.tone(1040, 0.2, P, 0.09, 0, 1700);
      this.tone(1700, 0.46, P, 0.08, 0.18, 930);
      this.hw = N() + 0.72;
    } // cat: meow
    else if (k === 14)
      hold(
        [
          [131, W, 0.12],
          [196, W, 0.1],
          [262, W, 0.07],
          [65, P, 0.12],
        ],
        980,
        0.92,
      ); // front loader
    else if (k === 15)
      hold(
        [
          [233, W, 0.1],
          [294, W, 0.09],
          [349, P, 0.08],
        ],
        1500,
        0.94,
      ); // side loader
    else if (k === 16)
      hold(
        [
          [175, W, 0.11],
          [220, W, 0.1],
          [262, W, 0.08],
          [176, W, 0.06],
        ],
        1250,
        0.93,
      ); // rear loader
    else if (k === 17) {
      [
        [0, 620, 980],
        [0.14, 740, 1180],
        [0.28, 880, 1500],
        [0.44, 1250, 700],
      ].forEach(([w, f, g]) => {
        this.tone(f, 0.16, Q, 0.2, w, g);
        this.tone(f * 2, 0.1, P, 0.05, w, g * 2);
      });
      this.hw = N() + 0.68;
    } // jellyfish: bloop-bloop-bloop
    else if (k === 18) {
      for (const w of [0, 0.26]) {
        this.syl(300, 520, 0.2, 700, 1900, 0.26, w, { vib: 31, dep: 0.14, q: 3 });
        this.tone(1200, 0.09, P, 0.08, w + 0.1, 1900);
      }
      this.hw = N() + 0.58;
    } // caterpillar: a chirpy wheep
    else if (k === 19)
      hold(
        [
          [392, Q, 0.15],
          [494, Q, 0.11],
          [587, Q, 0.1],
          [1175, Q, 0.03],
        ],
        3200,
        0.5,
        [3.2, 60],
        0.08,
      ); // the great saucer: a space chord that glides up
    else {
      [
        [440, 660, 0],
        [880, 587, 0.16],
        [494, 988, 0.32],
      ].forEach(([a, b, w]) => {
        this.tone(a, 0.13, 'square', 0.085, w, b);
        this.tone(a / 2, 0.13, P, 0.12, w, b / 2);
      });
      this.hw = N() + 0.5;
    }
  }, // robot: bip-bup-beep
  purr() {
    if (!C) return;
    const s = N(),
      t = 0.95,
      o = C.createOscillator(),
      l = C.createOscillator(),
      lg = C.createGain(),
      am = C.createGain(),
      f = C.createBiquadFilter(),
      a = C.createGain();
    o.type = 'sawtooth';
    o.frequency.value = 58 + Math.random() * 4;
    l.type = 'sine';
    l.frequency.value = 24;
    lg.gain.value = 0.55;
    am.gain.value = 0.5;
    l.connect(lg).connect(am.gain);
    f.type = 'lowpass';
    f.frequency.value = 420;
    a.gain.setValueAtTime(0, s);
    a.gain.linearRampToValueAtTime(0.16, s + 0.2);
    a.gain.linearRampToValueAtTime(0.13, s + 0.6);
    a.gain.linearRampToValueAtTime(0, s + t);
    o.connect(am).connect(f).connect(a).connect(M);
    for (const q of [o, l]) {
      q.start(s);
      q.stop(s + t + 0.05);
    }
    this.noise(t * 0.8, 300, 0.025, 0, 0.7, 'lowpass');
  },
  yawn() {
    this.syl(105, 168, 0.55, 260, 620, 0.22, 0, { vib: 7, dep: 0.02, q: 1.6 });
    this.syl(168, 74, 0.95, 620, 240, 0.26, 0.5, { vib: 9, dep: 0.03, q: 1.6 });
    this.noise(1.1, 520, 0.05, 0.2, 0.6);
  },
  burp() {
    this.syl(96, 52, 0.62, 380, 210, 0.55, 0, { vib: 31, dep: 0.22, q: 1.5 });
    this.syl(140, 70, 0.5, 520, 260, 0.3, 0.03, { vib: 27, dep: 0.25, q: 1.8 });
    this.noise(0.35, 240, 0.22, 0.02, 0.8, 'lowpass');
    this.tone(900, 0.08, 'sine', 0.08, 0.62, 1500);
  },
  beep() {
    this.tone(980, 0.22, 'square', 0.03);
  },
  pop(k = 0) {
    this.tone(420 + k * 60, 0.12, 'sine', 0.2, 0, 820 + k * 60);
  },
  coin(k = 0) {
    if (phoneFX && !this.baking && playFX('coin', Math.pow(2, Math.min(k, 14) / 12))) return;
    const f = 880 * Math.pow(2, Math.min(k, 14) / 12);
    this.tone(f, 0.09, 'triangle', 0.15);
    this.tone(f * 1.5, 0.22, 'sine', 0.13, 0.06);
  },
  hydra(t = 0.8) {
    this.tone(95, t, 'sawtooth', 0.022, 0, 150);
    this.noise(t, 700, 0.035);
  },
  hiss() {
    this.noise(0.45, 3200, 0.09, 0, 0.5);
  },
  crack() {
    for (let i = 0; i < 6; i++) {
      this.noise(0.035 + Math.random() * 0.04, 900 + Math.random() * 1900, 0.2, i * 0.028 + Math.random() * 0.02, 2.2);
      this.tone(210 + Math.random() * 260, 0.05, 'triangle', 0.1, i * 0.03, 90);
    }
    this.tone(120, 0.16, 'sine', 0.22, 0, 60);
  },
  glass(p = 1) {
    for (let i = 0; i < 9; i++) {
      const f = 1500 + Math.random() * 3200;
      this.tone(f, 0.16 + Math.random() * 0.3, 'sine', 0.075 * p, i * 0.022 + Math.random() * 0.03);
      this.tone(f * 2.71, 0.07, 'sine', 0.03 * p, i * 0.022);
    }
    this.noise(0.13, 5200, 0.16 * p, 0, 0.8);
    this.thud(0.6 * p);
  },
  crush(p = 1) {
    this.tone(72, 0.34, 'sine', 0.42 * p, 0, 34);
    this.noise(0.2, 320, 0.34 * p, 0, 0.8, 'lowpass');
    for (let i = 0; i < 5; i++) this.noise(0.05, 900 + Math.random() * 1700, 0.16 * p, 0.02 + i * 0.035, 3);
  },
  spring() {
    if (phoneFX && !this.baking && playFX('jump')) return;
    this.tone(180, 0.26, 'triangle', 0.22, 0, 620);
    this.tone(360, 0.22, 'sine', 0.1, 0.02, 1240);
  },
  clatter() {
    for (let i = 0; i < 4; i++) {
      this.noise(0.07, 700 + Math.random() * 2200, 0.14, i * 0.05 + Math.random() * 0.04, 3);
      this.tone(170 + Math.random() * 300, 0.08, 'triangle', 0.08, i * 0.06);
    }
  },
  thud(g = 1) {
    this.tone(95, 0.22, 'sine', 0.32 * g, 0, 45);
    this.noise(0.12, 260, 0.18 * g);
  },
  splat() {
    this.noise(0.25, 500, 0.35, 0, 0.7, 'lowpass');
    this.tone(240, 0.2, 'sine', 0.15, 0, 80);
  },
  splash() {
    this.noise(0.5, 1300, 0.22, 0, 0.4);
    this.noise(0.3, 420, 0.2, 0.03, 0.6, 'lowpass');
  },
  water() {
    this.noise(0.18, 2600, 0.05, 0, 0.6);
  },
  door() {
    this.noise(0.08, 500, 0.2);
    this.tone(130, 0.09, 'triangle', 0.16);
  },
  step() {
    this.noise(0.04, 700, 0.05);
  },
  boing() {
    this.tone(200, 0.3, 'sine', 0.2, 0, 520);
  },
  turbo() {
    this.noise(0.9, 900, 0.16, 0, 0.5);
    this.tone(90, 0.7, 'sawtooth', 0.08, 0, 260);
  },
  sparkle() {
    [1319, 1568, 2093].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.07, i * 0.07));
  },
  buy() {
    [659, 880, 1175, 1568].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.14, i * 0.08));
  },
  no() {
    this.tone(220, 0.16, 'triangle', 0.14);
    this.tone(175, 0.22, 'triangle', 0.14, 0.13);
  },
  meow(k = 0) {
    if (!C) return;
    const o = C.createOscillator(),
      a = C.createGain(),
      l = C.createBiquadFilter(),
      s = N(),
      p = 1 + (k % 5) * 0.11;
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(520 * p, s);
    o.frequency.linearRampToValueAtTime(830 * p, s + 0.14);
    o.frequency.exponentialRampToValueAtTime(470 * p, s + 0.5);
    l.type = 'bandpass';
    l.Q.value = 3.2;
    l.frequency.setValueAtTime(900, s);
    l.frequency.linearRampToValueAtTime(1900, s + 0.16);
    l.frequency.exponentialRampToValueAtTime(800, s + 0.5);
    a.gain.setValueAtTime(0, s);
    a.gain.linearRampToValueAtTime(0.3, s + 0.06);
    a.gain.setValueAtTime(0.26, s + 0.26);
    a.gain.exponentialRampToValueAtTime(0.001, s + 0.55);
    o.connect(l).connect(a).connect(M);
    o.start(s);
    o.stop(s + 0.6);
  },
  bark() {
    for (const w of [0, 0.22]) {
      this.tone(330, 0.1, 'sawtooth', 0.13, w, 170);
      this.noise(0.07, 900, 0.12, w, 1.5);
    }
  }, // knocks: a dirty punch for all, and then what this very car is made of
  punch(p, lo = 1, dirt = 1) {
    if (!C) return;
    const bus = (this.hard ||= (() => {
      const s = C.createWaveShaper(),
        c = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) {
        const x = i / 511.5 - 1;
        c[i] = Math.tanh(x * 3.4);
      }
      s.curve = c;
      const l = C.createBiquadFilter(),
        g = C.createGain();
      const hp = C.createBiquadFilter(),
        md = C.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 135;
      md.type = 'peaking';
      md.frequency.value = 620;
      md.Q.value = 0.7;
      md.gain.value = 7;
      l.type = 'lowpass';
      l.frequency.value = 4600;
      g.gain.value = 0.95;
      s.connect(hp).connect(md).connect(l).connect(g).connect(M);
      return s;
    })());
    this.tone(290 * lo, 0.2, 'sine', 1.1 * p, 0, 70 * lo, bus);
    this.tone(118 * lo, 0.26, 'sine', 0.6 * p, 0.01, 52 * lo, bus);
    this.tone(560 * lo, 0.08, 'square', 0.4 * p * dirt, 0, 150, bus);
    this.tone(88 * lo, 0.22, 'sine', 0.34 * p, 0, 46);
    this.noise(0.07, 2600, 0.95 * p * dirt, 0, 0.5, 'lowpass');
    this.noise(0.2, 750, 0.85 * p, 0.012, 0.8, 'lowpass');
  },
  ring(F, t, g, when = 0, type = 'triangle') {
    F.forEach((f, i) =>
      this.tone(
        f * (1 + (Math.random() - 0.5) * 0.02),
        t * (1 - i * 0.09),
        i % 2 ? 'sine' : type,
        g / (1 + i * 0.35),
        when + i * 0.004,
        f * 0.985,
      ),
    );
  },
  rattle(n, f, g, span) {
    for (let i = 0; i < n; i++)
      this.noise(
        0.035 + Math.random() * 0.04,
        f * (0.7 + Math.random() * 0.8),
        g * (1 - (i / n) * 0.7),
        0.04 + (i / n) * span + Math.random() * 0.03,
        3.5,
      );
  },
  growl(p, t = 0.5) {
    if (!C) return;
    const s = N(),
      o = C.createOscillator(),
      o2 = C.createOscillator(),
      l = C.createOscillator(),
      lg = C.createGain(),
      f = C.createBiquadFilter(),
      a = C.createGain();
    o.type = 'sawtooth';
    o2.type = 'square';
    o.frequency.setValueAtTime(150, s);
    o.frequency.linearRampToValueAtTime(190, s + t * 0.25);
    o.frequency.exponentialRampToValueAtTime(62, s + t);
    o2.frequency.setValueAtTime(76, s);
    o2.frequency.exponentialRampToValueAtTime(41, s + t);
    l.type = 'sawtooth';
    l.frequency.value = 27;
    lg.gain.value = 0.45;
    f.type = 'bandpass';
    f.Q.value = 1.3;
    f.frequency.setValueAtTime(420, s);
    f.frequency.linearRampToValueAtTime(980, s + t * 0.3);
    f.frequency.exponentialRampToValueAtTime(300, s + t);
    a.gain.setValueAtTime(0, s);
    a.gain.linearRampToValueAtTime(0.85 * p, s + 0.04);
    a.gain.exponentialRampToValueAtTime(0.001, s + t);
    const am = C.createGain();
    am.gain.value = 0.6;
    l.connect(lg).connect(am.gain);
    o.connect(f);
    o2.connect(f);
    f.connect(am).connect(a).connect(M);
    for (const q of [o, o2, l]) {
      q.start(s);
      q.stop(s + t + 0.05);
    }
    this.noise(t * 0.7, 700, 0.22 * p, 0.03, 1);
  },
  neigh(p) {
    if (!C) return;
    const s = N() + 0.05,
      t = 0.62,
      o = C.createOscillator(),
      l = C.createOscillator(),
      lg = C.createGain(),
      f = C.createBiquadFilter(),
      a = C.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(760, s);
    o.frequency.linearRampToValueAtTime(1180, s + 0.1);
    o.frequency.exponentialRampToValueAtTime(430, s + t);
    l.frequency.setValueAtTime(17, s);
    l.frequency.linearRampToValueAtTime(11, s + t);
    lg.gain.value = 95;
    l.connect(lg).connect(o.frequency);
    f.type = 'bandpass';
    f.frequency.value = 1500;
    f.Q.value = 1.1;
    a.gain.setValueAtTime(0, s);
    a.gain.linearRampToValueAtTime(0.34 * p, s + 0.05);
    a.gain.exponentialRampToValueAtTime(0.001, s + t);
    o.connect(f).connect(a).connect(M);
    for (const q of [o, l]) {
      q.start(s);
      q.stop(s + t + 0.05);
    }
  },
  // p = force, hit = ran into something (otherwise came down on the wheels)
  // eight different ends for a knock, dealt like cards: the same one never comes twice running
  tail(p) {
    const L = 8;
    if (!this.deck?.length) {
      const last = this.lastT;
      this.deck = Array.from({ length: L }, (_, i) => i).sort(() => Math.random() - 0.5);
      if (this.deck.at(-1) === last) this.deck.unshift(this.deck.pop());
    }
    const n = (this.lastT = this.deck.pop()),
      r = Math.random,
      B = this.hard;
    if (n === 0) {
      this.ring([98, 197, 311, 502, 760], 1.0, 0.3 * p, 0.01, 'sine');
      this.tone(66, 0.5, 'sine', 0.5 * p, 0, 40, B);
    } // a hollow barrel
    else if (n === 1) {
      for (let i = 0; i < 4; i++) {
        const w = 0.1 + i * (0.13 - i * 0.018);
        this.tone(420 - i * 30, 0.09, 'triangle', 0.3 * p * (1 - i * 0.2), w, 240);
        this.noise(0.05, 1500, 0.26 * p * (1 - i * 0.2), w, 1.4);
      }
    } // something bounces away
    else if (n === 2) {
      this.tone(150, 0.55, 'sawtooth', 0.16 * p, 0.03, 420, B);
      this.tone(90, 0.5, 'sine', 0.22 * p, 0.03, 300);
    } // a spring: b-doing
    else if (n === 3) {
      for (let i = 0; i < 9; i++)
        this.noise(0.03, 3200 + r() * 3200, 0.34 * p * (1 - i * 0.07), 0.03 + i * 0.045 + r() * 0.02, 5);
    } // cutlery
    else if (n === 4) {
      this.noise(0.5, 340, 0.8 * p, 0.01, 0.5, 'lowpass');
      this.tone(58, 0.6, 'sine', 0.62 * p, 0, 34, B);
    } // deep and soft
    else if (n === 5) {
      this.ring([1240, 1866, 2790], 1.1, 0.11 * p, 0.02, 'sine');
      this.tone(330, 0.12, 'square', 0.1 * p, 0.01, 180, B);
    } // a hub cap rings
    else if (n === 6) {
      this.tone(520, 0.28, 'square', 0.1 * p, 0.02, 130, B);
      this.tone(1100, 0.22, 'sawtooth', 0.06 * p, 0.05, 300, B);
      this.noise(0.22, 1100, 0.34 * p, 0.03, 1.2);
    } // a scrape
    else {
      for (const w of [0, 0.15]) {
        this.tone(170, 0.15, 'sine', 0.55 * p, w, 74, B);
        this.noise(0.06, 800, 0.5 * p, w, 1, 'lowpass');
      }
    } // ba-boom
    return n;
  },
  boof(p = 1, hit = 0) {
    if (!C) return;
    p = Math.min(1.25, p);
    if (phoneFX && !this.baking) {
      const key = hit ? 'hit' : 'land';
      if (N() < this[key + 'Until']) return;
      this[key + 'Until'] = N() + 0.055;
      if (playFX(key, 0.94 + Math.random() * 0.12, p)) {
        this.dip?.();
        return;
      }
    }
    if (hit) this.tail(p * (0.8 + Math.random() * 0.3));
    const V0 = 0.86 + Math.random() * 0.3;
    const k = this.car || 0,
      r = Math.random;
    this.dip?.();
    if (k === 19) {
      this.ring([392, 523, 784, 1175, 1568], 1.2, 0.2 * p, 0.0, 'sine');
      this.tone(900, 0.5, 'sine', 0.22 * p, 0, 160);
      this.punch(p * 0.45, 1.3 * V0, 0.5);
      if (hit) this.rattle(5, 5200, 0.14 * p, 0.3);
    } else if (k === 17) {
      this.punch(p * 0.6, 1.25 * V0, 0.5);
      for (const w of [0, 0.12, 0.22]) this.tone(190 + w * 300, 0.22, 'sine', 0.34 * p * (1 - w * 2), w, 420);
    } else if (k === 12) {
      this.punch(p * 1.1, 0.62 * V0, 0.5);
      this.tone(52, 0.75, 'sine', 0.95 * p, 0, 24);
      this.tone(38, 0.9, 'triangle', 0.5 * p, 0.03, 22);
      this.noise(0.5, 190, 0.9 * p, 0.01, 0.6, 'lowpass');
      this.syl(120, 62, 0.34, 260, 420, 0.34 * p, 0.1, { vib: 24, dep: 0.15, q: 1.8 });
    } else if (k === 3) {
      this.punch(p * 0.95, 0.82 * V0, 0.6);
      this.noise(0.16, 420, 0.6 * p, 0.02, 0.7, 'lowpass');
      this.growl(p * (hit ? 1 : 0.7), hit ? 0.62 : 0.42);
    } else if (k === 4) {
      this.punch(p * 1.05, 0.9 * V0, 1.1);
      this.ring([233, 611, 1127, 1740], 0.85, 0.2 * p, 0.01);
      this.noise(0.55, 4200, 0.2 * p, 0.04, 0.6);
      if (hit) {
        this.tone(2300, 0.5, 'sawtooth', 0.07 * p, 0.06, 260);
        this.rattle(6, 5200, 0.16 * p, 0.4);
      } else this.noise(0.4, 900, 0.3 * p, 0.02, 0.5);
    } else if (k === 5) {
      this.punch(p * 0.8, 1.15 * V0, 0.8);
      this.tone(1700, 0.34, 'sawtooth', 0.2 * p, 0, 95, this.hard);
      this.tone(118, 0.42, 'square', 0.22 * p, 0.02, 84, this.hard);
      for (let i = 0; i < 6; i++) this.tone(520 - i * 46, 0.11, 'sine', 0.2 * p, 0.05 + i * 0.055, 760 - i * 60);
      this.rattle(hit ? 9 : 5, 6200, 0.22 * p, 0.38);
    } else if (k === 6) {
      this.punch(p * 0.85, 1.2 * V0, 0.8);
      for (let i = 0; i < (hit ? 13 : 7); i++) {
        const f = 1900 + r() * 3600;
        this.tone(f, 0.22 + r() * 0.25, 'triangle', 0.13 * p * (1 - i * 0.045), 0.012 + i * 0.026 + r() * 0.02, f * 0.97);
      }
      this.noise(0.12, 6500, 0.34 * p, 0.008, 0.8);
      this.ring([1046, 1568, 2637], 0.7, 0.09 * p, 0.03, 'sine');
      if (hit && p > 0.5) this.neigh(p);
    } else if (k === 8) {
      this.punch(p, 0.95 * V0, 1.15);
      this.ring([388, 742, 1213, 1987, 2840], 0.42, 0.24 * p, 0.004, 'square');
      this.rattle(5, 3300, 0.25 * p, 0.24);
      if (hit) {
        this.tone(900, 0.26, 'square', 0.1 * p, 0.12, 110, this.hard);
        this.tone(330, 0.12, 'square', 0.07, 0.34);
        this.tone(233, 0.2, 'square', 0.07, 0.47);
      } else this.tone(260, 0.22, 'square', 0.06 * p, 0.1, 420);
    } else {
      const h = k === 2 ? 0.72 : k === 7 ? 1.18 : k === 1 ? 1.08 : 1;
      this.punch(p * 1.05, (k === 2 ? 0.85 : 1) * V0, 1.15);
      this.ring(
        [187, 289, 431, 647, 911, 1373].map((f) => f * h),
        (hit ? 0.5 : 0.3) * (0.7 + Math.random() * 0.7),
        (hit ? 0.34 + Math.random() * 0.2 : 0.3) * p,
        0.003,
      );
      this.rattle(hit ? 9 : 6, k === 2 ? 1500 : 2700, 0.55 * p, hit ? 0.4 : 0.26);
      if (hit && p > 0.55 && k !== 2)
        for (let i = 0; i < 7; i++) this.tone(3000 + r() * 3200, 0.07 + r() * 0.1, 'sine', 0.07 * p, 0.08 + r() * 0.28);
      if (!hit) this.tone(780 * h, 0.16, 'sawtooth', 0.035 * p, 0.1, 520 * h);
      if (k === 2) for (let i = 0; i < 3; i++) this.tone(260 + r() * 160, 0.06, 'triangle', 0.26 * p, 0.05 + i * 0.07, 170);
      if (k === 7) this.ring([1568, 2093], 0.5, 0.07 * p, 0.05, 'sine');
    }
  },
  plank() {
    const f = 150 + Math.random() * 70;
    this.tone(f, 0.06, 'triangle', 0.16, 0, f * 0.6);
    this.noise(0.035, 620, 0.12, 0, 1.4);
  },
  bump(p = 1) {
    this.boof(0.35 + p * 0.75, 1);
  },
  wood(p = 1) {
    const f = 300 + Math.random() * 130;
    this.tone(f, 0.07, 'triangle', 0.42 * p, 0, f * 0.62);
    this.tone(f * 2.7, 0.035, 'square', 0.07 * p);
    this.noise(0.03, 1700, 0.3 * p, 0, 1.1);
    this.tone(135, 0.1, 'sine', 0.34 * p, 0, 80);
  },
  tin(p = 1) {
    this.punch(p * 0.55, 0.9, 0.8);
    this.ring([142, 236, 371, 583], 0.5, 0.15 * p, 0.002);
    this.noise(0.12, 900, 0.26 * p, 0.004, 0.8);
  },
  // a syllable: voice pitch glides a > b while the mouth (formant) glides m > n
  syl(a, b, t, m, n, g = 0.3, when = 0, o = {}) {
    if (!C) return;
    const s = N() + when,
      q = C.createOscillator(),
      f = C.createBiquadFilter(),
      f2 = C.createBiquadFilter(),
      v = C.createGain(),
      l = C.createOscillator(),
      lg = C.createGain();
    q.type = o.type || 'sawtooth';
    q.frequency.setValueAtTime(a, s);
    q.frequency.exponentialRampToValueAtTime(b, s + t);
    l.frequency.value = o.vib || 6;
    lg.gain.value = a * (o.dep || 0.02);
    l.connect(lg).connect(q.frequency);
    f.type = f2.type = 'bandpass';
    f.Q.value = o.q || 3;
    f2.Q.value = 5;
    f.frequency.setValueAtTime(m, s);
    f.frequency.exponentialRampToValueAtTime(n, s + t);
    f2.frequency.setValueAtTime(m * 2.6, s);
    f2.frequency.exponentialRampToValueAtTime(n * 2.3, s + t);
    v.gain.setValueAtTime(0.0001, s);
    v.gain.exponentialRampToValueAtTime(g * 2.4, s + Math.min(0.03, t * 0.25));
    v.gain.setValueAtTime(g * 2.0, s + t * 0.6);
    v.gain.exponentialRampToValueAtTime(0.0001, s + t);
    q.connect(f).connect(v);
    q.connect(f2).connect(v);
    v.connect(M);
    q.start(s);
    q.stop(s + t + 0.05);
    l.start(s);
    l.stop(s + t + 0.05);
  },
  honk(n = 2, g = 0.3) {
    for (let i = 0; i < n; i++) {
      const w = i * 0.3 + Math.random() * 0.03,
        k = 1 + (i % 2) * 0.18 + Math.random() * 0.05;
      this.syl(330 * k, 290 * k, 0.1, 620, 1150, g * 0.8, w, { vib: 48, dep: 0.1, q: 3.2 });
      this.syl(470 * k, 350 * k, 0.19, 820, 1500, g, w + 0.085, { vib: 55, dep: 0.12, q: 3.4 });
      this.noise(0.07, 1700, 0.05, w + 0.08, 2);
    }
  }, // ga-ga
  quack(p = 1, n = 2, g = 0.3) {
    for (let i = 0; i < n; i++) {
      const w = i * 0.21 + Math.random() * 0.02,
        k = p * (1 - i * 0.05);
      this.syl(310 * k, 215 * k, 0.15, 900, 1450, g * (1 - i * 0.12), w, { vib: 62, dep: 0.2, q: 2.6 });
      this.noise(0.05, 2100, 0.04, w, 2);
    }
  },
  buf(n) {
    if (!C) return null;
    const b = BF[n];
    if (b === undefined) {
      BF[n] = 0;
      fetch('./' + n + '.mp3')
        .then((r) => r.arrayBuffer())
        .then((a) => new Promise((y, z) => C.decodeAudioData(a, y, z)))
        .then((q) => (BF[n] = q))
        .catch(() => {});
    }
    return b || null;
  },
  load() {
    JS ||= fetch('./audio.json')
      .then((r) => r.json())
      .then((j) => (JS = j))
      .catch(() => {});
    this.buf('animals');
  },
  // animals: mostly a short lively recording, now and then the drawn voice
  beast(k) {
    if (k === 'goose') return this.honk(2, 0.34);
    const L = JS?.animals?.[k],
      old = ['cat', 'dog', 'hippo', 'frog', 'elephant', 'pig', 'bunny', 'penguin', 'panda'].includes(k),
      b = this.buf('animals');
    if (k === 'elephant' || !L || !b || (old && Math.random() < 0.34)) return this.toy(k);
    let i = Math.floor(Math.random() * L.length);
    if (L.length > 1 && i === LS[k]) i = (i + 1) % L.length;
    LS[k] = i;
    const s = C.createBufferSource(),
      g = C.createGain();
    s.buffer = b;
    g.gain.value = 0.8;
    s.connect(g).connect(M);
    s.start(N(), L[i][0], L[i][1] + 0.03);
  },
  // a raccoon chatters, a press groans and crunches
  racc(n = 6) {
    for (let i = 0; i < n; i++) {
      const w = i * 0.085 + (i > 2 ? 0.1 : 0),
        f = 760 + (i % 3) * 130 + Math.random() * 80;
      this.tone(f, 0.06, 'triangle', 0.1, w, f * 1.45);
      this.noise(0.04, 2600, 0.035, w, 3);
    }
  },
  press(k) {
    this.noise(0.34, 260 - k * 40, 0.34, 0, 1, 'lowpass');
    this.tone(120 - k * 14, 0.32, 'sawtooth', 0.07, 0, 62);
    for (let i = 0; i < 9; i++) this.noise(0.035, 900 + Math.random() * 2400, 0.16, 0.06 + i * 0.032 + Math.random() * 0.015, 4);
    this.tone(70, 0.22, 'sine', 0.26, 0.26, 38);
  },
  toy(k) {
    const r = 0.94 + Math.random() * 0.12;
    if (k === 'cat') this.meow(Math.floor(Math.random() * 5));
    else if (k === 'dog') this.bark();
    else if (k === 'unicorn') this.neigh(0.8);
    else if (k === 'hippo') {
      this.syl(98 * r, 72, 0.34, 330, 250, 0.5, 0, { vib: 23, dep: 0.1 });
      this.syl(84 * r, 60, 0.42, 300, 220, 0.5, 0.36, { vib: 21, dep: 0.12 });
    } else if (k === 'bather') {
      this.syl(120 * r, 92, 0.22, 320, 520, 0.45, 0, { vib: 25, dep: 0.1 });
      this.blub?.();
    } else if (k === 'frog') for (const w of [0, 0.24]) this.syl(190 * r, 250, 0.16, 480, 1150, 0.32, w, { vib: 48, dep: 0.16 });
    else if (k === 'elephant') this.syl(360 * r, 640, 0.5, 900, 1500, 0.22, 0, { vib: 31, dep: 0.05 });
    else if (k === 'pig')
      for (const w of [0, 0.15, 0.3]) {
        this.syl(150 * r, 118, 0.1, 650, 900, 0.3, w, { vib: 55, dep: 0.3 });
        this.noise(0.09, 800, 0.12, w, 2);
      }
    else if (k === 'bunny') for (const w of [0, 0.11]) this.tone(1250 * r, 0.07, 'sine', 0.14, w, 1750);
    else if (k === 'lion') this.syl(150 * r, 66, 0.75, 620, 330, 0.5, 0, { vib: 32, dep: 0.16 });
    else if (k === 'penguin')
      for (const w of [0, 0.17]) this.syl(420 * r, 330, 0.13, 1000, 1200, 0.24, w, { vib: 40, dep: 0.12 });
    else this.syl(230 * r, 170, 0.3, 500, 380, 0.3, 0, { vib: 17, dep: 0.06 });
  },
  bell(k = 0) {
    const f = [523, 587, 659, 698, 784, 880, 988, 1047][k % 8] * (k > 7 ? 2 : 1);
    this.tone(f, 0.9, 'sine', 0.3);
    this.tone(f * 2.76, 0.35, 'sine', 0.09);
    this.tone(f * 5.4, 0.12, 'sine', 0.04);
    this.noise(0.02, 3000, 0.08, 0, 1);
  },
  chord() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => {
      this.tone(f, 0.9, 'sine', 0.13, i * 0.055);
      this.tone(f * 2, 0.5, 'triangle', 0.035, i * 0.055);
    });
  },
  tinkle(k = 0) {
    const f = 1568 + Math.random() * 700;
    this.tone(f, 0.25, 'sine', 0.02 + k * 0.07);
    this.tone(f * 1.5, 0.18, 'sine', 0.01 + k * 0.03, 0.05);
  },
  crack() {
    this.noise(0.05, 3200, 0.4, 0, 1.4);
    this.noise(0.09, 1700, 0.3, 0.06, 1.2);
    this.tone(700, 0.18, 'sine', 0.2, 0.08, 1500);
  },
  launch() {
    this.noise(0.5, 1400, 0.12, 0, 0.8);
    this.tone(420, 0.45, 'sine', 0.1, 0, 1500);
  },
  firework() {
    this.noise(0.5, 700, 0.3, 0, 0.5, 'lowpass');
    this.tone(110, 0.3, 'sine', 0.34, 0, 46);
    for (let i = 0; i < 6; i++) this.noise(0.05, 5200, 0.07, 0.12 + Math.random() * 0.5, 3);
  },
  lampOn(k = 0) {
    this.tone(660 + k * 80, 0.5, 'sine', 0.16, 0, 990 + k * 120);
    this.noise(0.03, 2600, 0.1, 0, 2);
  },
  rumble(t = 4) {
    this.noise(t, 240, 0.55, 0, 0.5, 'lowpass');
    this.noise(t, 900, 0.16, 0, 0.5);
    this.tone(52, t, 'sawtooth', 0.16, 0, 90);
  },
  // farm voices: every animal has its own pitch, so no two answers sound alike
  moo(k = 0, small = 0) {
    const r = (small ? 1.75 : 1) * (0.9 + ((k * 37) % 10) * 0.022) * (0.98 + Math.random() * 0.04),
      L = small ? 0.75 : 1.25;
    this.syl(118 * r, 158 * r, L * 0.32, 260, 420, 0.42, 0, { vib: 5, dep: 0.02, q: 2.2 });
    this.syl(158 * r, 104 * r, L * 0.75, 520, 360, 0.46, L * 0.27, { vib: 5.5, dep: 0.03, q: 2 });
  },
  baa(k = 0, small = 0) {
    const r = (small ? 1.55 : 1) * (0.88 + ((k * 53) % 10) * 0.028),
      L = (small ? 0.55 : 0.8) * (0.9 + Math.random() * 0.25);
    this.syl(290 * r, 245 * r, L, 1150, 900, 0.36, 0, { vib: 9.5, dep: 0.085, q: 2.4 });
    if (k % 3 === 1) this.syl(270 * r, 235 * r, L * 0.6, 1100, 900, 0.3, L + 0.08, { vib: 9.5, dep: 0.085, q: 2.4 });
  },
  roar(sp, k = 0, baby = 0) {
    const r = (baby ? 2.6 : 1) * (0.92 + ((k * 31) % 10) * 0.02),
      L = baby ? 0.4 : 1,
      g = baby ? 0.28 : 0.52;
    if (sp === 'rex') {
      this.syl(170 * r, 88 * r, 1.1 * L, 700, 380, g, 0, { vib: 34, dep: 0.2, q: 1.4 });
      if (!baby) this.noise(0.9, 420, 0.22, 0.02, 0.6, 'lowpass');
    } else if (sp === 'brach') {
      this.syl(74 * r, 104 * r, 0.7 * L, 220, 330, g, 0, { vib: 5, dep: 0.02, q: 2 });
      this.syl(104 * r, 66 * r, 1.1 * L, 330, 220, g, 0.62 * L, { vib: 5, dep: 0.03, q: 2 });
    } else if (sp === 'tric')
      for (const w of [0, 0.34 * L]) this.syl(120 * r, 92 * r, 0.3 * L, 460, 300, g, w, { vib: 27, dep: 0.14, q: 2 });
    else {
      this.syl(150 * r, 210 * r, 0.34 * L, 420, 760, g, 0, { vib: 12, dep: 0.05, q: 2.4 });
      this.syl(210 * r, 130 * r, 0.5 * L, 760, 380, g, 0.32 * L, { vib: 12, dep: 0.06, q: 2.4 });
    }
  },
  ptero(k = 0) {
    const r = 0.9 + (k % 4) * 0.07;
    for (const w of [0, 0.26]) this.syl(760 * r, 1180 * r, 0.2, 1900, 2600, 0.15, w, { q: 3, vib: 28, dep: 0.06 });
  },
  cluck(k = 0) {
    const r = 0.92 + ((k * 29) % 10) * 0.02;
    for (let i = 0; i < 3 + (k % 2); i++) this.syl(430 * r, 330 * r, 0.07, 1300, 1000, 0.2, i * 0.13, { q: 3 });
    this.syl(420 * r, 720 * r, 0.24, 1200, 1900, 0.24, 0.42 + (k % 2) * 0.13, { q: 2.6 });
  },
  gull(k = 0) {
    const r = 0.94 + (k % 4) * 0.05;
    for (let i = 0; i < 3; i++)
      this.syl(980 * r, 640 * r, 0.2, 2300, 1700, 0.15 * (1 - i * 0.18), i * 0.24, { q: 3.5, vib: 30, dep: 0.02 });
  },
  brick(p = 1) {
    this.punch(p * 0.75, 1.05, 0.9);
    this.noise(0.09, 1500, 0.5 * p, 0.006, 0.9);
    this.tone(320, 0.07, 'triangle', 0.3 * p, 0.004, 190);
    this.rattle(3, 1900, 0.18 * p, 0.14);
  },
  pew() {
    this.tone(1500, 0.2, 'sawtooth', 0.1, 0, 180);
    this.tone(2100, 0.16, 'square', 0.04, 0, 260);
  },
  zap() {
    for (let i = 0; i < 5; i++) this.tone(500 + i * 260, 0.1, 'sine', 0.08, i * 0.035, 900 + i * 300);
  },
  blub() {
    this.tone(210, 0.16, 'sine', 0.2, 0.05, 460);
    this.tone(330, 0.12, 'sine', 0.12, 0.16, 620);
  },
  plop() {
    this.tone(300, 0.12, 'sine', 0.22, 0, 900);
  },
  magic(t = 2) {
    const L = [523, 659, 784, 1047, 1319, 1568, 2093];
    for (let i = 0; i < t * 9; i++) this.tone(L[(i * 3) % 7] * (i % 4 === 3 ? 2 : 1), 0.5, 'sine', 0.055, i * 0.11);
  },
  servo(t = 0.5) {
    this.tone(170, t, 'square', 0.022, 0, 300);
    this.tone(255, t, 'sawtooth', 0.014, 0, 430);
  },
  scoop() {
    this.noise(0.18, 900, 0.16, 0, 1.2);
    this.tone(420, 0.1, 'triangle', 0.07, 0.08, 250);
  },
  beepbo() {
    this.tone(880, 0.09, 'square', 0.045);
    this.tone(1175, 0.09, 'square', 0.045, 0.11);
    this.tone(1568, 0.15, 'square', 0.045, 0.22);
  },
  suck(t) {
    this.noise(t, 900, 0.13, 0, 0.8);
    this.noise(t, 2600, 0.05, 0, 1.2);
    this.tone(120, t, 'sawtooth', 0.05, 0, 260);
    this.tone(240, t * 0.9, 'triangle', 0.04, 0.08, 520);
  },
  ray(t) {
    for (let i = 0; i < t * 5; i++) this.tone(420 + (i % 2) * 130, 0.24, 'sine', 0.07, i * 0.2, 560 + (i % 2) * 120);
    this.tone(110, t, 'triangle', 0.06, 0, 170);
  },
  chomp() {
    this.noise(0.07, 1500, 0.22, 0, 1.2);
    this.tone(230, 0.09, 'square', 0.06, 0, 90);
  },
  burp() {
    this.tone(150, 0.42, 'sawtooth', 0.13, 0, 78);
    this.tone(96, 0.4, 'square', 0.05, 0.02, 60);
  },
  creak() {
    this.tone(310 + Math.random() * 90, 0.16, 'sawtooth', 0.025, 0, 240);
    this.noise(0.08, 900, 0.04, 0, 4);
  },
  laser() {
    this.tone(420, 0.5, 'sawtooth', 0.05, 0, 1400);
    this.tone(900, 0.6, 'sine', 0.08, 0.05, 1500);
  },
  moo() {
    this.tone(170, 0.9, 'sawtooth', 0.13, 0, 120);
    this.tone(255, 0.9, 'sine', 0.08, 0.04, 180);
  },
  foam() {
    this.noise(0.16, 5200, 0.035, 0, 0.4);
  },
  scrub() {
    this.noise(0.13, 1900, 0.06, 0, 1.2);
    this.tone(520 + Math.random() * 240, 0.09, 'sine', 0.035, 0.02, 760);
  },
  tick() {
    this.tone(1500 + Math.random() * 700, 0.04, 'sine', 0.03);
  },
  slap() {
    this.noise(0.07, 1500, 0.28);
    this.tone(300, 0.1, 'triangle', 0.18, 0, 160);
    this.tone(880, 0.16, 'sine', 0.08, 0.06);
  },
  peel() {
    this.noise(0.22, 3000, 0.12, 0, 2);
    this.tone(500, 0.16, 'sine', 0.08, 0.05, 1000);
  },
  clack() {
    this.noise(0.04, 2200, 0.2, 0, 2);
    this.tone(220, 0.08, 'triangle', 0.18, 0.03);
  },
  whoosh() {
    this.noise(0.45, 900, 0.13, 0, 0.5);
  },
  gulp() {
    this.tone(190, 0.13, 'sine', 0.2, 0, 90);
    this.noise(0.05, 700, 0.08);
  },
  rustle() {
    for (let i = 0; i < 6; i++) this.noise(0.13, 3200 + Math.random() * 2000, 0.1, i * 0.05, 0.6);
  },
  crash() {
    for (let i = 0; i < 7; i++) {
      this.noise(0.08, 500 + Math.random() * 1800, 0.16, i * 0.04, 2);
      this.tone(130 + Math.random() * 260, 0.1, 'triangle', 0.1, i * 0.045);
    }
  },
  ready() {
    [523, 784, 1047].forEach((f, i) => this.tone(f, 0.14, 'square', 0.05, i * 0.07));
  },
  brush(t) {
    this.noise(t, 1500, 0.07, 0, 0.5);
  },
  wings() {
    for (let i = 0; i < 7; i++) this.noise(0.05, 1100, 0.05, i * 0.07, 1);
  },
  yay() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => {
      this.tone(f, 0.3, 'triangle', 0.16, i * 0.11);
      this.tone(f / 2, 0.3, 'sine', 0.1, i * 0.11);
    });
  },
  music() {
    if (!C || C.state !== 'running') return;
    const S = [392, 440, 494, 587, 659, 784],
      H = [
        [196, 247, 294],
        [165, 196, 247],
        [131, 165, 196],
        [147, 185, 220],
      ];
    if (this.next < N() - 0.22) this.next = N() + 0.03;
    while (this.next < N() + 0.3) {
      const w = this.next - N(),
        b = this.bar++,
        c = H[Math.floor(b / 8) % 4];
      if (b % 8 === 0) this.tone(c[0] / 2, 0.9, 'triangle', 0.5, w, 0, mus);
      if (b % 2 === 0) this.tone(c[(b / 2) % 3], 0.35, 'triangle', 0.32, w, 0, mus);
      if ((b * 7 + Math.floor(b / 16)) % 5 < 3 && Math.floor(b / 64) % 3 < 2)
        this.tone(S[(b * 5 + Math.floor(b / 8) * 2) % 6], 0.45, 'sine', 0.38, w, 0, mus);
      this.next += 0.22;
    }
  },
};
