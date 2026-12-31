// Everything for the car wash: a foam pistol with its bottle, a water pistol with a lance, the sponge, and water that flies, runs down and makes rings.
import { THREE, MAT, Build, box, cyl, lathe, ball, cap, tube, torus, loft, ext, poly, side, lerp, clamp } from './kit.js';
import { limb } from './hull.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  R = (a, b) => a + Math.random() * (b - a),
  HP = Math.PI / 2;
// the same pistol for both: a body with a grip, a trigger behind a guard, a soft hose. Forward is +Z
function pistol(b, C, C2) {
  b.add(
    side(
      poly(
        [
          [-0.27, 0.085, 0.05],
          [0.13, 0.085, 0.03],
          [0.19, 0.055, 0.03],
          [0.19, -0.045, 0.03],
          [0.02, -0.055, 0.03],
          [-0.06, -0.1, 0.05],
          [-0.115, -0.4, 0.05],
          [-0.27, -0.4, 0.05],
          [-0.235, -0.12, 0.06],
          [-0.31, -0.02, 0.05],
        ],
        0.04,
      ),
      0.1,
      0.035,
      6,
      12,
    ),
    C,
    0,
    0,
    1,
    'car',
  );
  b.add(
    side(
      poly(
        [
          [-0.2, 0.06, 0.02],
          [0.1, 0.06, 0.02],
          [0.1, 0.015, 0.02],
          [-0.2, 0.015, 0.02],
        ],
        0.02,
      ),
      0.165,
      0.01,
      3,
      8,
    ),
    C2,
    0,
    0,
    1,
    'car',
  );
  for (let i = 0; i < 4; i++)
    b.add(box(0.185, 0.022, 0.1, 0.01, 3), '#2c3340', [0, -0.17 - i * 0.055, -0.165 - i * 0.012], [0.18, 0, 0], 1, 'car');
  b.put(
    limb(
      [
        [0, -0.055, 0.085],
        [0, -0.13, 0.085],
        [0, -0.215, 0.045],
        [0, -0.245, -0.03],
        [0, -0.225, -0.075],
      ],
      [0.017, 0.016],
      C,
      14,
      34,
    ),
    'car',
  ).put(
    limb(
      [
        [0, -0.055, 0.035],
        [0, -0.115, 0.018],
        [0, -0.165, 0.03],
      ],
      [0.024, 0.022, 0.016],
      '#ff5a4a',
      16,
      20,
    ),
    'car',
  );
  b.add(cyl(0.055, 0.055, 0.1, 32, 0.018), '#c9d2dd', [0, -0.43, -0.195], [0.1, 0, 0], 1, 'metal').put(
    limb(
      [
        [0, -0.46, -0.2],
        [0.01, -0.62, -0.23],
        [0.1, -0.86, -0.2],
        [0.3, -1.15, -0.05],
        [0.62, -1.55, 0.1],
        [0.95, -2.1, 0.15],
      ],
      [0.046, 0.046],
      '#ffc21f',
      22,
      80,
    ),
    'car',
  );
  for (let i = 0; i < 3; i++)
    b.add(torus(0.052, 0.01, 6.2832, 28, 8), '#2c3340', [0.0, -0.485 - i * 0.03, -0.205 - i * 0.006], [HP, 0, 0], 1, 'car');
}
export function makeTools() {
  const f = new Build(),
    w = new Build();
  pistol(f, '#ff6fae', '#ffffff');
  pistol(w, '#2f8fe8', '#ffffff');
  // foam: a wide flat mouth and a see-through bottle of pink soap hanging under it
  f.add(cyl(0.062, 0.062, 0.12, 36, 0.015), '#2c3340', [0, 0.02, 0.24], [HP, 0, 0], 1, 'car')
    .add(box(0.18, 0.17, 0.2, 0.055, 6), '#ffffff', [0, 0.02, 0.37], 0, 1, 'car')
    .add(
      loft(
        [
          [0, 0.02, 0.45, 0.06, 0.055],
          [0, 0.02, 0.52, 0.075, 0.05],
          [0, 0.02, 0.62, 0.125, 0.042],
          [0, 0.02, 0.655, 0.13, 0.044],
          [0, 0.02, 0.66, 0.02, 0.01],
        ],
        44,
        6,
      ),
      '#ff6fae',
      0,
      0,
      1,
      'car',
    )
    .add(box(0.2, 0.04, 0.012, 0.005), '#3a2a34', [0, 0.02, 0.662], 0, 1, 'matte');
  f.add(cyl(0.07, 0.07, 0.07, 36, 0.018), '#ff6fae', [0, -0.095, 0.37], 0, 1, 'car')
    .add(
      lathe(
        [
          [0, -0.47],
          [0.115, -0.47],
          [0.135, -0.45],
          [0.14, -0.4],
          [0.14, -0.22],
          [0.12, -0.165],
          [0.066, -0.135],
          [0.066, -0.12],
          [0, -0.12],
        ],
        52,
      ),
      '#ffd9ea',
      [0, 0, 0.37],
      0,
      1,
      'clear',
    )
    .add(
      lathe(
        [
          [0, -0.455],
          [0.108, -0.455],
          [0.126, -0.44],
          [0.129, -0.4],
          [0.129, -0.265],
          [0, -0.265],
        ],
        48,
      ),
      ['#ff8fc0', '#ffc0dc'],
      [0, 0, 0.37],
      0,
      1,
      'gloss',
    )
    .add(cyl(0.142, 0.142, 0.1, 52, 0.004), '#ffffff', [0, -0.345, 0.37], 0, 1, 'car');
  for (const [x, y, r] of [
    [-0.035, -0.335, 0.026],
    [0.022, -0.325, 0.034],
    [0.012, -0.37, 0.02],
  ])
    f.add(
      torus(r, 0.006, 6.2832, 24, 8),
      '#ff6fae',
      [x, y, 0.37 + Math.sqrt(0.145 * 0.145 - x * x)],
      [0, Math.asin(x / 0.145), 0],
      1,
      'car',
    );
  for (let i = 0; i < 9; i++)
    f.add(
      ball(0.022 + (i % 3) * 0.009, 3),
      '#ffffff',
      [Math.cos(i * 2.4) * 0.075, -0.258 + (i % 2) * 0.012, 0.37 + Math.sin(i * 2.4) * 0.075],
      0,
      1,
      'gloss',
    );
  // water: an insulated lance with a second handle and a yellow nozzle
  w.add(cyl(0.06, 0.06, 0.1, 36, 0.015), '#2c3340', [0, 0.02, 0.23], [HP, 0, 0], 1, 'car')
    .add(cyl(0.026, 0.026, 0.72, 28), '#d8dde5', [0, 0.02, 0.6], [HP, 0, 0], 1, 'metal')
    .add(cyl(0.05, 0.05, 0.26, 36, 0.02), '#2c3340', [0, 0.02, 0.42], [HP, 0, 0], 1, 'car');
  for (let i = 0; i < 6; i++) w.add(torus(0.05, 0.007, 6.2832, 30, 8), '#4a5364', [0, 0.02, 0.32 + i * 0.04], 0, 1, 'car');
  w.add(
    lathe(
      [
        [0, -0.02],
        [0.034, -0.02],
        [0.04, 0.0],
        [0.066, 0.085],
        [0.07, 0.13],
        [0.058, 0.135],
        [0.04, 0.09],
        [0, 0.085],
      ],
      44,
    ),
    '#ffc21f',
    [0, 0.02, 0.93],
    [HP, 0, 0],
    1,
    'car',
  ).add(torus(0.045, 0.012, 6.2832, 32, 10), '#ff5a4a', [0, 0.02, 0.925], 0, 1, 'car');
  const foam = f.mesh(false),
    water = w.mesh(false);
  foam.userData.tip = V(0, 0.02, 0.67);
  water.userData.tip = V(0, 0.02, 1.05);
  // sponge: a soft figure of eight, a green pad on its back, suds on its face
  const sp = new Build(),
    S = new THREE.Shape();
  S.moveTo(-0.44, 0);
  S.bezierCurveTo(-0.46, 0.28, -0.16, 0.3, 0, 0.2);
  S.bezierCurveTo(0.16, 0.3, 0.46, 0.28, 0.44, 0);
  S.bezierCurveTo(0.46, -0.28, 0.16, -0.3, 0, -0.2);
  S.bezierCurveTo(-0.16, -0.3, -0.46, -0.28, -0.44, 0);
  sp.add(ext(S, 0.24, 0.055, 6, 30).rotateX(HP), ['#ffc21f', '#ffe67a'], [0, -0.02, 0], 0, 1, 'matte').add(
    ext(S, 0.05, 0.02, 4, 30).rotateX(HP),
    '#4cc04a',
    [0, 0.175, 0],
    0,
    0.98,
    'matte',
  );
  for (let i = 0; i < 44; i++) {
    const a = i * 2.4,
      u = 0.3 + ((i * 37) % 10) / 34,
      x = Math.cos(a) * 0.4 * u * 1.4,
      z = Math.sin(a) * 0.22 * u * 1.5;
    if (Math.abs(x) > 0.4 || Math.abs(z) > 0.2) continue;
    sp.add(ball(0.014 + (i % 4) * 0.007, 2), '#d9960f', [x, -0.18, z], 0, [1, 0.35, 1], 'matte');
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4;
    sp.add(
      ball(0.045 + (i % 4) * 0.018, 3),
      '#ffffff',
      [Math.cos(a) * 0.36, -0.17 + (i % 3) * 0.02, Math.sin(a) * 0.2],
      0,
      1,
      'gloss',
    );
  }
  const sponge = sp.mesh();
  for (const o of [foam, water, sponge]) o.visible = false;
  return { foam, water, sponge };
}
// a bucket with suds, a second one with clean water, two ducks and a towel: what lies about at a wash
export function makeProps() {
  const b = new Build(),
    pail = (x, z, c, c2, foam) => {
      b.add(
        lathe(
          [
            [0, 0],
            [0.24, 0],
            [0.255, 0.02],
            [0.32, 0.46],
            [0.345, 0.48],
            [0.335, 0.5],
            [0.3, 0.49],
            [0.245, 0.06],
            [0, 0.05],
          ],
          48,
        ),
        c,
        [x, 0, z],
        0,
        1,
        'car',
      )
        .put(
          limb(
            [
              [x - 0.33, 0.46, z],
              [x - 0.3, 0.3, z + 0.22],
              [x, 0.18, z + 0.36],
              [x + 0.3, 0.3, z + 0.22],
              [x + 0.33, 0.46, z],
            ],
            [0.012, 0.012],
            '#c9d2dd',
            10,
            40,
          ),
          'metal',
        )
        .add(cyl(0.298, 0.298, 0.02, 40), c2, [x, 0.42, z], 0, 1, 'gloss');
      if (foam)
        for (let i = 0; i < 26; i++) {
          const a = i * 2.4,
            r = Math.sqrt(i / 26) * 0.27;
          b.add(
            ball(0.07 + (i % 4) * 0.018, 3),
            '#ffffff',
            [x + Math.cos(a) * r, 0.44 + (1 - r) * 0.06, z + Math.sin(a) * r],
            0,
            1,
            'gloss',
          );
        }
    };
  pail(0, 0, '#ff5f6d', '#ffffff', 1);
  pail(0.82, 0.16, '#37a7f0', '#bfeaff', 0);
  const duck = (x, y, z, k, r) => {
    const M = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r, 0)), V(k, k, k)),
      q = (g, c, p, s) =>
        b.add(
          g,
          c,
          M.clone().multiply(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion(), V(...(s || [1, 1, 1])))),
          0,
          1,
          'gloss',
        );
    q(
      loft(
        [
          [0, 0.09, -0.2, 0.02, 0.02],
          [0, 0.05, -0.12, 0.1, 0.07],
          [0, 0, 0, 0.13, 0.1],
          [0, 0.02, 0.1, 0.08, 0.08],
          [0, 0.02, 0.14, 0.02, 0.02],
        ],
        30,
      ),
      '#ffd93d',
      [0, 0.09, 0],
    );
    q(ball(0.085, 4), '#ffd93d', [0, 0.24, 0.06]);
    q(
      loft(
        [
          [0, 0, 0, 0.045, 0.022],
          [0, 0, 0.05, 0.04, 0.012],
          [0, 0, 0.07, 0.01, 0.005],
        ],
        18,
      ),
      '#ff8a1f',
      [0, 0.225, 0.13],
    );
    for (const s of [1, -1]) q(ball(0.014, 2), '#22252c', [s * 0.045, 0.26, 0.125]);
  };
  duck(0.82, 0.37, 0.16, 0.9, 0.6);
  duck(-0.62, 0, 0.3, 1.1, -0.5);
  return b.mesh();
}
// drops: thrown from the spot that is hit, stretched along their flight; some run down the paint; where they land the water shows rings
export class Splash {
  constructor(scene, floor) {
    const N = (this.N = 260);
    this.floor = floor;
    const m = new THREE.MeshPhysicalMaterial({
      color: '#e6f7ff',
      roughness: 0.04,
      clearcoat: 1,
      transparent: true,
      opacity: 0.72,
      envMapIntensity: 2.4,
      depthWrite: false,
    });
    this.m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), m, N);
    this.m.frustumCulled = false;
    this.m.userData.noAO = true;
    this.m.renderOrder = 4;
    scene.add(this.m);
    this.L = [];
    this.R = [];
    this.g = new THREE.Group();
    scene.add(this.g);
    for (let i = 0; i < 16; i++) {
      const q = new THREE.Mesh(
        new THREE.RingGeometry(0.86, 1, 48).rotateX(-HP),
        new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, opacity: 0 }),
      );
      q.visible = false;
      q.userData.noAO = true;
      q.renderOrder = 4;
      this.g.add(q);
      this.R.push({ q, t: 9 });
    }
    this.ri = 0;
    this.M = new THREE.Matrix4();
    this.Q = new THREE.Quaternion();
    this.Y = V(0, 1, 0);
    this.D = V();
    this.S = V();
    this.m.count = 0;
    this.on = 0;
  }
  hit(p, n, k, dir) {
    for (let i = 0; i < k; i++) {
      if (this.L.length >= this.N) this.L.shift();
      const t = V(R(-1, 1), R(-1, 1), R(-1, 1));
      t.addScaledVector(n, -t.dot(n)).normalize().multiplyScalar(R(0.8, 3.6));
      t.addScaledVector(n, R(0.5, 2.6));
      t.y += R(0, 1.6);
      this.L.push({ p: p.clone().addScaledVector(n, 0.03), v: t, r: R(0.01, 0.03), t: 0 });
    }
  }
  run(body, p, n) {
    if (this.L.length >= this.N) this.L.shift();
    this.L.push({
      body,
      p: p.clone().addScaledVector(n, 0.015),
      n: n.clone(),
      v: R(0.5, 1.3),
      r: R(0.014, 0.026),
      t: 0,
      life: R(0.5, 1.2),
    });
  }
  ring(x, z, s = 1) {
    const q = this.R[(this.ri = (this.ri + 1) % this.R.length)];
    q.t = 0;
    q.s = s;
    q.q.position.set(x, this.floor + 0.012, z);
  }
  tick(dt) {
    if (!this.L.length && !this.on) return;
    const { M, Q, Y, D, S } = this;
    let k = 0;
    for (let i = this.L.length - 1; i >= 0; i--) {
      const d = this.L[i];
      d.t += dt;
      if (d.body) {
        d.p.y -= d.v * dt;
        if (d.t > d.life || d.p.y < 0.55) {
          this.L.splice(i, 1);
          continue;
        }
        D.copy(d.p).applyMatrix4(d.body.matrixWorld);
        Q.identity();
        M.compose(D, Q, S.set(d.r * 0.8, d.r * (2.4 + d.v * 2.2), d.r * 0.8));
      } else {
        d.v.y -= 9.8 * dt;
        d.p.addScaledVector(d.v, dt);
        if (d.p.y < this.floor) {
          if (Math.random() < 0.3) this.ring(d.p.x, d.p.z, R(0.1, 0.3));
          this.L.splice(i, 1);
          continue;
        }
        const l = d.v.length();
        D.copy(d.v).divideScalar(l || 1);
        Q.setFromUnitVectors(Y, D);
        M.compose(d.p, Q, S.set(d.r, d.r * (1 + l * 0.42), d.r));
      }
      this.m.setMatrixAt(k++, M);
    }
    this.m.count = k;
    this.m.instanceMatrix.needsUpdate = true;
    this.on = 0;
    for (const q of this.R) {
      q.t += dt;
      const u = q.t / 0.8;
      q.q.visible = u < 1;
      if (u < 1) {
        this.on = 1;
        q.q.scale.setScalar(q.s * (0.2 + u));
        q.q.material.opacity = 0.55 * (1 - u) * (1 - u);
      }
    }
    if (k) this.on = 1;
  }
}
export const jetMat = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { t: { value: 0 }, f: { value: 0 } },
    vertexShader:
      'varying vec2 u;varying float r;uniform float t,f;void main(){u=vec2(uv.x,position.z);vec3 p=position;float a=atan(p.y,p.x),z=p.z;float w=sin(z*26.-t*46.+a*2.)*.10+sin(z*11.-t*25.-a*3.)*.10+sin(z*47.-t*70.+a)*.05;float R=mix(mix(.22,.62,z*z),mix(.55,1.15,z),f);p.xy*=R*(1.+w*(.25+z));vec4 v=modelViewMatrix*vec4(p,1.);vec3 n=normalize(normalMatrix*normal);r=abs(dot(n,normalize(-v.xyz)));gl_Position=projectionMatrix*v;}',
    fragmentShader:
      'varying vec2 u;varying float r;uniform float t,f;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}void main(){float z=u.y;float s=n(vec2(u.x*12.,z*2.6-t*6.))*.55+n(vec2(u.x*26.,z*6.-t*12.))*.30+n(vec2(u.x*48.,z*22.-t*30.))*.15;float br=smoothstep(.30,.95,z)*.55;float w=smoothstep(.34+br*.3,.62+br*.3,s);vec3 wat=mix(vec3(.52,.84,.98),vec3(1.),smoothstep(.50,.74,s));float aw=mix(.20+.62*w,w*.85,br)*(1.-smoothstep(.93,1.,z)*.8);vec3 fo=vec3(1.)*(.90+.14*s);float af=smoothstep(.18,.42,s+.25)*.96;vec3 c=mix(wat+pow(1.-r,3.)*.35,fo,f);float a=mix(aw*(.45+.55*r),af,f)*smoothstep(0.,.03,z);gl_FragColor=vec4(c,a);}',
  });
