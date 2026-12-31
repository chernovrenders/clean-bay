// Sea: rolling waves in the vertex shader, ripples, sky reflection, sun glitter and shore foam in the fragment shader.
import { THREE } from './kit.js';
import { MR } from './look.js';
export const SHORE = { x0: 66, x1: 118, wall: 39.9, beach: 49 };
export const SUN = new THREE.Vector3(.5, .62, .42).normalize();
const COMMON = `uniform float t;
 const vec3 SUN=normalize(vec3(.5,.62,.42));
 float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
 vec3 sky(vec3 d){float h=max(d.y,0.);vec3 c=mix(vec3(.66,.88,.97),vec3(.13,.47,.90),pow(clamp(h*1.4,0.,1.),.6));return c;}`;
const FRAG = `varying vec3 w;varying float cr;uniform vec3 cam;uniform float pond;uniform float nite;uniform float isle;uniform float cosmo;uniform sampler2D mt;uniform mat4 mm;uniform float mk,my;${COMMON}
 vec3 mir(vec3 R,vec2 g,vec2 p,float k){vec3 s=sky(R);if(mk<.01)return s;vec4 q=mm*vec4(p.x,my,p.y,1.);vec2 v=q.xy/q.w+vec2(g.x,abs(g.y)*.8+g.y*.4)*k;vec2 e=smoothstep(vec2(-.02),vec2(.03),v)*smoothstep(vec2(1.02),vec2(.97),v);return mix(s,texture2D(mt,clamp(v,.002,.998)).rgb,e.x*e.y*mk);}
 float nn2(vec2 p){return vn(p*.9+t*.15);}
 float shore(float x){return mix(39.9,49.2,smoothstep(62.,70.,x)*(1.-smoothstep(114.,122.,x))*(1.-cosmo)*isle);}
 vec2 rip(vec2 p,float s,float a,vec2 d,float v){float k=dot(p,d)*s+t*v+2.2*vn(p*s*.35+t*.12);return d*cos(k)*a;}
 void main(){vec3 V=normalize(cam-w);float dist=length(cam-w);vec2 p=w.xz;float fade=1./(1.+dist*dist*.0006);
 vec2 g=rip(p,.42,.10,normalize(vec2(1.,.6)),1.1)+rip(p,.75,.10,normalize(vec2(-.7,1.)),1.5)+rip(p,1.7,.10,normalize(vec2(.3,1.)),2.1)*mix(1.,fade,.5)+(rip(p,3.1,.09,normalize(vec2(1.,-.5)),2.8)+rip(p,5.3,.08,normalize(vec2(-1.,-.8)),3.6)+rip(p,9.,.06,normalize(vec2(.8,1.)),4.6))*fade;
 if(pond>.5)g*=pond>1.5?.10:.30;vec3 n=normalize(vec3(-g.x,1.,-g.y));
 float d=pond>.5?2.2:min(w.z-shore(w.x),mix(1e4,149.7-w.z,isle));float dep=1.-exp(-max(d,0.)*.11);
 vec3 shallow=vec3(.26,.83,.80),deep=vec3(.015,.27,.56);vec3 base=mix(shallow,deep,dep);
 float beach=pond>.5?0.:smoothstep(62.,70.,w.x)*(1.-smoothstep(114.,122.,w.x))*isle;base=mix(base,vec3(.93,.86,.62),beach*exp(-max(d,0.)*.42)*.75);
 float ca=vn(p*1.4+vec2(t*.5,-t*.3))*vn(p*1.9-vec2(t*.4,t*.35));base+=vec3(.20,.26,.20)*smoothstep(.26,.55,ca)*(1.-dep)*fade*1.6;
 base+=vec3(.02,.20,.19)*clamp(cr*.9+.15,0.,1.)*(1.-.5*dep);
 float F=.02+.98*pow(1.-max(dot(n,V),0.),5.);F=min(max(F*1.15,.16+.55*pow(1.-max(dot(n,V),0.),2.)),.86);vec3 R=reflect(-V,n);R.y=abs(R.y);vec3 rf=mir(R,g,p,pond>.5?.10:.13);vec3 col=mix(base,rf,F);
 float sp=pow(max(dot(R,SUN),0.),420.);col+=vec3(1.,.95,.78)*sp*3.2;float gl=pow(max(dot(normalize(vec3(R.x,R.y,R.z)+vec3(g.x,0.,g.y)*.6),SUN),0.),60.);col+=vec3(1.,.93,.75)*gl*.22;
 if(pond<.5){float nn=vn(p*.9+t*.15)*.9+vn(p*2.6-t*.2)*.5;float wv=sin(d*1.35+t*.9+nn*2.4)*.5+.5;float f=smoothstep(.72,.98,wv)*exp(-max(d,0.)*.30)*.95;f=max(f,1.-smoothstep(.12,.55+.35*sin(t*.9+w.x*.35),d+nn*.35-.15));f=max(f,smoothstep(.78,1.05,cr+nn*.35)*.55*fade);f*=.72+.45*vn(p*5.);col=mix(col,vec3(.97,1.,1.),clamp(f,0.,1.));}
 float far=smoothstep(120.,430.,dist);col=mix(col,vec3(.62,.86,.96),far*.85);if(cosmo>.5&&pond<.5){float k=vn(p*.16+vec2(t*.10,-t*.06))*.6+vn(p*.42-vec2(t*.16,t*.1))*.4;vec3 a=mix(vec3(.10,.20,.62),vec3(.05,.78,.86),smoothstep(.35,.70,k));a=mix(a,vec3(.95,.34,.80),smoothstep(.55,.80,vn(p*.11+vec2(-t*.07,t*.05)))*.75);float sp2=pow(vn(p*3.1+t*.6)*vn(p*2.3-t*.5),4.)*6.;col=a*(.66+.5*k)+vec3(.75,1.,1.)*sp2*fade*fade*.7+vec3(.6,.95,1.)*F*.55+vec3(.5,1.,.95)*(1.-smoothstep(0.,1.6,d+nn2(p)*.8))*.9;col=mix(col,vec3(.93,.56,.70),far*.8);gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 return;}float al=1.;if(pond>1.5){col=mix(vec3(.10,.14,.20),rf,.50+.42*F)+vec3(1.,.95,.8)*(sp*2.+gl*.3);al=.90;}col=mix(col,col*vec3(.15,.20,.40)+vec3(.03,.03,.07),nite);gl_FragColor=vec4(col,al);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
export function makeWater(scene, SEA) {
  const U = { t: { value: 0 }, cam: { value: new THREE.Vector3() }, pond: { value: 0 }, nite: { value: 0 }, isle: { value: 1 }, cosmo: { value: 0 }, mt: MR.tex, mm: MR.m, mk: MR.k, my: MR.y }; const X = { mt: MR.tex, mm: MR.m, mk: MR.k, my: MR.y };
  const g = new THREE.PlaneGeometry(2, 1, ...(matchMedia('(pointer:coarse)').matches ? [100, 46] : [220, 110])), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = .5 - P.getY(i); P.setXYZ(i, 45 + Math.sign(u) * Math.pow(Math.abs(u), 1.9) * 560, 0, SEA - .6 + Math.pow(v, 2.1) * 470); } const ix = g.index.array; g.computeVertexNormals(); if (g.attributes.normal.getY(50) < 0) for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; }
  const vs = `varying vec3 w;varying float cr;uniform vec3 cam;${COMMON}
  void main(){vec4 p=modelMatrix*vec4(position,1.);float k=smoothstep(39.,56.,p.z);float a=0.;a+=sin(dot(p.xz,vec2(.21,.33))+t*1.05)*.5;a+=sin(dot(p.xz,vec2(-.34,.29))+t*1.3)*.3;a+=sin(dot(p.xz,vec2(.62,.41))+t*1.9)*.2;cr=a;p.y+=a*mix(.09,.34,k);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: FRAG, side: THREE.DoubleSide })); m.position.y = -1.0; m.frustumCulled = false; m.userData.noAO = true; scene.add(m);
  const U2 = { t: U.t, cam: U.cam, pond: { value: 1 }, nite: U.nite, isle: U.isle, cosmo: U.cosmo, ...X }; const pondMat = new THREE.ShaderMaterial({ uniforms: U2, vertexShader: 'varying vec3 w;varying float cr;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;cr=0.;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: FRAG });
  const puddleMat = pondMat.clone(); puddleMat.uniforms = { t: U.t, cam: U.cam, pond: { value: 2 }, nite: U.nite, isle: U.isle, cosmo: U.cosmo, ...X }; puddleMat.transparent = true; puddleMat.depthWrite = false;
  return { cosmo: U.cosmo, time: U.t, isle: U.isle, nite: U.nite, pondMat, puddleMat, height: (x, z, t) => (Math.sin(x * .21 + z * .33 + t * 1.05) * .5 + Math.sin(-x * .34 + z * .29 + t * 1.3) * .3 + Math.sin(x * .62 + z * .41 + t * 1.9) * .2) * .34 - 1.0, update: (t, c) => { U.t.value = t; U.cam.value.copy(c.position); } };
}

// soft smoke, dust and spray: lit billboards
export class Smoke {
  constructor(scene, N = 220) {
    const S = 128, c = document.createElement('canvas'); c.width = c.height = S * 2; const x = c.getContext('2d'); for (let k = 0; k < 4; k++) { const ox = (k % 2) * S, oy = (k >> 1) * S; for (let i = 0; i < 34; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * S * .27, q = S * (.09 + Math.random() * .12), X = ox + S / 2 + Math.cos(a) * r, Y = oy + S / 2 + Math.sin(a) * r, g = x.createRadialGradient(X, Y, 0, X, Y, q); const l = Math.round(150 + 105 * (1 - (Y - oy) / S)); g.addColorStop(0, `rgba(${l},${l},${l},.30)`); g.addColorStop(1, `rgba(${l},${l},${l},0)`); x.fillStyle = g; x.fillRect(ox, oy, S, S); } }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.C = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute('A', this.A); g.setAttribute('B', this.B); g.setAttribute('C', this.C); g.instanceCount = N;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { m: { value: new THREE.CanvasTexture(c) } }, vertexShader: 'attribute vec4 A;attribute vec4 B;attribute float C;varying vec2 u;varying vec4 c;void main(){float s=sin(C),q=cos(C);vec2 p=mat2(q,s,-s,q)*position.xy*A.w;vec4 v=viewMatrix*vec4(A.xyz,1.);v.xy+=p;gl_Position=projectionMatrix*v;float k=mod(floor(C*7.),4.);u=(position.xy*.5+.5)*.5+vec2(mod(k,2.),floor(k/2.))*.5;c=B;}', fragmentShader: 'uniform sampler2D m;varying vec2 u;varying vec4 c;void main(){vec4 q=texture2D(m,u);if(q.a<.01)discard;gl_FragColor=vec4(c.rgb*(q.rgb/max(q.a,.01)*.55+.5),q.a*c.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.m.frustumCulled = false; this.m.userData.noAO = true; this.m.renderOrder = 5; scene.add(this.m); this.q = Array.from({ length: N }, () => ({ l: 0 })); this.i = 0; this.N = N; this.col = new THREE.Color();
  }
  add(p, o = {}) { const q = this.q[this.i = (this.i + 1) % this.N], c = this.col.set(o.c || '#e9edf2'); Object.assign(q, { x: p.x, y: p.y, z: p.z, vx: (o.vx || 0) + (Math.random() - .5) * (o.sp ?? .4), vy: (o.vy ?? 1.1) * (.8 + Math.random() * .4), vz: (o.vz || 0) + (Math.random() - .5) * (o.sp ?? .4), l: 1, d: 1 / (o.life ?? 2), s: o.s ?? .16, g: o.grow ?? .75, a: o.a ?? .5, r: Math.random() * 6.283, w: (Math.random() - .5) * 1.2, R: c.r, G: c.g, B: c.b, f: o.fall || 0 }); }
  update(dt) { const A = this.A.array, B = this.B.array, C = this.C.array; for (let i = 0; i < this.N; i++) { const q = this.q[i]; if (q.l > 0) { q.l -= dt * q.d; q.vy -= q.f * dt; const k = Math.pow(.35, dt); q.vx = q.vx * k + .25 * dt; q.vz *= k; q.x += q.vx * dt; q.y = Math.max(.1, q.y + q.vy * dt); q.z += q.vz * dt; q.s += q.g * dt; q.r += q.w * dt; } const o = i * 4, v = q.l > 0; A[o] = q.x || 0; A[o + 1] = q.y || 0; A[o + 2] = q.z || 0; A[o + 3] = v ? q.s : 0; B[o] = q.R || 0; B[o + 1] = q.G || 0; B[o + 2] = q.B || 0; B[o + 3] = v ? q.a * Math.min(1, q.l * 1.6) * Math.min(1, (1 - q.l) * 9) : 0; C[i] = q.r || 0; } this.A.needsUpdate = this.B.needsUpdate = this.C.needsUpdate = true; }
}
