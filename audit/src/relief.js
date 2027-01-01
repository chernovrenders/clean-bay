// Real hills under a flat game: everything is reckoned on a level map, and the ground is lifted while it is drawn.
// Things stand upright on a slope, the car alone is tilted as one solid body (materials marked RLCAR).
import * as THREE from 'three';
const NX = 361,
  NZ = 161,
  X0 = -120,
  Z0 = -112,
  C = 1; // one point per metre
const U = {
  rlT: { value: null },
  rlB: { value: new THREE.Vector4(X0 - C / 2, Z0 - C / 2, 1 / (NX * C), 1 / (NZ * C)) },
  rlK: { value: 0 },
  rlM: { value: new THREE.Matrix4() },
};
export const RL = { on: false, H: null, U, box: { X0, Z0, NX, NZ, C } };
const half = THREE.DataUtils.toHalfFloat,
  cl = (v, a, b) => (v < a ? a : v > b ? b : v);
// bilinear height, the very same that the graphics card reads
export const alt = (x, z) => {
  const H = RL.H;
  if (!RL.on || !H) return 0;
  const u = (x - X0) / C,
    v = (z - Z0) / C;
  if (u < 0 || v < 0 || u > NX - 1 || v > NZ - 1) return 0;
  const i = Math.min(NX - 2, u | 0),
    j = Math.min(NZ - 2, v | 0),
    f = u - i,
    g = v - j,
    a = H[j * NX + i],
    b = H[j * NX + i + 1],
    c = H[(j + 1) * NX + i],
    d = H[(j + 1) * NX + i + 1];
  return (a + (b - a) * f) * (1 - g) + (c + (d - c) * f) * g;
};
export const steep = (x, z, e = 1.2) => [(alt(x + e, z) - alt(x - e, z)) / (2 * e), (alt(x, z + e) - alt(x, z - e)) / (2 * e)];
export function setRelief(H) {
  RL.H = H;
  if (H && H.tex) {
    RL.on = true;
    U.rlT.value = H.tex;
    U.rlK.value = 1;
  } else {
    RL.on = false;
    U.rlK.value = 0;
  }
}
export function pack(f) {
  const H = new Float32Array(NX * NZ),
    D = new Uint16Array(NX * NZ * 4);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) H[j * NX + i] = f(X0 + i * C, Z0 + j * C);
  const h = (i, j) => H[cl(j, 0, NZ - 1) * NX + cl(i, 0, NX - 1)];
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const o = (j * NX + i) * 4;
      D[o] = half(h(i, j));
      D[o + 1] = half((h(i + 1, j) - h(i - 1, j)) / (2 * C));
      D[o + 2] = half((h(i, j + 1) - h(i, j - 1)) / (2 * C));
      D[o + 3] = half(1);
    }
  const t = new THREE.DataTexture(D, NX, NZ, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  H.tex = t;
  return H;
}
const DECL = `uniform sampler2D rlT;uniform vec4 rlB;uniform float rlK;uniform mat4 rlM;
vec3 rlH(vec2 q){vec2 u=(q-rlB.xy)*rlB.zw;if(u.x<.0014||u.y<.0031||u.x>.9986||u.y>.9969)return vec3(0.);return texture2D(rlT,u).xyz;}
vec3 rlMove(vec3 p){
#ifdef RLCAR
return (rlM*vec4(p,1.)).xyz;
#else
#ifdef RLSOLO
return vec3(p.x,p.y+rlH(modelMatrix[3].xz).x,p.z);
#else
float rf=modelMatrix[1][3];if(rf>.5){vec3 a=vec3(p.x,p.y+modelMatrix[0][3],p.z);return rf>1.001?mix(a,(rlM*vec4(p,1.)).xyz,rf-1.):a;}
return p.y<70.?vec3(p.x,p.y+rlH(p.xz).x,p.z):p;
#endif
#endif
}
#ifdef USE_INSTANCING
vec3 rlInst(vec3 p){
#if defined(RLCAR)||defined(RLSOLO)
return rlMove(p);
#else
vec4 o=modelMatrix*instanceMatrix[3];if(modelMatrix[1][3]>.9)return rlMove(p);if(modelMatrix[1][3]>.5)return vec3(p.x,p.y+rlH(o.xz).x,p.z);float k=smoothstep(1.35,2.3,p.y-o.y);return vec3(p.x,p.y+mix(rlH(p.xz).x,rlH(o.xz).x,k),p.z);
#endif
}
#endif
vec3 rlNorm(vec3 n,vec2 q){
#ifdef RLCAR
return mat3(rlM)*n;
#elif defined(RLSOLO)
return n;
#else
float rf=modelMatrix[1][3];if(rf>.5)return rf>1.001?mix(n,mat3(rlM)*n,rf-1.):n;
vec3 h=rlH(q);return vec3(n.x-h.y*n.y,n.y,n.z-h.z*n.y);
#endif
}
`;
export function inject(s) {
  let v = s.vertexShader;
  if (!v || v.includes('rlMove') || !/modelViewMatrix|project_vertex/.test(v) || v.includes('vec4(position.xy,0.,1.)')) return;
  Object.assign(s.uniforms, U);
  v = v
    .replace(
      '#include <project_vertex>',
      `vec4 mvPosition=vec4(transformed,1.);
 #ifdef USE_INSTANCING
  mvPosition=instanceMatrix*mvPosition;
 #endif
 if(rlK>.5){vec4 rlW=modelMatrix*mvPosition;rlW.w=1.;
 #ifdef USE_INSTANCING
  rlW.xyz=rlInst(rlW.xyz);
 #else
  rlW.xyz=rlMove(rlW.xyz);
 #endif
 mvPosition=viewMatrix*rlW;}else mvPosition=modelViewMatrix*mvPosition;
 gl_Position=projectionMatrix*mvPosition;`,
    )
    .replace(
      '#include <worldpos_vertex>',
      `#include <worldpos_vertex>
 #if defined(USE_ENVMAP)||defined(DISTANCE)||defined(USE_SHADOWMAP)||defined(USE_TRANSMISSION)||NUM_SPOT_LIGHT_COORDS>0
 if(rlK>.5){worldPosition.w=1.;
 #ifdef USE_INSTANCING
  worldPosition.xyz=rlInst(worldPosition.xyz);
 #else
  worldPosition.xyz=rlMove(worldPosition.xyz);
 #endif
 }
 #endif`,
    )
    .replace(
      '#include <defaultnormal_vertex>',
      `#include <defaultnormal_vertex>
 if(rlK>.5){vec4 rlQ=vec4(position,1.);
 #ifdef USE_INSTANCING
  rlQ=instanceMatrix*rlQ;
 #endif
 rlQ=modelMatrix*rlQ;vec3 rlN=(vec4(transformedNormal,0.)*viewMatrix).xyz;transformedNormal=(viewMatrix*vec4(rlNorm(rlN,rlQ.xz),0.)).xyz;}`,
    )
    .replace(
      /vec4 mvPosition = modelViewMatrix\[ 3 \];/,
      'vec4 mvPosition = modelViewMatrix[ 3 ];if(rlK>.5){vec4 rlW=modelMatrix[3];rlW.xyz=rlMove(rlW.xyz);mvPosition=viewMatrix*rlW;}',
    )
    .replace(
      /projectionMatrix\s*\*\s*modelViewMatrix\s*\*\s*vec4\(\s*([\w.]+)\s*,\s*1\.0?\s*\)/g,
      '(projectionMatrix*viewMatrix*vec4(rlK>.5?rlMove((modelMatrix*vec4($1,1.)).xyz):(modelMatrix*vec4($1,1.)).xyz,1.))',
    )
    .replace(
      /modelViewMatrix\s*\*\s*vec4\(\s*([\w.]+)\s*,\s*1\.0?\s*\)/g,
      '(viewMatrix*vec4(rlK>.5?rlMove((modelMatrix*vec4($1,1.)).xyz):(modelMatrix*vec4($1,1.)).xyz,1.))',
    );
  if (/rlMove|rlNorm/.test(v)) s.vertexShader = DECL + v;
}
// every material that has no shader changes of its own passes through here
THREE.Material.prototype.onBeforeCompile = function (s) {
  inject(s);
};
// what is on the screen is judged by where it really stands
const _c = new THREE.Vector3(),
  _s = new THREE.Sphere(),
  io = THREE.Frustum.prototype.intersectsObject,
  pr = THREE.Vector3.prototype.project;
THREE.Frustum.prototype.intersectsObject = function (o) {
  if (!RL.on || o.userData.pack) return io.call(this, o);
  if (o.boundingSphere !== undefined) {
    if (o.boundingSphere === null) o.computeBoundingSphere();
    _s.copy(o.boundingSphere).applyMatrix4(o.matrixWorld);
  } else {
    const g = o.geometry;
    if (g.boundingSphere === null) g.computeBoundingSphere();
    _s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
  }
  if (_s.radius > 60) return true;
  _s.center.y += alt(_s.center.x, _s.center.z);
  _s.radius = _s.radius * 1.35 + 1;
  return this.intersectsSphere(_s);
};
THREE.Vector3.prototype.project = function (cam) {
  if (RL.on) this.y += alt(this.x, this.z);
  return pr.call(this, cam);
};
// the car: a rigid tilt from the ground under its four corners; while it works beside the road it leans with everything else
const _x = new THREE.Vector3(),
  _y = new THREE.Vector3(),
  _z = new THREE.Vector3(),
  _q = new THREE.Matrix4(),
  _r = new THREE.Matrix4();
let k0 = 0;
export function carTilt(S, dt, still, flat) {
  if (!RL.on) return;
  const s = Math.sin(S.h),
    c = Math.cos(S.h),
    f = 1.75,
    w = 0.95,
    h = (a, b) => alt(S.x + s * a + c * b, S.z + c * a - s * b),
    hf = h(f, 0),
    hb = h(-f, 0),
    hl = h(0, w),
    hr = h(0, -w),
    y = flat ? alt(S.x, S.z) : Math.max((hf + hb) / 2, alt(S.x, S.z) * 0.5 + (hf + hb) / 4),
    k = flat ? 0 : Math.max(0, 1 - Math.max(0, S.y - 0.3) * 0.4),
    e = Math.min(1, dt * 9);
  S.gp = (S.gp || 0) + (((hf - hb) / (2 * f)) * k - (S.gp || 0)) * e;
  S.gr = (S.gr || 0) + (((hl - hr) / (2 * w)) * k - (S.gr || 0)) * e;
  S.ga = y;
  const air = Math.max(0, S.y - 0.05);
  if (air < 0.05 || S.gb == null) S.gb = y;
  k0 += ((still ? 1 : 0) - k0) * Math.min(1, dt * 4);
  RL.k = k0;
  RL.x = S.x;
  RL.z = S.z;
  _z.set(s, S.gp, c).normalize();
  _x.set(c, S.gr, -s).normalize();
  _y.crossVectors(_z, _x).normalize();
  _x.crossVectors(_y, _z);
  const A = U.rlM.value.elements; // columns of the tilt in world axes
  _q.makeBasis(_x, _y, _z);
  _r.makeBasis(new THREE.Vector3(c, 0, -s), new THREE.Vector3(0, 1, 0), new THREE.Vector3(s, 0, c)).invert();
  _q.multiply(_r);
  const E = _q.elements;
  for (let i = 0; i < 12; i++) A[i] = E[i];
  A[12] = S.x - A[0] * S.x - A[8] * S.z;
  A[13] = y - A[1] * S.x - A[9] * S.z;
  A[14] = S.z - A[2] * S.x - A[10] * S.z;
  A[15] = 1;
}
export const lift = (p, S) => p.applyMatrix4(U.rlM.value);
// a tower, a cabin, a house: stands on its own spot and is never bent by the ground
const twinS = new WeakMap();
export const solo = (o) => {
  o.traverse((m) => {
    const q = m.material;
    if (!q || Array.isArray(q) || q.defines?.RLSOLO != null) return;
    let t = twinS.get(q);
    if (!t) {
      t = q.clone();
      if (Object.getOwnPropertyDescriptor(q, 'onBeforeCompile') || q.isMeshStandardMaterial)
        t.onBeforeCompile = q.onBeforeCompile;
      t.customProgramCacheKey = q.customProgramCacheKey;
      t.defines = { ...(q.defines || {}), RLSOLO: '' };
      twinS.set(q, t);
    }
    m.material = t;
  });
  return o;
};
// marks a tree of meshes as part of the car (or takes the mark away)
const twin = new WeakMap();
export function lean(o, on, MATS) {
  o.traverse((m) => {
    const a = m.material;
    if (!a) return;
    const f = (q) => {
      if (on) {
        if (q.defines?.RLCAR != null) return q;
        if (!MATS.has(q) && !q.userData.shared) {
          (q.defines ||= {}).RLCAR = '';
          q.needsUpdate = true;
          return q;
        }
        let t = twin.get(q);
        if (!t) {
          t = q.clone();
          if (Object.getOwnPropertyDescriptor(q, 'onBeforeCompile') || q.isMeshStandardMaterial)
            t.onBeforeCompile = q.onBeforeCompile;
          t.customProgramCacheKey = q.customProgramCacheKey;
          t.defines = { ...(q.defines || {}), RLCAR: '' };
          twin.set(q, t);
          t.userData.flat = q;
        }
        return t;
      }
      return q.userData.flat || q;
    };
    m.material = Array.isArray(a) ? a.map(f) : f(a);
  });
}

// Everything that is a thing of its own (a cube, a bin, a cow, a ramp) keeps its shape: the whole of it goes up by the height of the spot where it stands.
// The height travels in the spare row of the matrix, only while the thing is being drawn. Beside the working car it leans together with the car.
const size = new WeakMap(),
  _b = new THREE.Box3(),
  _v = new THREE.Vector3(),
  P3 = THREE.Object3D.prototype;
const small = (r) => {
  let q = size.get(r);
  if (q === undefined) {
    _b.setFromObject(r);
    _b.isEmpty() || _b.getSize(_v);
    const w = Math.max(_v.x, _v.z);
    q = _b.isEmpty() ? 1 : w > 17 || (w > 1.2 && _v.y < 0.45) || (w > 10 && _v.y < 1.7) ? 0 : 1;
    size.set(r, q);
  }
  return q;
};
const slim = (m) => {
  let q = size.get(m);
  if (q === undefined) {
    const g = m.geometry;
    g.boundingBox || g.computeBoundingBox();
    g.boundingBox.getSize(_v);
    const a = Math.max(_v.x, _v.z),
      b = Math.min(_v.x, _v.z);
    q = a < 1.9 && (a < b * 2.2 || a < 0.5) ? 1 : 0;
    size.set(m, q);
  }
  return q;
};
export const rootOf = (o) => {
  let r = null;
  for (let q = o; q && q.parent; q = q.parent) if (q === RL.truck || q.position.x || q.position.z) r = q;
  return r;
};
export function put(o) {
  if (!RL.on || o.isLight) return;
  const e = o.matrixWorld.elements;
  if (o.userData.pack) {
    e[3] = 0;
    e[7] = 1;
    return;
  }
  const d = o.material?.defines;
  if (d && (d.RLCAR != null || d.RLSOLO != null)) return;
  const r = rootOf(o);
  if (o.isInstancedMesh && (!r || (!r.userData.rlAt && r !== RL.truck))) {
    if (slim(o)) e[7] = 0.75;
    return;
  }
  if (!r) return;
  if (r === RL.truck) {
    e[7] = 2;
    return;
  }
  const at = r.userData.rlAt;
  if (!at && !small(r)) return;
  const x = at ? at[0] : r.matrixWorld.elements[12],
    z = at ? at[1] : r.matrixWorld.elements[14],
    c = cl(1 - (Math.hypot(x - RL.x, z - RL.z) - 4.5) / 3.5, 0, 1) || 0;
  e[3] = alt(x, z);
  e[7] = 1 + (RL.k || 0) * c * c * (3 - 2 * c);
}
export function off(o) {
  const e = o.matrixWorld.elements;
  e[3] = e[7] = 0;
}
P3.onBeforeRender = P3.onBeforeShadow = function () {
  put(this);
};
P3.onAfterRender = P3.onAfterShadow = function () {
  off(this);
};
// the spare row must not get into the direction of light: normals are reckoned from the clean matrix
THREE.Material.prototype.onBeforeRender = function (R, scene, cam, geo, o) {
  const e = o.matrixWorld.elements,
    a = e[3],
    b = e[7];
  if (!a && !b) return;
  e[3] = e[7] = 0;
  o.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, o.matrixWorld);
  o.normalMatrix.getNormalMatrix(o.modelViewMatrix);
  e[3] = a;
  e[7] = b;
};
