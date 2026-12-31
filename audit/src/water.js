// Sea: rolling waves in the vertex shader, ripples, sky reflection, sun glitter and shore foam in the fragment shader.
import { THREE } from './kit.js';
// ripples, foam and glints all come from one small picture that repeats: three looks at it instead of a page of sums for every dot
const TILE = (() => {
  const N = 256,
    H = new Float32Array(N * N),
    D = new Uint8Array(N * N * 4);
  let sd = 7;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647,
    L = [];
  for (let i = 0; i < 26; i++) {
    const k = 1 + rnd() * 9,
      a = rnd() * 6.283,
      u = Math.round(Math.cos(a) * k),
      v = Math.round(Math.sin(a) * k);
    if (u || v) L.push([u, v, rnd() * 6.283, 1 / (1 + Math.hypot(u, v) * 0.55)]);
  }
  let lo = 1e9,
    hi = -1e9;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let h = 0;
      for (const [u, v, p, a] of L)
        h +=
          a *
          (1 -
            Math.abs(Math.sin((((u * x + v * y) / N) * Math.PI * 2) / 1 + p + 0.5 * Math.sin(((v * x - u * y) / N) * 6.28318))));
      H[y * N + x] = h;
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
    }
  const at = (x, y) => (H[((y + N) % N) * N + ((x + N) % N)] - lo) / (hi - lo);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const o = (y * N + x) * 4;
      D[o] = 128 + clip((at(x + 1, y) - at(x - 1, y)) * 9) * 127;
      D[o + 1] = 128 + clip((at(x, y + 1) - at(x, y - 1)) * 9) * 127;
      D[o + 2] = at(x, y) * 255;
      D[o + 3] = 255;
    }
  const t = new THREE.DataTexture(D, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
})();
function clip(v) {
  return Math.max(-1, Math.min(1, v));
}
export const SHORE = { x0: 66, x1: 118, wall: 39.9, beach: 49 };
export const SUN = new THREE.Vector3(0.5, 0.62, 0.42).normalize();
const FRAG = `varying vec3 w;varying float cr;uniform vec3 cam;uniform float t,pond,nite,isle,cosmo;uniform sampler2D tl;
 const vec3 SUN=normalize(vec3(.5,.62,.42));
 float shore(float x){return mix(39.9,49.2,smoothstep(62.,70.,x)*(1.-smoothstep(114.,122.,x))*(1.-cosmo)*isle);}
 void main(){vec3 V=cam-w;float dist=length(V);V/=dist;vec2 p=w.xz;float near=1./(1.+dist*dist*.0006);
 vec3 a=texture2D(tl,p*.041+t*vec2(.011,.017)).rgb,b=texture2D(tl,vec2(p.y,-p.x)*.097+t*vec2(-.021,.013)).rgb;
 vec2 g=(a.rg-.5)*.34+(b.rg-.5)*.26*near;float nn=a.b*.6+b.b*.4;if(pond>.5)g*=pond>1.5?.3:.6;
 float d=pond>.5?2.2:min(w.z-shore(w.x),mix(1e4,149.7-w.z,isle));float dep=1.-exp(-max(d,0.)*.11);
 vec3 col=mix(vec3(.24,.80,.79),vec3(.01,.36,.66),dep);
 float beach=pond>.5?0.:smoothstep(62.,70.,w.x)*(1.-smoothstep(114.,122.,w.x))*isle;col=mix(col,vec3(.93,.86,.62),beach*exp(-max(d,0.)*.42)*.75);
 col+=vec3(.16,.24,.22)*smoothstep(.62,.95,nn)*(1.-.6*dep)*near+vec3(.02,.17,.17)*clamp(cr*.9+.15,0.,1.)*(1.-.5*dep);
 vec3 n=normalize(vec3(-g.x,1.,-g.y));float f1=1.-max(dot(n,V),0.);float F=min(.06+.62*f1*f1*f1*f1,.7);vec3 R=reflect(-V,n);R.y=abs(R.y);vec3 sk=mix(vec3(.66,.88,.97),vec3(.20,.54,.92),min(R.y*1.3,1.));col=mix(col,sk,F);
 float gl=max(dot(R,SUN),0.);gl*=gl;gl*=gl;gl*=gl;gl*=gl;float sp=gl*gl;sp*=sp;sp*=sp;col+=vec3(1.,.95,.78)*(sp*1.6+gl*.10);
 if(pond<.5){float f=smoothstep(.74,.98,sin(d*1.35+t*.9+nn*4.2)*.5+.5)*exp(-max(d,0.)*.30)*.95;f=max(f,1.-smoothstep(.12,.55+.35*sin(t*.9+w.x*.35),d+nn*.5-.25));f=max(f,smoothstep(.95,1.25,cr+nn*.5)*.5*near);col=mix(col,vec3(.97,1.,1.),clamp(f*(.75+.4*b.b),0.,1.));}
 else if(pond>1.5)col=mix(vec3(.12,.17,.24),sk,.42+.42*F)+vec3(1.,.95,.8)*sp;
 float far=smoothstep(120.,430.,dist);col=mix(col,vec3(.62,.86,.96),far*.85);
 if(cosmo>.5&&pond<.5){vec3 q=mix(vec3(.10,.20,.62),vec3(.05,.78,.86),smoothstep(.30,.72,a.b));q=mix(q,vec3(.95,.34,.80),smoothstep(.45,.85,texture2D(tl,p*.013-t*.004).b)*.75);col=q*(.66+.5*nn)+vec3(.75,1.,1.)*smoothstep(.80,.98,b.b)*near*.5+vec3(.6,.95,1.)*F*.55+vec3(.5,1.,.95)*(1.-smoothstep(0.,1.6,d+nn*.8))*.9;col=mix(col,vec3(.93,.56,.70),far*.8);}
 else col=mix(col,col*vec3(.15,.20,.40)+vec3(.03,.03,.07),nite);
 gl_FragColor=vec4(col,pond>1.5?.90:1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
export function makeWater(scene, SEA) {
  const U = {
    t: { value: 0 },
    cam: { value: new THREE.Vector3() },
    pond: { value: 0 },
    nite: { value: 0 },
    isle: { value: 1 },
    cosmo: { value: 0 },
    tl: { value: TILE },
  };
  const X = { tl: U.tl };
  const g = new THREE.PlaneGeometry(2, 1, ...(matchMedia('(pointer:coarse)').matches ? [64, 30] : [220, 110])),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i),
      v = 0.5 - P.getY(i);
    P.setXYZ(i, 45 + Math.sign(u) * Math.pow(Math.abs(u), 1.9) * 560, 0, SEA - 0.6 + Math.pow(v, 2.1) * 470);
  }
  const ix = g.index.array;
  g.computeVertexNormals();
  if (g.attributes.normal.getY(50) < 0)
    for (let i = 0; i < ix.length; i += 3) {
      const q = ix[i];
      ix[i] = ix[i + 1];
      ix[i + 1] = q;
    }
  const vs = `varying vec3 w;varying float cr;uniform float t;
  void main(){vec4 p=modelMatrix*vec4(position,1.);float k=smoothstep(39.,56.,p.z);float a=0.;a+=sin(dot(p.xz,vec2(.21,.33))+t*1.05)*.5;a+=sin(dot(p.xz,vec2(-.34,.29))+t*1.3)*.3;a+=sin(dot(p.xz,vec2(.62,.41))+t*1.9)*.2;cr=a;p.y+=a*mix(.09,.34,k);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: FRAG, side: THREE.DoubleSide }),
  );
  m.position.y = -1.0;
  m.frustumCulled = false;
  m.userData.noAO = true;
  scene.add(m);
  const U2 = { t: U.t, cam: U.cam, pond: { value: 1 }, nite: U.nite, isle: U.isle, cosmo: U.cosmo, ...X };
  const pondMat = new THREE.ShaderMaterial({
    uniforms: U2,
    vertexShader:
      'varying vec3 w;varying float cr;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;cr=0.;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: FRAG,
  });
  const puddleMat = pondMat.clone();
  puddleMat.uniforms = { t: U.t, cam: U.cam, pond: { value: 2 }, nite: U.nite, isle: U.isle, cosmo: U.cosmo, ...X };
  puddleMat.transparent = true;
  puddleMat.depthWrite = false;
  return {
    cosmo: U.cosmo,
    time: U.t,
    isle: U.isle,
    nite: U.nite,
    pondMat,
    puddleMat,
    height: (x, z, t) =>
      (Math.sin(x * 0.21 + z * 0.33 + t * 1.05) * 0.5 +
        Math.sin(-x * 0.34 + z * 0.29 + t * 1.3) * 0.3 +
        Math.sin(x * 0.62 + z * 0.41 + t * 1.9) * 0.2) *
        0.34 -
      1.0,
    update: (t, c) => {
      U.t.value = t;
      U.cam.value.copy(c.position);
    },
  };
}

// soft smoke, dust and spray: lit billboards
export class Smoke {
  constructor(scene, N = 220) {
    const S = 128,
      c = document.createElement('canvas');
    c.width = c.height = S * 2;
    const x = c.getContext('2d');
    for (let k = 0; k < 4; k++) {
      const ox = (k % 2) * S,
        oy = (k >> 1) * S;
      for (let i = 0; i < 34; i++) {
        const a = Math.random() * 6.283,
          r = Math.sqrt(Math.random()) * S * 0.27,
          q = S * (0.09 + Math.random() * 0.12),
          X = ox + S / 2 + Math.cos(a) * r,
          Y = oy + S / 2 + Math.sin(a) * r,
          g = x.createRadialGradient(X, Y, 0, X, Y, q);
        const l = Math.round(150 + 105 * (1 - (Y - oy) / S));
        g.addColorStop(0, `rgba(${l},${l},${l},.30)`);
        g.addColorStop(1, `rgba(${l},${l},${l},0)`);
        x.fillStyle = g;
        x.fillRect(ox, oy, S, S);
      }
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
    this.B = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
    this.C = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
    g.setAttribute('A', this.A);
    g.setAttribute('B', this.B);
    g.setAttribute('C', this.C);
    g.instanceCount = N;
    this.m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { m: { value: new THREE.CanvasTexture(c) } },
        vertexShader:
          'attribute vec4 A;attribute vec4 B;attribute float C;varying vec2 u;varying vec4 c;void main(){float s=sin(C),q=cos(C);vec2 p=mat2(q,s,-s,q)*position.xy*A.w;vec4 v=viewMatrix*vec4(A.xyz,1.);v.xy+=p;gl_Position=projectionMatrix*v;float k=mod(floor(C*7.),4.);u=(position.xy*.5+.5)*.5+vec2(mod(k,2.),floor(k/2.))*.5;c=B;}',
        fragmentShader:
          'uniform sampler2D m;varying vec2 u;varying vec4 c;void main(){vec4 q=texture2D(m,u);if(q.a<.01)discard;gl_FragColor=vec4(c.rgb*(q.rgb/max(q.a,.01)*.55+.5),q.a*c.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
      }),
    );
    this.m.frustumCulled = false;
    this.m.userData.noAO = true;
    this.m.renderOrder = 5;
    scene.add(this.m);
    this.q = Array.from({ length: N }, () => ({ l: 0 }));
    this.i = 0;
    this.N = N;
    this.col = new THREE.Color();
  }
  add(p, o = {}) {
    const q = this.q[(this.i = (this.i + 1) % this.N)],
      c = this.col.set(o.c || '#e9edf2');
    Object.assign(q, {
      x: p.x,
      y: p.y,
      z: p.z,
      vx: (o.vx || 0) + (Math.random() - 0.5) * (o.sp ?? 0.4),
      vy: (o.vy ?? 1.1) * (0.8 + Math.random() * 0.4),
      vz: (o.vz || 0) + (Math.random() - 0.5) * (o.sp ?? 0.4),
      l: 1,
      d: 1 / (o.life ?? 2),
      s: o.s ?? 0.16,
      g: o.grow ?? 0.75,
      a: o.a ?? 0.5,
      r: Math.random() * 6.283,
      w: (Math.random() - 0.5) * 1.2,
      R: c.r,
      G: c.g,
      B: c.b,
      f: o.fall || 0,
    });
  }
  update(dt) {
    const A = this.A.array,
      B = this.B.array,
      C = this.C.array;
    for (let i = 0; i < this.N; i++) {
      const q = this.q[i];
      if (q.l > 0) {
        q.l -= dt * q.d;
        q.vy -= q.f * dt;
        const k = Math.pow(0.35, dt);
        q.vx = q.vx * k + 0.25 * dt;
        q.vz *= k;
        q.x += q.vx * dt;
        q.y = Math.max(0.1, q.y + q.vy * dt);
        q.z += q.vz * dt;
        q.s += q.g * dt;
        q.r += q.w * dt;
      }
      const o = i * 4,
        v = q.l > 0;
      A[o] = q.x || 0;
      A[o + 1] = q.y || 0;
      A[o + 2] = q.z || 0;
      A[o + 3] = v ? q.s : 0;
      B[o] = q.R || 0;
      B[o + 1] = q.G || 0;
      B[o + 2] = q.B || 0;
      B[o + 3] = v ? q.a * Math.min(1, q.l * 1.6) * Math.min(1, (1 - q.l) * 9) : 0;
      C[i] = q.r || 0;
    }
    this.A.needsUpdate = this.B.needsUpdate = this.C.needsUpdate = true;
  }
}
