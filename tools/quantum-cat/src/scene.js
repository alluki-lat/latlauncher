// 3D: лаборатория, два кота с мехом, картонная коробка, осциллограф
import * as T from 'three';
import META from './cats.json';
import BIN from './cats.bin';

const V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
export const LIVE = '#ff7a3d', AIC = '#55e0ff';

// ---------- Окрасы ----------
export const COATS = [
  { n: 'Рыжий', eye: ['#d8e64a', '#3f7d2a'], c: '#e8893a' },
  { n: 'Дымчатый', eye: ['#ffc53d', '#a85a10'], c: '#7d8794' },
  { n: 'Чёрно-белый', eye: ['#9fe870', '#2c7a4a'], c: '#23242a' },
  { n: 'Сиамский', eye: ['#7fd0ff', '#1f5fb0'], c: '#e6d3b3' },
];
const hex = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const PAL = {
  or: hex('#e07a26'), od: hex('#a8480f'), ol: hex('#ffe3bd'), gr: hex('#76808e'), gd: hex('#525b68'), gl: hex('#b9c1ca'),
  bk: hex('#1c1d22'), wh: hex('#f6f1e8'), sc: hex('#ecdcc0'), sd: hex('#3d2a22'), pk: hex('#e79a90'),
};
function coatAt(coat, part, x, y, z) {
  const st = Math.sin, n = st(x * 9 + y * 5) * .3 + st(z * 7 - y * 6) * .3;
  // светлые места: грудь, морда, лапы
  let li = 0;
  if (part === 'body') li = Math.max(ss(.34, .12, Math.abs(x)) * ss(.05, .30, z) * ss(.35, .7, y), ss(.24, .14, y) * ss(.1, .3, z));
  if (part === 'head') li = Math.max(ss(.27, .15, Math.hypot(x, (y + .2) * 1.1)) * ss(.2, .36, z), ss(.07, .03, Math.abs(x)) * ss(.1, .3, z) * ss(.34, .1, y) * .9);
  if (part === 'ear') li = 0;
  if (coat === 0) {
    let s = 0;
    if (part === 'body') s = ss(.25, .7, st(y * 21 + st(x * 6) * 1.3 + Math.abs(z) * 4 + n)) * ss(.0, .25, Math.abs(x) + Math.max(0, -z));
    if (part === 'head') s = Math.max(ss(.2, .7, st(x * 34 + n)) * ss(.2, .36, y) * ss(-.3, .1, z), ss(.2, .7, st(y * 30 + Math.abs(x) * 7)) * ss(.36, .46, Math.abs(x)));
    if (part === 'tail') s = ss(.0, .5, st(Math.hypot(x, y, z) * 24));
    return lerp3(lerp3(PAL.or, PAL.od, s * .85), PAL.ol, li);
  }
  if (coat === 1) return lerp3(lerp3(PAL.gr, PAL.gd, cl(.5 + n)), PAL.gl, li * .8);
  if (coat === 2) { if (part === 'tail') return lerp3(PAL.bk, PAL.wh, ss(.42, .5, y)); return lerp3(PAL.bk, PAL.wh, ss(.35, .6, li)); }
  let d = 0;
  if (part === 'head') d = ss(.42, .16, Math.hypot(x, y + .08)) * ss(.1, .35, z);
  if (part === 'ear') d = 1; if (part === 'tail') d = ss(.15, .5, Math.hypot(x, z));
  if (part === 'body') d = ss(.34, .1, y) * ss(-.1, .2, z);
  return lerp3(PAL.sc, PAL.sd, d);
}
function furLen(part, x, y, z) {
  if (part === 'head') return mix(.95, .22, ss(.40, .16, Math.hypot(x * .8, y + .1)) * ss(.1, .34, z)) + ss(.34, .5, Math.abs(x)) * ss(.05, -.2, y) * .9;
  if (part === 'body') return mix(.35, 1.05, ss(.12, .5, y)) + ss(.3, .1, Math.abs(x)) * ss(.1, .3, z) * ss(.6, .85, y) * .8;
  if (part === 'ear') return z > -.02 && Math.abs(x) < .15 && y > 0 ? .3 : .5;
  return 1.35;
}

// ---------- Сетки ----------
const GEO = {};
function loadGeo() {
  const buf = BIN.buffer.slice(BIN.byteOffset, BIN.byteOffset + BIN.byteLength);
  for (const k in META) {
    const e = META[k], q = new Uint16Array(buf, e.o, e.nv * 3), t = new Uint16Array(buf, e.o + e.nv * 6, e.nt * 3), n = new Int8Array(buf, e.o + e.nv * 6 + e.nt * 6, e.nv * 3);
    const p = new Float32Array(e.nv * 3), nn = new Float32Array(e.nv * 3), len = new Float32Array(e.nv);
    for (let i = 0; i < e.nv; i++) { for (let j = 0; j < 3; j++) { p[i * 3 + j] = e.lo[j] + q[i * 3 + j] / 65535 * (e.hi[j] - e.lo[j]); nn[i * 3 + j] = n[i * 3 + j] / 127; } len[i] = furLen(k, p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); }
    GEO[k] = { p, n: nn, t, len, nv: e.nv };
  }
}
function geoFor(part, coat) {
  const G = GEO[part], g = new T.BufferGeometry(), c = new Float32Array(G.nv * 3);
  for (let i = 0; i < G.nv; i++) { const x = G.p[i * 3], y = G.p[i * 3 + 1], z = G.p[i * 3 + 2]; let r = coatAt(coat, part, x, y, z); if (part === 'ear' && z > -.03 && G.n[i * 3 + 2] > -.2 && Math.abs(x) < .14 * (1 - y * 1.6) && y > -.02) r = lerp3(r, PAL.pk, .8); c.set(r, i * 3); }
  g.setAttribute('position', new T.BufferAttribute(G.p, 3)); g.setAttribute('normal', new T.BufferAttribute(G.n, 3));
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('aLen', new T.BufferAttribute(G.len, 1)); g.setIndex(new T.BufferAttribute(G.t, 1)); return g;
}
let SHELLS = 16;
function furMat(len) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.uLen = { value: len }; s.uniforms.uN = { value: SHELLS };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uLen,uN;attribute float aLen;varying float vH;varying vec3 vP0;')
      .replace('#include <begin_vertex>', 'vec3 transformed=position;float hh=float(gl_InstanceID)/uN;vH=hh;vP0=position;transformed+=normal*(hh*uLen*aLen);transformed.y-=hh*hh*uLen*aLen*.45;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vH;varying vec3 vP0;
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
if(vH>0.){vec3 c=vP0*46.;vec3 id=floor(c),q=fract(c)-.5,r=h3(id+7.);q+=(r-.5)*.55;if(length(q)>.66*(1.-vH/(.5+.5*r.x)))discard;diffuseColor.rgb*=.86+.28*r.y;}
diffuseColor.rgb*=mix(.5,1.16,pow(vH,.7));`);
  };
  return m;
}
const HOLO = () => new T.ShaderMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 } },
  vertexShader: 'varying vec3 n,v,w;void main(){vec4 p=modelMatrix*vec4(position+normal*.025,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);v=normalize(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: 'uniform float t,k;varying vec3 n,v,w;void main(){float f=pow(1.-abs(dot(n,v)),1.7);float s=.55+.45*sin(w.y*70.-t*6.);float b=step(.965,fract(w.y*.7-t*.35));float g=step(.5,fract(sin(floor(w.y*22.)*91.7+floor(t*9.))*437.5));vec3 c=mix(vec3(.12,.62,.95),vec3(.75,1.,1.),f);gl_FragColor=vec4(c*(f*2.3+.34+b*.8)*s*(.84+.16*g),k);}',
});
const eyeMat = c => new T.ShaderMaterial({
  uniforms: { a: { value: new T.Color(c[0]) }, b: { value: new T.Color(c[1]) }, look: { value: new T.Vector2() }, pup: { value: .35 }, holo: { value: 0 } },
  vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 a,b;uniform vec2 look;uniform float pup,holo;varying vec3 p;void main(){vec2 q=p.xy-look*.42;float r=length(q);
float ang=atan(q.y,q.x);vec3 c=mix(b,a,smoothstep(.12,.75,r+.05*sin(ang*17.)));c=mix(c,a*1.25,smoothstep(-.1,-.6,q.y)*.5);
float d=length(q/vec2(max(.06,pup*.62),.56));c=mix(vec3(.015),c,smoothstep(.92,1.02,d));c*=mix(1.,.25,smoothstep(.72,.93,length(p.xy)));
c+=vec3(1.)*smoothstep(.17,.11,length(p.xy-vec2(-.24,.34)));c+=vec3(.55)*smoothstep(.09,.05,length(p.xy-vec2(.27,-.25)));
if(holo>.5)c=mix(vec3(.02,.10,.16),vec3(.55,1.,1.),smoothstep(.92,1.02,d))*(.8+.2*sin(p.y*60.));gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}`,
});

class Cat {
  constructor(coat) {
    this.g = new T.Group(); this.coat = coat; this.lv = 0; this.mo = 0; this.bl = 2 + Math.random() * 3; this.b = 0; this.look = V(0, 0, 0); this.lk = V(0, 1.5, 4); this.t = Math.random() * 9; this.vis = 1; this.holo = 0; this.excited = 0;
    const eye = COATS[coat].eye, col = new T.Color(coat === 2 ? '#1c1d22' : coat === 3 ? '#4a342a' : coat === 1 ? '#6b7583' : '#cf6c1d');
    const add = (par, part, len) => { const geo = geoFor(part, coat), m = new T.InstancedMesh(geo, furMat(len), SHELLS); for (let i = 0; i < SHELLS; i++)m.setMatrixAt(i, new T.Matrix4()); m.frustumCulled = false; m.receiveShadow = true; par.add(m); const s = new T.Mesh(geo, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); s.castShadow = true; par.add(s); const h = new T.Mesh(geo, this.hm || (this.hm = HOLO())); h.visible = false; par.add(h); this.parts.push([m, s, h]); return m; };
    this.parts = []; this.solid = [];
    this.body = new T.Group(); this.g.add(this.body); add(this.body, 'body', .075);
    this.tail = new T.Group(); this.tail.position.set(0, .30, -.50); this.body.add(this.tail); add(this.tail, 'tail', .07);
    this.head = new T.Group(); this.head.position.set(0, 1.60, .10); this.g.add(this.head); add(this.head, 'head', .07);
    this.ears = [-1, 1].map(q => { const e = new T.Group(); e.position.set(.34 * q, .38, -.02); e.rotation.set(-.06, -.22 * q, -.36 * q); this.head.add(e); add(e, 'ear', .045); return e; });
    // глаза и веки
    this.eyes = [-1, 1].map(q => { const m = new T.Mesh(new T.SphereGeometry(.142, 28, 20), eyeMat(eye)); m.position.set(.222 * q, .055, .345); m.rotation.y = .20 * q; this.head.add(m);
      const lm = new T.MeshStandardMaterial({ color: col, roughness: .9 }), l = new T.Mesh(new T.SphereGeometry(.152, 24, 12, 0, TAU, 0, Math.PI / 2), lm); l.position.copy(m.position); l.rotation.set(-.9, .2 * q, 0); this.head.add(l); m.lid = l; this.solid.push(l); return m; });
    // нос, рот, язык, усы
    const nose = new T.Mesh(new T.SphereGeometry(.05, 16, 12), new T.MeshStandardMaterial({ color: coat === 3 || coat === 2 ? '#3a2622' : '#e07f78', roughness: .35 })); nose.scale.set(1.15, .72, .7); nose.position.set(0, -.085, .565); this.head.add(nose);
    this.mouth = new T.Group(); this.mouth.position.set(0, -.235, .455); this.head.add(this.mouth);
    const cav = new T.Mesh(new T.SphereGeometry(.105, 20, 14), new T.MeshBasicMaterial({ color: '#4a0f16' })); this.mouth.add(cav);
    const ton = new T.Mesh(new T.SphereGeometry(.062, 16, 10), new T.MeshStandardMaterial({ color: '#f07a86', roughness: .5 })); ton.position.set(0, -.045, .055); ton.scale.set(1, .6, .9); this.mouth.add(ton);
    for (const q of [-1, 1]) { const f = new T.Mesh(new T.ConeGeometry(.013, .045, 8), new T.MeshStandardMaterial({ color: '#fffaf0', roughness: .3 })); f.rotation.x = Math.PI; f.position.set(.05 * q, .045, .085); this.mouth.add(f); }
    const wp = []; for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const y0 = -.15 - i * .028, a = V(.15 * q, y0, .52), b = V(.42 * q, y0 + .03 - i * .015, .55), c = V(.70 * q, y0 + .02 - i * .055, .44); wp.push(new T.CatmullRomCurve3([a, b, c])); }
    for (const c of wp) { const m = new T.Mesh(new T.TubeGeometry(c, 10, .0045, 4), new T.MeshBasicMaterial({ color: '#fff6e6', transparent: true, opacity: .8 })); this.head.add(m); }
    this.solid.push(this.mouth); this.nose = nose; this.nc = nose.material.color.getHex();
  }
  setHolo(v) { this.holo = v; this.nose.material.color.set(v ? '#c8fbff' : this.nc); this.nose.material.emissive.set(v ? '#4ad8f0' : '#000'); for (const [m, s, h] of this.parts) { m.visible = !v; s.visible = !v; h.visible = !!v; } for (const e of this.eyes) { e.material.uniforms.holo.value = v ? 1 : 0; e.lid.visible = !v; } for (const s of this.solid) if (s !== this.eyes[0].lid && s !== this.eyes[1].lid) s.visible = !v; }
  upd(dt, lvl, tgt) {
    this.t += dt; const t = this.t; this.lv = damp(this.lv, lvl, lvl > this.lv ? 28 : 13, dt); const L = this.lv;
    const br = Math.sin(t * 1.9) * .008; this.body.scale.set(1 + br, 1 - br * .5, 1 + br * 1.4);
    this.tail.rotation.set(0, Math.sin(t * 1.1) * .16 + Math.sin(t * .37) * .12, Math.sin(t * 1.6) * .10 + this.excited * Math.sin(t * 9) * .2);
    // взгляд
    this.lk.lerp(tgt, 1 - Math.exp(-5 * dt)); const wp = this.head.getWorldPosition(new T.Vector3()), d = this.lk.clone().sub(wp); d.applyAxisAngle(V(0, 1, 0), -this.g.rotation.y); const ya = Math.atan2(d.x, d.z), pi = Math.atan2(d.y, Math.hypot(d.x, d.z));
    const hy = cl(ya, -1.05, 1.05), hp = cl(pi, -.6, .6);
    this.head.rotation.set(-hp * .75 + L * -.10 + Math.sin(t * 7.3) * L * .05, hy * .78 + Math.sin(t * .7) * .04, Math.sin(t * .9) * .035 + Math.sin(t * 5.1) * L * .05);
    this.head.position.y = 1.60 + br * 2 + L * .025;
    const ex = cl(ya - hy * .78, -.7, .7), ey = cl(pi - hp * .75, -.6, .6);
    this.bl -= dt; if (this.bl < 0) { this.bl = 1.6 + Math.random() * 4.5; this.b = 1; } this.b = Math.max(0, this.b - dt * 5.5); const lid = Math.sin(Math.min(1, this.b) * Math.PI);
    this.eyes.forEach((e, i) => { e.material.uniforms.look.value.set(ex, ey); e.material.uniforms.pup.value = .34 + .22 * L + .1 * Math.sin(t * .5) + this.excited * .35; e.lid.rotation.x = mix(-1.02, .78, lid) + (1 - L) * .1; });
    this.ears.forEach((e, i) => { const q = i ? 1 : -1, tw = Math.max(0, Math.sin(t * (.83 + i * .21) + i * 2) - .965) * 28; e.rotation.z = -.36 * q - tw * .16 * q + L * .07 * q; e.rotation.x = -.06 - tw * .2; });
    const o = cl(L * 1.25); this.mouth.scale.set(.55 + o * .5, .10 + o * .95, .75 + o * .3); this.mouth.position.y = -.232 - o * .035;
    if (this.hm) this.hm.uniforms.t.value = t;
  }
}

// ---------- Текстуры ----------
const cvs = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
function kraft(x, w, h, base = '#c8985c') {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 60; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(90,55,20,.10)' : 'rgba(255,230,180,.12)'; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 14, 1); }
  for (let i = 0; i < w; i += 9) { x.fillStyle = 'rgba(80,48,18,.05)'; x.fillRect(i, 0, 3, h); }
}
const paw = (x, px, py, r) => { x.beginPath(); x.ellipse(px, py + r * .35, r * .62, r * .5, 0, 0, TAU); x.fill(); for (const [a, b] of [[-.72, -.25], [-.27, -.62], [.27, -.62], [.72, -.25]]) { x.beginPath(); x.ellipse(px + a * r, py + b * r, r * .23, r * .3, a * .5, 0, TAU); x.fill(); } };

export function createScene(canvas) {
  const pad = /iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1), mob = pad || Math.min(screen.width, screen.height) < 700 || /Android|iPhone/i.test(navigator.userAgent); SHELLS = pad ? 13 : mob ? 11 : 18;
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  let PR = Math.min(devicePixelRatio || 1, pad ? 1.5 : mob ? 1.6 : 1.75); R.setPixelRatio(PR);
  const S = new T.Scene(); S.background = new T.Color('#0d1a18'); S.fog = new T.Fog('#0d1a18', 11, 22); const cam = new T.PerspectiveCamera(34, 1, .1, 60);
  loadGeo();
  // свет
  S.add(new T.HemisphereLight('#cfe6dc', '#7a4c2c', 1.05)); const fill = new T.DirectionalLight('#ffe9cc', .95); fill.position.set(1.5, 3.2, 9); S.add(fill);
  const key = new T.SpotLight('#ffd9a0', 185, 26, .72, .75, 1.75); key.position.set(-1.4, 6.8, 6.0); key.target.position.set(0, .6, 0); key.castShadow = true; key.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 5; S.add(key, key.target);
  const rimL = new T.PointLight('#5fd8c8', 22, 9, 1.8); rimL.position.set(-4.4, 3, -1.6); S.add(rimL); const rimR = new T.PointLight('#ff9a5a', 20, 9, 1.8); rimR.position.set(4.4, 2.8, -1.6); S.add(rimR);
  const inL = new T.PointLight('#fff', 0, 6, 1.6); inL.position.set(0, 1.3, 0); S.add(inL);
  // пол и стена
  const floorT = cvs(1024, 1024, (x, w, h) => { for (let r = 0; r < 8; r++) { let o = (r * 377) % 500 - 500; while (o < w) { const L = 420 + (r * 131 + o * 7) % 260, s = 26 + Math.random() * 9; x.fillStyle = `hsl(${22 + Math.random() * 6},${34 + Math.random() * 8}%,${s}%)`; x.fillRect(o, r * 128, L, 128); x.strokeStyle = 'rgba(20,8,2,.18)'; for (let i = 0; i < 9; i++) { x.beginPath(); const y = r * 128 + Math.random() * 128; x.moveTo(o, y); x.bezierCurveTo(o + L * .3, y + 9, o + L * .6, y - 9, o + L, y + 3); x.stroke(); } x.fillStyle = 'rgba(8,3,0,.75)'; x.fillRect(o, r * 128, L, 3); x.fillRect(o, r * 128, 3, 128); o += L; } } });
  floorT.wrapS = floorT.wrapT = T.RepeatWrapping; floorT.repeat.set(3.5, 4.6); const fl = new T.Mesh(new T.PlaneGeometry(26, 34), new T.MeshStandardMaterial({ map: floorT, roughness: .72 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; S.add(fl);
  const wallT = cvs(512, 512, (x, w, h) => { x.fillStyle = '#2b5148'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.022)' : 'rgba(0,0,0,.05)'; x.fillRect(i * 128, 0, 128, h); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(i * 128, 0, 3, h); } x.fillStyle = 'rgba(220,255,235,.05)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) paw(x, i * 128 + 64, j * 128 + (i % 2 ? 90 : 34), 13); });
  wallT.wrapS = wallT.wrapT = T.RepeatWrapping; wallT.repeat.set(7, 3); const wl = new T.Mesh(new T.PlaneGeometry(22, 9), new T.MeshStandardMaterial({ map: wallT, roughness: .95 })); wl.position.set(0, 4.5, -3.3); wl.receiveShadow = true; S.add(wl);
  const wood = new T.MeshStandardMaterial({ color: '#5b3620', roughness: .7 }), bx = (w, h, d, m, x, y, z, p = S) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; p.add(b); return b; };
  bx(22, .34, .1, wood, 0, .17, -3.24);
  // доска
  const board = cvs(1400, 800, (x, w, h) => {
    x.fillStyle = '#17352e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(230,255,240,.014)'; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 220, 50, Math.random() * 3, 0, TAU); x.fill(); }
    const F = (s, px) => x.font = `${s} ${px}px "Shantell Sans", sans-serif`; x.fillStyle = x.strokeStyle = 'rgba(238,246,236,.90)'; x.lineWidth = 5; x.lineCap = 'round'; x.textAlign = 'center';
    F(700, 74); x.fillText('|кот⟩ = ½|жив⟩ + ½|ИИ⟩', w / 2, 118);
    // схема: кот + коробка = ?
    const box = (px, py, s) => { x.strokeRect(px, py, s, s * .72); x.beginPath(); x.moveTo(px, py); x.lineTo(px - s * .24, py - s * .2); x.moveTo(px + s, py); x.lineTo(px + s * 1.24, py - s * .2); x.stroke(); };
    const kot = (px, py, r, ai) => { x.beginPath(); x.arc(px, py, r, 0, TAU); x.moveTo(px - r * .85, py - r * .5); x.lineTo(px - r * .8, py - r * 1.45); x.lineTo(px - r * .25, py - r * .97); x.moveTo(px + r * .85, py - r * .5); x.lineTo(px + r * .8, py - r * 1.45); x.lineTo(px + r * .25, py - r * .97); x.stroke(); if (ai) { x.strokeRect(px - r * .55, py - r * .25, r * .34, r * .34); x.strokeRect(px + r * .2, py - r * .25, r * .34, r * .34); x.beginPath(); x.moveTo(px - r * .4, py + r * .5); x.lineTo(px + r * .4, py + r * .5); x.stroke(); } else { for (const q of [-1, 1]) { x.beginPath(); x.arc(px + q * r * .36, py - r * .08, r * .12, 0, TAU); x.fill(); } x.beginPath(); x.arc(px - r * .16, py + r * .38, r * .16, 0, Math.PI); x.stroke(); x.beginPath(); x.arc(px + r * .16, py + r * .38, r * .16, 0, Math.PI); x.stroke(); } };
    kot(175, 330, 72); F(700, 90); x.fillText('+', 312, 360); box(400, 290, 170); x.fillText('=', 690, 360);
    x.strokeStyle = x.fillStyle = 'rgba(255,170,110,.95)'; kot(865, 330, 66); F(600, 46); x.fillText('50%', 865, 462); x.strokeStyle = x.fillStyle = 'rgba(130,225,245,.95)'; kot(1140, 330, 66, 1); x.fillText('50%', 1140, 462); x.fillStyle = 'rgba(238,246,236,.90)'; F(500, 44); x.fillText('или', 1003, 350);
    F(500, 48); x.textAlign = 'left'; x.fillText('Правило 1: не верь ушам', 110, 590); x.fillText('Правило 2: живой прикинется роботом', 110, 660); x.fillText('Правило 3: робот прикинется живым', 110, 730);
  });
  const bd = new T.Mesh(new T.PlaneGeometry(4.55, 2.6), new T.MeshStandardMaterial({ map: board, roughness: .9, emissive: '#ffffff', emissiveMap: board, emissiveIntensity: .16 })); bd.position.set(0, 3.95, -3.2); S.add(bd);
  for (const [w, h, x, y] of [[4.75, .12, 0, 5.28], [4.75, .12, 0, 2.62], [.12, 2.7, -2.33, 3.95], [.12, 2.7, 2.33, 3.95]]) bx(w, h, .1, wood, x, y, -3.17);
  // полки с банками
  for (const q of [-1, 1]) { bx(2.0, .08, .5, wood, q * 4.4, 2.5, -3.0); const jc = ['#e0a13a', '#5fd8c8', '#d95f4a', '#a5c86a']; for (let i = 0; i < 4; i++) { const hh = .36 + (i * 37 % 5) * .06, j = new T.Mesh(new T.CylinderGeometry(.15, .15, hh, 18), new T.MeshStandardMaterial({ color: jc[(i + (q > 0 ? 2 : 0)) % 4], roughness: .15, transparent: true, opacity: .8, emissive: jc[(i + (q > 0 ? 2 : 0)) % 4], emissiveIntensity: .12 })); j.position.set(q * 4.4 - .7 + i * .47, 2.54 + hh / 2, -3); S.add(j); bx(.24, .06, .24, wood, j.position.x, 2.57 + hh, -3); } }
  // лампа
  const lamp = new T.Group(); lamp.position.set(0, 7.2, .5); S.add(lamp); { const c = new T.Mesh(new T.CylinderGeometry(.015, .015, 1.9), new T.MeshBasicMaterial({ color: '#111' })); c.position.y = -.95; lamp.add(c); const s = new T.Mesh(new T.ConeGeometry(.62, .42, 32, 1, true), new T.MeshStandardMaterial({ color: '#d8582a', roughness: .4, side: T.DoubleSide })); s.position.y = -2.0; lamp.add(s); const b = new T.Mesh(new T.SphereGeometry(.15, 16, 12), new T.MeshBasicMaterial({ color: '#fff0c8' })); b.position.y = -2.13; lamp.add(b); }
  // подушки
  const cush = ['#c2472f', '#2e7f86'].map(c => { const g = new T.Group(), m = new T.Mesh(new T.SphereGeometry(.86, 32, 16), new T.MeshStandardMaterial({ color: c, roughness: .85 })); m.scale.set(1, .2, 1); m.position.y = .15; m.receiveShadow = m.castShadow = true; g.add(m); S.add(g); return g; });
  // ---------- коробка ----------
  const BW = 2.0, BH = 1.42, BD = 1.7, box = new T.Group(); S.add(box); const inner = new T.Group(); box.add(inner);
  const side = (kind) => cvs(700, 512, (x, w, h) => { kraft(x, w, h); x.fillStyle = 'rgba(70,40,12,.28)'; x.fillRect(0, 0, w, 7); x.fillRect(0, h - 9, w, 9); x.fillRect(0, 0, 7, h); x.fillRect(w - 7, 0, 7, h);
    x.fillStyle = 'rgba(236,216,170,.55)'; x.fillRect(w / 2 - 38, 0, 76, 74); x.strokeStyle = 'rgba(120,90,40,.25)'; x.strokeRect(w / 2 - 38, 0, 76, 74);
    const ink = 'rgba(42,24,12,.88)'; x.fillStyle = x.strokeStyle = ink; x.textAlign = 'center';
    if (kind === 0) { x.save(); x.translate(w / 2, 292); x.rotate(-.035); x.font = '800 150px "Shantell Sans",sans-serif'; x.fillText('МЯУ?', 0, 0); x.restore(); x.font = '600 38px "Shantell Sans",sans-serif'; x.fillText('кот квантовый, 1 шт.', w / 2 - 44, 356); x.lineWidth = 7; for (const px of [70, 128]) { x.beginPath(); x.moveTo(px, 470); x.lineTo(px, 402); x.moveTo(px - 18, 424); x.lineTo(px, 400); x.lineTo(px + 18, 424); x.stroke(); } x.font = '700 34px "Shantell Sans",sans-serif'; x.fillText('не трясти', 262, 460); }
    else { paw(x, w / 2, 280, 88); x.font = '700 40px "Shantell Sans",sans-serif'; x.fillText('LAT LAB', w / 2, 440); } });
  const inT = cvs(256, 256, (x, w, h) => { kraft(x, w, h, '#8a6236'); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.75)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }), flT = cvs(256, 256, (x, w, h) => kraft(x, w, h, '#cf9f62'));
  const M = t => new T.MeshStandardMaterial({ map: t, roughness: .93 }), sf = M(side(0)), ssd = M(side(1)), inm = M(inT); inm.side = T.BackSide;
  const shell = new T.Mesh(new T.BoxGeometry(BW, BH, BD), [ssd, ssd, new T.MeshBasicMaterial({ visible: false }), inm, sf, ssd]); shell.position.y = BH / 2; shell.castShadow = shell.receiveShadow = true; inner.add(shell);
  const ins = new T.Mesh(new T.BoxGeometry(BW - .05, BH - .05, BD - .05), [inm, inm, new T.MeshBasicMaterial({ visible: false }), inm, inm, inm]); ins.position.y = BH / 2; inner.add(ins);
  const flM = M(flT); const flaps = [[0, 0, BD / 2, BW, BD / 2, 0], [0, 0, -BD / 2, BW, BD / 2, Math.PI], [BW / 2, 0, 0, BD, BW * .46, Math.PI / 2], [-BW / 2, 0, 0, BD, BW * .46, -Math.PI / 2]].map(([x, y, z, w, d, ry], i) => { const o = new T.Group(); o.position.set(x, BH + (i < 2 ? .022 : .006), z); o.rotation.y = ry; const h = new T.Group(); o.add(h); const m = bx(w - .02, .022, d - .01, flM, 0, 0, -d / 2, h); if (i < 2) { const tp = new T.Mesh(new T.PlaneGeometry(.2, d), new T.MeshStandardMaterial({ color: '#e8d6a6', roughness: .4, transparent: true, opacity: .6 })); tp.rotation.x = -Math.PI / 2; tp.position.set(0, .013, -d / 2); h.add(tp); } inner.add(o); return { h, a: 2.2, v: 0 }; });
  let flapT = 1; // 1 — открыта
  // лампочки «жив / ИИ» на приборе сбоку
  const dev = new T.Group(); dev.position.set(BW / 2 - .34, BH * .17, BD / 2 + .05); inner.add(dev); bx(.46, .30, .1, new T.MeshStandardMaterial({ color: '#2c3230', roughness: .5, metalness: .4 }), 0, 0, 0, dev);
  const bulb = [LIVE, AIC].map((c, i) => { const m = new T.Mesh(new T.SphereGeometry(.07, 18, 14), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .2, roughness: .25 })); m.position.set(i ? .115 : -.115, .02, .07); dev.add(m); return m; });
  const glow = new T.Mesh(new T.PlaneGeometry(BW * .92, BD * .92), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = BH * .7; inner.add(glow);
  const beamT = cvs(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const beam = new T.Mesh(new T.CylinderGeometry(1.75, .85, 3.4, 40, 1, true), new T.MeshBasicMaterial({ map: beamT, color: '#fff', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); beam.position.y = BH + 1.6; inner.add(beam);
  const pal = bx(2.5, .26, 2.1, new T.MeshStandardMaterial({ color: '#6b4527', roughness: .8 }), 0, .13, 0, box); inner.position.y = .26;
  const table = new T.Group(); box.add(table); bx(2.9, .14, 2.3, wood, 0, -.07, 0, table); for (const q of [-1, 1]) for (const r of [-1, 1]) bx(.16, 1.0, .16, wood, q * 1.3, -.6, r * 1.0, table);
  // осциллограф
  const osc = new T.Group(); S.add(osc); const oc = document.createElement('canvas'); oc.width = 320; oc.height = 220; const ox = oc.getContext('2d'), oT = new T.CanvasTexture(oc); oT.colorSpace = T.SRGBColorSpace;
  bx(1.15, .95, .7, new T.MeshStandardMaterial({ color: '#39423f', roughness: .55, metalness: .3 }), 0, .47, 0, osc); const scr = new T.Mesh(new T.PlaneGeometry(.80, .55), new T.MeshBasicMaterial({ map: oT })); scr.position.set(-.10, .56, .356); osc.add(scr); for (let i = 0; i < 3; i++) { const k = new T.Mesh(new T.CylinderGeometry(.055, .055, .06, 16), new T.MeshStandardMaterial({ color: '#d9cdb0', roughness: .4 })); k.rotation.x = Math.PI / 2; k.position.set(.44, .75 - i * .19, .37); osc.add(k); }
  const oscTb = bx(1.5, .9, .9, wood, 0, -.45, 0, osc);
  // искры при открытии
  const PN = 130, pp = new Float32Array(PN * 3), pv = [], pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); const pm = new T.PointsMaterial({ size: .085, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, map: cvs(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }) }), pts = new T.Points(pg, pm); pts.frustumCulled = false; S.add(pts); for (let i = 0; i < PN; i++) pv.push(V(0, 0, 0)); let pT = 9;
  const burst = c => { pT = 0; pm.color.set(c); const o = box.position; for (let i = 0; i < PN; i++) { pp.set([o.x + (Math.random() - .5) * 1.2, o.y + BH + .4, o.z + (Math.random() - .5)], i * 3); const a = Math.random() * TAU, s = Math.random() * 2.2; pv[i].set(Math.cos(a) * s, 3 + Math.random() * 4.5, Math.sin(a) * s); } };

  // ---------- состояние ----------
  const cats = [null, null], lv = [0, 0]; let boxLv = 0, oscD = null, inBox = -1, anim = null, reveal = null, flick = 0, mode = 'menu', port = false, wob = 0, tm = 0, shake = 0;
  let L = null; const seatP = [V(0, 0, 0), V(0, 0, 0)], seatR = [0, 0], cp = V(0, 2, 9), ct = V(0, 1, 0);
  let bot = 0, side0 = 0; // доля экрана снизу, занятая панелью
  function layout() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; R.setSize(w, h, false); cam.aspect = w / h; port = w / h < .9;
    if (port) { seatP[0].set(-1.18, .27, 1.3); seatP[1].set(1.18, .27, 1.3); seatR[0] = .42; seatR[1] = -.42; box.position.set(0, 1.05, -1.0); osc.position.set(2.7, .9, -2.4); } else { seatP[0].set(-2.5, .27, .35); seatP[1].set(2.5, .27, .35); seatR[0] = .72; seatR[1] = -.72; box.position.set(0, 0, -.35); osc.position.set(3.0, .9, -2.4); }
    table.visible = port; fill.position.y = port ? 4 : 3.2; cush.forEach((c, i) => c.position.set(seatP[i].x, 0, seatP[i].z)); inL.position.set(box.position.x, 1.3, box.position.z); cats.forEach((c, i) => { if (c && inBox !== i) { c.g.position.copy(seatP[i]); c.g.rotation.y = seatR[i]; } }); }
  function shot() { // камера: куда встать и куда смотреть
    cam.fov = port ? 40 : 34; const a = cam.aspect, need = port ? 4.3 : 8.1, tan = Math.tan(cam.fov * Math.PI / 360); const dist = Math.max(need / 2 / tan / a + (port ? 1.3 : .35), port ? 8 : 7.4);
    const f = [0, port ? 3.5 : 2.75, dist], t = [0, port ? 1.75 : 1.62, 0]; S.fog.near = dist + 3; S.fog.far = dist + 15;
    if (mode === 'box') { f[2] *= .94; } if (mode === 'reveal') { f[2] *= port ? .86 : .80; f[1] = port ? 3.6 : 2.7; t[1] = port ? 2.35 : 2.0; }
    return [f, t]; }
  function putCats(list) { list.forEach((o, i) => { const c = cats[i]; if (c && (!o || c.coat !== o.coat)) { S.remove(c.g); cats[i] = null; } if (o && !cats[i]) { const k = cats[i] = new Cat(o.coat); S.add(k.g); k.g.position.copy(seatP[i]); k.g.rotation.y = seatR[i]; k.pop = 0; } }); }
  const boxC = () => V(box.position.x, box.position.y + .30, box.position.z);
  const api = {
    cats, layout, putCats, el: canvas,
    set bottom(v) { bot = v; }, set side(v) { side0 = v; }, set mode(v) { mode = v; }, get port() { return port; },
    level(i, v) { lv[i] = v; }, boxLevel(v) { boxLv = v; }, wave(d) { oscD = d; }, flicker(v) { flick = v; }, shake(v) { shake = v; },
    hop(i, cb) { inBox = i; reveal = null; flapT = 1; anim = { k: 'hop', i, t: 0, cb }; },
    out(cb) { if (inBox < 0) { cb && cb(); return; } anim = { k: 'out', i: inBox, t: 0, cb, from: cats[inBox] ? cats[inBox].g.position.clone() : null }; },
    reveal(ai) { reveal = { ai, t: 0 }; flapT = 1; const c = cats[inBox]; if (c) { c.setHolo(ai ? 1 : 0); c.g.visible = true; } burst(ai ? AIC : LIVE); mode = 'reveal'; },
    reset() { if (inBox >= 0 && cats[inBox]) { const c = cats[inBox]; c.setHolo(0); c.g.visible = true; c.g.scale.setScalar(1); c.g.position.copy(seatP[inBox]); c.g.rotation.y = seatR[inBox]; } inBox = -1; anim = null; reveal = null; flapT = 1; },
    step(dt) {
      tm += dt; const f0 = box.position, bc = boxC();
      // котик прыгает
      if (anim) { const A = anim, c = cats[A.i]; A.t += dt; if (c) { const s = seatP[A.i];
          if (A.k === 'hop') { const p0 = .35, d = .85, t = A.t; if (t < p0) { const k = Math.sin(t / p0 * Math.PI) * .16; c.g.scale.set(1 + k * .5, 1 - k, 1 + k * .5); } else if (t < p0 + d) { const u = (t - p0) / d, e = u * u * (3 - 2 * u); c.g.position.lerpVectors(s, bc, e); c.g.position.y = mix(s.y, bc.y, e) + Math.sin(u * Math.PI) * 2.5; c.g.rotation.y = mix(seatR[A.i], 0, e); const q = mix(1, .74, ss(.3, .9, u)); c.g.scale.set(q * .96, q * 1.06, q * .96); } else { const u = t - p0 - d; c.g.position.copy(bc); c.g.position.y = bc.y - .28 + Math.max(0, .25 - u) * .6; c.g.scale.setScalar(.72); if (!A.th) { A.th = 1; wob = 1; } if (u > .25) flapT = 0; if (u > 1.0) { c.g.visible = false; anim = null; A.cb && A.cb(); } } }
          else { const d = .9, u = cl(A.t / d), e = u * u * (3 - 2 * u); c.setHolo(0); c.g.visible = true; c.g.position.lerpVectors(A.from, s, e); c.g.position.y = mix(A.from.y, s.y, e) + Math.sin(u * Math.PI) * 1.7; c.g.rotation.y = mix(0, seatR[A.i], e); c.g.scale.setScalar(mix(.9, 1, e)); if (u >= 1) { inBox = -1; reveal = null; anim = null; A.cb && A.cb(); } } } else { anim = null; if (A.k === 'out') inBox = -1; A.cb && A.cb(); } }
      if (reveal && !anim) { reveal.t += dt; const c = cats[inBox], u = cl(reveal.t / .7), b = 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2); if (c) { c.g.position.set(bc.x, mix(bc.y - .4, box.position.y + 1.18 + (reveal.ai ? Math.sin(tm * 2) * .06 + .1 : 0), b), bc.z); c.g.rotation.y = reveal.ai ? Math.sin(tm * .8) * .25 : 0; c.g.scale.setScalar(.92); } }
      const rc = reveal ? (reveal.ai ? AIC : LIVE) : null, rk = reveal ? Math.max(0, 1 - reveal.t / 5) * .65 + .35 : 0;
      beam.material.opacity = damp(beam.material.opacity, reveal ? .34 * rk : 0, 5, dt); glow.material.opacity = damp(glow.material.opacity, reveal ? .42 * rk : 0, 6, dt); if (rc) { beam.material.color.set(rc); glow.material.color.set(rc); inL.color.set(rc); } inL.intensity = damp(inL.intensity, reveal ? 9 * rk : 0, 6, dt); inL.position.y = box.position.y + 2.4;
      // клапаны на пружинках
      flaps.forEach((f, i) => { const tg = flapT ? [3.45, 2.95, 2.3, 2.3][i] : 0, dl = !flapT && i < 2 ? .10 : 0; if (dl) f.w = (f.w || 0) + dt; else f.w = 0; const go = !flapT && i < 2 && f.w < .22 ? f.a : tg; f.v += ((go - f.a) * 130 - f.v * 13) * dt; f.a += f.v * dt; if (f.a < 0) { f.a = 0; f.v *= -.3; } f.h.rotation.x = f.a + (flapT ? 0 : boxLv * .16 * (i < 2 ? 1 : 0) * (.6 + .4 * Math.sin(tm * 31 + i))); });
      wob = Math.max(0, wob - dt * 2.2); const bl = boxLv; inner.rotation.z = Math.sin(tm * 34) * .012 * bl + Math.sin(tm * 26) * .05 * wob + Math.sin(tm * 41) * .014 * shake; inner.rotation.x = Math.sin(tm * 29) * .008 * bl; inner.scale.set(1 + bl * .025 + wob * .03, 1 - bl * .02 + bl * .05 * Math.abs(Math.sin(tm * 17)) - wob * .04, 1 + bl * .025);
      const fA = flick || (inBox >= 0 && !reveal && !anim), sq = Math.sin(tm * (flick ? 26 : 3.4)) > 0; bulb[0].material.emissiveIntensity = reveal ? (reveal.ai ? .05 : 4) : fA ? (sq ? 2.4 : .12) : .5; bulb[1].material.emissiveIntensity = reveal ? (reveal.ai ? 4 : .05) : fA ? (sq ? .12 : 2.4) : .5;
      lamp.rotation.z = Math.sin(tm * .9) * .025;
      // коты
      cats.forEach((c, i) => { if (!c) return; if (c.pop != null) { c.pop += dt * 2.6; const u = Math.min(1, c.pop); if (inBox !== i) c.g.scale.setScalar(1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2)); if (u >= 1) c.pop = null; } if (!c.g.visible) return; const other = cats[1 - i], ow = other && other.g.visible && inBox !== 1 - i;
        let tg; if (reveal && inBox === i) tg = cam.position; else if (inBox >= 0 && inBox !== i) tg = reveal ? V(bc.x, bc.y + 2.1, bc.z) : V(bc.x, bc.y + .8, bc.z); else if (mode === 'menu' && Math.sin(tm * .33 + i * 2.1) > .1) tg = cam.position; else tg = ow ? other.g.position.clone().add(V(0, 1.7, .3)) : cam.position; c.excited = damp(c.excited, reveal ? 1 : 0, 4, dt); c.upd(dt, lv[i], tg); });
      if (pT < 2.2) { pT += dt; for (let i = 0; i < PN; i++) { pv[i].y -= 6.2 * dt; for (let j = 0; j < 3; j++) pp[i * 3 + j] += pv[i].getComponent(j) * dt; } pg.attributes.position.needsUpdate = true; pm.opacity = cl(1.6 - pT); } else pm.opacity = 0;
      // осциллограф
      if (!api.oT || tm - api.oT > .05) { api.oT = tm; ox.fillStyle = 'rgba(4,22,14,.55)'; ox.fillRect(0, 0, 320, 220); ox.strokeStyle = 'rgba(120,255,180,.10)'; ox.lineWidth = 1; for (let i = 40; i < 320; i += 40) { ox.beginPath(); ox.moveTo(i, 0); ox.lineTo(i, 220); ox.stroke(); } for (let i = 37; i < 220; i += 37) { ox.beginPath(); ox.moveTo(0, i); ox.lineTo(320, i); ox.stroke(); } ox.strokeStyle = '#8dffb8'; ox.lineWidth = 4; ox.beginPath(); for (let i = 0; i <= 80; i++) { const v = oscD ? oscD[Math.floor(i / 80 * (oscD.length - 1))] * 190 : Math.sin(i * .35 + tm * 5) * 9 * (1 + Math.sin(tm)); ox[i ? 'lineTo' : 'moveTo'](i * 4, 110 + cl(v, -100, 100)); } ox.stroke(); oT.needsUpdate = true; }
      // камера
      const [f, t] = shot(); const k = mode === 'reveal' ? 4.5 : 2.2; const sw = Math.sin(tm * .23) * .22; cp.set(damp(cp.x, f[0] + sw, k, dt), damp(cp.y, f[1], k, dt), damp(cp.z, f[2], k, dt)); ct.set(damp(ct.x, t[0], k, dt), damp(ct.y, t[1], k, dt), damp(ct.z, t[2], k, dt)); cam.position.copy(cp); cam.lookAt(ct);
      const w = canvas.clientWidth, h = canvas.clientHeight; api.b2 = damp(api.b2 || 0, bot, 6, dt); const top = port ? .055 : .02, vis = 1 - api.b2, off = (api.b2 - top) / 2; api.sx = damp(api.sx || 0, side0, 6, dt); const zz = port ? cl(vis * 1.55, .74, 1) : cl(vis * 1.25, .7, 1); cam.zoom = zz * (1 - api.sx * .9); cam.setViewOffset(w, h, -api.sx * w, off * h, w, h); cam.updateProjectionMatrix();
    },
    render() { R.render(S, cam); },
    snap() { cp.set(...shot()[0]); ct.set(...shot()[1]); api.b2 = bot; api.sx = side0; },
    slow() { if (PR > .9) { PR = Math.max(.9, PR - .25); R.setPixelRatio(PR); layout(); } else if (R.shadowMap.enabled) { R.shadowMap.enabled = false; key.castShadow = false; } },
    three: { S, cam, R, T },
  };
  layout(); return api;
}
