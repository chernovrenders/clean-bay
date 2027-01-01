// Desktop finish: contact shadows from depth, soft bloom, gentle colour grade. Skipped on weak devices.
import { THREE } from './kit.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const M = (f, U) =>
  new THREE.ShaderMaterial({
    vertexShader: VS,
    fragmentShader: 'varying vec2 u;' + f,
    uniforms: U,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
const dot = (v) => {
  const t = new THREE.DataTexture(new Uint8Array([v, v, v, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};
export class Finish {
  constructor(R) {
    this.ao1 = this.bl1 = true;
    this.W1 = dot(255);
    this.B0 = dot(0);
    this.R = R;
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.q.frustumCulled = false;
    this.s = new THREE.Scene();
    this.s.add(this.q);
    this.c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const phone = matchMedia('(pointer:coarse)').matches && THREE.UnsignedInt101111Type,
      h = phone
        ? { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F' }
        : { type: THREE.HalfFloatType };
    /* half the memory traffic on phones */ this.a = new THREE.WebGLRenderTarget(4, 4, {
      ...h,
      samples: 4,
      depthTexture: new THREE.DepthTexture(4, 4, THREE.FloatType),
    });
    this.ao = new THREE.WebGLRenderTarget(4, 4, {
      format: THREE.RedFormat,
      depthBuffer: false,
    });
    this.b1 = new THREE.WebGLRenderTarget(4, 4, { ...h, depthBuffer: false });
    this.b2 = new THREE.WebGLRenderTarget(4, 4, { ...h, depthBuffer: false });
    if (phone) this.few = [1.9];
    const TP = phone ? 9 : 14;
    this.mA = M(
      `uniform sampler2D d;uniform mat4 ip;uniform mat4 pm;uniform vec2 px;
     vec3 unprojectAO(vec2 q,float z){vec4 v=ip*vec4(vec3(q,z)*2.-1.,1.);return v.xyz/v.w;}
     vec3 vp(vec2 q){q=(floor(q/px)+.5)*px;return unprojectAO(q,texture2D(d,q).x);}
     void main(){vec2 u0=u+px*.25;vec2 uv0=(floor(u0/px)+.5)*px;float z=texture2D(d,uv0).x;if(z>=.99999){gl_FragColor=vec4(1.);return;}vec3 p=unprojectAO(uv0,z);if(-p.z>=95.){gl_FragColor=vec4(1.);return;}vec3 r=vp(u0+vec2(px.x,0.))-p,l=p-vp(u0-vec2(px.x,0.)),t=vp(u0+vec2(0.,px.y))-p,b=p-vp(u0-vec2(0.,px.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
     float rot=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;float R=clamp(.75+(-p.z)*.012,.75,2.2);float sc=R*pm[1][1]*.5/max(-p.z,.5);float o=0.;for(int i=0;i<${TP};i++){float k=(float(i)+.5)/${TP}.;float a=rot+float(i)*2.399963;vec2 q=u+vec2(cos(a)*px.y/px.x*px.x/px.y,sin(a))*sc*k*vec2(px.x/px.y,1.);vec3 s=vp(q)-p;float L=length(s);o+=max(dot(s/max(L,.001),n)-.17,0.)*(1.-smoothstep(R*.25,R*1.25,L));}
     float A=clamp(1.-o/${TP}.*2.1,0.,1.);gl_FragColor=vec4(vec3(mix(A,1.,smoothstep(45.,95.,-p.z))),1.);}`,
      {
        d: { value: null },
        ip: { value: new THREE.Matrix4() },
        pm: { value: new THREE.Matrix4() },
        px: { value: new THREE.Vector2() },
      },
    );
    this.mB = M(
      'uniform sampler2D m;void main(){vec3 c=texture2D(m,u).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c*smoothstep(.95,1.9,l),vec3(6.)),1.);}',
      { m: { value: null } },
    );
    this.mG = M(
      'uniform sampler2D m;uniform vec2 d;void main(){vec3 c=texture2D(m,u).rgb*.2;for(int i=1;i<7;i++){float w=.8/(6.*2.)*(1.35-float(i)*.1);c+=(texture2D(m,u+d*float(i)).rgb+texture2D(m,u-d*float(i)).rgb)*w;}gl_FragColor=vec4(c,1.);}',
      { m: { value: null }, d: { value: new THREE.Vector2() } },
    );
    this.mF = M(
      `uniform sampler2D m,o,b;uniform vec2 px;vec3 nt(vec3 c){float x=min(c.r,min(c.g,c.b));float f=x<.08?x-6.25*x*x:.04;c-=f;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24;float n=1.-d*d/(p+d-.76);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
     void main(){vec3 c=texture2D(m,u).rgb;float a=(texture2D(o,u+px*vec2(-1.,-1.)).r+texture2D(o,u+px*vec2(1.,-1.)).r+texture2D(o,u+px*vec2(-1.,1.)).r+texture2D(o,u+px*vec2(1.,1.)).r)*.25;c*=mix(vec3(.46,.46,.55),vec3(1.),a);c+=texture2D(b,u).rgb*.42;c=nt(c*1.05);float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,1.03),0.);c=mix(c,c*c*(3.-2.*c),.16);vec2 v=u-.5;c*=1.-dot(v,v)*.26;gl_FragColor=vec4(c,1.);float dn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
     gl_FragColor=vec4(mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c))+dn/255.,1.);}`,
      { m: { value: null }, o: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } },
    );
  }
  // Mobile: filter edges and apply the original colour transform in one pass.
  mobile() {
    return (this.mPhone ||= M(
      `uniform sampler2D m;uniform vec2 px;
    vec3 nt(vec3 c){float x=min(c.r,min(c.g,c.b));float f=x<.08?x-6.25*x*x:.04;c-=f;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24;float n=1.-d*d/(p+d-.76);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}

    float lum(vec3 x){ float y=dot(x, vec3(.3,.59,.11)); return y/(y+.35); }
    vec3 sampleEdge(){
      vec3 c=texture2D(m,u).rgb;
      float a=lum(texture2D(m,u-px).rgb), b=lum(texture2D(m,u+vec2(px.x,-px.y)).rgb);
      float d=lum(texture2D(m,u+vec2(-px.x,px.y)).rgb), e=lum(texture2D(m,u+px).rgb);
      float l=lum(c), lo=min(l,min(min(a,b),min(d,e))), hi=max(l,max(max(a,b),max(d,e)));
      if (hi-lo<max(.04,.11*hi)) return c;
      vec2 dir=vec2(d+e-a-b,a+d-b-e);
      dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+max(.03*(a+b+d+e),.01)),-5.,5.)*px;
      vec3 p=.5*(texture2D(m,u-dir/6.).rgb+texture2D(m,u+dir/6.).rgb);
      vec3 q=.5*p+.25*(texture2D(m,u-dir*.5).rgb+texture2D(m,u+dir*.5).rgb);
      float k=lum(q);
      return mix(c,(k<lo||k>hi)?p:q,.88);
    }
    void main(){vec3 c=sampleEdge();c=nt(c*1.05);float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,1.03),0.);c=mix(c,c*c*(3.-2.*c),.16);vec2 v=u-.5;c*=1.-dot(v,v)*.26;gl_FragColor=vec4(c,1.);float dn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
     gl_FragColor=vec4(mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c))+dn/255.,1.);}`,
      { m: { value: null }, px: { value: new THREE.Vector2() } },
    ));
  }
  // jagged edges that are left after everything else are smoothed on the finished picture
  smooth() {
    return (this.mX ||= M(
      `uniform sampler2D m;uniform vec2 px;float L(vec3 c){return dot(c,vec3(.3,.59,.11));}void main(){vec3 c=texture2D(m,u).rgb;float l=L(c),a=L(texture2D(m,u+px*vec2(-1.,-1.)).rgb),b=L(texture2D(m,u+px*vec2(1.,-1.)).rgb),d=L(texture2D(m,u+px*vec2(-1.,1.)).rgb),e=L(texture2D(m,u+px*vec2(1.,1.)).rgb);float mn=min(l,min(min(a,b),min(d,e))),mx=max(l,max(max(a,b),max(d,e)));if(mx-mn<max(.045,mx*.10)){gl_FragColor=vec4(c,1.);return;}vec2 q=vec2(-((a+b)-(d+e)),(a+d)-(b+e));float r=1./(min(abs(q.x),abs(q.y))+max((a+b+d+e)*.03,.008));q=clamp(q*r,-6.,6.)*px;vec3 A=.5*(texture2D(m,u+q*(1./3.-.5)).rgb+texture2D(m,u+q*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(m,u-q*.5).rgb+texture2D(m,u+q*.5).rgb);float k=L(B);gl_FragColor=vec4(k<mn||k>mx?A:B,1.);}`,
      { m: { value: null }, px: { value: new THREE.Vector2() } },
    ));
  }
  // ms: smoothing of edges, ao: soft contact shadows, bl: glow
  set(ms, ao, bl) {
    this.ao1 = ao;
    this.bl1 = bl;
    if (this.a.samples !== ms || !!this.a.depthTexture !== ao) {
      this.a.dispose();
      this.a.samples = ms;
      this.a.depthTexture = ao ? new THREE.DepthTexture(this.a.width, this.a.height, THREE.FloatType) : null;
    }
  }
  size(w, h) {
    (this.f ||= new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false })).setSize(w, h);
    this.a.setSize(w, h);
    this.ao.setSize(w >> 1, h >> 1);
    this.b1.setSize(w >> 2, h >> 2);
    this.b2.setSize(w >> 2, h >> 2);
    this.w = w;
    this.h = h;
  }
  pass(m, t) {
    this.q.material = m;
    this.R.setRenderTarget(t);
    this.R.render(this.s, this.c);
  }
  render(scene, cam) {
    const R = this.R,
      { mA, mB, mG, mF } = this,
      W = this.w,
      H = this.h;
    R.setRenderTarget(this.a);
    R.render(scene, cam);
    this.tris = R.info.render.triangles;
    this.calls = R.info.render.calls;
    const sh = R.shadowMap.autoUpdate;
    R.shadowMap.autoUpdate = false;
    if (this.few && !this.ao1 && !this.bl1 && !this.a.samples) {
      const fx = this.mobile();
      fx.uniforms.m.value = this.a.texture;
      fx.uniforms.px.value.set(1 / W, 1 / H);
      this.pass(fx, null);
      R.shadowMap.autoUpdate = sh;
      return;
    }
    mA.uniforms.d.value = this.a.depthTexture;
    mA.uniforms.ip.value.copy(cam.projectionMatrixInverse);
    mA.uniforms.pm.value.copy(cam.projectionMatrix);
    mA.uniforms.px.value.set(1 / W, 1 / H);
    if (this.ao1) this.pass(mA, this.ao);
    if (this.bl1) {
      mB.uniforms.m.value = this.a.texture;
      this.pass(mB, this.b1);
      for (const k of this.few || [1, 2.6]) {
        mG.uniforms.m.value = this.b1.texture;
        mG.uniforms.d.value.set((4 * k) / W, 0);
        this.pass(mG, this.b2);
        mG.uniforms.m.value = this.b2.texture;
        mG.uniforms.d.value.set(0, (4 * k) / H);
        this.pass(mG, this.b1);
      }
    }
    mF.uniforms.m.value = this.a.texture;
    mF.uniforms.o.value = this.ao1 ? this.ao.texture : this.W1;
    mF.uniforms.b.value = this.bl1 ? this.b1.texture : this.B0;
    mF.uniforms.px.value.set(2 / W, 2 / H);
    if (this.few && this.a.samples === 4 && globalThis.__bayNoFXAA === true) {
      this.pass(mF, null);
      R.shadowMap.autoUpdate = sh;
      return;
    }
    this.pass(mF, this.f);
    const x = this.smooth();
    x.uniforms.m.value = this.f.texture;
    x.uniforms.px.value.set(1 / W, 1 / H);
    this.pass(x, null);
    R.shadowMap.autoUpdate = sh;
  }
}
