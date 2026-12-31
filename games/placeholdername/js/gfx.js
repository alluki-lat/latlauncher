// Project Greenhouse — рендер: плоский свет, тень, тушь по краям, небо, туман. Всё рисуется кодом, картинок нет
import * as T from '../three.module.min.js?v=160';
export { T };
export const PHONE = /Android|iPhone|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 820), TOUCH = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
export const Q = { lv: 2, dpr: 1.5, sm: 2048, grass: 24, gk: 3, fx: 700, hatch: 1, aa: 1, far: 1 };
export function setQ(l) { Q.lv = l; Object.assign(Q, [{ dpr: 1, sm: 1024, grass: 13, gk: 2, fx: 260, hatch: 0, aa: 0, far: .7 }, { dpr: 1.4, sm: 1024, grass: 17, gk: 3, fx: 420, hatch: 1, aa: 0, far: .85 }, { dpr: 1.5, sm: 2048, grass: 24, gk: 3, fx: 800, hatch: 1, aa: 1, far: 1 }, { dpr: 2, sm: 4096, grass: 30, gk: 4, fx: 1200, hatch: 1, aa: 1, far: 1 }][l]) }
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), C3 = h => new T.Color().setStyle(h, T.LinearSRGBColorSpace); export { C3 };
export let R = null; export const scene = new T.Scene, fx = new T.Scene, cam = new T.PerspectiveCamera(62, 1, .12, 900);
scene.matrixWorldAutoUpdate = true;
// ── общие величины шейдеров ──
export const NL = 8;
export const U = {
  uT: { value: 0 }, uSun: { value: V3(0, .3, 1).normalize() }, uMoon: { value: V3(-.8, .34, .5).normalize() }, uG: { value: 0 }, uSM: { value: null }, uSMx: { value: new T.Matrix4 }, uSMk: { value: 0 }, uSMs: { value: 1 / 1024 }, uDet: { value: null }, uWl: { value: 1 }, uFoc: { value: V3() }, uRad: { value: 56 },
  uL: { value: Array.from({ length: NL }, () => new T.Vector4) }, uLC: { value: Array.from({ length: NL }, () => V3()) }, uHat: { value: 1 }
};
// палитра неба и света: мёртвая планета, живая планета, ночь
const P_ = { dz: C3('#6f6a94'), dh: C3('#f1cfae'), az: C3('#3fb0cf'), ah: C3('#d8f4e4'), nz: C3('#15132e'), nh: C3('#3b3a6b'), an: C3('#142a4e'), ank: C3('#2f6f8c'), set: C3('#ff9a6b'), ink: C3('#2a1b36') };
const PU = { uDZ: { value: P_.dz }, uDH: { value: P_.dh }, uAZ: { value: P_.az }, uAH: { value: P_.ah }, uNZ: { value: P_.nz }, uNH: { value: P_.nh }, uANZ: { value: P_.an }, uANH: { value: P_.ank }, uSet: { value: P_.set }, uInk: { value: P_.ink } };

// ── материал: плоская заливка в два тона, тень фиолетовая, края рисует постобработка ──
const LIGHT = `
uniform vec3 uSun,uMoon;uniform float uT,uG,uSMk,uSMs,uHat;uniform highp sampler2D uSM;uniform mat4 uSMx;
float shad(vec3 w,vec3 n){if(uSMk<.01)return 1.;vec3 q=(uSMx*vec4(w+n*.05,1.)).xyz;if(q.x<.004||q.y<.004||q.x>.996||q.y>.996||q.z>1.)return 1.;float z=q.z-.0009;vec2 f=fract(q.xy/uSMs-.5);vec2 b=(floor(q.xy/uSMs-.5)+.5)*uSMs;float a=step(z,texture(uSM,b).r),c=step(z,texture(uSM,b+vec2(uSMs,0.)).r),d=step(z,texture(uSM,b+vec2(0.,uSMs)).r),e=step(z,texture(uSM,b+vec2(uSMs)).r);return mix(1.,smoothstep(.25,.75,mix(mix(a,c,f.x),mix(d,e,f.x),f.y)),uSMk);}
vec3 shade(vec3 al,vec3 n,vec3 w,float em){vec3 up=normalize(w);float sa=dot(up,uSun),day=smoothstep(-.18,.2,sa);float nl=dot(n,uSun),s=smoothstep(.0,.07,nl)*smoothstep(-.09,.03,sa);if(s>.01)s*=shad(w,n);
vec3 sun=mix(vec3(.98,.55,.36),mix(vec3(.62,.59,.47),vec3(.6,.6,.48),uG),smoothstep(.02,.36,sa));float hem=.5+.5*dot(n,up);
vec3 am=mix(mix(vec3(.235,.235,.4),vec3(.2,.285,.42),uG)*(.74+.46*smoothstep(-.12,.12,dot(n,uMoon))),mix(vec3(.4,.37,.5),vec3(.42,.49,.56),uG),day)*(.8+.28*hem);
vec3 c=al*(am+sun*s)+vec3(.035,.012,.07)*(1.-s)*day;return mix(c,al*1.12,em);}`;
const VERT = `
in vec4 aC;in float aI;out vec3 vN,vW,vO;out vec4 vC;flat out float vI;uniform float uT;uniform vec3 uFoc;/*VP*/
void main(){vec3 p=position,n=normal;vC=aC;vI=aI;vO=position;/*VB*/
#ifdef USE_INSTANCING
mat4 m=modelMatrix*instanceMatrix;
#else
mat4 m=modelMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
vC.rgb*=instanceColor;
#endif
vec4 w=m*vec4(p,1.);vN=mat3(m)*n;/*VE*/vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG = `
precision highp float;precision highp int;layout(location=0) out vec4 oC;layout(location=1) out vec4 oN;in vec3 vN,vW,vO;in vec4 vC;flat in float vI;/*FP*/${LIGHT}
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 al=vC.rgb;float em=vC.a,id=vI;/*FB*/
vec3 c=shade(al,n,vW,em);/*FE*/oC=vec4(c,1.);oN=vec4(n*.5+.5,id);}`;
/** o: vp/vb/ve — вставки в вершинный шейдер, fp/fb/fe — в пиксельный, un — свои величины */
export function ink(o = {}) {
  const v = VERT.replace('/*VP*/', o.vp || '').replace('/*VB*/', o.vb || '').replace('/*VE*/', o.ve || ''), f = FRAG.replace('/*FP*/', o.fp || '').replace('/*FB*/', o.fb || '').replace('/*FE*/', o.fe || '');
  const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: v, fragmentShader: f, uniforms: { ...U, ...(o.un || {}) }, side: o.side ?? T.FrontSide, defines: o.def || {} }); m.toneMapped = false; return m
}
// материал тени: только глубина
const DV = `uniform float uT;uniform vec3 uFoc;/*VP*/
void main(){vec3 p=position,n=normal;/*VB*/
#ifdef USE_INSTANCING
mat4 m=modelMatrix*instanceMatrix;
#else
mat4 m=modelMatrix;
#endif
vec4 w=m*vec4(p,1.);gl_Position=projectionMatrix*viewMatrix*w;}`;
const dep = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: DV, fragmentShader: 'precision highp float;out vec4 o;void main(){o=vec4(1.);}', uniforms: U, side: T.DoubleSide }); dep.toneMapped = false;

// ── текстура мелких штрихов: R шум края травы, G пометки на песке, B штрихи травы, A слои камня ──
function detail() {
  const n = 512, mk = () => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round'; return x }; let s = 7; const r = () => (s = Math.imul(s, 48271) & 2147483647, (s & 0xffffff) / 0x1000000);
  const wrap = (x, X, Y, f) => { for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { if (X + dx < -60 || X + dx > n + 60 || Y + dy < -60 || Y + dy > n + 60) continue; x.save(); x.translate(X + dx, Y + dy); f(x); x.restore() } };
  const G = mk(), B = mk(), A = mk(); for (let i = 0; i < 60; i++) { const X = r() * n, Y = r() * n, k = r(), a = r() * 6.3, q = 2 + r() * 5; wrap(G, X, Y, x => { x.rotate(a); x.lineWidth = 1.7; x.beginPath(); if (k < .4) x.arc(0, 0, q, .3, 2.6); else if (k < .62) { x.arc(0, 0, 1.3, 0, 7); x.fill(); return } else if (k < .86) { x.moveTo(-q * 2, 0); x.quadraticCurveTo(0, -2.500, q * 2, .5) } else { x.ellipse(0, 0, q, q * .62, 0, 0, 7) } x.stroke() }) }
  for (let i = 0; i < 120; i++) { const X = r() * n, Y = r() * n, a = (r() - .5) * .9, q = 5 + r() * 6; wrap(B, X, Y, x => { x.rotate(a); x.lineWidth = 1.800; x.beginPath(); x.moveTo(-3.500, 0); x.quadraticCurveTo(-3, -q * .6, -6, -q); x.moveTo(0, 0); x.lineTo(0, -q * 1.150); x.moveTo(3.500, 0); x.quadraticCurveTo(3, -q * .6, 6, -q * .9); x.stroke() }) }
  for (let i = 0; i < 46; i++) { const Y = (i + r() * .8) / 46 * n, X = r() * n, l = 60 + r() * 220; for (const dx of [-n, 0, n]) { A.lineWidth = 1.500 + r(); A.beginPath(); A.moveTo(X + dx, Y); A.bezierCurveTo(X + dx + l * .3, Y + 3, X + dx + l * .6, Y - 3, X + dx + l, Y + 1); A.stroke() } }
  const lat = k => { const g = new Float32Array(k * k); for (let i = 0; i < k * k; i++) g[i] = r(); return (x, y) => { x *= k; y *= k; const X = Math.floor(x), Y = Math.floor(y), f = x - X, h = y - Y, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h), q = (a, b) => g[(b % k + k) % k * k + (a % k + k) % k]; return (q(X, Y) * (1 - u) + q(X + 1, Y) * u) * (1 - v) + (q(X, Y + 1) * (1 - u) + q(X + 1, Y + 1) * u) * v } }, L = [lat(9), lat(19), lat(43)];
  const g = G.getImageData(0, 0, n, n).data, b = B.getImageData(0, 0, n, n).data, a = A.getImageData(0, 0, n, n).data, D = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, u = x / n, v = y / n; D[i] = (L[0](u, v) * .5 + L[1](u, v) * .3 + L[2](u, v) * .2) * 255; D[i + 1] = g[i]; D[i + 2] = b[i]; D[i + 3] = a[i] }
  const t = new T.DataTexture(D, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t
}

// ── сборка кадра: тушь по скачкам глубины, нормали и номера детали, небо, туман, огни ──
export const PF = { uCam: { value: V3() }, uUp: { value: V3(0, 0, 1) }, uIVP: { value: new T.Matrix4 }, uPx: { value: new T.Vector2 }, tC: { value: null }, tN: { value: null }, tD: { value: null }, uW: { value: 1.2 }, uNear: { value: .12 }, uFar: { value: 900 }, uFog: { value: .012 }, uAtm: { value: 1 }, uDust: { value: 0 }, uDC: { value: C3('#d59a6c') }, uHurt: { value: 0 }, uRadN: { value: 0 }, uAirL: { value: 0 }, uFade: { value: 0 }, uFC: { value: C3('#2a1b36') }, uLiq: { value: 0 }, uGi: { value: V3(-.8, .34, .5).normalize() }, uAsp: { value: 1 }, uWarn: { value: 0 }, uBg: { value: new T.Vector4 } };
export const SKY = `
uniform vec3 uDZ,uDH,uAZ,uAH,uNZ,uNH,uANZ,uANH,uSet,uInk,uSun,uUp,uCam;uniform float uG,uAtm,uT,uRad;
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 skyB(vec3 rd){float sa=dot(uUp,uSun),day=smoothstep(-.2,.16,sa);float dip=acos(clamp(uRad/max(length(uCam),uRad+.5),0.,1.));float el=asin(clamp(dot(rd,uUp),-1.,1.))+dip;
float t=clamp(el/1.25,0.,1.);t=1.-pow(1.-t,2.1);float q=t*7.;t=(floor(q)+smoothstep(.72,1.,fract(q)))/7.;
vec3 z=mix(mix(uNZ,uANZ,uG),mix(uDZ,uAZ,uG),day),h=mix(mix(uNH,uANH,uG),mix(uDH,uAH,uG),day);vec3 c=mix(h,z,t);
float lo=exp(-sa*sa*22.),to=pow(.5+.5*dot(normalize(rd-uUp*dot(rd,uUp)+1e-4),normalize(uSun-uUp*sa+1e-4)),3.);c=mix(c,uSet,lo*to*(1.-smoothstep(0.,.75,el))*.85);return c;}`;
const COMP = `
precision highp float;precision highp int;out vec4 o;in vec2 vUv;uniform sampler2D tC,tN;uniform highp sampler2D tD;uniform sampler2D uDet;uniform mat4 uIVP;uniform vec2 uPx;uniform float uW,uNear,uFar,uFog,uDust,uHurt,uRadN,uAirL,uFade,uLiq,uAsp,uWarn;uniform vec4 uBg;uniform vec3 uDC,uFC,uGi;uniform vec4 uL[${NL}];uniform vec3 uLC[${NL}];${SKY}
float D(vec2 u){return 1.-texture(tD,u).r;}
float hsh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float edge(vec2 uv,float w,float z,out float idk){vec2 q=uPx*w;float c=D(uv),l=D(uv-vec2(q.x,0.)),r=D(uv+vec2(q.x,0.)),u=D(uv+vec2(0.,q.y)),b=D(uv-vec2(0.,q.y));float m=max(c,max(max(l,r),max(u,b)))+1e-7;float e=smoothstep(.035,.085,(abs(l+r-2.*c)+abs(u+b-2.*c))/m);
vec4 A=texture(tN,uv+q*vec2(.7,.7)),B=texture(tN,uv+q*vec2(-.7,-.7)),C=texture(tN,uv+q*vec2(.7,-.7)),E=texture(tN,uv+q*vec2(-.7,.7));float gi=step(max(max(abs(A.w-.2),abs(B.w-.2)),max(abs(C.w-.2),abs(E.w-.2))),.012);e*=mix(1.,.42*(1.-smoothstep(5.,15.,z)),gi);float sk=step(1e-6,min(min(l,r),min(u,b)));vec3 a=A.xyz*2.-1.,f=B.xyz*2.-1.,g=C.xyz*2.-1.,h=E.xyz*2.-1.;e=max(e,sk*smoothstep(.3,.62,max(1.-dot(a,f),1.-dot(g,h)))*.85);idk=sk*step(.006,max(abs(A.w-B.w),abs(C.w-E.w)));return max(e,idk*.8);}
vec3 giant(vec3 rd,vec3 c,float vis){vec3 G=uGi;vec3 ax=normalize(cross(G,vec3(.25,1.,.1))),ay=cross(ax,G);float r=.27;vec3 q=vec3(dot(rd,ax),dot(rd,ay),dot(rd,G));if(q.z<.6)return c;vec2 p=q.xy/r;float a=.42;vec2 pr=vec2(p.x*cos(a)+p.y*sin(a),-p.x*sin(a)+p.y*cos(a));
float d=length(pr);float aa=fwidth(d)*1.2;vec2 rg=vec2(pr.x,pr.y/.24);float rr=length(rg);float ra=fwidth(rr)*1.2;float ring=smoothstep(1.42,1.42+ra,rr)*(1.-smoothstep(2.05,2.05+ra,rr))*(1.-.75*smoothstep(1.68,1.68+ra,rr)*(1.-smoothstep(1.75,1.75+ra,rr)));
vec3 sp=vec3(pr,sqrt(max(0.,1.-d*d)));vec3 ls=normalize(vec3(dot(uSun,ax)*cos(a)+dot(uSun,ay)*sin(a),-dot(uSun,ax)*sin(a)+dot(uSun,ay)*cos(a),-dot(uSun,G)));float lit=smoothstep(-.04,.06,dot(sp,ls));float bd=sin(sp.y*15.+sin(sp.x*3.+sp.y*7.)*.7);vec3 bc=mix(vec3(.86,.62,.66),vec3(.97,.83,.72),smoothstep(-.1,.1,bd));bc=mix(bc,vec3(.74,.48,.62),smoothstep(.72,.78,sin(sp.y*31.+1.)));bc*=mix(vec3(.36,.3,.55),vec3(1.),lit);
float disc=1.-smoothstep(1.-aa,1.,d);vec3 k=mix(c,bc,disc*vis);float ol=smoothstep(1.-aa*2.6,1.-aa,d)*(1.-smoothstep(1.,1.+aa,d));k=mix(k,uInk,ol*vis*.85);float fr=step(pr.y,0.)+step(1.,d);float rv=ring*min(fr,1.)*vis;vec3 rc=mix(vec3(.93,.8,.7),vec3(.8,.62,.7),smoothstep(1.7,1.74,rr));k=mix(k,rc,rv*.92);float re=(smoothstep(1.42-ra,1.42,rr)*(1.-smoothstep(1.42+ra,1.42+ra*2.,rr))+smoothstep(2.05-ra,2.05,rr)*(1.-smoothstep(2.05+ra,2.05+ra*2.,rr)))*min(fr,1.);return mix(k,uInk,clamp(re,0.,1.)*vis*.8);}
vec3 stars(vec3 rd,float k){float s=0.;for(int i=0;i<2;i++){float g=i==0?34.:62.;vec3 p=rd*g,c=floor(p);float h=h13(c+float(i)*17.);if(h>.955){vec3 q=normalize(c+.5+(vec3(h13(c+1.),h13(c+2.),h13(c+3.))-.5)*.6);float d=length(cross(rd,q))*g;float z=.05+.09*fract(h*91.7);s+=(1.-smoothstep(z*.55,z,d))*(.6+.4*sin(uT*2.+h*900.));}}return vec3(1.,.95,.86)*s*k;}
vec3 fullSky(vec3 rd){vec3 b=skyB(rd);float sa=dot(uUp,uSun),day=smoothstep(-.2,.16,sa);vec3 sp=vec3(.085,.062,.155)+vec3(.05,.02,.07)*smoothstep(-.4,.8,rd.y+rd.x*.4);
vec3 c=mix(sp,b,uAtm);float sv=mix(1.,(1.-day)*(1.-uG*.25)+day*.42*(1.-uG),uAtm);c+=stars(rd,sv);c=giant(rd,c,mix(1.,mix(.92,.6,day*uG),uAtm));
float sd=acos(clamp(dot(rd,uSun),-1.,1.)),aa=fwidth(sd)*1.3;vec3 sc=mix(vec3(1.,.96,.8),vec3(1.,.8,.55),exp(-sa*sa*12.)*uAtm);float ry=.5+.5*sin(atan(dot(rd,normalize(cross(uSun,vec3(.1,1.,.2)))),rd.y)*12.+uT*.15);c=mix(c,sc,(1.-smoothstep(.2,.2+aa,sd))*.16+(1.-smoothstep(.128,.128+aa,sd))*.2);c=mix(c,vec3(1.,.99,.93),1.-smoothstep(.078,.078+aa,sd));c=mix(c,sc,(smoothstep(.092,.092+aa,sd)*(1.-smoothstep(.097,.097+aa,sd)))*.9);
float b2=length(cross(uCam,rd)),fw=dot(rd,-uCam);if(fw>0.&&uAtm<.98){float hl=(b2-uRad)/uRad;vec3 pt=normalize(uCam+rd*fw);float dl=smoothstep(-.25,.3,dot(pt,uSun));vec3 hc=mix(mix(vec3(.5,.36,.45),vec3(.95,.72,.6),dl),mix(vec3(.16,.36,.5),vec3(.5,.88,.92),dl),uG);float k=(1.-uAtm);c=mix(c,hc,k*(1.-smoothstep(.115,.12,hl))*.35*mix(.5,1.,uG));c=mix(c,hc,k*(1.-smoothstep(.06,.064,hl))*.5*mix(.5,1.,uG));}return c;}
void main(){vec2 uv=vUv;float d=texture(tD,uv).r;vec4 h=uIVP*vec4(uv*2.-1.,1.,1.);vec3 rd=normalize(h.xyz/h.w-uCam);vec4 wp=uIVP*vec4(uv*2.-1.,d*2.-1.,1.);vec3 W=wp.xyz/wp.w;float z=d>=1.?uFar:length(W-uCam);vec3 c;
vec2 wb=(texture(uDet,uv*vec2(uAsp,1.)*2.3+floor(uT*3.)*.137).rr-.5)*uPx*1.5;float idk,e=edge(uv+wb,uW*mix(1.35,.8,smoothstep(4.,45.,z)),z,idk);
#ifdef AA
float i2;e=(e+edge(uv+wb+uPx*vec2(.38,.38),uW*mix(1.35,.8,smoothstep(4.,45.,z)),z,i2))*.5;
#endif
if(d>=1.)c=uBg.a>.5?uBg.rgb:fullSky(rd);else{c=texture(tC,uv).rgb;vec3 N=normalize(texture(tN,uv).xyz*2.-1.);vec3 al=c,li=vec3(0.);for(int i=0;i<${NL};i++){float rr=uL[i].w;if(rr<=0.)continue;vec3 v=uL[i].xyz-W;float q=length(v);if(q>=rr)continue;float a=1.-q/rr;a*=a;if(uLC[i].x<0.){c*=1.-smoothstep(.0,.5,a)*vec3(.42,.46,.3);continue;}float s=.35+.65*max(dot(N,v/q),0.);a*=s;a=mix(a,(floor(a*5.)+smoothstep(.6,1.,fract(a*5.)))/5.,.6);li+=uLC[i]*a;}float lm=max(li.r,max(li.g,li.b));if(lm>.85)li*=(.85+(1.-exp(-(lm-.85)*.8))*.5)/lm;float nd=1.-smoothstep(-.18,.2,dot(normalize(W),uSun));c+=(al/mix(vec3(.92,.88,.94),mix(vec3(.25,.25,.42),vec3(.21,.3,.44),uG),nd)*.78+.035)*li;
float f=(1.-exp(-max(0.,z-6.)*uFog))*uAtm;vec3 fc=skyB(normalize(rd+uUp*.12));c=mix(c,fc,f*.78);}
float inkF=1.-smoothstep(50.,150.,z)*uAtm*.75;if(d>=1.)inkF=1.;c=mix(c,mix(uInk,c*.25,.12),clamp(e,0.,1.)*inkF*.94);
if(uDust>.001){float n=texture(uDet,uv*vec2(uAsp,1.)*.5+vec2(uT*.35,uT*.05)).r*.6+texture(uDet,uv*vec2(uAsp,1.)*1.3+vec2(uT*.9,-uT*.1)).r*.4;float day=smoothstep(-.2,.16,dot(uUp,uSun));float k=uDust*clamp(smoothstep(1.,16.,z)*1.1+n*.35-.1,0.,1.);c=mix(c,uDC*mix(vec3(.28,.25,.45),vec3(1.),day)*(.82+floor(n*5.)/5.*.4),clamp(k,0.,.94));}
vec2 v=uv-.5;v.x*=min(uAsp,1.2);float r2=dot(v,v);c*=1.-r2*.42*(1.-uBg.a);if(uHurt>.001)c=mix(c,vec3(.86,.12,.16),clamp((r2*3.2-.12)*uHurt,0.,.85));if(uAirL>.001)c=mix(c,vec3(.17,.1,.3),clamp((r2*3.6-.3)*uAirL,0.,.93));if(uRadN>.001){float g=hsh(uv*vec2(913.,517.)+fract(uT)*vec2(7.,3.));c+=vec3(1.,.35,.6)*step(1.-uRadN*.016,g)*.6;c=mix(c,vec3(1.,.25,.5),clamp((r2*2.4-.5)*uRadN,0.,.34));}
if(uWarn>.001)c=mix(c,vec3(1.,.16,.12),uWarn*(.1+.9*smoothstep(.12,.55,r2)));if(uLiq>.001)c=mix(c,vec3(1.),uLiq);c=mix(c,uFC,uFade);c+=(hsh(uv*991.+fract(uT))-.5)*.012;o=vec4(c,1.);}`;
let rtG, rtS, qs, qm, qc, sc_; const drawSize = new T.Vector2;
export function init(cv) {
  R = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }); R.autoClear = false; R.outputColorSpace = T.LinearSRGBColorSpace; R.toneMapping = T.NoToneMapping; R.info.autoReset = false; R.shadowMap.enabled = false;
  U.uDet.value = detail(); rtS = new T.WebGLRenderTarget(Q.sm, Q.sm, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); rtS.depthTexture = new T.DepthTexture(Q.sm, Q.sm, T.UnsignedIntType); U.uSM.value = rtS.depthTexture; U.uSMs.value = 1 / Q.sm; U.uHat.value = Q.hatch;
  sc_ = new T.OrthographicCamera(-26, 26, 26, -26, 1, 140); sc_.layers.set(1); qs = new T.Scene; qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new T.BufferGeometry; g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  qm = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: 'out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: COMP, uniforms: { ...U, ...PU, ...PF }, depthTest: false, depthWrite: false, defines: Q.aa ? { AA: 1 } : {} })); qm.material.toneMapped = false; qm.frustumCulled = false; qs.add(qm); cam.layers.enable(0); size()
}
export const V = { dprK: 1, w: 1, h: 1 };
export function size(iw = 0) {
  const w = iw || innerWidth, h = iw || innerHeight; if (!w || !h) return; if (!iw) { V.w = w; V.h = h } const pr = iw ? 1 : Math.min(devicePixelRatio || 1, Q.dpr) * V.dprK; R.setPixelRatio(pr); R.setSize(w, h, false); R.getDrawingBufferSize(drawSize); const W = drawSize.x, H = drawSize.y; if (rtG) { rtG.depthTexture && rtG.depthTexture.dispose(); rtG.dispose() }
  rtG = new T.WebGLMultipleRenderTargets(W, H, 2, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); rtG.texture[1].minFilter = rtG.texture[1].magFilter = T.NearestFilter; rtG.depthTexture = new T.DepthTexture(W, H, T.UnsignedIntType); PF.tC.value = rtG.texture[0]; PF.tN.value = rtG.texture[1]; PF.tD.value = rtG.depthTexture; PF.uPx.value.set(1 / W, 1 / H); PF.uAsp.value = W / H; PF.uW.value = Math.max(.85, H / Math.max(620, Math.min(h, 1100)) * .95); cam.aspect = w / h; cam.updateProjectionMatrix()
}
/** снимки моделей для карточек: list — [[ключ, группа, {eye, at, fov, bg}], …], out — куда сложить холсты */
export function shoot(list, out, s = 160) {
  const keep = scene.children.slice(), kf = fx.children.slice(), sun = U.uSun.value.clone(), bg = PF.uBg.value, u = [U.uSMk.value, U.uG.value, PF.uAtm.value, PF.uFog.value, cam.fov, cam.near]; for (const o of keep) scene.remove(o); for (const o of kf) fx.remove(o); for (const l of U.uL.value) l.w = 0; size(s); U.uSMk.value = 0; U.uG.value = .4; PF.uAtm.value = 1; PF.uFog.value = 0; U.uSun.value.set(.55, .62, .56).normalize(); PF.uUp.value.set(0, 1, 0); cam.near = .1;
  for (const [k, g, o] of list) { const G = new T.Group; G.position.set(0, 100, 0); G.add(g); scene.add(G); bg.set(...(o.bg || [1, .882, .36]), 1); cam.fov = o.fov || 30; cam.aspect = 1; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.position.set(o.eye[0], 100 + o.eye[1], o.eye[2]); cam.lookAt(o.at[0], 100 + o.at[1], o.at[2]); render(); const c = document.createElement('canvas'); c.width = c.height = s; c.getContext('2d').drawImage(R.domElement, 0, 0); out[k] = c; scene.remove(G) }
  bg.w = 0;[U.uSMk.value, U.uG.value, PF.uAtm.value, PF.uFog.value, cam.fov, cam.near] = u; U.uSun.value.copy(sun); for (const o of keep) scene.add(o); for (const o of kf) fx.add(o); size()
}
export function setScale(k) { V.dprK = Math.max(.6, Math.min(1, k)); size() }
export const vis = { shadow: 1 }; const M4 = new T.Matrix4, B4 = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), e1 = V3(), e2 = V3(), e3 = V3(); let shN = 0;
/** тени: камера солнца едет за точкой f (позиция игрока), сетка прибита к шагу текселя, чтобы края не дрожали */
export function shadow(f, sa, r = 26) {
  const k = Math.max(0, Math.min(1, Q.lv < 2 ? (sa - .03) / .14 : (sa + .02) / .1)); U.uSMk.value = k; if (k <= 0 || !vis.shadow) { U.uSMk.value = 0; return } if (Q.lv < 2 && (shN++ & 1) && shadow.ok) return; shadow.ok = 1; const s = U.uSun.value; sc_.left = sc_.bottom = -r; sc_.right = sc_.top = r; e3.copy(s); e1.set(0, 1, 0).cross(e3); if (e1.lengthSq() < .01) e1.set(1, 0, 0).cross(e3); e1.normalize(); e2.copy(e3).cross(e1); const t = 2 * r / Q.sm, x = Math.round(f.dot(e1) / t) * t, y = Math.round(f.dot(e2) / t) * t, z = f.dot(e3);
  sc_.position.set(0, 0, 0).addScaledVector(e1, x).addScaledVector(e2, y).addScaledVector(e3, z + 70); sc_.matrixAutoUpdate = false; M4.makeBasis(e1, e2, e3); M4.setPosition(sc_.position); sc_.matrix.copy(M4); sc_.matrixWorld.copy(M4); sc_.matrixWorldInverse.copy(M4).invert(); sc_.matrixWorldAutoUpdate = false; sc_.updateProjectionMatrix(); U.uSMx.value.copy(B4).multiply(sc_.projectionMatrix).multiply(sc_.matrixWorldInverse);
  U.uSM.value = null; scene.overrideMaterial = dep; R.setRenderTarget(rtS); R.clear(true, true, false); R.render(scene, sc_); scene.overrideMaterial = null; U.uSM.value = rtS.depthTexture
}
export function render() {
  R.info.reset(); cam.updateMatrixWorld(); PF.uCam.value.setFromMatrixPosition(cam.matrixWorld); PF.uIVP.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert(); PF.uNear.value = cam.near; PF.uFar.value = cam.far; R.setRenderTarget(rtG); R.clear(true, true, false); R.render(scene, cam); R.setRenderTarget(null); R.render(qs, qc); if (fx.children.length) R.render(fx, cam)
}
/** прозрачные эффекты поверх туши: глубину сравнивают сами */
export function glow(o) {
  const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: o.v, fragmentShader: 'precision highp float;precision highp int;out vec4 o;uniform highp sampler2D tD;uniform vec2 uPx;uniform float uNear,uFar,uT,uFade;float lin(float d){return uNear*uFar/(uFar-d*(uFar-uNear));}float cut(float soft){vec2 u=gl_FragCoord.xy*uPx;float a=lin(texture(tD,u).r),b=lin(gl_FragCoord.z);return clamp((a-b)/soft,0.,1.);}' + o.f.replace(/}\s*$/, 'o.a*=1.-clamp(uFade,0.,1.);}'), uniforms: { ...U, ...PF, ...(o.un || {}) }, transparent: true, depthTest: false, depthWrite: false, blending: o.add ? T.CustomBlending : T.NormalBlending, side: T.DoubleSide }); if (o.add) { m.blendSrc = T.SrcAlphaFactor; m.blendDst = T.OneFactor; m.blendEquation = T.AddEquation } m.toneMapped = false; return m
}
