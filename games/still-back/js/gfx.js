// Still back — рендер. Каждая видимая комната рисуется своей камерой, проёмы вырезает трафаретный буфер, поэтому пространство может быть каким угодно
import * as T from '../three.module.min.js?v=160';
import { makeTex, LSC } from './tex.js?v=3';
import { Baker, plan, mesh, decals, mat, lin, TRACE, PRB } from './bake.js?v=3';
import { quad } from './vis.js?v=3';
import { msc, dist, clamp } from './m.js?v=3';
export { T, lin };
export const TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window, PHONE = TOUCH && Math.min(screen.width, screen.height) < 600;
/** размер картинки: на вертикальном телефоне она повёрнута, поэтому innerWidth не годится */
export const VP = window.VP || { get w() { return innerWidth }, get h() { return innerHeight }, pt: (x, y) => [x, y], upd() { } };
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), V4 = (x = 0, y = 0, z = 0, w = 0) => new T.Vector4(x, y, z, w);
/** общие числа всех шейдеров: меняются перед рисованием каждой комнаты */
export const U = { uLM: { value: null }, uLS: { value: new T.Vector2(1, 1) }, uPr: { value: Array.from({ length: 18 }, () => new T.Vector2) }, uPo: { value: V3() }, uPi: { value: V3() }, uPn: { value: new T.Vector2 }, tBx: { value: null }, uBx: { value: new T.Vector2 }, tA: { value: null }, tN: { value: null }, tG: { value: null }, tS: { value: null }, uFog: { value: V4(.8, .85, .85, .014) }, uPort: { value: V3() }, uSkyA: { value: V3() }, uSkyB: { value: V3() }, uSunD: { value: V3(0, 1, 0) }, uSunC: { value: V3() }, uSky: { value: 0 }, uSkyK: { value: 0 }, uOc: { value: Array.from({ length: 10 }, () => V4()) }, uOk: { value: Array.from({ length: 10 }, () => V3()) }, uOn: { value: 0 }, uT: { value: 0 }, uWv: { value: V4() }, uWc: { value: V3(1, .2, .1) }, uQ: { value: 2 }, uDim: { value: 1 }, uGl: { value: 1 }, uCh: { value: 0 }, uInk: { value: 0 } };

export const COMMON = `precision highp float;precision highp int;precision highp sampler2DArray;
uniform sampler2DArray tA,tN;uniform sampler2D tG,tS;uniform vec4 uFog;uniform vec3 uPort,uSkyA,uSkyB,uSunD,uSunC;uniform float uSky,uSkyK,uT,uDim,uGl,uCh;uniform vec4 uOc[10];uniform vec3 uOk[10];uniform int uOn,uQ;
const float LS[16]=float[16](${LSC.map(v => v.toFixed(2)).join(',')});
${TRACE}
${PRB}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 skyc(vec3 d){float y=max(d.y,0.);vec3 c=mix(uSkyB,uSkyA,pow(y,.55));if(uSkyK>1.5){vec2 q=d.xz/(max(d.y,0.)+.1)*1.35+uT*vec2(.011,.006);float a=vn(q)*.5+vn(q*2.1+4.)*.26+vn(q*4.3)*.14+vn(q*9.1)*.07+vn(q*18.)*.03,b=vn(q+uSunD.xz*.16)*.5+vn((q+uSunD.xz*.16)*2.1+4.)*.26+vn((q+uSunD.xz*.1)*4.3)*.14;float k=smoothstep(.47,.66,a)*smoothstep(.0,.2,d.y);c=mix(c,mix(vec3(1.5,1.46,1.36),vec3(.62,.72,.86),smoothstep(.3,.72,b)),k*.94);}else if(uSkyK>.5){vec2 q=d.xz/max(.15,d.y+.15)*9.;vec2 i=floor(q);float s=h21(i);vec2 f=fract(q)-.5;c+=vec3(.9,.95,1.)*smoothstep(.16*s,.0,length(f-.3*(vec2(h21(i+3.),h21(i+7.))-.5)))*step(.86,s)*(.5+.5*sin(uT*1.5+s*90.))*smoothstep(0.,.25,d.y)*1.6;}float m=max(dot(d,uSunD),0.);c+=uSunC*(smoothstep(.9992,.9997,m)*6.+pow(m,220.)*.35+pow(m,8.)*.05);return c;}
vec3 fogc(vec3 c,float d){float f=1.-exp(-pow(d*uFog.w,1.6));return mix(c,uFog.rgb,f);}
// тени и отражения людей считаются как от капсул
float occ(vec3 p,vec3 n){float k=1.;for(int i=0;i<uOn;i++){vec3 d=uOc[i].xyz-p;float r=uOc[i].w,l=dot(d,d);k*=1.-clamp(dot(n,d)/sqrt(l),0.,1.)*clamp(r*r/l,0.,1.)*.9;}return k;}
float sph(vec3 o,vec3 d,vec4 s){vec3 q=o-s.xyz;float b=dot(q,d),c=dot(q,q)-s.w*s.w,h=b*b-c;return h<0.?-1.:-b-sqrt(h);}
float sunv(vec3 p){if(block(p,uSunD,.0,99.))return 0.;float k=1.;for(int i=0;i<uOn;i++){vec3 q=uOc[i].xyz-p;float t=dot(q,uSunD);if(t>0.){float l=length(q-uSunD*t)/(uOc[i].w*.8);k*=smoothstep(.7,1.15,l);}}return k;}
vec3 refl(vec3 p,vec3 d,float bias){float t=60.;int ax;int i=near(p,d,1e-4,t,ax);vec3 c;if(i<0)c=uSky>.5&&d.y>0.?skyc(d):uPort*uDim;else{vec4 h=chart(i,ax,d),a=bx(i,1),k=bx(i,2);vec2 q=onbox(i,ax,p+d*t);c=k.rgb*(h.z>0.?texture(uLM,h.xy+h.zw*q,bias).rgb:vec3(.1))*uDim+k.rgb*a.w*uDim;}for(int j=0;j<uOn;j++){float s=sph(p,d,uOc[j]);if(s>0.&&s<t){t=s;c=uOk[j]*prb(p+d*s,normalize(p+d*s-uOc[j].xyz))*uDim;}}return c;}
`;
const VS = `in vec4 aN,aC;in vec2 aL;in vec4 aT;
#ifdef DEC
in vec2 aU;out vec2 vU;
#else
in vec4 aM,aE;flat out vec3 vM;out vec4 vE;
#endif
out vec3 vP,vN;out vec2 vL;flat out vec4 vC;out float vD;flat out float vF;flat out float vR;out vec3 vTan;uniform vec4 uWv;
mat3 rot(vec3 a,float t){float c=cos(t),s=sin(t),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
void main(){vec3 p=position,n=aN.xyz;vF=0.;vR=aT.w;
#ifdef WAVE
float x=uWv.x<.5?aT.x:uWv.x<1.5?aT.y:aT.z;float k=clamp((uWv.y-x*uWv.w+aT.w*1.1)/uWv.z,0.,1.);k=k*k*(3.-2.*k);if(k>0.){vec3 a=abs(n.y)>.5?vec3(1,0,0):vec3(0,1,0);mat3 m=rot(a,k*3.14159265);p=aT.xyz+m*(p-aT.xyz)*(1.-.24*sin(k*3.14159))+n*sin(k*3.14159)*.42;n=m*n;vF=k;}
#endif
vP=p;vN=n;vL=aL;vC=aC*aC;vC.a=aC.a;vec4 v=viewMatrix*vec4(p,1.);vD=length(v.xyz);gl_Position=projectionMatrix*v;
#ifdef DEC
vU=aU;gl_Position.z-=.00002*gl_Position.w;
#else
vM=aM.xyz;vE=aE;
#endif
}`;
const FS = `in vec3 vP,vN;in vec2 vL;flat in vec4 vC;in float vD;flat in float vF;flat in float vR;out vec4 o;uniform sampler2D uX;uniform vec3 uWc;
#ifdef DEC
in vec2 vU;
#else
flat in vec3 vM;in vec4 vE;uniform float uInk;
#endif
void main(){vec3 N=normalize(vN);
#ifdef WAVE
if(!gl_FrontFacing)N=-N;
#endif
vec3 V=normalize(cameraPosition-vP),g=abs(N),n=N;vec2 q=g.x>.5?vP.zy:g.y>.5?vP.xz:vP.xy;vec3 alb;float r,em=0.,hgt=.5;
#ifdef DEC
float d=texture(tG,vU).r,w=max(fwidth(d),.004);float a=smoothstep(.5-w,.5+w,d);if(a<.01)discard;alb=vC.rgb;r=vC.a>.25&&vC.a<.75?.16:.5;em=vC.a>.9?1.:0.;
#else
float a=1.;int L=int(vM.x+.5);
#ifdef WAVE
if(vF>.5)L=15;
#endif
vec2 t=q/LS[L];vec4 A=texture(tA,vec3(t,float(L))),B=texture(tN,vec3(t,float(L)));alb=A.rgb*A.rgb*1.25*vC.rgb;r=clamp(A.a*vM.y*.01,.04,1.);em=vC.a*vC.a*40.;hgt=B.z;
vec3 tu=g.x>.5?vec3(0,0,1):vec3(1,0,0),tv=g.y>.5?vec3(0,0,1):vec3(0,1,0);vec2 b=(B.xy*2.-1.);b*=clamp(1.6-vD*.07,0.,1.);n=normalize(N+tu*b.x+tv*b.y);
float eg=min(min(vE.x,vE.y),min(vE.z,vE.w)),ew=max(fwidth(eg),.0005);if(uInk>.5)alb=mix(vec3(.012),alb,smoothstep(.016-ew*.5,.016+ew,eg));else alb*=mix(.72,1.,smoothstep(0.,.02+ew,eg));
#endif
vec3 E=texture(uLM,vL).rgb;
if(uQ>0){vec3 e0=prb(vP,N),e1=prb(vP,n);E*=clamp((e1+.02)/(e0+.02),.45,1.9);}
E*=uDim;float oc=occ(vP+N*.01,N);E*=oc;
if(uSky>.5&&uSunC.x>0.){float s=max(dot(n,uSunD),0.);if(s>0.)E+=uSunC*s*sunv(vP+N*.008);}
#ifdef WAVE
if(vF>.5){alb=vec3(.012,.014,.022);r=.25;}
#endif
vec3 c=alb*E;
#ifndef DEC
c+=alb*em*uDim;
#else
c+=alb*em*uGl;
#endif
float f0=.035,nv=max(dot(n,V),0.);float fr=(f0+(1.-f0)*pow(1.-nv,5.))*(1.-r)*(1.-r);
if(em<.01&&uQ>0&&r<.62&&vD<34.){vec3 R=reflect(-V,normalize(mix(N,n,.32)));if(dot(R,N)<0.)R=reflect(R,N);vec3 x=refl(vP+N*.006,R,r*2.5);x=mix(x,prb(vP,R)*uDim,smoothstep(.15,.6,r));c=mix(c,x*mix(.6,1.,oc),clamp(fr*1.35,0.,1.));}
else if(em<.01)c+=prb(vP,reflect(-V,n))*uDim*fr*.8;
#ifdef WAVE
if(vF>.5){vec4 B2=texture(tN,vec3(q/1.25,15.));c+=uWc*B2.a*(1.6+sin(uT*3.+vR*6.)*.5);}else if(vF>.02)c+=uWc*2.2*pow(1.-abs(vF*2.-1.),2.);
#endif
o=vec4(fogc(c,vD),a);}`;

// ── подвижные предметы: свет берут из объёмных проб комнаты ──
export const DVS = `in vec4 aC;out vec3 vP,vN,vO;out vec2 vUv;out vec4 vC;out float vD;uniform vec4 uCol;
#ifdef BONE
in float aB;uniform mat4 uB[BONE];uniform vec3 uGlowC;out float vE2;
#endif
#ifdef INST
in vec4 iA;in vec4 iB;out float vI;
#endif
#ifdef SWAY
uniform float uTm;
#endif
void main(){vec3 p=position,n=normal;vO=p;
#ifdef BONE
mat4 b=uB[int(aB+.5)];p=(b*vec4(p,1.)).xyz;n=mat3(b)*n;
#endif
#ifdef INST
float a=iB.x,cs=cos(a),sn=sin(a);p*=iA.w;p.xz=mat2(cs,sn,-sn,cs)*p.xz;n.xz=mat2(cs,sn,-sn,cs)*n.xz;p+=iA.xyz;vI=iB.y;
#endif
#ifdef SWAY
float s=max(p.y-.3,0.);p.x+=sin(uTm*1.1+position.y*3.+modelMatrix[3].x*4.)*.02*s;p.z+=cos(uTm*.9+position.x*4.+modelMatrix[3].z*3.)*.02*s;
#endif
vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=mat3(modelMatrix)*n;vUv=uv;vC=aC*uCol;
#ifdef BONE
vE2=aC.a<.3?1.:0.;vC=vec4(aC.a>.9?aC.rgb*uCol.rgb:aC.a<.3?uGlowC*aC.rgb:aC.rgb,uCol.a);
#endif
vec4 v=viewMatrix*w;vD=length(v.xyz);gl_Position=projectionMatrix*v;}`;
export const DFS = `in vec3 vP,vN,vO;in vec2 vUv;in vec4 vC;in float vD;out vec4 o;uniform float uRo,uEm,uMe,uDis;uniform vec4 uRim;
uniform vec3 uSc;
#ifdef LAY
uniform float uLay;
#endif
#ifdef SIGN
uniform vec4 uRg;
#endif
#ifdef INST
in float vI;
#endif
#ifdef BONE
in float vE2;
#endif
HOOKD
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(cameraPosition-vP),n=N,alb=vC.rgb;float r=uRo,a=vC.a,em=uEm;
#ifdef BONE
em=mix(em,2.6,vE2);
#endif
#ifdef LAY
vec3 g=abs(normalize(vO*0.+cross(dFdx(vO*uSc),dFdy(vO*uSc))));vec3 s=vO*uSc;vec2 q=g.x>.5?s.zy:g.y>.5?s.xz:s.xy;vec3 tc=vec3(q/LS[int(uLay+.5)],uLay);vec4 A=texture(tA,tc);alb*=A.rgb*A.rgb*1.25;r=clamp(A.a*uRo,.05,1.);
#endif
#ifdef SIGN
vec4 S=texture(tS,mix(uRg.xy,uRg.zw,vUv));alb*=S.rgb;a*=S.a;if(a<.02)discard;
#endif
HOOKF
#ifndef NODIS
if(uDis<.999){float d=h21(floor(vP.xz*9.)+floor(vP.y*9.)*3.1)*.75+.25*h21(floor(vP.xy*40.));if(d>uDis)discard;em+=smoothstep(.16,.0,uDis-d)*2.5*step(.001,uDis);}
#endif
vec3 E=prb(vP,n)*uDim*mix(1.,occ(vP+N*.06,N),.55);if(uSky>.5&&uSunC.x>0.){float s=max(dot(n,uSunD),0.);if(s>0.&&!block(vP+N*.02,uSunD,.0,99.))E+=uSunC*s;}
float nv=max(dot(n,V),0.),fr=mix(.04,.9,uMe)+(1.-mix(.04,.9,uMe))*pow(1.-nv,5.);vec3 R=reflect(-V,n);vec3 x=uQ>1&&r<.45&&vD<14.?refl(vP+N*.02,R,1.):prb(vP,R)*uDim;vec3 c=alb*E*(1.-uMe)+x*mix(vec3(1),alb,uMe)*fr*(1.-r)*(1.-r)*1.2+alb*em;c+=uRim.rgb*pow(1.-nv,3.)*uRim.a;
#ifdef GLASS
float f2=.05+.95*pow(1.-nv,4.);a=clamp(a+f2*.55,0.,1.);c=mix(vC.rgb*(E*.6+.05),refl(vP,R,0.),clamp(f2+.12,0.,1.));
#endif
HOOKE
o=vec4(fogc(c,vD),a);}`;
const mats = [];
/** материал подвижного предмета. d — переключатели, o — числа, h — вставки кода */
export function dyn(d = {}, o = {}, h = {}) { const f = DFS.replace('HOOKD', h.d || '').replace('HOOKF', h.f || '').replace('HOOKE', h.e || ''), m = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: DVS, fragmentShader: COMMON + f, defines: d, uniforms: { ...U, uCol: { value: V4(1, 1, 1, 1) }, uRo: { value: .6 }, uEm: { value: 0 }, uMe: { value: 0 }, uDis: { value: 1 }, uRim: { value: V4() }, uGlowC: { value: V3(1, 1, 1) }, uB: { value: [] }, uLay: { value: 0 }, uSc: { value: V3(1, 1, 1) }, uRg: { value: V4(0, 0, 1, 1) }, uTm: U.uT }, side: o.side || T.FrontSide, transparent: !!o.tr, depthWrite: o.dw == null ? !o.tr : o.dw, blending: o.add ? T.AdditiveBlending : T.NormalBlending }); for (const k in o.u || {}) m.uniforms[k] = o.u[k]; m.defaultAttributeValues = { aC: [1, 1, 1, 1], color: [1, 1, 1], uv: [0, 0], uv1: [0, 0] }; return m }
/** свои числа у каждого предмета при общем материале */
export const own = (m, v) => { m.userData.u = v; m.onBeforeRender = (r, s, c, g, mt) => { const u = mt.uniforms; for (const k in v) { const x = v[k], y = u[k].value; if (typeof x === 'number') u[k].value = x; else if (Array.isArray(x) && y && y.fromArray) y.fromArray(x); else u[k].value = x } mt.uniformsNeedUpdate = true }; return m };

export const X = { R: null, W: null, q: 2, dpr: 1, fov: 70, tx: 1, ty: 1, cells: [], fx: { flat: 0, warp: 0, dark: 0, fade: 1, tint: [1, 1, 1], ch: 0 } };
const PJ = new T.Matrix4; let cam, baker, skyS, skyM, pS, pF, pQ, pB, mMark, mMarkN, mFar, mBack, mFog, post = {}, rtM, rtR, blo = [], GL, st, sMat, dMat, wMat, wdMat;
const Q = [{ tex: 256, dens: 3, b: [8, 24, 2, 2], ms: 0, dpr: 1.5, max: 14 }, { tex: 512, dens: 4, b: [16, 48, 3, 2], ms: 2, dpr: 1.35, max: 20 }, { tex: 512, dens: 5, b: [16, 64, 5, 2], ms: 4, dpr: 1.75, max: 30 }];
export const QN = Q;
export function init(cv, q, o = {}) {
  X.q = q; const R = X.R = new T.WebGLRenderer({ canvas: cv, antialias: false, stencil: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep }); GL = R.getContext(); R.autoClear = false; R.outputColorSpace = T.LinearSRGBColorSpace; R.toneMapping = T.NoToneMapping; st = R.state; R.debug.checkShaderErrors = !!o.dbg; X.ms = Math.min(o.ms == null ? Q[q].ms : o.ms, GL.getParameter(GL.MAX_SAMPLES) || 0); X.fix = !!o.bake; X.b = o.bake || Q[q].b; X.dens = o.dens || Q[q].dens; U.uQ.value = q;
  const t = makeTex(R, o.tex || Q[q].tex); U.tA.value = t.a; U.tN.value = t.n; baker = new Baker(R); cam = X.cam = new T.PerspectiveCamera(70, 1, .03, 260); cam.matrixAutoUpdate = false; cam.matrixWorldAutoUpdate = false;
  const sm = (d, tr) => { const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VS, fragmentShader: COMMON + FS, defines: d, uniforms: { ...U, uX: { value: null } }, transparent: !!tr, depthWrite: !tr, side: d.WAVE ? T.DoubleSide : T.FrontSide }); m.defaultAttributeValues = undefined; return m }; sMat = sm({}); dMat = sm({ DEC: 1 }, 1); wMat = sm({ WAVE: 1 }); wdMat = sm({ WAVE: 1, DEC: 1 }, 1);
  // небо: рисуется за всеми стенами комнаты
  skyS = new T.Scene; skyM = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, uTn: { value: new T.Vector2 } }, vertexShader: `uniform vec2 uTn;out vec3 vV;void main(){vV=mat3(cameraMat())*vec3(position.xy*uTn,-1.);gl_Position=vec4(position.xy,.999999,1.);}`.replace('cameraMat()', 'inverse(viewMatrix)'), fragmentShader: COMMON + `in vec3 vV;out vec4 o;void main(){o=vec4(mix(skyc(normalize(vV)),uFog.rgb,.12),1.);}`, depthWrite: false }); skyS.add(big(skyM));
  // проёмы: плоскость, а вплотную к глазам — короб, чтобы его не срезало ближней границей. У отдельного проёма бока короба лежат ровно на стенках толщи, поэтому он чуть сдвинут к глазам (mMarkN)
  pS = new T.Scene; pS.matrixWorldAutoUpdate = false; const g1 = new T.PlaneGeometry(1, 1).translate(0, .5, 0), g2 = new T.BoxGeometry(1, 1, 1).translate(0, .5, .5), pv = `void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`, fv = `void main(){gl_Position=vec4(position.xy,1.,1.);}`, pm = (v, o) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: v, fragmentShader: `out vec4 o;void main(){o=vec4(0);}`, colorWrite: false, stencilWrite: true, stencilFunc: T.EqualStencilFunc, side: T.DoubleSide, ...o });
  mMark = pm(pv, { depthWrite: false, depthFunc: T.LessEqualDepth, stencilZPass: T.IncrementStencilOp }); mMarkN = pm(pv, { depthWrite: false, depthFunc: T.LessEqualDepth, stencilZPass: T.IncrementStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); mFar = pm(fv, { depthFunc: T.AlwaysDepth }); mBack = pm(pv, { depthFunc: T.AlwaysDepth, stencilZPass: T.DecrementStencilOp, stencilFail: T.KeepStencilOp }); mFog = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: fv, fragmentShader: `uniform vec4 uFog;out vec4 o;void main(){o=vec4(uFog.rgb,1.);}`, uniforms: { uFog: U.uFog }, stencilWrite: true, stencilFunc: T.EqualStencilFunc, side: T.DoubleSide, depthFunc: T.AlwaysDepth });
  // дальнюю глубину и туман заливаем треугольником во весь экран по размеченной области: сам проём в миллиметрах от глаз даёт неточную глубину, и небо за ним гасло на кадр
  pF = new T.Scene; pF.matrixWorldAutoUpdate = false; pF.add(big(mFar));
  pQ = new T.Mesh(g1, mMark); pB = new T.Mesh(g2, mMark); for (const m of [pQ, pB]) { m.matrixAutoUpdate = false; m.frustumCulled = false; pS.add(m) } initPost(); size(); return R
}
/** сменить качество на ходу: действует с ближайшей сборки мира */
export function quality(q) { if (q === X.q || X.fix) return; const a = Q[X.q], b = Q[q]; X.q = q; X.ms = Math.min(b.ms, GL.getParameter(GL.MAX_SAMPLES) || 0); X.b = b.b; X.dens = b.dens; X.dpr = 1; U.uQ.value = q; if (a.tex !== b.tex) { U.tA.value.dispose(); U.tN.value.dispose(); const t = makeTex(X.R, b.tex); U.tA.value = t.a; U.tN.value = t.n } size() }
function big(m) { const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const q = new T.Mesh(g, m); q.frustumCulled = false; return q }
const HF = T.HalfFloatType, rt = (w, h) => new T.WebGLRenderTarget(w, h, { type: HF, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
/** свой сглаженный буфер: у three он сбрасывается после каждого render, а комнат в кадре много */
function buffers(w, h) {
  if (rtM) { GL.deleteFramebuffer(rtM.fb); GL.deleteRenderbuffer(rtM.c); GL.deleteRenderbuffer(rtM.d); rtM.t.dispose(); rtR.dispose(); for (const b of blo) { b.a.dispose(); b.b.dispose() } }
  const c = GL.createRenderbuffer(), d = GL.createRenderbuffer(), fb = GL.createFramebuffer(), S = X.ms; GL.bindRenderbuffer(GL.RENDERBUFFER, c); S ? GL.renderbufferStorageMultisample(GL.RENDERBUFFER, S, GL.RGBA16F, w, h) : GL.renderbufferStorage(GL.RENDERBUFFER, GL.RGBA16F, w, h); GL.bindRenderbuffer(GL.RENDERBUFFER, d); S ? GL.renderbufferStorageMultisample(GL.RENDERBUFFER, S, GL.DEPTH24_STENCIL8, w, h) : GL.renderbufferStorage(GL.RENDERBUFFER, GL.DEPTH24_STENCIL8, w, h); GL.bindRenderbuffer(GL.RENDERBUFFER, null);
  GL.bindFramebuffer(GL.FRAMEBUFFER, fb); GL.framebufferRenderbuffer(GL.FRAMEBUFFER, GL.COLOR_ATTACHMENT0, GL.RENDERBUFFER, c); GL.framebufferRenderbuffer(GL.FRAMEBUFFER, GL.DEPTH_STENCIL_ATTACHMENT, GL.RENDERBUFFER, d); const ok = GL.checkFramebufferStatus(GL.FRAMEBUFFER) === GL.FRAMEBUFFER_COMPLETE; GL.bindFramebuffer(GL.FRAMEBUFFER, null); R_reset(); if (!ok && X.ms) { GL.deleteFramebuffer(fb); GL.deleteRenderbuffer(c); GL.deleteRenderbuffer(d); rtM = null; X.ms = 0; return buffers(w, h) }
  const t = new T.WebGLRenderTarget(w, h, { type: HF, depthBuffer: true, stencilBuffer: true }); X.R.setRenderTargetFramebuffer(t, fb); rtM = { fb, c, d, t, w, h }; rtR = rt(w, h); X.R.initRenderTarget ? X.R.initRenderTarget(rtR) : X.R.setRenderTarget(rtR); blo = []; let a = w >> 1, b = h >> 1; for (let i = 0; i < 5 && a > 8 && b > 8; i++) { blo.push({ a: rt(a, b), b: rt(a, b) }); a >>= 1; b >>= 1 }
}
const R_reset = () => { X.R.resetState() };
/** sh — на сколько холст шире экрана: в меню на телефоне так картинка уезжает вправо, из-под указателя */
export function size(sh) { if (sh != null) X.sh = sh; const w = VP.w + (X.sh || 0), h = VP.h, c = X.R.domElement; c.style.width = X.sh ? w + 'px' : ''; const k = Math.min(devicePixelRatio || 1, Q[X.q].dpr) * X.dpr, W = Math.max(64, Math.round(w * k)), H = Math.max(64, Math.round(h * k)); X.R.setPixelRatio(1); X.R.setSize(W, H, false); buffers(W, H); X.w = W; X.h = H; fovSet(X.fov) }
export function fovSet(f) { X.fov = f; const a = X.w / X.h; let v = f; if (a < 1) v = Math.min(100, f * 1.28); else if (a > 1.9) v = f * .9; X.ty = Math.tan(v * Math.PI / 360); X.tx = X.ty * a; cam.fov = v; cam.aspect = a; cam.updateProjectionMatrix(); PJ.copy(cam.projectionMatrix) }

// ── подготовка комнат ──
/** собрать мир: сетки, развёртки, сцены. Запекание — отдельно, по одной комнате */
export function build(W, th, glyph) {
  free(); X.W = W; X.th = th; U.tBx.value = baker.boxes(W, th); X.cells = W.cells.map(C => { const P = plan(C, th, X.dens), sO = new T.Scene, sT = new T.Scene, m = new T.Mesh(mesh(C, P, th), sMat), D = decals(C, P, glyph); sO.matrixWorldAutoUpdate = sT.matrixWorldAutoUpdate = false; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = -2; sO.add(m); let dm = null; if (D) { dm = new T.Mesh(D, dMat); dm.frustumCulled = false; dm.matrixAutoUpdate = false; dm.renderOrder = -1; sO.add(dm) } C.sO = sO; C.sT = sT; C.dim = 1; C.glw = 1; C.P = P; C.wave = null; baker.put(C, P, th); return { C, P, m, dm } }); cellTheme(th); return X.cells.length
}
export const bake1 = i => { const { C, P } = X.cells[i]; baker.bake(C, P, X.th, X.b); C.bk = 1 };
export const sync = () => { const a = new Uint8Array(4); GL.readPixels(0, 0, 1, 1, GL.RGBA, GL.UNSIGNED_BYTE, a) };
export function free() { for (const c of X.cells) { c.m.geometry.dispose(); c.dm && c.dm.geometry.dispose(); c.C.lm && c.C.lm.dispose() } X.cells = [] }
function cellTheme(th) { const f = th.fog; U.uInk.value = th.ink || 0; U.uFog.value.set(...lin(f[0]).map(v => v * f[2]), f[1]); U.uPort.value.set(...th.port); if (th.sky) skySet(th.sky) }
function skySet(s) { X.sk = s; U.uSkyA.value.set(...s.a); U.uSkyB.value.set(...s.b); U.uSunD.value.set(...s.d).normalize(); U.uSunC.value.set(...(s.c || [0, 0, 0])); U.uSkyK.value = s.st || 0 }
/** включить волну переворота плиток: ось 0..2, фронт, ширина, знак */
export function wave(C, w) { const c = X.cells[C.i]; C.wave = w; c.m.material = w ? wMat : sMat; if (c.dm) c.dm.material = w ? wdMat : dMat }

// ── кадр ──
const sc4 = V4(), E16 = new T.Matrix4; let calls = 0;
const eq = l => { const s = st.buffers.stencil; s.setLocked(false); s.setTest(true); s.setMask(255); s.setFunc(GL.EQUAL, l, 255); s.setOp(GL.KEEP, GL.KEEP, GL.KEEP); s.setLocked(true) }, unl = () => st.buffers.stencil.setLocked(false);
const sciss = r => { const x = Math.floor((r[0] * .5 + .5) * X.w) - 1, y = Math.floor((r[1] * .5 + .5) * X.h) - 1, a = Math.max(0, x), b = Math.max(0, y); sc4.set(a, b, Math.min(X.w, Math.ceil((r[2] * .5 + .5) * X.w) + 1) - a, Math.min(X.h, Math.ceil((r[3] * .5 + .5) * X.h) + 1) - b); st.scissor(sc4); st.setScissorTest(true) };
/** комнату за отдельно стоящим проёмом рисуем только за его плоскостью: ближняя граница кадра ложится на проём (косая проекция), и задняя стенка киоска или соседняя труба не заслоняют вид */
function clipTo(nd) {
  const P = cam.projectionMatrix, M = P.elements, s = nd.cp; P.copy(PJ); if (!s) return; const n = s.n, c = nd.cam, f = (i, a = 0, b = 0, d = 0) => -(n[0] * (c[i] - a) + n[1] * (c[i + 1] - b) + n[2] * (c[i + 2] - d)), w = f(12, ...s.p) + .015; if (w > -.03) return;
  const x = f(0), y = f(4), z = f(8), k = 2 / (x * (Math.sign(x) + M[8]) / M[0] + y * (Math.sign(y) + M[9]) / M[5] - z + w * (1 + M[10]) / M[14]); M[2] = x * k; M[6] = y * k; M[10] = z * k + 1; M[14] = w * k
}
function use(nd) { const C = X.W.cells[nd.c], P = C.P; clipTo(nd); cam.matrixWorld.fromArray(nd.cam); cam.matrixWorldInverse.fromArray(nd.inv); U.uLM.value = C.lm ? C.lm.texture : null; U.uLS.value.set(P.W, P.H); P.pr.forEach((p, i) => U.uPr.value[i].set(p.x, p.y)); U.uPo.value.set(...P.po); U.uPi.value.set(1 / P.ps[0], 1 / P.ps[1], 1 / P.ps[2]); U.uPn.value.set(...P.pn); U.uBx.value.set(C.b0, C.bn); const sk = C.sky || X.th.sky; U.uSky.value = C.o.c === null && sk ? 1 : 0; if (sk !== X.sk && sk) skySet(sk); U.uDim.value = C.dim; U.uGl.value = C.glw * (X.th.glow || 1); const w = C.wave; if (w) U.uWv.value.set(w[0], w[1], w[2], w[3]); X.occ && X.occ(C); return C }
const draw = s => { calls++; X.R.render(s, cam) };
/** в отражении стороны треугольников меняются местами */
let FF = null, flipped = 0; const flip = on => { if (!FF) { FF = GL.frontFace.bind(GL); GL.frontFace = m => FF(flipped ? (m === GL.CW ? GL.CCW : GL.CW) : m) } if (on === flipped) return; flipped = on; FF(on ? GL.CW : GL.CCW); st.setFlipSided(true); st.setFlipSided(false) };
function portal(s, near) { const m = near ? pB : pQ, W = s.w * s.s, H = s.h * s.s, d = (s.f ? .8 : .3) * s.s, r = s.r, u = s.u, n = s.n; pQ.visible = !near; pB.visible = near; m.matrixWorld.set(r[0] * W, u[0] * H, n[0] * d, s.p[0], r[1] * W, u[1] * H, n[1] * d, s.p[1], r[2] * W, u[2] * H, n[2] * d, s.p[2], 0, 0, 0, 1); return m }
function node(nd, l) {
  flip(nd.mir ? 1 : 0); let C = use(nd); sciss(nd.r); eq(l); X.pre && X.pre(nd, C, l); draw(C.sO); if (U.uSky.value) { skyM.uniforms.uTn.value.set(X.tx, X.ty); draw(skyS) }
  for (const k of nd.kids) {
    sciss(k.r); unl(); let m = portal(k.s, k.near); const go = (mt, ref) => { mt.stencilRef = ref; m.material = mt; draw(pS) }, fill = (mt, ref) => { mt.stencilRef = ref; pF.children[0].material = mt; draw(pF) }; go(k.near && !k.s.f ? mMarkN : mMark, l); if (k.nd && l < 200) { fill(mFar, l + 1); node(k.nd, l + 1); flip(nd.mir ? 1 : 0); use(nd); sciss(k.r); unl(); m = portal(k.s, k.near) } else fill(mFog, l + 1); go(mBack, l + 1)
  } sciss(nd.r); eq(l); X.post && X.post(nd, C, l); if (C.sT.children.length) draw(C.sT)
}
export function render(root, hand) {
  const R = X.R; calls = 0; flip(0); R.setRenderTarget(rtM.t); unl(); st.setScissorTest(false); R.setClearColor(0, 1); R.clear(true, true, true); node(root, 0); unl(); st.setScissorTest(false); st.buffers.stencil.setTest(false); flip(0); if (hand) { use(root); R.clearDepth(); draw(hand) }
  st.bindFramebuffer(GL.READ_FRAMEBUFFER, rtM.fb); st.bindFramebuffer(GL.DRAW_FRAMEBUFFER, R.properties.get(rtR).__webglFramebuffer); GL.disable(GL.SCISSOR_TEST); GL.blitFramebuffer(0, 0, X.w, X.h, 0, 0, X.w, X.h, GL.COLOR_BUFFER_BIT, GL.NEAREST); GL.invalidateFramebuffer && GL.invalidateFramebuffer(GL.READ_FRAMEBUFFER, [GL.COLOR_ATTACHMENT0, GL.DEPTH_STENCIL_ATTACHMENT]); st.bindFramebuffer(GL.READ_FRAMEBUFFER, null); st.bindFramebuffer(GL.DRAW_FRAMEBUFFER, null); final(); X.calls = calls
}
/** второй вид (зеркальце) в отдельную текстуру */
export function side(root, tgt, tx, ty, proj) { const w = X.w, h = X.h, a = X.tx, b = X.ty, R = X.R; X.w = tgt.w; X.h = tgt.h; X.tx = tx; X.ty = ty; const P = PJ.clone(); PJ.copy(proj); R.setRenderTarget(tgt.t); unl(); st.setScissorTest(false); R.setClearColor(0, 1); R.clear(true, true, true); node(root, 0); unl(); st.setScissorTest(false); st.buffers.stencil.setTest(false); X.w = w; X.h = h; X.tx = a; X.ty = b; PJ.copy(P); cam.projectionMatrix.copy(P) }
export const sideTgt = (w, h) => ({ w, h, t: new T.WebGLRenderTarget(w, h, { type: HF, depthBuffer: true, stencilBuffer: true, minFilter: T.LinearFilter, magFilter: T.LinearFilter }) });

// ── последняя обработка: свечение, тон, зерно, «плоский» вид таблички ──
function initPost() {
  const S = post.S = new T.Scene, q = post.q = big(null), C = post.c = new T.Camera, v = `out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`, m = (f, u) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: v, fragmentShader: 'precision highp float;in vec2 u;out vec4 o;uniform sampler2D t;' + f, uniforms: { t: { value: null }, ...u }, depthTest: false, depthWrite: false }); S.add(q);
  post.dn = m(`uniform vec2 p;uniform float k;vec3 g(vec2 d){vec3 c=min(texture(t,u+d*p).rgb,vec3(24.));if(k>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(k,k*2.2,l);c/=1.+l*.06;}return c;}void main(){o=vec4((g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.25*.6+(g(vec2(-2,0))+g(vec2(2,0))+g(vec2(0,-2))+g(vec2(0,2)))*.1,1.);}`, { p: { value: new T.Vector2 }, k: { value: 0 } });
  post.up = m(`uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture(a,u+vec2(x,y)*p).rgb*(x==0&&y==0?4.:x==0||y==0?2.:1.);o=vec4(texture(t,u).rgb+c/16.,1.);}`, { a: { value: null }, p: { value: new T.Vector2 } });
  post.fin = m(`uniform sampler2D a;uniform float ex,bl,T0,fl,wr,dk,fd,ch,as,aa;uniform vec3 tn,ga,gb;uniform vec2 px;
// сглаживание лесенок там, где нет MSAA: яркость сначала сжимаем, иначе край лампы так и останется рваным
vec3 sq(vec2 q){vec3 c=texture(t,q).rgb;return c/(.35+max(c.r,max(c.g,c.b)));}
float ly(vec3 c){return sqrt(dot(c,vec3(.3,.6,.1)));}
vec3 fx(vec2 q){vec3 m=sq(q);float M=ly(m),a=ly(sq(q-px)),b=ly(sq(q+vec2(px.x,-px.y))),c=ly(sq(q+vec2(-px.x,px.y))),d=ly(sq(q+px)),lo=min(M,min(min(a,b),min(c,d))),hi=max(M,max(max(a,b),max(c,d)));
if(hi-lo>max(.035,hi*.1)){vec2 D=vec2(c+d-a-b,a+c-b-d);D=clamp(D/(min(abs(D.x),abs(D.y))+max((a+b+c+d)*.031,.008)),-8.,8.)*px;vec3 A=.5*(sq(q-D*.1667)+sq(q+D*.1667)),B=A*.5+.25*(sq(q-D*.5)+sq(q+D*.5));float l=ly(B);m=l<lo||l>hi?A:B;}
return m*.35/max(.004,1.-max(m.r,max(m.g,m.b)));}
vec3 aces(vec3 x){x*=.62;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 c=u-.5,q=u;vec2 cv=c*vec2(min(as,1.6),1.);float r2=dot(cv,cv);if(wr>0.){float w=sin(r2*38.-T0*9.)*.012*wr;q+=c*w*3.;q=.5+(q-.5)*(1.-wr*.06*(1.-r2));}
vec3 k;float s=ch*(.25+r2*2.2)*.006+wr*.004;if(s>.0002){k.r=texture(t,q+c*s).r;k.g=texture(t,q).g;k.b=texture(t,q-c*s).b;}else k=aa>.5?fx(q):texture(t,q).rgb;
k+=texture(a,q).rgb*bl;k*=ex*tn;k*=max(0.,1.-r2*.42);k*=1.-dk*smoothstep(.02,.55,r2+.1*sin(T0*2.));k=aces(k);k=pow(k,vec3(1./2.2));float l=dot(k,vec3(.3,.6,.1));k=mix(k,k*mix(ga,gb,l),.8);k=mix(vec3(l),k,1.06);
if(fl>0.){float e=abs(l-texture(t,q+vec2(px.x*1.5,0.)).g*.6)+abs(l-texture(t,q+vec2(0.,px.y*1.5)).g*.6);float b=smoothstep(.36,.42,l);vec3 z=mix(vec3(.0,.36,.22),vec3(.93,1.,.9),b);k=mix(k,z,fl);}
k+=(h(u*913.+fract(T0))-.5)*.022*(1.-fl);o=vec4(k*fd,1.);}`, { a: { value: null }, ex: { value: 1 }, bl: { value: .09 }, T0: U.uT, fl: { value: 0 }, wr: { value: 0 }, dk: { value: 0 }, fd: { value: 1 }, ch: { value: 0 }, as: { value: 1 }, aa: { value: 0 }, tn: { value: V3(1, 1, 1) }, ga: { value: V3(1, 1, 1) }, gb: { value: V3(1, 1, 1) }, px: { value: new T.Vector2 } })
}
function final() {
  const R = X.R, go = (m, t) => { post.q.material = m; R.setRenderTarget(t); R.render(post.S, post.c) }, D = post.dn.uniforms, Up = post.up.uniforms, F = post.fin.uniforms, fx = X.fx, th = X.th; let src = rtR; blo.forEach((b, i) => { D.t.value = src.texture; D.p.value.set(1 / src.width, 1 / src.height); D.k.value = i ? 0 : 1.15; go(post.dn, b.a); src = b.a });
  for (let i = blo.length - 2; i >= 0; i--) { Up.t.value = blo[i].a.texture; Up.a.value = i === blo.length - 2 ? blo[i + 1].a.texture : blo[i + 1].b.texture; Up.p.value.set(1 / blo[i + 1].a.width, 1 / blo[i + 1].a.height); go(post.up, blo[i].b) }
  F.t.value = rtR.texture; F.a.value = blo[0].b.texture; F.ex.value = (th.ex || 1) * (fx.ex || 1); F.bl.value = th.bl || .07; F.fl.value = fx.flat; F.wr.value = fx.warp; F.dk.value = fx.dark; F.fd.value = fx.fade; F.ch.value = fx.ch; F.as.value = X.w / X.h; F.aa.value = X.ms ? 0 : 1; F.tn.value.set(...fx.tint); F.ga.value.set(...(th.ga || [1, 1, 1])); F.gb.value.set(...(th.gb || [1, 1, 1])); F.px.value.set(1 / X.w, 1 / X.h); go(post.fin, null)
}
