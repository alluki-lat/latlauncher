// Still back — из коробок в картинку: сетка комнаты, карта света и объёмные пробы для подвижных предметов. Свет считает видеокарта: прямые лампы, небо, солнце и два отражения
import * as T from '../three.module.min.js?v=160';
import { faces, edges, UA, VA } from './geo.js?v=2';
import { LAY, LAV, LSC } from './tex.js?v=2';
export const lin = h => { const c = typeof h === 'string' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) : h; return c.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4) };
const MC = new Map;
/** материал по роли в палитре яруса или прямым описанием {l, c, r, e} */
export function mat(th, m) { const k = typeof m === 'string' ? th.id + ':' + m : JSON.stringify(m); let o = MC.get(k); if (!o) { const d = typeof m === 'string' ? th.m[m] || th.m.wall : m; o = { l: LAY[d.l || 'plaster'], c: lin(d.c || '#ffffff'), r: d.r == null ? 1 : d.r, e: d.e || 0 }; MC.set(k, o) } return o }

const BXT = 9, BXR = 56; // 9 текселей на коробку, 56 коробок в строке
/** сетка и развёртка одной комнаты */
export function plan(C, th, dens) {
  const F = faces(C), ch = [], area = F.reduce((s, [i, k]) => { const B = C.bx[i], na = k >> 1; return s + (B.b[UA[na]] - B.a[UA[na]]) * (B.b[VA[na]] - B.a[VA[na]]) }, 0), d = Math.min(dens, Math.sqrt(dens * dens * 2400 / Math.max(1, area)), 6);
  for (const [i, k] of F) { const B = C.bx[i], na = k >> 1, sg = k & 1 ? -1 : 1, ua = UA[na], va = VA[na], lu = B.b[ua] - B.a[ua], lv = B.b[va] - B.a[va], o = [0, 0, 0], du = [0, 0, 0], dv = [0, 0, 0], n = [0, 0, 0]; o[na] = sg > 0 ? B.b[na] : B.a[na]; o[ua] = B.a[ua]; o[va] = B.a[va]; du[ua] = lu; dv[va] = lv; n[na] = sg; ch.push({ i, k, o, du, dv, n, lu, lv, w: Math.max(2, Math.min(120, Math.ceil(lu * d) + 1)), h: Math.max(2, Math.min(120, Math.ceil(lv * d) + 1)) }) }
  // пробы: сетка точек в трёх этажах, у каждой шесть направлений
  const b = C.b, pn = [Math.max(2, Math.min(10, Math.round((b[3] - b[0]) / 1.4) + 1)), Math.max(2, Math.min(10, Math.round((b[5] - b[2]) / 1.4) + 1))], po = [b[0] + .25, b[1] + .3, b[2] + .25], ps = [b[3] - b[0] - .5, Math.max(.2, b[4] - b[1] - .6), b[5] - b[2] - .5], pr = [];
  for (let l = 0; l < 3; l++) for (let k = 0; k < 6; k++) { const n = [0, 0, 0]; n[k >> 1] = k & 1 ? -1 : 1; const q = { i: -1, k, o: [po[0], po[1] + ps[1] * l / 2, po[2]], du: [ps[0], 0, 0], dv: [0, 0, ps[2]], n, lu: 1, lv: 1, w: pn[0], h: pn[1], pr: 1 }; pr.push(q); ch.push(q) }
  const tot = ch.reduce((s, c) => s + c.w * c.h, 0), W0 = Math.max(Math.ceil(Math.sqrt(tot * 1.12) / 8) * 8, ...ch.map(c => c.w)), L = ch.slice().sort((a, b) => b.h - a.h || b.w - a.w); let x = 0, y = 0, rh = 0; for (const c of L) { if (x + c.w > W0) { x = 0; y += rh; rh = 0 } c.x = x; c.y = y; x += c.w; rh = Math.max(rh, c.h) } const H0 = Math.ceil((y + rh) / 4) * 4;
  return { ch, pr, W: W0, H: H0, po, ps, pn, F }
}
/** вершины стен плиткой: каждая плитка умеет переворачиваться сама */
export function mesh(C, P, th) {
  const pos = [], nor = [], lm = [], col = [], mt = [], ct = [], ed = [], ix = []; let seed = C.i * 7.13 + 1; const rnd = () => { seed = (seed * 16807 + 7) % 2147483647; return (seed % 1000) / 1000 };
  for (const c of P.ch) {
    if (c.pr) continue; const B = C.bx[c.i], m = mat(th, B.fm && B.fm[c.k] || B.m), e = B.em || m.e, nu = Math.max(1, Math.round(c.lu / 1.2)), nv = Math.max(1, Math.round(c.lv / 1.2)), E = edges(C, c.i, c.k), na = c.k >> 1, flip = (na === 0 ? -1 : na === 1 ? -1 : 1) * c.n[na] < 0;
    for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const v0 = pos.length / 3, r = rnd(); for (const [s, t] of [[a / nu, b / nv], [(a + 1) / nu, b / nv], [(a + 1) / nu, (b + 1) / nv], [a / nu, (b + 1) / nv]]) { pos.push(c.o[0] + c.du[0] * s + c.dv[0] * t, c.o[1] + c.du[1] * s + c.dv[1] * t, c.o[2] + c.du[2] * s + c.dv[2] * t); nor.push(c.n[0] * 127, c.n[1] * 127, c.n[2] * 127, 0); lm.push((c.x + .5 + s * (c.w - 1)) / P.W, (c.y + .5 + t * (c.h - 1)) / P.H); col.push(...m.c.map(v => Math.round(Math.min(1, Math.sqrt(v)) * 255)), Math.round(Math.min(1, Math.sqrt(e / 40)) * 255)); mt.push(m.l, Math.round(Math.min(2.5, m.r) * 100), B.gh ? 1 : 0, 0); ed.push(E[0] ? s * c.lu : 9, E[1] ? (1 - s) * c.lu : 9, E[2] ? t * c.lv : 9, E[3] ? (1 - t) * c.lv : 9); const cs = (a + .5) / nu, cv = (b + .5) / nv; ct.push(c.o[0] + c.du[0] * cs + c.dv[0] * cv, c.o[1] + c.du[1] * cs + c.dv[1] * cv, c.o[2] + c.du[2] * cs + c.dv[2] * cv, r) } if (flip) ix.push(v0, v0 + 2, v0 + 1, v0, v0 + 3, v0 + 2); else ix.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3) }
  }
  const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aN', new T.Int8BufferAttribute(nor, 4, true)); g.setAttribute('aL', new T.Float32BufferAttribute(lm, 2)); g.setAttribute('aC', new T.Uint8BufferAttribute(col, 4, true)); g.setAttribute('aM', new T.Uint8BufferAttribute(mt, 4)); g.setAttribute('aT', new T.Float32BufferAttribute(ct, 4)); g.setAttribute('aE', new T.Float32BufferAttribute(ed, 4)); g.setIndex(ix); return g
}
/** краска: прямоугольники трафаретов режем по граням, на которые они легли, чтобы взять с них свет */
export function decals(C, P, glyph) {
  if (!C.dc.length) return null; const pos = [], nor = [], lm = [], uv = [], col = [], ct = [], ix = [];
  for (const q of C.dc) {
    const ua = UA[q.na], va = VA[q.na], su = q.na === 1 ? (q.sg > 0 ? -1 : 1) : q.na === 0 ? (q.sg < 0 ? 1 : -1) : (q.sg > 0 ? 1 : -1), rot = ((q.rot || 0) % 4 + 4) % 4, w = rot & 1 ? q.h : q.w, h = rot & 1 ? q.w : q.h, G = glyph(q.g), c = lin(q.col), R0 = [q.a - w / 2, q.b - h / 2, q.a + w / 2, q.b + h / 2];
    for (const f of P.ch) {
      if (f.pr || f.k !== q.na * 2 + (q.sg > 0 ? 0 : 1) || Math.abs(f.o[q.na] - q.pl) > 2e-3) continue; const x0 = Math.max(R0[0], f.o[ua]), y0 = Math.max(R0[1], f.o[va]), x1 = Math.min(R0[2], f.o[ua] + f.lu), y1 = Math.min(R0[3], f.o[va] + f.lv); if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) continue;
      const v0 = pos.length / 3, nu = Math.max(1, Math.round((x1 - x0) / 1.2)), nv = Math.max(1, Math.round((y1 - y0) / 1.2)); for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const V = pos.length / 3, X0 = x0 + (x1 - x0) * a / nu, X1 = x0 + (x1 - x0) * (a + 1) / nu, Y0 = y0 + (y1 - y0) * b / nv, Y1 = y0 + (y1 - y0) * (b + 1) / nv; for (const [X, Y] of [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]]) { const p = [0, 0, 0]; p[q.na] = q.pl + q.sg * .004; p[ua] = X; p[va] = Y; pos.push(...p); nor.push(...[0, 1, 2].map(i => i === q.na ? q.sg * 127 : 0), 0); lm.push((f.x + .5 + (X - f.o[ua]) / f.lu * (f.w - 1)) / P.W, (f.y + .5 + (Y - f.o[va]) / f.lv * (f.h - 1)) / P.H); let gx = su * (X - q.a) / w, gy = (Y - q.b) / h; for (let r = 0; r < rot; r++) [gx, gy] = [-gy, gx]; if (q.fl) gx = -gx; uv.push(G[0] + (gx + .5) * (G[2] - G[0]), G[1] + (gy + .5) * (G[3] - G[1])); col.push(...c.map(v => Math.round(Math.sqrt(v) * 255)), q.gl ? 255 : q.gloss ? 128 : 0); const cx = f.o[ua], cy = f.o[va], tw = f.lu / Math.max(1, Math.round(f.lu / 1.2)), th = f.lv / Math.max(1, Math.round(f.lv / 1.2)), k = [0, 0, 0]; k[q.na] = q.pl; k[ua] = cx + (Math.floor(((X0 + X1) / 2 - cx) / tw) + .5) * tw; k[va] = cy + (Math.floor(((Y0 + Y1) / 2 - cy) / th) + .5) * th; ct.push(...k, 0) } const fl = (q.na === 2 ? 1 : -1) * q.sg < 0; if (fl) ix.push(V, V + 2, V + 1, V, V + 3, V + 2); else ix.push(V, V + 1, V + 2, V, V + 2, V + 3) }
    }
  } if (!pos.length) return null; const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aN', new T.Int8BufferAttribute(nor, 4, true)); g.setAttribute('aL', new T.Float32BufferAttribute(lm, 2)); g.setAttribute('aU', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aC', new T.Uint8BufferAttribute(col, 4, true)); g.setAttribute('aT', new T.Float32BufferAttribute(ct, 4)); g.setIndex(ix); return g
}

/** общий для всех шейдеров код: луч против коробок комнаты. Коробка: мин, макс и яркость, цвет, шесть прямоугольников развёртки */
export const TRACE = `uniform highp sampler2D tBx;uniform ivec2 uBx;
vec3 inv_(vec3 d){return 1./mix(d,vec3(1e-6),lessThan(abs(d),vec3(1e-6)));}
vec4 bx(int i,int k){return texelFetch(tBx,ivec2((i%${BXR})*${BXT}+k,i/${BXR}),0);}
int near(vec3 o,vec3 d,float e,inout float t,out int ax){vec3 v=inv_(d);int r=-1;ax=0;for(int i=uBx.x;i<uBx.x+uBx.y;i++){vec3 a=(bx(i,0).xyz-o)*v,b=(bx(i,1).xyz-o)*v,m=min(a,b),M=max(a,b);float n=max(max(m.x,m.y),m.z),f=min(min(M.x,M.y),M.z);if(n<f&&n>e&&n<t){t=n;r=i;ax=n==m.x?0:n==m.y?1:2;}}return r;}
bool block(vec3 o,vec3 d,float e,float t){vec3 v=inv_(d);for(int i=uBx.x;i<uBx.x+uBx.y;i++){vec3 a=(bx(i,0).xyz-o)*v,b=(bx(i,1).xyz-o)*v,m=min(a,b),M=max(a,b);float n=max(max(m.x,m.y),m.z),f=min(min(M.x,M.y),M.z);if(n<f&&n>e&&n<t)return true;}return false;}
vec4 chart(int i,int ax,vec3 d){return bx(i,3+ax*2+(d[ax]>0.?1:0));}
vec2 onbox(int i,int ax,vec3 p){vec3 a=bx(i,0).xyz,q=(p-a)/max(bx(i,1).xyz-a,vec3(1e-4));return clamp(ax==0?q.zy:ax==1?q.xz:q.xy,0.,1.);}`;

const NL = 10, VS = `in vec4 iR;in vec3 iO,iU,iV,iN;in float iP;uniform vec2 uS;out vec2 vT;flat out vec4 vR;flat out vec3 vO,vU,vV,vN;flat out float vP;void main(){vec2 q=position.xy;vT=q*iR.zw;vR=iR;vO=iO;vU=iU;vV=iV;vN=iN;vP=iP;gl_Position=vec4((iR.xy+vT)/uS*2.-1.,0.,1.);}`;
const HEAD = `precision highp float;precision highp int;in vec2 vT;flat in vec4 vR;flat in vec3 vO,vU,vV,vN;flat in float vP;out vec4 o;uniform vec2 uS;uniform float uW;uniform int uPass,uN;uniform vec3 uPort,uSkyA,uSkyB,uSunD,uSunC;uniform float uSky;uniform sampler2D tLm;
uniform vec3 lC[${NL}],lU[${NL}],lV[${NL}],lN[${NL}],lE[${NL}];uniform int nL;
${TRACE}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 R2(float i){return fract(vec2(.5)+i*vec2(.7548776662,.5698402910));}
vec3 sky(vec3 d){return d.y>0.?mix(uSkyB,uSkyA,sqrt(d.y)):uPort;}
bool inside(vec3 p){for(int i=uBx.x;i<uBx.x+uBx.y;i++){vec3 a=bx(i,0).xyz+.003,b=bx(i,1).xyz-.003;if(all(greaterThan(p,a))&&all(lessThan(p,b)))return true;}return false;}
`;
const FD = HEAD + `void main(){vec2 st=floor(vT)/max(vR.zw-1.,1.);vec2 m=.012/max(vec2(length(vU),length(vV)),.05);if(vP<.5)st=clamp(st,min(m,.45),max(1.-m,.55));vec3 p=vO+vU*st.x+vV*st.y+(vP<.5?vN*.008:vec3(0));if(inside(p)){o=vec4(0);return;}vec3 E=vec3(0);float jt=ign(vR.xy+vT+float(uPass)*7.3);
for(int l=0;l<nL;l++){vec3 c=lC[l];float A=4.*length(lU[l])*length(lV[l]);vec3 s=vec3(0);for(int j=0;j<uN;j++){vec2 x=fract(R2(float(j+uPass*uN))+jt)*2.-1.;vec3 q=c+lU[l]*x.x+lV[l]*x.y,d=q-p;float r2=dot(d,d),r=sqrt(r2);d/=r;float a=dot(vN,d),b=-dot(lN[l],d);if(a<=0.||b<=0.)continue;if(!block(p,d,.0,r-.03))s+=vec3(a*b*A/(3.14159*max(r2,.04)));}E+=lE[l]*s/float(uN);}
if(uSunC.r+uSunC.g+uSunC.b>0.){float a=dot(vN,uSunD);if(a>0.){vec2 x=R2(float(uPass)+jt)*2.-1.;vec3 d=normalize(uSunD+vec3(x.x,0.,x.y)*.03);if(!block(p,d,.0,99.))E+=uSunC*a;}}
o=vec4(E,1.)*uW;}`;
const FI = HEAD + `void main(){vec2 st=floor(vT)/max(vR.zw-1.,1.);vec2 m=.012/max(vec2(length(vU),length(vV)),.05);if(vP<.5)st=clamp(st,min(m,.45),max(1.-m,.55));vec3 p=vO+vU*st.x+vV*st.y+(vP<.5?vN*.008:vec3(0));if(inside(p)){o=vec4(0);return;}vec3 t=abs(vN.y)<.9?vec3(0,1,0):vec3(1,0,0),a=normalize(cross(t,vN)),b=cross(vN,a),E=vec3(0);float jt=ign(vR.xy+vT+float(uPass)*5.1),j2=ign(vR.yx+vT.yx*1.7+float(uPass)*3.7);
for(int j=0;j<uN;j++){vec2 x=fract(R2(float(j+uPass*uN))+vec2(jt,j2));float r=sqrt(x.x),f=6.28318*x.y;vec3 d=normalize(a*(r*cos(f))+b*(r*sin(f))+vN*sqrt(max(0.,1.-x.x)));float T=1e4;int ax;int i=near(p,d,1e-4,T,ax);if(i<0){E+=uSky>.5?sky(d):uPort;continue;}vec4 c=chart(i,ax,d),k=bx(i,2);vec2 q=onbox(i,ax,p+d*T);if(c.z>0.)E+=k.rgb*min(texture(tLm,c.xy+c.zw*q).rgb,vec3(3.));E+=k.rgb*bx(i,0).w;}
o=vec4(E/float(uN),1.)*uW;}`;
const FB = HEAD + `uniform sampler2D tB;uniform int uR;void main(){ivec2 b=ivec2(vR.xy),c=ivec2(floor(vT)),s=ivec2(vR.zw);vec4 a=texelFetch(tLm,b+c,0),S=vec4(0);int r=vP>.5?0:a.a>0.?uR:3;if(vP>.5&&a.a==0.)r=2;for(int y=-r;y<=r;y++)for(int x=-r;x<=r;x++){ivec2 q=c+ivec2(x,y);if(q.x<0||q.y<0||q.x>=s.x||q.y>=s.y)continue;vec4 v=texelFetch(tLm,b+q,0);if(v.a<=0.)continue;float w=exp(-float(x*x+y*y)*(uR>1?.16:.7));S+=vec4(v.rgb/v.a,1.)*w;}o=S.a>0.?vec4(S.rgb/S.a,1.):vec4(0);}`;
const FA = HEAD + `uniform sampler2D tB;void main(){ivec2 q=ivec2(vR.xy+floor(vT));vec4 a=texelFetch(tLm,q,0),b=texelFetch(tB,q,0);o=vec4(a.rgb+b.rgb,a.a);}`;

export class Baker {
  constructor(R) {
    this.R = R; const u = this.u = { uS: { value: new T.Vector2 }, uW: { value: 1 }, uPass: { value: 0 }, uN: { value: 16 }, uPort: { value: new T.Vector3 }, uSkyA: { value: new T.Vector3 }, uSkyB: { value: new T.Vector3 }, uSunD: { value: new T.Vector3 }, uSunC: { value: new T.Vector3 }, uSky: { value: 0 }, tLm: { value: null }, tB: { value: null }, tBx: { value: null }, uBx: { value: new T.Vector2 }, nL: { value: 0 }, uR: { value: 1 } }; for (const k of ['lC', 'lU', 'lV', 'lN', 'lE']) u[k] = { value: Array.from({ length: NL }, () => new T.Vector3) };
    const m = (f, add) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, transparent: !!add, blending: add ? T.CustomBlending : T.NoBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor });
    this.m = { d: m(FD, 1), i: m(FI, 1), b: m(FB), a: m(FA) }; this.S = new T.Scene; this.c = new T.Camera; this.ms = new T.Mesh(new T.BufferGeometry, this.m.d); this.ms.frustumCulled = false; this.S.add(this.ms); const mk = () => { const t = new T.WebGLRenderTarget(64, 64, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); return t }; this.rt = [mk(), mk(), mk(), mk()]
  }
  /** все коробки яруса в одной текстуре */
  boxes(W, th) { let n = 0; for (const c of W.cells) { c.b0 = n; c.bl = c.bx.filter(b => b.oc && !b.gh); c.bn = c.bl.length; c.bl.forEach((b, i) => { b.bi = n + i }); n += c.bn } const w = BXR * BXT, h = Math.max(1, Math.ceil(n / BXR)), D = this.D = new Float32Array(w * h * 4); if (this.tx) this.tx.dispose(); this.bw = w; this.tx = new T.DataTexture(D, w, h, T.RGBAFormat, T.FloatType); this.u.tBx.value = this.tx; return this.tx }
  put(C, P, th) {
    const at = (i, k) => ((i / BXR | 0) * this.bw + (i % BXR) * BXT + k) * 4, D = this.D, nee = C.nee = [];
    for (const b of C.bl) { const m = mat(th, b.m), e = b.em || m.e, o = at(b.bi, 0), a = LAV[m.l] * .8 * 1.1; const g = m.c[0] * .3 + m.c[1] * .6 + m.c[2] * .1, ds = b.wall === 'd' ? .6 : .1; D.set([...b.a, 0, ...b.b, e, ...m.c.map(v => (v + (g - v) * ds) * a * a), b.dr ? 0 : 1], o) }
    for (const c of P.ch) { if (c.pr) continue; const b = C.bx[c.i]; if (b.bi == null || b.gh) continue; D.set([(c.x + .5) / P.W, (c.y + .5) / P.H, (c.w - 1) / P.W, (c.h - 1) / P.H], at(b.bi, 3 + c.k)); const m = mat(th, b.m), e = b.em || m.e; if (e > 0) { const A = c.lu * c.lv; nee.push({ A: A * e, c, b, e, m }) } }
    // крупные светящиеся грани считаем напрямую, мелкие — как отражённый свет
    nee.sort((a, b) => b.A - a.A); nee.length = Math.min(nee.length, NL); const big = new Set(nee.map(x => x.b)); for (const b of C.bl) { const m = mat(th, b.m), e = b.em || m.e; if (e && !big.has(b)) D[at(b.bi, 0) + 3] = e } this.tx.needsUpdate = true
  }
  /** запечь свет одной комнаты. q — качество: [проб на лампу, лучей, проходов] */
  bake(C, P, th, q) {
    const R = this.R, u = this.u, s = C.sky || th.sky, g = new T.InstancedBufferGeometry, L = P.ch, f = (k, n, fn) => { const a = new Float32Array(L.length * n); L.forEach((c, i) => a.set(fn(c), i * n)); g.setAttribute(k, new T.InstancedBufferAttribute(a, n)) }; g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = L.length; f('iR', 4, c => [c.x, c.y, c.w, c.h]); f('iO', 3, c => c.o); f('iU', 3, c => c.du); f('iV', 3, c => c.dv); f('iN', 3, c => c.n); f('iP', 1, c => [c.pr ? 1 : 0]); this.ms.geometry = g;
    u.uS.value.set(P.W, P.H); u.uBx.value.set(C.b0, C.bn); const open = C.o && C.o.c === null; u.uSky.value = open && s ? 1 : 0; const pt = C.port || th.port; u.uPort.value.set(...pt); if (s) { u.uSkyA.value.set(...s.a); u.uSkyB.value.set(...s.b); u.uSunD.value.set(...s.d).normalize(); u.uSunC.value.set(...(open && s.c ? s.c : [0, 0, 0])) } else u.uSunC.value.set(0, 0, 0);
    u.nL.value = C.nee.length; C.nee.forEach((l, i) => { const c = l.c, k = l.m.c.map(v => v * l.e); u.lC.value[i].set(c.o[0] + (c.du[0] + c.dv[0]) / 2 + c.n[0] * .01, c.o[1] + (c.du[1] + c.dv[1]) / 2 + c.n[1] * .01, c.o[2] + (c.du[2] + c.dv[2]) / 2 + c.n[2] * .01); u.lU.value[i].set(c.du[0] / 2, c.du[1] / 2, c.du[2] / 2); u.lV.value[i].set(c.dv[0] / 2, c.dv[1] / 2, c.dv[2] / 2); u.lN.value[i].set(...c.n); u.lE.value[i].set(...k) });
    for (const t of this.rt) if (t.width !== P.W || t.height !== P.H) t.setSize(P.W, P.H); const draw = (m, rt, clr) => { this.ms.material = m; R.setRenderTarget(rt); if (clr) { R.setClearColor(0, 0); R.clear(true, false, false) } R.render(this.S, this.c) }, ac = R.autoClear; R.autoClear = false; const [A, B, Z, Y] = this.rt;
    const pass = (m, rt, src, n, N) => { u.tLm.value = src; u.uW.value = 1 / N; u.uN.value = n; for (let p = 0; p < N; p++) { u.uPass.value = p; draw(m, rt, !p) } }, fl = (src, dst, r = 1) => { u.tLm.value = src.texture; u.uR.value = r; draw(this.m.b, dst, 1) };
    pass(this.m.d, A, null, q[0], q[2]); fl(A, Z); // Z — прямой свет
    for (let b = 0; b < (q[3] || 2); b++) { pass(this.m.i, A, b ? B.texture : Z.texture, q[1], q[2]); fl(A, Y, 3); u.tLm.value = Y.texture; u.tB.value = Z.texture; draw(this.m.a, B, 1) }
    if (!C.lm) { C.lm = new T.WebGLRenderTarget(P.W, P.H, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }) } u.tB.value = null; fl(B, C.lm); R.setRenderTarget(null); R.autoClear = ac; g.dispose(); this.ms.geometry = g; u.tLm.value = null
  }
}
export const PRB = `uniform sampler2D uLM;uniform vec2 uLS;uniform vec2 uPr[18];uniform vec3 uPo,uPi;uniform vec2 uPn;
vec3 prb(vec3 p,vec3 n){vec3 q=clamp((p-uPo)*uPi,0.,1.);vec2 t=.5+q.xz*(uPn-1.);float y=q.y*2.,l=min(floor(y),1.),f=y-l;vec3 r=vec3(0),w=n*n;int b=int(l)*6;for(int a=0;a<3;a++){int d=a*2+(n[a]<0.?1:0);r+=w[a]*mix(texture(uLM,(uPr[b+d]+t)/uLS).rgb,texture(uLM,(uPr[b+6+d]+t)/uLS).rgb,f);}return r;}`;
