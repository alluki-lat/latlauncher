// Осколки — эффекты: черепки с простой физикой, золотая пыль, бумажный ярлык
import * as THREE from '../three.module.min.js';
import { LOOK } from './piece.js?v=1';
const V = THREE.Vector3, Qn = THREE.Quaternion, rnd = (a = 1, b = 0) => b + Math.random() * (a - b), col = h => new THREE.Color(h);

// ───────── фигура, разбитая на черепки: одна сетка, у каждого черепка своё место и поворот ─────────
export class Shards {
  constructor(P, side, pos, ry, seam) {
    const n = this.n = P.cen.length; this.p = []; this.v = []; this.q = []; this.w = []; this.s = new Float32Array(n).fill(1); this.up = Array.from({ length: 14 }, () => new THREE.Vector4(0, -9, 0, 0)); this.uq = Array.from({ length: 14 }, () => new THREE.Vector4(0, 0, 0, 1)); this.rot = new Qn().setFromAxisAngle(new V(0, 1, 0), ry); this.org = pos.clone(); this.cen = P.cen.map(c => new V(...c).applyQuaternion(this.rot));
    for (let i = 0; i < n; i++) { this.p.push(this.cen[i].clone().add(pos)); this.v.push(new V()); this.q.push(this.rot.clone()); this.w.push(new V()) }
    const L = LOOK[side], u = this.u = { uP: { value: this.up }, uQ: { value: this.uq }, uGold: { value: 0 }, uGl: { value: col(L.glaze) }, uCl: { value: col(side ? 0x8a5638 : 0xd9c6a4) } };
    const m = new THREE.MeshStandardMaterial({ roughness: .12, metalness: 0 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aId,aG; uniform vec4 uP[14],uQ[14]; varying float vG; vec3 rq(vec3 v,vec4 q){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }').replace('#include <beginnormal_vertex>', 'int ii=int(aId+.5); vec3 objectNormal=rq(vec3(normal),uQ[ii]);').replace('#include <begin_vertex>', 'vec3 transformed=rq(position*uP[int(aId+.5)].w,uQ[int(aId+.5)])+uP[int(aId+.5)].xyz; vG=aG;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vG; uniform float uGold; uniform vec3 uGl,uCl;').replace('#include <color_fragment>', '#include <color_fragment>\n float gz=smoothstep(.35,.65,vG); diffuseColor.rgb=mix(mix(uCl,uGl,gz),vec3(.90,.62,.20),uGold);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(.92,.11,gz),.26,uGold);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor=uGold;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(.85,.42,.08)*uGold*.55;') }; m.customProgramCacheKey = () => 'sh2';
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aId; uniform vec4 uP[14],uQ[14]; vec3 rq(vec3 v,vec4 q){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }').replace('#include <begin_vertex>', 'vec3 transformed=rq(position*uP[int(aId+.5)].w,uQ[int(aId+.5)])+uP[int(aId+.5)].xyz;') };
    this.mesh = new THREE.Mesh(P.shard, m); this.mesh.customDepthMaterial = d; this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.sync(); this.rec = null; this.hits = 0;
  }
  // разлёт: dir — направление удара, k — сила
  burst(dir, k) { for (let i = 0; i < this.n; i++) { const c = this.cen[i], r = new V(c.x, 0, c.z); if (r.lengthSq() < 1e-4) r.set(rnd(1, -1), 0, rnd(1, -1)); r.normalize(); this.v[i].copy(r).multiplyScalar(rnd(1.7, .5) * k).addScaledVector(dir, rnd(2.6, 1.0) * k); this.v[i].y = rnd(2.9, 1.1) * k * (.6 + c.y * .55); this.w[i].set(rnd(9, -9), rnd(9, -9), rnd(9, -9)).multiplyScalar(k) } }
  step(dt) {
    let hit = 0; for (let i = 0; i < this.n; i++) {
      const p = this.p[i], v = this.v[i], w = this.w[i]; v.y -= 13 * dt; p.addScaledVector(v, dt); const a = w.length() * dt; if (a > 1e-5) this.q[i].premultiply(new Qn().setFromAxisAngle(w.clone().normalize(), a)); const g = Math.max(Math.abs(p.x), Math.abs(p.z)) > 4.62 ? -.22 : .045;
      if (p.y < g) { p.y = g; if (v.y < -1) hit = Math.max(hit, -v.y); v.y = v.y < -.7 ? -v.y * .34 : 0; v.x *= .72; v.z *= .72; w.multiplyScalar(.62); if (!v.y) w.multiplyScalar(.6) }
    } if (this.rec) this.rec.push([this.p.map(a => a.clone()), this.q.map(a => a.clone())]); this.sync(); return hit;
  }
  sync() { for (let i = 0; i < this.n; i++) { const p = this.p[i], q = this.q[i]; this.up[i].set(p.x, p.y, p.z, this.s[i]); this.uq[i].set(q.x, q.y, q.z, q.w) } }
  frame(k) { const L = this.rec; if (!L || !L.length) return; const f = Math.max(0, Math.min(L.length - 1.001, k * (L.length - 1))), i = f | 0, t = f - i, A = L[i], B = L[Math.min(i + 1, L.length - 1)]; for (let j = 0; j < this.n; j++) { this.p[j].lerpVectors(A[0][j], B[0][j], t); this.q[j].slerpQuaternions(A[1][j], B[1][j], t) } this.sync() }
  free() { this.mesh.removeFromParent(); this.mesh.material.dispose(); this.mesh.customDepthMaterial.dispose() }
}

// ───────── светящиеся точки: искры, золотая пыль, пепел ─────────
export class Dust {
  constructor(scene, n = 420) {
    this.n = n; this.i = 0; const g = this.g = new THREE.BufferGeometry(); this.P = new Float32Array(n * 3).fill(-99); this.C = new Float32Array(n * 4); this.S = new Float32Array(n); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.C, 4)); g.setAttribute('aS', new THREE.BufferAttribute(this.S, 1)); this.L = Array.from({ length: n }, () => ({ t: 1, d: 1, v: new V(), g: 0, k: 0, r: 1, g2: 1, b: 1, s: 1, to: null })); this.live = 0;
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uK: { value: 600 } }, vertexShader: 'attribute vec4 aC; attribute float aS; varying vec4 vC; uniform float uK; void main(){ vC=aC; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=aS*uK/-p.z; }', fragmentShader: 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.0,d); a=(a*a*.55+smoothstep(.42,.1,d)*.75)*vC.a; gl_FragColor=vec4(mix(vC.rgb,vec3(1.,.96,.82),smoothstep(.36,.0,d)*.75)*a,a*.82); }' });
    this.o = new THREE.Points(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 5; scene.add(this.o);
  }
  add(p, v, d, c, s, o = {}) { const i = this.i = (this.i + 1) % this.n, q = this.L[i]; q.t = -(o.wait || 0); q.d = d; q.v.copy(v); q.g = o.g ?? 0; q.k = o.drag ?? 1.4; q.s = s; q.r = c[0]; q.g2 = c[1]; q.b = c[2]; q.to = o.to || null; q.from = o.to ? p.clone() : null; q.arc = o.arc || 0; this.P[i * 3] = p.x; this.P[i * 3 + 1] = p.y; this.P[i * 3 + 2] = p.z; this.live = Math.max(this.live, d + (o.wait || 0)) }
  step(dt) {
    if (this.live <= 0) { this.o.visible = false; return false } this.o.visible = true; this.live -= dt; const P = this.P, C = this.C, S = this.S;
    for (let i = 0; i < this.n; i++) { const q = this.L[i]; if (q.t >= q.d) { if (S[i]) { S[i] = 0; C[i * 4 + 3] = 0; P[i * 3 + 1] = -99 } continue } q.t += dt; if (q.t < 0) { S[i] = 0; continue } const k = Math.min(1, q.t / q.d); if (q.to) { const e = k * k * (3 - 2 * k), b = Math.sin(e * Math.PI) * q.arc; P[i * 3] = q.from.x + (q.to.x - q.from.x) * e + q.v.x * Math.sin(k * 3.14); P[i * 3 + 1] = q.from.y + (q.to.y - q.from.y) * e + b; P[i * 3 + 2] = q.from.z + (q.to.z - q.from.z) * e + q.v.z * Math.sin(k * 3.14) } else { q.v.y -= q.g * dt; const f = Math.exp(-q.k * dt); q.v.x *= f; q.v.z *= f; P[i * 3] += q.v.x * dt; P[i * 3 + 1] += q.v.y * dt; P[i * 3 + 2] += q.v.z * dt; if (q.g > 0 && P[i * 3 + 1] < .02) { P[i * 3 + 1] = .02; q.v.y *= -.3 } } S[i] = q.s * (k < .15 ? k / .15 : 1 - (k - .15) / .85 * .75); C[i * 4] = q.r; C[i * 4 + 1] = q.g2; C[i * 4 + 2] = q.b; C[i * 4 + 3] = k < .7 ? 1 : (1 - k) / .3 }
    this.g.attributes.position.needsUpdate = this.g.attributes.aC.needsUpdate = this.g.attributes.aS.needsUpdate = true; return true;
  }
}

// ───────── бумажный ярлык разовой прокачки ─────────
let TT = null; function tagTex() {
  if (TT) return TT; const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f6edd6'; x.fillRect(0, 0, 128, 256); for (let i = 0; i < 700; i++) { x.fillStyle = 'rgba(150,120,70,' + Math.random() * .10 + ')'; x.fillRect(Math.random() * 128, Math.random() * 256, 2 + Math.random() * 12, 1) }
  x.fillStyle = '#c8281b'; x.fillRect(0, 0, 128, 15); x.fillRect(0, 241, 128, 15); x.beginPath(); x.arc(64, 176, 37, 0, 7); x.fill(); x.strokeStyle = '#1b1c2c'; x.lineCap = 'round'; x.lineWidth = 15; x.beginPath(); x.moveTo(64, 48); x.quadraticCurveTo(58, 80, 66, 118); x.moveTo(34, 78); x.quadraticCurveTo(64, 70, 96, 74); x.stroke();
  TT = new THREE.CanvasTexture(c); TT.colorSpace = THREE.SRGBColorSpace; TT.anisotropy = 8; return TT;
}
let TG = null; export const TAG_AT = { P: [.56, .185, .24], N: [.52, .245, .16], B: [.66, .205, .17], R: [.68, .270, .08], Q: [.80, .225, .15], K: [.84, .240, .15] };
export function tagMesh(k) {
  if (!TG) { TG = new THREE.PlaneGeometry(.255, .51, 5, 10); const p = TG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) - .255, u = -y / .51; p.setXYZ(i, x, y, .055 * u * u + .028 * Math.sin(u * 5.2) - x * x * 1.5) } TG.computeVertexNormals() }
  const u = { uBurn: { value: 0 }, uTime: { value: 0 } }, m = new THREE.MeshStandardMaterial({ map: tagTex(), side: 2, roughness: .9, envMapIntensity: .6 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', 'vec3 transformed=position; transformed.z+=.018*(-position.y/.51)*sin(uTime*2.1+position.y*7.);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBurn; float hb(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); } float nb(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hb(i),hb(i+vec2(1,0)),f.x),mix(hb(i+vec2(0,1)),hb(i+vec2(1,1)),f.x),f.y); }').replace('#include <map_fragment>', '#include <map_fragment>\n float bn=vMapUv.y*.75+nb(vMapUv*vec2(6.,13.))*.32+nb(vMapUv*vec2(17.,37.))*.10; float bf=uBurn*1.35; if(bn<bf&&uBurn>0.) discard; float eb=uBurn>0.?smoothstep(.16,.0,bn-bf):0.; diffuseColor.rgb*=1.-eb*.95;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(3.4,1.05,.18)*smoothstep(.055,.0,bn-bf)*step(.0001,uBurn);') }; m.customProgramCacheKey = () => 'tag1';
  const o = new THREE.Mesh(TG, m), a = TAG_AT[k]; o.position.set(0, a[0], a[1]); o.rotation.x = -a[2] - .12; o.castShadow = true; o.userData.u = u; return o;
}

// ───────── значки над фигурами: сохнет, отдыхает ─────────
const ST = {}; export function badge(kind) {
  if (!ST[kind]) { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.fillStyle = kind === 'dry' ? '#e9ac3a' : '#7f8fb8'; x.beginPath(); x.arc(48, 48, 42, 0, 7); x.fill(); x.strokeStyle = '#141c38'; x.lineWidth = 5; x.stroke(); x.fillStyle = '#141c38'; if (kind === 'dry') { x.beginPath(); x.moveTo(48, 18); x.bezierCurveTo(56, 34, 68, 46, 68, 57); x.arc(48, 57, 20, 0, Math.PI); x.bezierCurveTo(28, 46, 40, 34, 48, 18); x.fill() } else { x.font = '900 40px Commissioner, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('zz', 48, 46) } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; ST[kind] = t }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ST[kind], depthTest: false, transparent: true })); s.scale.setScalar(.36); s.renderOrder = 6; return s;
}
