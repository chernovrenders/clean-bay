// Deep test: one part of the picture is switched off at a time and compared with the whole picture, again and again in turn, so that heat and chance do not fool us.
import * as THREE from 'three';
import { LK } from './look.js';
const med = (L) => {
    const a = [...L].sort((x, y) => x - y);
    return a.length ? a[a.length >> 1] : 0;
  },
  raf = () => new Promise((r) => requestAnimationFrame(r));
export async function probe(g0, say = () => {}, rounds = 5, n = 8) {
  const real = !!g0.fin,
    g = real
      ? g0
      : Object.create(g0, {
          fin: {
            value: {
              w: g0.R.domElement.width,
              h: g0.R.domElement.height,
              a: { samples: 4 },
              ao1: false,
              bl1: false,
              set() {},
              pass() {},
              render(s, c) {
                g0.R.render(s, c);
              },
            },
          },
        });
  const { R, scene, cam, S, PF } = g,
    gl = R.getContext(),
    px = new Uint8Array(4),
    sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px),
    q0 = g.gq,
    O = [];
  const was = { x: S.x, z: S.z, h: S.h, v: S.v, mode: S.mode };
  PF.busy = 1;
  PF.hold = 1;
  S.v = S.pg = S.pb = 0;
  const rate = async (n = 60) => {
    const T = [];
    let a = await raf();
    for (let i = 0; i < n; i++) {
      const b = await raf();
      T.push(b - a);
      a = b;
    }
    return med(T);
  };
  await rate(10);
  O.push(['screen, nothing drawn', (1000 / (await rate())).toFixed(0) + ' fps']);
  // the heaviest view: along a street
  const P = g.W.paths.loop || Object.values(g.W.paths)[0],
    c = P.reduce((b, q) => (Math.hypot(q.x - 10, q.z + 28) < Math.hypot(b.x - 10, b.z + 28) ? q : b));
  Object.assign(S, { x: c.x, z: c.z, h: Math.atan2(c.tx, c.tz), v: 0 });
  if (S.mode !== 'garage') {
    S.mode = 'drive';
    g.snap();
  }
  if (!g.fin) throw new Error('Finish unavailable');
  O.push([
    'preset / buffer',
    'q' +
      q0 +
      ' / ' +
      g.fin.w +
      '×' +
      g.fin.h +
      ' / ratio ' +
      R.getPixelRatio().toFixed(3) +
      ' / MSAA requested ' +
      g.fin.a.samples,
  ]);
  O.push([
    'extensions',
    ['WEBGL_multi_draw', 'WEBGL_multisampled_render_to_texture', 'EXT_disjoint_timer_query_webgl2']
      .map((k) => k + '=' + !!gl.getExtension(k))
      .join(' '),
  ]);
  const live = async () => {
    const dt = [],
      cpu = [];
    let last = await raf();
    for (let i = 0; i <= 180; i++) {
      const t = performance.now();
      g.step(1 / 60);
      g.render();
      const elapsed = performance.now() - t;
      const now = await raf();
      if (i) {
        dt.push(now - last);
        cpu.push(elapsed);
      }
      last = now;
    }
    const stats = (a) => {
      a.sort((x, y) => x - y);
      return [0.5, 0.95, 0.99].map((p) => a[Math.ceil(p * a.length) - 1].toFixed(2)).join('/');
    };
    O.push(['rAF + logic + draw p50/95/99 ms', stats(dt)]);
    O.push(['step + render return p50/95/99 ms', stats(cpu)]);
  };
  for (let i = 0; i < 40; i++) {
    g.step(1 / 60);
    g.render();
    if (i % 8 === 7) await raf();
  }
  await live();
  const oldAA = globalThis.__bayNoFXAA;
  const oldResolve = g.fin.a.resolveDepthBuffer;
  const fin = g.fin,
    all = [];
  scene.traverse((o) => {
    if (o.isMesh) all.push(o);
  });
  const tri = (o) =>
      ((o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position?.count || 0) / 3) *
      (o.isInstancedMesh ? o.count : 1),
    hide = (f) => {
      const L = all.filter((o) => o.visible && f(o));
      return [() => L.forEach((o) => (o.visible = false)), () => L.forEach((o) => (o.visible = true))];
    },
    v = new THREE.Vector3(),
    far = (o) => {
      const s = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere;
      if (!s) return 0;
      v.copy(s.center).applyMatrix4(o.matrixWorld);
      return v.distanceTo(cam.position) - s.radius;
    };
  const flat = new THREE.MeshBasicMaterial({ vertexColors: true }),
    lit = new THREE.MeshLambertMaterial({ vertexColors: true }),
    over = (m) => [() => (scene.overrideMaterial = m), () => (scene.overrideMaterial = null)],
    ms = (k) => [() => fin.set(k, fin.ao1, fin.bl1), () => fin.set(ms0, ao0, bl0)],
    ms0 = fin.a.samples,
    ao0 = fin.ao1,
    bl0 = fin.bl1,
    pr0 = R.getPixelRatio(),
    pr = (k) => [
      () => {
        R.setPixelRatio(pr0 * k);
        g.size();
      },
      () => {
        R.setPixelRatio(pr0);
        g.size();
      },
    ];
  const G = ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced'],
    stub = [() => G.forEach((k) => (gl[k] = () => {})), () => G.forEach((k) => delete gl[k])],
    rr = fin.render,
    cs = new Map();
  const T = {
    'whole picture': [() => {}, () => {}],
    'whole + game logic': [
      () => {},
      () => {},
      () => {
        g.step(1 / 60);
        g.render();
      },
    ],
    'picture without preparation': [
      () => {},
      () => {},
      () => {
        R.shadowMap.needsUpdate = false;
        scene.matrixWorldAutoUpdate = false;
        fin.render(scene, cam);
        scene.matrixWorldAutoUpdate = true;
      },
    ],
    'draw* stub (clear and blit remain)': stub,
    'without extra AA (Best, patch 03 only)': [
      () => {
        globalThis.__bayNoFXAA = true;
      },
      () => {
        globalThis.__bayNoFXAA = oldAA;
      },
    ],
    'no AO or depth resolve': [
      () => {
        fin.set(ms0, false, bl0);
        fin.a.resolveDepthBuffer = false;
      },
      () => {
        fin.a.resolveDepthBuffer = oldResolve;
        fin.set(ms0, ao0, bl0);
      },
    ],
    'no scene at all': [
      () => {
        scene.children.forEach((o) => {
          if (!o.isLight) {
            cs.set(o, o.visible);
            o.visible = false;
          }
        });
      },
      () => cs.forEach((v, o) => (o.visible = v)),
    ],
    'no shadow pass': [
      () => {
        g.noShade = 1;
      },
      () => {
        g.noShade = 0;
      },
    ],
    'no shadows on surfaces': [
      () => {
        all.forEach((o) => {
          if (o.receiveShadow) {
            o.rs = 1;
            o.receiveShadow = false;
          }
        });
      },
      () =>
        all.forEach((o) => {
          if (o.rs) {
            o.receiveShadow = true;
            o.rs = 0;
          }
        }),
    ],
    'smoothing x0': ms(0),
    'smoothing x2': ms(2),
    'smoothing x4': ms(4),
    'no contact shade': [() => fin.set(ms0, false, bl0), () => fin.set(ms0, ao0, bl0)],
    'no glow': [() => fin.set(ms0, ao0, false), () => fin.set(ms0, ao0, bl0)],
    'straight to screen, no finish': [
      () => {
        fin.render = (s, c) => {
          R.setRenderTarget(null);
          R.render(s, c);
        };
      },
      () => {
        fin.render = rr;
      },
    ],
    'size x0.5': pr(0.5),
    'size x0.1': pr(0.1),
    'size absolute 3x': pr(3 / pr0),
    'simple lit paint': over(lit),
    'flat paint': over(flat),
    'no bounce light': [() => (LK.on.value = 0), () => (LK.on.value = 1)],
    'no far things >40 m': hide((o) => far(o) > 40),
    'no small things <400 tri': hide((o) => tri(o) < 400),
    'no glass and see-through': hide((o) => o.material.transparent),
    'no two-sided leaves': hide((o) => o.material.side === 2),
    'no ground': hide((o) => o.material.map && !o.isInstancedMesh),
    'no water': hide((o) => o.material.isShaderMaterial),
    'no car': hide((o) => {
      for (let q = o; q; q = q.parent) if (q === g.T.root) return 1;
      return 0;
    }),
  };
  const ex = gl.getExtension('WEBGL_multi_draw'),
    no = () => {};
  if (ex)
    T['no store (houses)'] = [
      () => {
        ex.multiDrawElementsWEBGL = no;
      },
      () => {
        delete ex.multiDrawElementsWEBGL;
      },
    ];
  T['no coins'] = [
    () => {
      g.coinM.visible = false;
    },
    () => {
      g.coinM.visible = true;
    },
  ];
  if (!real)
    for (const k of Object.keys(T))
      if (/^smoothing|extra AA|AO or depth|contact shade|glow|straight|bounce|without prep/.test(k)) delete T[k];
  const D = {},
    K = Object.keys(T),
    run = async (k, m) => {
      const [on, off, f = g.render] = T[k];
      on();
      try {
        f();
        sync();
        const t = performance.now();
        let js = 0;
        for (let i = 0; i < m; i++) {
          const a = performance.now();
          f();
          js += performance.now() - a;
          sync();
        }
        return [(performance.now() - t) / m, js / m];
      } catch (e) {
        return [NaN, NaN, String(e)];
      } finally {
        off();
      }
    };
  for (const k of K) {
    await run(k, 1);
    await raf();
  }
  R.info.autoReset = false;
  R.info.reset();
  g.render();
  O.push(['orders · triangles', R.info.render.calls + ' · ' + (R.info.render.triangles / 1e3).toFixed(0) + 'k']);
  R.info.autoReset = true;
  O.push(['programs · textures', R.info.programs.length + ' · ' + R.info.memory.textures]);
  const first = [],
    last = [];
  for (let r = 0; r < rounds; r++) {
    const L = r % 2 ? [...K].reverse() : K;
    for (const k of L) {
      const b = await run(K[0], n),
        x = k === K[0] ? b : await run(k, n);
      (r < rounds / 2 ? first : last).push(b[0]);
      (D[k] ||= []).push([x[0], x[1], x[0] - b[0]]);
      await raf();
    }
    say(Math.round(((r + 1) / rounds) * 100));
  }
  for (const k of K) {
    const L = D[k];
    O.push([
      k,
      `${med(L.map((q) => q[0])).toFixed(1)} ms` +
        (k === K[0]
          ? ` · js ${med(L.map((q) => q[1])).toFixed(1)}`
          : ` · ${((d) => (d > 0 ? '+' : '') + d.toFixed(1))(med(L.map((q) => q[2])))}`),
    ]);
  }
  O.push(['start → end (heat)', med(first).toFixed(1) + ' → ' + med(last).toFixed(1) + ' ms']);
  flat.dispose();
  lit.dispose();
  Object.assign(S, was);
  if (S.mode === 'drive') g.snap();
  PF.hold = 0;
  PF.busy = 0;
  return O;
}
