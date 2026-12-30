// Осколки — фигуры: загрузка сеток, глазурь, швы кинцуги, роспись, черепки
import * as THREE from '../three.module.min.js';
export const NAMES = ' PNBRQK';

// Та же кривизна трещин, что в tools/oskolki/pieces.py (функция warp)
const CRACK = `
uniform vec3 uSeed[14]; uniform int uSeeds;
vec3 crackWarp(vec3 p){ return p + vec3(.022*sin(17.*p.y+2.1)+.012*sin(31.*p.z+.7), .022*sin(15.*p.z+1.3)+.012*sin(29.*p.x+4.1), .022*sin(16.*p.x+3.7)+.012*sin(33.*p.y+5.2)); }
// расстояние до ближайшей трещины
float crack(vec3 p){ p=crackWarp(p); float a=1e9; vec3 s=vec3(0.); for(int i=0;i<14;i++){ if(i>=uSeeds)break; vec3 d=p-uSeed[i]; float q=dot(d,d); if(q<a){a=q;s=uSeed[i];} } float e=1e9; for(int i=0;i<14;i++){ if(i>=uSeeds)break; vec3 t=uSeed[i]-s; float l=dot(t,t); if(l<1e-6)continue; vec3 d=p-uSeed[i]; e=min(e,(dot(d,d)-a)/(2.*sqrt(l))); } return e; }
`;

export async function loadPieces(base, v) {
  const [meta, buf] = await Promise.all([fetch(base + 'pieces.json?v=' + v).then(r => r.json()), fetch(base + 'pieces.bin?v=' + v).then(r => r.arrayBuffer())]);
  const out = {}; for (const k in meta.p) {
    const p = meta.p[k], S = 1 / 16000, g = new THREE.BufferGeometry();
    const f = (r, C) => new C(buf, r[0], r[1]), pos = new Float32Array(p.v[1]), src = f(p.v, Int16Array); for (let i = 0; i < pos.length; i++) pos[i] = src[i] * S;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(f(p.n, Int8Array), 4, true)); g.setAttribute('aAO', new THREE.BufferAttribute(f(p.a, Uint8Array), 2, true)); g.setIndex(new THREE.BufferAttribute(f(p.i, Uint16Array), 1)); g.computeBoundingSphere();
    const q = p.sh, h = new THREE.BufferGeometry(), a = f(q.v, Int16Array), n = a.length / 4, w = new Float32Array(n * 3), id = new Float32Array(n), cen = q.c; for (let i = 0; i < n; i++) { w[i * 3] = a[i * 4] * S; w[i * 3 + 1] = a[i * 4 + 1] * S; w[i * 3 + 2] = a[i * 4 + 2] * S; id[i] = a[i * 4 + 3] }
    h.setAttribute('position', new THREE.BufferAttribute(w, 3)); const nn = f(q.n, Int8Array), gl = new Float32Array(n); for (let i = 0; i < n; i++) gl[i] = nn[i * 4 + 3] / 127; h.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); h.setAttribute('aG', new THREE.BufferAttribute(gl, 1)); h.setAttribute('aId', new THREE.BufferAttribute(id, 1)); h.setIndex(new THREE.BufferAttribute(f(q.i, Uint16Array), 1)); h.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .6, 0), 60);
    out[k] = { geo: g, shard: h, cen, h: p.h, r: p.r, seeds: p.seeds.map(s => new THREE.Vector3(...s)) };
  } return out;
}

// Цвета двух сторон: белый фарфор и тёмная глазурь тэммоку
export const LOOK = [
  { glaze: 0xd3d5cf, pool: 0x8fa9a6, edge: 0xefeee6, clay: 0xc79f72, paint: 0x1c49ad, fin: 0x2b1610, rough: .075 },
  { glaze: 0x130d0c, pool: 0x06060a, edge: 0x7a3510, clay: 0x4c2416, paint: 0x79a8f5, fin: 0xe4dfcf, rough: .085 },
];
const col = h => new THREE.Color(h);
const shared = { uTime: { value: 0 }, uWide: { value: 1 } };
export const tickPieces = t => { shared.uTime.value = t }, seamWidth = k => { shared.uWide.value = k };

// навершие короля и ферзя покрыто глазурью другого цвета: главную фигуру видно сразу. Высота, радиус
const FIN = { K: [1.268, 9], Q: [1.205, .082] };
export function pieceMaterial(side, P, phys, k) {
  const L = LOOK[side], m = new (phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ color: 0xffffff, roughness: L.rough, metalness: 0, envMapIntensity: 1 });
  const seeds = P.seeds.concat(Array(Math.max(0, 14 - P.seeds.length)).fill(new THREE.Vector3(0, -9, 0))).slice(0, 14);
  m.userData.u = { uSeed: { value: seeds }, uSeeds: { value: Math.min(14, P.seeds.length) }, uH: { value: P.h }, uGlaze: { value: col(L.glaze) }, uPool: { value: col(L.pool) }, uEdge: { value: col(L.edge) }, uClay: { value: col(L.clay) }, uPaintC: { value: col(L.paint) }, uDark: { value: side }, uFin: { value: new THREE.Vector2(...(FIN[k] || [9, 0])) }, uFinC: { value: col(L.fin) }, uSeam: { value: 0 }, uSeamC: { value: col(0xe9ac3a) }, uSeamM: { value: 1 }, uPaint: { value: 0 }, uGlow: { value: new THREE.Color(0, 0, 0) }, uFade: { value: 0 }, uHeat: { value: 0 }, uTime: shared.uTime, uWide: shared.uWide };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aAO; varying vec2 vAO; varying vec3 vOb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAO=aAO; vOb=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vAO; varying vec3 vOb; uniform float uH,uSeam,uSeamM,uPaint,uFade,uHeat,uTime,uDark,uWide; uniform vec3 uGlaze,uPool,uEdge,uClay,uPaintC,uSeamC,uGlow,uFinC; uniform vec2 uFin;
${CRACK}
// выпуклый валик золота в трещине; края сходят на нет, чтобы блик не рябил
float relief(float e,float w){ float q=min(1.,e/w); q=1.-q*q; return q*q; }
float hsh(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
float vns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y); }
// роспись кобальтом: волны сэйгайха между двумя кольцами
float paintMask(vec3 p){ float a=atan(p.z,p.x)/6.2831853+.5, y=p.y/uH; float w=vns(vec2(a*40.,y*30.))*.012; float r=0.; r=max(r,smoothstep(.016,.008,abs(y-.115+w))); r=max(r,smoothstep(.010,.004,abs(y-.155+w))); 
 vec2 q=vec2(a*14.,(y-.17)*uH*9.5); float row=floor(q.y*2.); float m=0.; for(int k=0;k<3;k++){ float ro=row-float(k)+1.; vec2 c=vec2(floor(q.x-mod(ro,2.)*.5+.5)+mod(ro,2.)*.5, ro*.5); float d=length(vec2(q.x-c.x,(q.y-c.y)*1.0)); if(d<.56&&q.y>=c.y-.05){ m=smoothstep(.12,.05,abs(fract(d*3.6+.18)-.5)-.10+w*4.); break; } } r=max(r,m*step(.17,y)*step(y,.50)); 
 r=max(r,smoothstep(.014,.006,abs(y-.525+w))); r=max(r,smoothstep(.22,.30,y-.36+w*3.)*smoothstep(.10,.0,abs(fract(a*7.+y*1.6)-.5)-.20)*.96); return r; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 float cv=vAO.y, ao=mix(.32,1.,smoothstep(.0,.75,vAO.x)); float edge=smoothstep(.60,.95,cv), pool=smoothstep(.47,.22,cv); float run=vns(vec2(atan(vOb.z,vOb.x)*5.,vOb.y*3.)); 
 vec3 gz=mix(uGlaze,uPool,pool*.85); gz=mix(gz,uEdge,edge*mix(.35,.95,uDark)); gz=mix(gz,uEdge,uDark*.16*smoothstep(.55,.95,run)*smoothstep(.0,.5,vOb.y)); 
 float fn=smoothstep(uFin.x-.006,uFin.x+.006,vOb.y)*step(length(vOb.xz),uFin.y); gz=mix(gz,uFinC*(.8+.35*edge),fn);
 float foot=smoothstep(.030,.018,vOb.y+.008*run); float pm=0.; if(uPaint>0.){ pm=paintMask(vOb)*smoothstep(0.,.12,uPaint*1.12-vOb.y/uH); gz=mix(gz,uPaintC*mix(.72,1.12,vns(vec2(atan(vOb.z,vOb.x)*14.,vOb.y*22.))),pm*mix(.94,.9,uDark)); } 
 gz=mix(gz,uClay*(.85+.3*vns(vOb.xz*60.)),foot); float seam=0., sh=0., hot=0., sw=0.; if(uSeam>0.){ float e=crack(vOb), wd=(.0125+.006*vns(vOb.xy*24.+vOb.z*9.))*uWide; float fr=uSeam*1.25-vOb.y/uH-.10*vns(vOb.xy*9.); wd*=smoothstep(0.,.10,fr); seam=wd>.001?smoothstep(wd+.0035,wd-.0015,e):0.; sw=wd; if(wd>.001) sh=relief(e,wd); hot=smoothstep(.22,.0,fr)*step(0.,fr)*step(uSeam,.999); gz=mix(gz,uSeamC,seam); } 
 diffuseColor.rgb*=gz*ao; `)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.82,foot); roughnessFactor=mix(roughnessFactor,mix(.22,.30,uSeamM),seam); roughnessFactor+=.05*run;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor=mix(metalnessFactor,uSeamM,seam);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 if(uSeam>0.){ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),ox=dFdx(vOb),oy=dFdy(vOb); if(sh>0.){ float hx=(relief(crack(vOb+ox),sw)-sh)*.011,hy=(relief(crack(vOb+oy),sw)-sh)*.011; vec3 r1=cross(py,normal),r2=cross(normal,px); float det=dot(px,r1); normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)); } }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 float fz=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.4); totalEmissiveRadiance+=uGlow*(fz*1.25+.10); totalEmissiveRadiance+=seam*(uSeamC*mix(.55,.10,uSeamM)+vec3(2.6,1.1,.25)*hot*2.+vec3(1.6,.7,.15)*uHeat); totalEmissiveRadiance+=mix(vec3(.012,.016,.022),vec3(.030,.020,.016),uDark)*fz*3.;`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse*=mix(.55,1.,ao); reflectedLight.indirectSpecular*=mix(.30,1.,ao);')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n if(uFade>0.) gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(dot(gl_FragColor.rgb,vec3(.33))),uFade*.5);');
  }; m.customProgramCacheKey = () => 'pc4' + (phys ? 'p' : ''); return m;
}
