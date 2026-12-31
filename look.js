// The look of the game: soft painted surfaces, light that bounces off grass and walls, and a mirror for water.
// Every standard material gets it by itself, nothing has to be asked for.
import * as THREE from 'three';
import { inject } from './relief.js';
export const LK = { on: { value: 0 }, fact: { value: null }, g1: { value: null }, g2: { value: null }, area: { value: new THREE.Vector4(30, 70, 190, 0) }, sky: { value: new THREE.Color('#8fb4ff') }, bk: { value: 1 } };
{ const t = new THREE.TextureLoader().load('./fact.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; LK.fact.value = t; }
const VC = '#include <common>\nvarying vec3 vLw;varying vec3 vLp;varying vec3 vLn;', FC = `#include <common>
varying vec3 vLw;varying vec3 vLp;varying vec3 vLn;
#ifdef LKPACK
#define LKR vR.x
#else
#define LKR roughness
#endif
uniform sampler2D lkF,lkG1,lkG2;uniform vec4 lkA;uniform vec3 lkS;uniform float lkOn,lkB;`;
const FAR = matchMedia('(pointer:coarse)').matches ? [12, 26] : [45, 90];
const COLOR = `#include <color_fragment>
 vec3 lkT=vec3(.5);{float dz=length(vViewPosition);
 #ifdef USE_MAP
  #ifdef LKGND
  vec3 a=texture2D(lkF,vLw.xz*.043).rgb,b=texture2D(lkF,vLw.zx*.21).rgb;diffuseColor.rgb*=1.+(a.b-.5)*.13+(b.b-.5)*.14;lkT=vec3(b.rg,.5);
  #endif
 #else
  if(dz<${FAR[1]}.){vec3 w=pow(abs(vLn),vec3(4.));w/=w.x+w.y+w.z+1e-4;vec3 p=vLp*.62;vec3 x=texture2D(lkF,p.zy).rgb,y=texture2D(lkF,p.xz).rgb,z=texture2D(lkF,p.xy).rgb;lkT=x*w.x+y*w.y+z*w.z;float k=1.-smoothstep(${FAR[0]}.,${FAR[1]}.,dz);lkT=mix(vec3(.5),lkT,k);
  #ifdef USE_CLEARCOAT
   lkT=mix(vec3(.5),lkT,.16);
  #endif
  vec3 cc=diffuseColor.rgb;float wd=smoothstep(1.15,1.7,cc.r/max(cc.g,.001))*smoothstep(1.15,1.7,cc.g/max(cc.b,.001))*(1.-smoothstep(.55,.8,cc.r));diffuseColor.rgb*=1.+(lkT.b-.5)*(.025+.26*wd);lkT=mix(vec3(.5),lkT,.22+.78*wd);}
 #endif
 }`;
const NORM = `#include <normal_fragment_maps>
 float lkE=0.;{
 #ifndef USE_MAP
  #ifdef LKLAMP
   {float f=abs(dot(normal,normalize(vViewPosition)));float rb=sin(vLp.x*150.);normal=normalize(normal+(viewMatrix*vec4(cos(vLp.x*150.)*.16,0.,0.,0.)).xyz);diffuseColor.rgb*=mix(.42,1.12,f*f)*(1.+.10*rb);totalEmissiveRadiance*=mix(.45,1.25,f*f)*(1.+.16*rb);}
  #endif
  if(LKR>.2){vec3 g=vec3(lkT.r-.5,lkT.g-.5,lkT.r-lkT.g);normal=normalize(normal+(viewMatrix*vec4(g,0.)).xyz*.10);}
  #ifndef FLAT_SHADED
  vec3 vp=-vViewPosition,px=dFdx(vp),py=dFdy(vp),nx=dFdx(vNormal),ny=dFdy(vNormal);float cv=(dot(nx,px)+dot(ny,py))/(dot(px,px)+dot(py,py)+1e-7);lkE=smoothstep(5.,26.,cv)*(1.-smoothstep(16.,34.,-vp.z))*step(.2,LKR);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.10+vec3(.055),lkE*.75);
  #endif
 #endif
 }`;
const LIGHT = `if(lkOn>.5){vec3 wn=inverseTransformDirection(normal,viewMatrix);vec2 q=(vLw.xz+wn.xz*1.0-lkA.xy)/lkA.z*.5+.5,q2=(vLw.xz+wn.xz*2.6-lkA.xy)/lkA.z*.5+.5;q.y=1.-q.y;q2.y=1.-q2.y;vec4 a=texture2D(lkG1,q),b=texture2D(lkG2,q2);float inn=step(max(abs(q.x-.5),abs(q.y-.5)),.495);
  float o1=clamp((a.a-vLw.y-.12)/1.9,0.,1.),o2=clamp((b.a-vLw.y)/3.6,0.,1.);float oc=1.-inn*(.40*o1+.34*o2);vec3 tint=mix(vec3(.93,.95,1.04),vec3(1.),oc);
  irradiance=mix(irradiance,vec3(dot(irradiance,vec3(.3,.5,.2)))*vec3(1.05,1.,.98),.42)*oc*tint;
  #if defined(RE_IndirectSpecular)
   radiance*=mix(.35,1.,oc);clearcoatRadiance*=mix(.5,1.,oc);
  #endif
  float up=clamp(vLw.y-b.a*.35,0.,9.);irradiance+=inn*b.rgb*lkB*(.5-.5*wn.y)*exp(-up*.30)*1.35;}
 #include <lights_fragment_end>`;
const hook = s => {
  if (!s.fragmentShader.includes('#include <lights_fragment_end>') || s.fragmentShader.includes('lkOn')) return; Object.assign(s.uniforms, { lkOn: LK.on, lkF: LK.fact, lkG1: LK.g1, lkG2: LK.g2, lkA: LK.area, lkS: LK.sky, lkB: LK.bk });
  s.vertexShader = s.vertexShader.replace('#include <common>', VC).replace('#include <project_vertex>', `#include <project_vertex>
 {vec4 q=vec4(transformed,1.);
 #ifdef USE_INSTANCING
  q=instanceMatrix*q;
 #endif
 vLw=(modelMatrix*q).xyz;vLp=position;vLn=normal;}`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', FC).replace('#include <color_fragment>', COLOR).replace('#include <normal_fragment_maps>', NORM).replace('#include <lights_fragment_end>', LIGHT).replace('#include <opaque_fragment>', `#ifdef LKGLASS
 {vec3 sp=totalSpecular*2.2;outgoingLight+=totalSpecular*1.2;float a0=diffuseColor.a,fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);float a=clamp(a0+fr*.45+dot(sp,vec3(.33))*.9,0.,1.);outgoingLight=(outgoingLight-sp)*a0/max(a,.01)*1.0+sp/max(a,.01);diffuseColor.a=a;}
 #endif
 #include <opaque_fragment>`);
};
const keep = new WeakMap(), none = () => { };
Object.defineProperty(THREE.MeshStandardMaterial.prototype, 'onBeforeCompile', { configurable: true, get() { let k = keep.get(this); if (!k) { k = wrap(none); keep.set(this, k); } return k; }, set(f) { keep.set(this, f.lk ? f : wrap(f)); } });
function wrap(f) { const g = function (s, r) { f.call(this, s, r); hook(s); inject(s); }; g.lk = 1; g.toString = () => 'lk' + f.toString(); return g; }

// ---------- light that has already bounced: the place is seen once from above, its colours and heights are blurred
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (f, U) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;' + f, uniforms: U, depthTest: false, depthWrite: false, toneMapped: false });
export class Bounce {
  constructor(R) { this.R = R; this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.done = {}; this.mH = M('uniform sampler2D m,d;void main(){vec3 c=min(texture2D(m,u).rgb,vec3(1.6));float y=60.-(1.+texture2D(d,u).x*70.);gl_FragColor=vec4(c,clamp(y,0.,7.));}', { m: { value: null }, d: { value: null } }); this.mB = M('uniform sampler2D m;uniform vec2 d;void main(){vec4 c=vec4(0.);float w=0.;for(int i=-6;i<7;i++){float k=exp(-float(i*i)*.085);c+=texture2D(m,u+d*float(i))*k;w+=k;}gl_FragColor=c/w;}', { m: { value: null }, d: { value: new THREE.Vector2() } }); }
  pass(m, t) { this.q.material = m; this.R.setRenderTarget(t); this.R.render(this.s, this.c); }
  see(key, scene, hide) {
    if (this.done[key]) { const d = this.done[key]; LK.g1.value = d[0].texture; LK.g2.value = d[1].texture; LK.on.value = 1; return; }
    const R = this.R, A = LK.area.value, N = 1024, h = { type: THREE.HalfFloatType }, T = (n, o = {}) => new THREE.WebGLRenderTarget(n, n, { ...h, depthBuffer: false, ...o }), cam = new THREE.OrthographicCamera(-A.z, A.z, A.z, -A.z, 1, 71); cam.position.set(A.x, 60, A.y); cam.up.set(0, 0, -1); cam.lookAt(A.x, 0, A.y); cam.updateMatrixWorld();
    LK.on.value = 0; const off = hide.filter(o => o && o.visible); off.forEach(o => o.visible = false); const f = scene.fog, sh = R.shadowMap.enabled, tm = R.toneMapping, bg = scene.background; scene.fog = null; R.toneMapping = THREE.NoToneMapping; R.shadowMap.autoUpdate = false;
    const a = new THREE.WebGLRenderTarget(N, N, { ...h, depthTexture: new THREE.DepthTexture(N, N, THREE.FloatType) }), b = T(N), c = T(N); R.setRenderTarget(a); R.clear(); R.render(scene, cam); this.mH.uniforms.m.value = a.texture; this.mH.uniforms.d.value = a.depthTexture; this.pass(this.mH, b);
    const blur = (from, to, tmp, px) => { this.mB.uniforms.m.value = from.texture; this.mB.uniforms.d.value.set(px / N, 0); this.pass(this.mB, tmp); this.mB.uniforms.m.value = tmp.texture; this.mB.uniforms.d.value.set(0, px / N); this.pass(this.mB, to); };
    const g1 = T(N), t2 = T(256), g2 = T(256); blur(b, g1, c, .75); blur(g1, g2, t2, 2.1); const t3 = T(256); blur(g2, t3, t2, 3.4); a.depthTexture.dispose(); a.dispose(); b.dispose(); c.dispose(); t2.dispose(); g2.dispose();
    R.setRenderTarget(null); scene.fog = f; R.toneMapping = tm; R.shadowMap.autoUpdate = true; off.forEach(o => o.visible = true); this.done[key] = [g1, t3]; LK.g1.value = g1.texture; LK.g2.value = t3.texture; LK.on.value = 1;
  }
}

// ---------- a flat mirror for the sea, ponds and puddles
export const MR = { tex: { value: null }, m: { value: new THREE.Matrix4() }, k: { value: 0 }, y: { value: 0 } };
export class Mirror {
  constructor(R) { this.R = R; this.t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: false, samples: 2 }); this.c = new THREE.PerspectiveCamera(); this.c.layers.set(1); this.n = 0; }
  size(w, h, k) { this.t.setSize(Math.max(4, w * k | 0), Math.max(4, h * k | 0)); }
  // y: height of the water that matters now
  see(scene, cam, y, hide, kk = 1) {
    const c = this.c, P = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), F = new THREE.Vector3(0, 0, -1).transformDirection(cam.matrixWorld), U = new THREE.Vector3(0, 1, 0).transformDirection(cam.matrixWorld); if (P.y < y + .05) return;
    c.position.set(P.x, 2 * y - P.y, P.z); c.up.set(U.x, -U.y, U.z); c.lookAt(P.x + F.x, 2 * y - P.y - F.y, P.z + F.z); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix); MR.m.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); MR.y.value = y;
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, y - .02, 0)).applyMatrix4(c.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = c.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const R = this.R, tm = R.toneMapping, au = R.shadowMap.autoUpdate, off = hide.filter(o => o && o.visible); off.forEach(o => o.visible = false); MR.tex.value = null; const k = MR.k.value; MR.k.value = 0; R.toneMapping = THREE.NoToneMapping; R.shadowMap.autoUpdate = false; R.setRenderTarget(this.t); R.clear(); R.render(scene, c); R.setRenderTarget(null); R.toneMapping = tm; R.shadowMap.autoUpdate = au; off.forEach(o => o.visible = true); MR.tex.value = this.t.texture; MR.k.value = kk; this.calls = R.info.render.calls; this.tris = R.info.render.triangles;
  }
}
// what is worth seeing in water: big things only
const SEEN = []; const moves = o => { while (o) { if (o.userData.moves) return 1; o = o.parent; } return 0; };
// far houses are not worth drawing twice
export const nearOnly = (x, z, R) => { for (const [o, a, b, r, m] of SEEN) { if (m || r > 60) continue; Math.hypot(a - x, b - z) - r < R ? o.layers.enable(1) : o.layers.disable(1); } };
const _s = new THREE.Vector3(); const PH = matchMedia('(pointer:coarse)').matches; export function big(root, min = PH ? 1.5 : .7) { root.updateMatrixWorld(true); root.traverse(o => { if (o.isLight) { o.layers.enable(1); return; } if (!o.isMesh || o.userData.lkSeen) return; o.userData.lkSeen = 1; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere.radius * o.getWorldScale(_s).x * (o.isInstancedMesh ? 1 : 1); if (!(s < min) && !(o.isInstancedMesh && o.material.side === 2 && !o.parent?.userData.palm)) { o.layers.enable(1); const bs = o.isInstancedMesh ? (o.boundingSphere || (o.computeBoundingSphere(), o.boundingSphere)) : g.boundingSphere, c = bs.center.clone().applyMatrix4(o.matrixWorld); SEEN.push([o, c.x, c.z, bs.radius * _s.x, root.isScene && moves(o)]); } }); }
