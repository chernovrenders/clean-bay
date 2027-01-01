// The look of the game: soft painted surfaces, light that bounces off grass and walls, and a mirror for water.
// Every standard material gets it by itself, nothing has to be asked for.
import * as THREE from 'three';
import { inject } from './relief.js';
export const LK = {
  on: { value: 0 },
  fact: { value: null },
  g1: { value: null },
  g2: { value: null },
  area: { value: new THREE.Vector4(30, 70, 190, 0) },
  sky: { value: new THREE.Color('#8fb4ff') },
  bk: { value: 1 },
  dyn: { value: null },
  dynOn: { value: 0 },
};
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(
  'directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap',
  'directLight.visible && receiveShadow && directionalLightShadow.shadowIntensity > 0.0 ) ? getShadow( directionalShadowMap',
);
// a second shadow picture: only what moves
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  'return mix( 1.0, shadow, shadowIntensity );',
  `#ifdef LKDYN
 if(frustumTest&&lkDn>.5&&shadow>.01){vec2 rr=shadowRadius/shadowMapSize;float ph=interleavedGradientNoise(gl_FragCoord.xy)*PI2;float m=0.;for(int i=0;i<4;i++)m+=texture(lkD,vec3(shadowCoord.xy+vogelDiskSample(i,4,ph)*rr,shadowCoord.z-.0009));shadow=min(shadow,m*.25);}
#endif
 return mix( 1.0, shadow, shadowIntensity );`,
);
THREE.ShaderChunk.shadowmap_pars_fragment =
  '#ifdef LKDYN\nuniform highp sampler2DShadow lkD;uniform float lkDn;\n#endif\n' + THREE.ShaderChunk.shadowmap_pars_fragment;
{
  const t = new THREE.TextureLoader().load('./fact.webp');
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  LK.fact.value = t;
}
// phones: four even looks at the kept shadow and two at the moving one, none at all where the sun does not reach anyway
if (matchMedia('(pointer:coarse)').matches && !/fat/.test(location.hash)) {
  const C = THREE.ShaderChunk,
    a = C.shadowmap_pars_fragment,
    i = a.indexOf('float getShadow( sampler2DShadow'),
    j = a.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', i);
  if (i > 0 && j > i)
    C.shadowmap_pars_fragment =
      a.slice(0, i) +
      `float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
 vec3 c=shadowCoord.xyz;c.z+=shadowBias;if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.)return 1.;vec2 r=shadowRadius/shadowMapSize*.62;
 float s=(texture(shadowMap,vec3(c.xy+r*vec2(.92,.38),c.z))+texture(shadowMap,vec3(c.xy+r*vec2(-.38,.92),c.z))+texture(shadowMap,vec3(c.xy+r*vec2(-.92,-.38),c.z))+texture(shadowMap,vec3(c.xy+r*vec2(.38,-.92),c.z)))*.25;
 #ifdef LKDYN
 if(lkDn>.5&&s>.01){c.z-=.0009;s=min(s,(texture(lkD,vec3(c.xy+r*vec2(.7,.5),c.z))+texture(lkD,vec3(c.xy-r*vec2(.7,.5),c.z)))*.5);}
 #endif
 return mix(1.,s,shadowIntensity);}
 ` +
      a.slice(j);
  const b = C.lights_fragment_begin,
    k = b.replace(
      'directLight.visible && receiveShadow && directionalLightShadow.shadowIntensity > 0.0 ) ? getShadow( directionalShadowMap',
      'directLight.visible && receiveShadow && directionalLightShadow.shadowIntensity > 0.0 && dot(geometryNormal,directLight.direction)>0. ) ? getShadow( directionalShadowMap',
    );
  if (k === b || i < 0) console.error('look: shadows');
  C.lights_fragment_begin = k;
}
const VC = '#include <common>\nvarying vec3 vLw;varying vec3 vLp;varying vec3 vLn;',
  FC = `#include <common>
varying vec3 vLw;varying vec3 vLp;varying vec3 vLn;
#ifdef LKPACK
#define LKR vR.x
#else
#define LKR roughness
#endif
uniform sampler2D lkF,lkG1,lkG2;uniform vec4 lkA;uniform vec3 lkS;uniform float lkOn,lkB;`;
const PHN = matchMedia('(pointer:coarse)').matches,
  FAR = matchMedia('(pointer:coarse)').matches ? [12, 26] : [45, 90];
const COLOR = `#include <color_fragment>
 vec3 lkT=vec3(.5);{float dz=length(vViewPosition);
 #ifdef USE_MAP
  #ifdef LKGND
  vec3 a=texture2D(lkF,vLw.xz*.043).rgb,b=texture2D(lkF,vLw.zx*.21).rgb;diffuseColor.rgb*=1.+(a.b-.5)*.13+(b.b-.5)*.14;lkT=vec3(b.rg,.5);
  #endif
 #else
  if(dz<${FAR[1]}.){${PHN ? 'vec3 w=abs(vLn),p=vLp*.62;lkT=texture2D(lkF,w.x>w.y&&w.x>w.z?p.zy:w.y>w.z?p.xz:p.xy).rgb;' : 'vec3 w=pow(abs(vLn),vec3(4.));w/=w.x+w.y+w.z+1e-4;vec3 p=vLp*.62;vec3 x=texture2D(lkF,p.zy).rgb,y=texture2D(lkF,p.xz).rgb,z=texture2D(lkF,p.xy).rgb;lkT=x*w.x+y*w.y+z*w.z;'}float k=1.-smoothstep(${FAR[0]}.,${FAR[1]}.,dz);lkT=mix(vec3(.5),lkT,k);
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
if (PHN) {
  const C = THREE.ShaderChunk;
  const a = 'irradiance += getIBLIrradiance( geometryNormal );',
    b = 'vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );',
    i = C.lights_fragment_maps;
  if (i.includes(a) && i.includes(b))
    C.lights_fragment_maps = i.replace(a, 'vec3 iblI=getIBLIrradiance(geometryNormal);irradiance+=iblI;').replace(
      b,
      `
 #if defined(STANDARD)&&defined(RE_IndirectDiffuse)
 vec3 iblRadiance=material.roughness>.62?iblI*RECIPROCAL_PI:getIBLRadiance(geometryViewDir,geometryNormal,material.roughness);
 #else
 ${b}
 #endif`,
    );
  else console.error('look: no light maps');
}
const hook = (s) => {
  if (!s.fragmentShader.includes('#include <lights_fragment_end>') || s.fragmentShader.includes('lkOn')) return;
  Object.assign(s.uniforms, {
    lkOn: LK.on,
    lkF: LK.fact,
    lkG1: LK.g1,
    lkG2: LK.g2,
    lkA: LK.area,
    lkS: LK.sky,
    lkB: LK.bk,
    lkD: LK.dyn,
    lkDn: LK.dynOn,
  });
  s.vertexShader = s.vertexShader.replace('#include <common>', VC).replace(
    '#include <project_vertex>',
    `#include <project_vertex>
 {vec4 q=vec4(transformed,1.);
 #ifdef USE_INSTANCING
  q=instanceMatrix*q;
 #endif
 vLw=(modelMatrix*q).xyz;vLp=position;vLn=normal;}`,
  );
  s.fragmentShader =
    '#define LKDYN\n' +
    s.fragmentShader
      .replace('#include <common>', FC)
      .replace('#include <color_fragment>', COLOR)
      .replace('#include <normal_fragment_maps>', NORM)
      .replace('#include <lights_fragment_end>', LIGHT)
      .replace(
        '#include <opaque_fragment>',
        `#ifdef LKGLASS
 {vec3 sp=totalSpecular*2.2;outgoingLight+=totalSpecular*1.2;float a0=diffuseColor.a,fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);float a=clamp(a0+fr*.45+dot(sp,vec3(.33))*.9,0.,1.);outgoingLight=(outgoingLight-sp)*a0/max(a,.01)*1.0+sp/max(a,.01);diffuseColor.a=a;}
 #endif
 #include <opaque_fragment>`,
      );
};
// the finish that used to be a picture of its own: soft shoulder, a little more colour and contrast
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping(vec3 c){c*=1.05;float x=min(c.r,min(c.g,c.b));c-=x<.08?x-6.25*x*x:.04;float p=max(c.r,max(c.g,c.b));if(p>=.76){float n=1.-.0576/(p-.52);c*=n/p;c=mix(c,vec3(n),1.-1./(.15*(p-n)+1.));}c=max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.03),0.);return mix(c,c*c*(3.-2.*c),.16);}`,
);
// hand-written paints get the same finish when they go to the screen
THREE.ShaderMaterial.prototype.onBeforeCompile = function (s) {
  let f = s.fragmentShader;
  if (this.isRawShaderMaterial) return;
  const i = f.lastIndexOf('}');
  let a = '';
  if (!f.includes('<tonemapping_fragment>') && this.toneMapped !== false) a += '\n#include <tonemapping_fragment>\n';
  if (!f.includes('<colorspace_fragment>')) a += '\n#include <colorspace_fragment>\n';
  if (a) s.fragmentShader = f.slice(0, i) + a + f.slice(i);
};
const keep = new WeakMap(),
  none = () => {};
Object.defineProperty(THREE.MeshStandardMaterial.prototype, 'onBeforeCompile', {
  configurable: true,
  get() {
    let k = keep.get(this);
    if (!k) {
      k = wrap(none);
      keep.set(this, k);
    }
    return k;
  },
  set(f) {
    keep.set(this, f.lk ? f : wrap(f));
  },
});
function wrap(f) {
  const g = function (s, r) {
    f.call(this, s, r);
    hook(s);
    inject(s);
  };
  g.lk = 1;
  g.toString = () => 'lk' + f.toString();
  return g;
}

// ---------- light that has already bounced: the place is seen once from above, its colours and heights are blurred
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  M = (f, U) =>
    new THREE.ShaderMaterial({
      vertexShader: VS,
      fragmentShader: 'varying vec2 u;' + f,
      uniforms: U,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
export class Bounce {
  constructor(R) {
    this.R = R;
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.q.frustumCulled = false;
    this.s = new THREE.Scene();
    this.s.add(this.q);
    this.c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.done = {};
    this.mH = M(
      'uniform sampler2D m,d;void main(){vec3 c=min(texture2D(m,u).rgb,vec3(1.6));float y=60.-(1.+texture2D(d,u).x*70.);gl_FragColor=vec4(c,clamp(y,0.,7.));}',
      { m: { value: null }, d: { value: null } },
    );
    this.mB = M(
      'uniform sampler2D m;uniform vec2 d;void main(){vec4 c=vec4(0.);float w=0.;for(int i=-6;i<7;i++){float k=exp(-float(i*i)*.085);c+=texture2D(m,u+d*float(i))*k;w+=k;}gl_FragColor=c/w;}',
      { m: { value: null }, d: { value: new THREE.Vector2() } },
    );
  }
  pass(m, t) {
    this.q.material = m;
    this.R.setRenderTarget(t);
    this.R.render(this.s, this.c);
  }
  see(key, scene, hide) {
    if (this.done[key]) {
      const d = this.done[key];
      LK.g1.value = d[0].texture;
      LK.g2.value = d[1].texture;
      LK.on.value = 1;
      return;
    }
    const R = this.R,
      A = LK.area.value,
      N = 1024,
      h = { type: THREE.HalfFloatType },
      T = (n, o = {}) => new THREE.WebGLRenderTarget(n, n, { ...h, depthBuffer: false, ...o }),
      cam = new THREE.OrthographicCamera(-A.z, A.z, A.z, -A.z, 1, 71);
    cam.position.set(A.x, 60, A.y);
    cam.up.set(0, 0, -1);
    cam.lookAt(A.x, 0, A.y);
    cam.updateMatrixWorld();
    LK.on.value = 0;
    const off = hide.filter((o) => o && o.visible);
    off.forEach((o) => (o.visible = false));
    const f = scene.fog,
      sh = R.shadowMap.enabled,
      tm = R.toneMapping,
      bg = scene.background;
    scene.fog = null;
    R.toneMapping = THREE.NoToneMapping;
    R.shadowMap.autoUpdate = false;
    const a = new THREE.WebGLRenderTarget(N, N, { ...h, depthTexture: new THREE.DepthTexture(N, N, THREE.FloatType) }),
      b = T(N),
      c = T(N);
    R.setRenderTarget(a);
    R.clear();
    R.render(scene, cam);
    this.mH.uniforms.m.value = a.texture;
    this.mH.uniforms.d.value = a.depthTexture;
    this.pass(this.mH, b);
    const blur = (from, to, tmp, px) => {
      this.mB.uniforms.m.value = from.texture;
      this.mB.uniforms.d.value.set(px / N, 0);
      this.pass(this.mB, tmp);
      this.mB.uniforms.m.value = tmp.texture;
      this.mB.uniforms.d.value.set(0, px / N);
      this.pass(this.mB, to);
    };
    const g1 = T(N),
      t2 = T(256),
      g2 = T(256);
    blur(b, g1, c, 0.75);
    blur(g1, g2, t2, 2.1);
    const t3 = T(256);
    blur(g2, t3, t2, 3.4);
    a.depthTexture.dispose();
    a.dispose();
    b.dispose();
    c.dispose();
    t2.dispose();
    g2.dispose();
    R.setRenderTarget(null);
    scene.fog = f;
    R.toneMapping = tm;
    R.shadowMap.autoUpdate = true;
    off.forEach((o) => (o.visible = true));
    this.done[key] = [g1, t3];
    LK.g1.value = g1.texture;
    LK.g2.value = t3.texture;
    LK.on.value = 1;
  }
}
