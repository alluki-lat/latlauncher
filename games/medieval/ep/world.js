// Карта Enhanced+: рельеф, вода, лес, трава, постройки, огонь и дым
import * as THREE from './three.module.min.js';
import {GLTFLoader} from './GLTFLoader.js';
import {SE,CE,clamp,lerp,sst,rng,vn,fbm,seg,U,objMat} from './util.js?v=354';
const S=6,N=521,O0=-60,WL=-5;// сетка рельефа: шаг, точек, начало, уровень воды
export const TCOL=[0x2f7dff,0xff3b2c,0x3fae45,0xb9bcc4];
const CAMPS=[[832,89,0,70],[89,832,0,70],[971,555,1,55],[555,971,1,55],[2870,2400,1,55],[2400,2870,1,55],[1565,824,2,42],[824,1565,2,42],[2275,1267,2,42],[1267,2275,2,42]];
const BRY=[[1470,1470],[2471,2471]];
const img=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('нет файла '+u));i.src=u});
const base=new URL('.',import.meta.url).href,ver=new URL(import.meta.url).search;
export const loadGLB=f=>new GLTFLoader().loadAsync(base+'../models/'+f+ver);
export async function geos(f){const g=await loadGLB(f),o={};g.scene.traverse(m=>{if(!m.isMesh)return;const s=m.scale.x,q=m.geometry,p=q.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){a[i*3]=p.getX(i)*s;a[i*3+1]=p.getY(i)*s;a[i*3+2]=p.getZ(i)*s}q.setAttribute('position',new THREE.BufferAttribute(a,3));q.computeBoundingSphere();q.computeBoundingBox();o[m.name]=q});return o}
const cache={};export const once=(k,f)=>cache[k]||(cache[k]=f());export const nature=()=>once('nat',()=>geos('nature.glb')),builds=()=>once('bld',()=>geos('build.glb')),grounds=()=>once('gr',()=>Promise.all([img(base+'ta.webp'+ver),img(base+'tn.webp'+ver)]));
export const dWater=(x,y)=>{const a=(x-1500+y-1500)*.70711,b=(-x+1500+y-1500)*.70711,qx=Math.abs(a-733.5)-1387.5,qy=Math.abs(b)-42,r=qx>0&&qy>0?Math.hypot(qx,qy):Math.max(qx,qy);return Math.min(r,Math.hypot(x-1225,y-1225)-110,Math.hypot(x-3000,y-3000)-200)};
const box=(x,y,cx,cy,hw,hh)=>{const a=Math.abs(x-cx)-hw,b=Math.abs(y-cy)-hh;return a>0&&b>0?Math.hypot(a,b):Math.max(a,b)};
const dPave=(x,y)=>Math.min(box(x,y,240,2760,212,212),box(x,y,2760,240,212,212));
const dFor=(x,y)=>Math.max(x-1338,y-1338,-Math.max(x-520,y-520));
function dPath(x,y){let m=1e9;for(const p of LP)for(let i=1;i<p.length;i++)m=Math.min(m,seg(x,y,p[i-1],p[i])-78);for(const p of FP)for(let i=1;i<p.length;i++)m=Math.min(m,seg(x,y,p[i-1],p[i])-66);for(const c of CAMPS)m=Math.min(m,Math.hypot(x-c[0],y-c[1])-c[3]-6);
  m=Math.min(m,box(x,y,255,255,214,214));for(const q of POIS)m=Math.min(m,Math.hypot(x-q[0],y-q[1])-46);return m}
export function texArr(im,srgb,R3){const n=im.width,l=im.height/n,c=document.createElement('canvas');c.width=n;c.height=im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const t=new THREE.DataArrayTexture(new Uint8Array(x.getImageData(0,0,n,im.height).data.buffer),n,n,l);
  t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(4,R3.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t}
export function groundMat(tA,tN,mask,decal,o,st,n,dsz){const m=new THREE.MeshStandardMaterial({roughness:.95,metalness:0,envMapIntensity:.55});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tM:{value:mask},tD:{value:decal},tA:{value:tA},tN:{value:tN},uTime:U.time,uMp:{value:new THREE.Vector4(-o+st/2,1/(n*st),-o,1/dsz)}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp,vNw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=position;vNw=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWp,vNw;uniform sampler2D tM,tD;uniform mediump sampler2DArray tA,tN;uniform float uTime;uniform vec4 uMp;vec3 gN;float gR;
float vno(vec2 p,float l){return textureLod(tN,vec3(p,l),2.).b;}`)
    .replace('#include <map_fragment>',`
vec2 p2=vec2(vWp.x,vWp.z*${SE.toFixed(6)});vec4 mk=texture2D(tM,(p2+uMp.x)*uMp.y)*255.-128.;vec4 dk=texture2D(tD,(p2+uMp.z)*uMp.w);
vec3 Ng=normalize(vNw);float n1=vno(vWp.xz*.0011,1.)-.5,n2=vno(vWp.xz*.0043+.3,4.)-.5,n3=vno(vWp.xz*.0125+.7,1.)-.5;
float ed=(n1*34.+n2*20.+n3*10.);
float wF=smoothstep(26.,-60.,mk.b*2.+ed*1.6),wD=smoothstep(9.,-13.,mk.r+ed*.9),wS=smoothstep(24.,6.,mk.g+ed*.45),wC=smoothstep(2.,-3.,mk.a+n3*8.),wR=smoothstep(.80,.60,Ng.y+n2*.10);
wD=max(wD,smoothstep(.30,.85,dk.g*1.5+n2*1.1-.12)*.72);
float w0=1.,w1,w2,w3,w4,w5;w2=wF;w0*=1.-wF;w0*=1.-wD;w2*=1.-wD;w1=wD;w0*=1.-wS;w1*=1.-wS;w2*=1.-wS;w4=wS;{float q=1.-wC;w0*=q;w1*=q;w2*=q;w4*=q;w3=wC;}{float q=1.-wR;w0*=q;w1*=q;w2*=q;w3*=q;w4*=q;w5=wR;}
vec3 uvw=vWp/vec3(236.);vec2 u0=uvw.xz,dx=dFdx(u0),dy=dFdy(u0);vec3 cc[6],qq[6];float ww[6];ww[0]=w0;ww[1]=w1;ww[2]=w2;ww[3]=w3;ww[4]=w4;ww[5]=w5;float mxh=0.;
for(int i=0;i<6;i++){cc[i]=vec3(0.);qq[i]=vec3(.5,.5,0.);if(ww[i]>.003){float fl=float(i),k=i==3?2.6:i==4?1.7:i==1?1.55:1.;vec2 u=u0*k;
  if(i==5){vec2 ua=vWp.zy/150.,ub=vWp.xy/150.;vec3 an=abs(Ng);an/=an.x+an.z+an.y*.6;vec2 uq=an.x>an.z?ua:ub;uq=mix(uq,u,step(.72,Ng.y));u=uq;vec2 gx=dFdx(vWp.xy+vWp.zy)/300.,gy=dFdy(vWp.xy+vWp.zy)/300.;cc[i]=textureGrad(tA,vec3(u,fl),gx,gy).rgb;qq[i]=textureGrad(tN,vec3(u,fl),gx,gy).rgb;}
  else{cc[i]=textureGrad(tA,vec3(u,fl),dx*k,dy*k).rgb;qq[i]=textureGrad(tN,vec3(u,fl),dx*k,dy*k).rgb;
    if(i==0||i==2){float v=smoothstep(-.12,.12,n1);vec2 r=vec2(u.x*.8+u.y*.35,u.y*.86-u.x*.3)*1.15+.37;mat2 R=mat2(.8,-.3,.35,.86);vec3 c2=textureGrad(tA,vec3(r,fl),R*dx*1.15,R*dy*1.15).rgb,qb=textureGrad(tN,vec3(r,fl),R*dx*1.15,R*dy*1.15).rgb;cc[i]=mix(cc[i],c2,v);qq[i]=mix(qq[i],qb,v);}}
  mxh=max(mxh,qq[i].b*.55+ww[i]);}}
vec3 col=vec3(0.);vec2 nn=vec2(0.);float hs=0.,sw=0.;for(int i=0;i<6;i++){if(ww[i]>.003){float b=max(0.,qq[i].b*.55+ww[i]-mxh+.22);col+=cc[i]*b;nn+=(qq[i].xy*2.-1.)*b*(i==0?.75:i==2?.9:i==3?.95:1.);hs+=qq[i].b*b;sw+=b;}}col/=sw;nn/=sw;hs/=sw;
float mac=n1*1.2+n2*.8;vec3 gt=mix(vec3(.74,.88,.74),vec3(1.22,1.10,.78),clamp(.5+mac*1.5,0.,1.));col*=mix(vec3(1.),gt,(w0+w2*.6)*.85);col*=mix(1.,.90+n1*.5,w1);
col*=mix(1.,.80,wF*(1.-wD*.6));float wet=smoothstep(9.,-3.,mk.g+ed*.2);col*=mix(1.,.62,wet);
col=mix(col,col*vec3(.93,.90,.86),w3);col*=1.-.50*clamp(dk.r*1.25,0.,1.);col*=.72+.40*hs;
gN=normalize(Ng+vec3(nn.x,0.,nn.y)*1.05);gR=mix(.95,.55,max(wet,w3*.35));diffuseColor.rgb*=col;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')};return m}
export class World{
constructor(scene,R3){this.s=scene;this.R=R3;this.g=new THREE.Group();scene.add(this.g);this.fields=[];this.lx=-1e9;this.ly=0;this.dyn=[];this.flags=[];this.t=0}
async build(){
  const [ta,tn,tw,nat,bld]=await Promise.all([grounds().then(q=>q[0]),grounds().then(q=>q[1]),img(base+'tw.webp'+ver),nature(),builds()]);this.nat=nat;this.bld=bld;
  this.relief();this.terrain(ta,tn);this.waterMesh(tw);await new Promise(r=>setTimeout(r));this.fx();this.vegetation();this.buildings()}
// ---- высоты и маска поверхностей
relief(){const H=this.H=new Float32Array(N*N),M=this.M=new Uint8Array(N*N*4),b=v=>clamp(Math.round(v+128),0,255);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=O0+i*S,y=O0+j*S,o=j*N+i,dw=dWater(x,y),dp=dPath(x,y),dv=dPave(x,y),df=dFor(x,y),cd=cliffDist(x,y);
    let h=(fbm(x*.011,y*.011,3)-.42)*13*sst(4,110,Math.min(dp,dw-14,dv))+(vn(x*.045,y*.045)-.5)*2.2*sst(0,30,Math.min(dp,dv));h-=1.3*sst(8,-14,dp);if(dv<0)h=.6;
    const ford=sst(150,70,Math.hypot(x-1225,y-1225));if(dw<24)h=lerp(h,-14*(1-.40*ford),sst(17,-24,dw));
    if(cd<14){const n=(fbm(x*.03,y*.03,3)-.5)*34,n2=(fbm(x*.021+9,y*.021,3)-.5)*40;h+=50*sst(2,-9,cd+Math.min(n,6)+4)+44*sst(-26,-36,cd+n2)+(fbm(x*.05,y*.05,2)-.5)*10*sst(-6,-20,cd)}
    H[o]=h;M[o*4]=b(dp);M[o*4+1]=b(dw);M[o*4+2]=b(df/2);M[o*4+3]=b(dv)}
  const t=this.mask=new THREE.DataTexture(M,N,N,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true}
raw(x,y){const fx=clamp((x-O0)/S,0,N-1.001),fy=clamp((y-O0)/S,0,N-1.001),i=fx|0,j=fy|0,u=fx-i,v=fy-j,o=j*N+i,H=this.H;return u+v<1?H[o]+(H[o+1]-H[o])*u+(H[o+N]-H[o])*v:H[o+N+1]+(H[o+N]-H[o+N+1])*(1-u)+(H[o+1]-H[o+N+1])*(1-v)}
deck(x,y){for(const b of BRY){const dx=x-b[0],dy=y-b[1],lx=(dx-dy)*.70711,ly=(dx+dy)*.70711;if(Math.abs(lx)<113&&Math.abs(ly)<96)return 5.8+9*Math.cos(clamp(lx/110,-1,1)*Math.PI/2)}return null}
h(x,y){const d=this.deck(x,y);if(d!==null)return d;const h=this.raw(x,y);return Math.max(h,WL-7)}
arr(im,srgb){return once('arr'+srgb,()=>texArr(im,srgb,this.R))}
decals(){const c=document.createElement('canvas');c.width=c.height=1040;const x=c.getContext('2d'),k=1040/3120,P=v=>(v-O0)*k;x.fillStyle='#000';x.fillRect(0,0,1040,1040);x.globalCompositeOperation='lighter';
  const rad=(a,b,r,al,ch,sq=.9)=>{x.save();x.translate(P(a),P(b));x.scale(1,sq);const g=x.createRadialGradient(0,0,0,0,0,r*k),f=q=>ch?`rgba(0,255,0,${q})`:`rgba(255,0,0,${q})`;g.addColorStop(0,f(al));g.addColorStop(.45,f(al*.7));g.addColorStop(1,f(0));x.fillStyle=g;x.fillRect(-r*k,-r*k,r*k*2,r*k*2);x.restore()};
  for(const t of TREES){rad(t.x+t.r*.12,t.y+t.r*.05,t.r*1.25,.55,0);rad(t.x,t.y+3,t.r*.75,.5,1)}
  const rc=(a,b,w,h,al)=>{x.save();x.shadowColor=`rgba(255,0,0,${al})`;x.shadowBlur=16*k;x.shadowOffsetX=5000;x.fillStyle='#f00';x.fillRect(P(a)-w*k/2-5000,P(b)-h*k/2,w*k,h*k);x.restore()};
  for(const t of TOWERS)rad(t.x,t.y+6,56,.9,0);for(const q of KC)rc(q.x,q.y+4,138,92,.85);for(const [a,b] of [[380,2750],[130,2620],[2750,380],[2620,130]])rc(a,b,84,48,.8);for(const [a,b] of [[110,2890],[2890,110]])rc(a,b,88,52,.8);
  for(const w of WALLS)rc(w[0]+w[2]/2,w[1]+w[3]/2,w[2]+10,w[3]+10,.7);for(const o of OUT)rad(o.x,o.y+4,52,.8,0);for(const a of ALT)rad(a.x,a.y+4,60,.7,0);rc(CH.x,CH.y+4,86,60,.8);for(const [a,b] of [[120,120],[120,330],[330,120],[330,330]])rc(a,b+4,76,52,.8);for(const [a,b] of [[MER.x,MER.y],[MER.y,MER.x]])rc(a,b+6,86,34,.6);
  const t=new THREE.CanvasTexture(c);t.flipY=false;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;return t}
terrain(ta,tn){const A=this.tA=this.arr(ta,1),B=this.tN=this.arr(tn,0),D=this.decals(),H=this.H,CH_=40,m=groundMat(A,B,this.mask,D,O0,S,N,3120);
  const at=(i,j)=>H[clamp(j,0,N-1)*N+clamp(i,0,N-1)];const ix=[];const w=CH_+1;for(let j=0;j<CH_;j++)for(let i=0;i<CH_;i++){const a=j*w+i,b=a+1,c=a+w,d=c+1;ix.push(a,c,b,b,c,d)}const I=new THREE.BufferAttribute(new Uint16Array(ix),1);
  for(let cj=0;cj<13;cj++)for(let ci=0;ci<13;ci++){const p=new Float32Array(w*w*3),n=new Float32Array(w*w*3);let q=0;for(let j=0;j<=CH_;j++)for(let i=0;i<=CH_;i++){const a=ci*CH_+i,b=cj*CH_+j;p[q]=O0+a*S;p[q+1]=at(a,b);p[q+2]=(O0+b*S)/SE;const nx=(at(a-1,b)-at(a+1,b))/(2*S),nz=(at(a,b-1)-at(a,b+1))/(2*S/SE),l=Math.hypot(nx,1,nz);n[q]=nx/l;n[q+1]=1/l;n[q+2]=nz/l;q+=3}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3));g.setIndex(I);g.computeBoundingSphere();const o=new THREE.Mesh(g,m);o.receiveShadow=true;o.castShadow=ci>1&&ci<7&&cj>1&&cj<7;o.matrixAutoUpdate=false;this.g.add(o)}}
waterMesh(tw){const t=new THREE.Texture(tw);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;t.anisotropy=4;const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.09,metalness:0,transparent:true,envMapIntensity:1.0,depthWrite:false});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tM:{value:this.mask},tW:{value:t},uTime:U.time});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;uniform sampler2D tM,tW;uniform float uTime;vec3 gN;').replace('#include <map_fragment>',`
vec2 p2=vec2(vWp.x,vWp.z*${SE.toFixed(6)});float dw=texture2D(tM,(p2+${(-O0).toFixed(1)}+${(S/2).toFixed(1)})/${(N*S).toFixed(1)}).g*255.-128.;if(dw>20.)discard;
vec2 fd=vec2(.70711,.70711);float al=dot(p2,fd),ac=dot(p2,vec2(-fd.y,fd.x));float lake=smoothstep(330.,230.,length(p2-3000.)),pond=smoothstep(170.,90.,length(p2-1225.));float sp=mix(1.,.22,max(lake,pond*.8));vec2 f=vec2(al/170.,ac/110.);
vec3 a=texture2D(tW,f+vec2(uTime*.135*sp,sin(uTime*.2)*.01)).rgb,b=texture2D(tW,f*1.9+vec2(uTime*.21*sp,.37)).rgb,c=texture2D(tW,vec2(f.x*.8,f.y*2.6)+vec2(uTime*.27*sp,.71)).rgb;vec2 n=(a.xy-.5)*1.1+(b.xy-.5)*.9;
float dp=clamp(-dw/36.,0.,1.);dp=mix(dp,dp*.45,pond);vec3 shal=vec3(.10,.46,.50),deep=vec3(.012,.13,.33);vec3 col=mix(shal,deep,smoothstep(0.,.95,dp));
float edge=dw+ (a.b*7.+n.x*22.)+sin(uTime*1.3+al*.05)*1.6;float foam=smoothstep(-9.,1.5,edge)*smoothstep(.12,.62,b.b*.75+a.b*.55+smoothstep(-5.,3.,edge)*.45);
float strk=smoothstep(.52,.95,c.b)*smoothstep(0.,-14.,dw)*mix(.55,.12,max(lake,pond));float ca=smoothstep(.45,1.,a.b*b.b*2.2)*(1.-dp)*.5;
foam=clamp(foam*.95+strk*.6,0.,1.);col=mix(col+ca*vec3(.25,.4,.35),vec3(.86,.95,1.),foam);diffuseColor.rgb=col;diffuseColor.a=clamp(mix(.50,.93,smoothstep(0.,.55,dp))+foam*.4,0.,.98)*smoothstep(5.,-1.5,dw+n.y*8.);
gN=normalize(vec3((n.x*.707-n.y*.707)*.75,1.,(n.x*.707+n.y*.707)*.75));gN=normalize(mix(gN,vec3(0.,1.,0.),foam*.6));`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.10,.7,foam);').replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')};
  const o=new THREE.Mesh(new THREE.PlaneGeometry(N*S,N*S/SE).rotateX(-Math.PI/2),m);o.position.set(O0+(N-1)*S/2,WL,(O0+(N-1)*S/2)/SE);o.receiveShadow=true;o.renderOrder=3;this.g.add(o)}
// ---- поля экземпляров: на экран попадают только видимые, по одному вызову отрисовки на вид модели
field(name,geo,mat,items,o={}){if(!items.length)return null;const C=200,G=new Map(),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=new THREE.Vector3(),s=new THREE.Vector3();for(const t of items){m.compose(p.set(t.x,t.h??this.raw(t.x,t.y),t.y/SE),q.setFromEuler(e.set(t.rx||0,t.r||0,t.rz||0)),s.set(t.s*(t.sx||1),t.s*(t.sy||1),t.s*(t.sz||1)));if(t.m)m.copy(t.m);t.a=m.toArray();const k=(t.x/C|0)*1000+(t.y/C|0);(G.get(k)||G.set(k,[]).get(k)).push(t)}
  const cap=Math.min(items.length,o.cap||items.length),im=new THREE.InstancedMesh(geo,mat,cap);im.frustumCulled=false;im.castShadow=o.shadow!==false;im.receiveShadow=true;im.count=0;if(o.col)im.setColorAt(0,new THREE.Color(1,1,1));im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const f={name,im,G,C,cap,col:o.col,mg:o.mg||60,up:o.up||90,frac:1,small:o.small};this.g.add(im);this.fields.push(f);return f}
refresh(X,Y,hw,hh){for(const f of this.fields){if(!f.im.visible)continue;const x0=X-hw-f.mg-f.up*.8-45,x1=X+hw+f.mg+45,y0=Y-hh-f.mg-45,y1=Y+hh+f.mg+f.up*CE+45,A=f.im.instanceMatrix.array;let n=0;
    for(let i=Math.floor(x0/f.C);i<=Math.floor(x1/f.C);i++)for(let j=Math.floor(y0/f.C);j<=Math.floor(y1/f.C);j++){const L=f.G.get(i*1000+j);if(L)for(const t of L){if(t.x<x0||t.x>x1||t.y<y0||t.y>y1||n>=f.cap||(f.frac<1&&t.q>f.frac))continue;A.set(t.a,n*16);if(f.col)f.im.instanceColor.array.set(t.c,n*3);n++}}
    f.im.count=n;f.im.instanceMatrix.needsUpdate=true;if(f.col)f.im.instanceColor.needsUpdate=true}}
vegetation(){const r=rng(4242),V=this.nat,fol={fol:1,side:THREE.DoubleSide},tm=objMat({...fol,sway:.00042,flut:.35,fade:1,rim:.12,env:.5}),gm=objMat({...fol,sway:.010,rim:0,env:.4}),bm=objMat({...fol,sway:.0012,flut:.25,env:.5}),rm=objMat({env:.7});this.treeM=tm;
  const T={pine1:[],pine2:[],pine3:[],fir:[],oak1:[],oak2:[],birch:[]},col=()=>{const k=.90+r()*.2;return[k*(.96+r()*.1),k,k*(.92+r()*.1)]};
  for(const t of TREES){const f=dFor(t.x,t.y),z=vn(t.x*.004+3,t.y*.004),u=r();let k;if(f<-90)k=u<.62?'fir':u<.88?'pine2':'pine1';else if(f<30)k=u<.4?'fir':u<.8?'pine1':'oak2';else k=z>.56?(u<.5?'oak1':u<.82?'oak2':'birch'):z>.42?(u<.35?'oak1':u<.5?'birch':u<.8?'pine1':'pine3'):(u<.4?'pine1':u<.7?'pine3':u<.9?'pine2':'oak2');T[k].push({x:t.x,y:t.y+3,s:t.r/40*(.94+r()*.14),sy:.92+r()*.2,r:r()*6.28,rz:(r()-.5)*.05,c:col(),h:this.raw(t.x,t.y+3)-2})}
  // лесок на плато скалы
  for(let n=0;n<220;n++){const x=600+r()*690,y=525+r()*710;if(cliffDist(x,y)>-58)continue;const L=Object.values(T).flat();if(L.some(q=>Math.hypot(q.x-x,q.y-y)<62))continue;T[r()<.6?'fir':'pine2'].push({x,y,s:.75+r()*.35,sy:1,r:r()*6.28,c:col()})}
  for(const k in T)this.field(k,V[k],tm,T[k],{col:1,mg:60,up:190});
  const free=(x,y,m)=>{if(x<6||y<6||x>2994||y>2994)return false;const dp=dPath(x,y);return dp>m&&dWater(x,y)>16&&dPave(x,y)>18&&!TREES.some(t=>Math.abs(t.x-x)<20&&Math.abs(t.y-y)<16)};
  const D={};const put=(k,x,y,o)=>(D[k]=D[k]||[]).push({x,y,r:r()*6.28,s:1,q:r(),c:col(),...o});
  for(let n=0;n<34000;n++){const x=r()*3000,y=r()*3000,dp=dPath(x,y);if(dp<(r()<.12?-9:2)||dWater(x,y)<18||dPave(x,y)<12)continue;const cd=cliffDist(x,y);if(cd<12&&cd>-46)continue;const f=dFor(x,y)<10,d=vn(x*.012,y*.012);if(!f&&d<.30&&r()<.55)continue;if(f&&r()<.5)continue;const k=f?'grass3':r()<.72?'grass1':'grass2';put(k,x,y,{s:.75+r()*.6})}
  for(let n=0;n<2600;n++){const x=r()*3000,y=r()*3000;if(!free(x,y,6)||cliffDist(x,y)<20)continue;const f=dFor(x,y)<0,u=r();
    if(f){if(u<.52)put('fern',x,y,{s:.8+r()*.7});else if(u<.62)put('mush1',x,y,{s:.6+r()*.5});else if(u<.70)put('mush2',x,y,{s:.6+r()*.6});else if(u<.76)put('stump',x,y,{s:.8+r()*.5});else if(u<.80)put('log',x,y,{s:.8+r()*.4});else if(u<.88)put('bush3',x,y,{s:.7+r()*.5});else if(u<.94)put('rock'+(1+r()*3|0),x,y,{s:.35+r()*.5})}
    else if(u<.13)put('bush1',x,y,{s:.6+r()*.6});else if(u<.20)put('bush2',x,y,{s:.6+r()*.5});else if(u<.30)put('rock'+(1+r()*3|0),x,y,{s:.25+r()*.5});else if(u<.36)put('stump',x,y,{s:.7+r()*.4});else if(u<.40)put('mush1',x,y,{s:.45+r()*.4});else if(u<.44)put('log',x,y,{s:.7+r()*.4});else if(u<.60)put('pebble',x,y,{s:.6+r()*.7});else{const z=1+(vn(x*.003+7,y*.003)*7|0)%4;for(let q=0;q<4;q++)put('flower'+z,x+(r()-.5)*60,y+(r()-.5)*50,{s:.75+r()*.45})}}
  // берега: камни, камыш, кувшинки
  for(let n=0;n<9000;n++){const x=900+r()*2100,y=900+r()*2100,d=dWater(x,y);if(this.deck(x,y)!==null||BRY.some(b=>Math.hypot(b[0]-x,b[1]-y)<130))continue;const u=r();if(d>-4&&d<8&&u<.35)put('reed',x,y,{s:.7+r()*.5});else if(d>2&&d<16&&u>.8&&dPath(x,y)>14)put('rock'+(1+r()*3|0),x,y,{s:.25+r()*.4});else if(d>-3&&d<14&&u>.45&&u<.62)put('pebble',x,y,{s:.7+r()*.8});else if(d<-14&&(Math.hypot(x-3000,y-3000)<190||Math.hypot(x-1225,y-1225)<100)&&u<.10)put('lily',x,y,{h:WL+.4,s:.9+r()*.7})}
  // подножие скалы
  for(let n=0;n<4000;n++){const x=560+r()*770,y=480+r()*790,d=cliffDist(x,y);if(d<14&&d>-6&&r()<.30)put('rock'+(1+r()*3|0),x,y,{s:.6+r()*1.1,sy:.9+r()*.6});else if(d<-14&&d>-30&&r()<.05)put('bush3',x,y,{s:.6+r()*.5});else if(d<-50&&r()<.10)put('rock'+(1+r()*3|0),x,y,{s:.4+r()*.7})}
  for(const [a,b] of CLIFF)for(let i=0;i<5;i++)put('rock'+(1+r()*3|0),a+(r()-.5)*26,b+(r()-.5)*22,{s:1+r()*.6,h:this.raw(a,b)*.4-4});
  for(const k in D){const g=/^grass/.test(k),pl=/fern|flower|reed|bush/.test(k);this.field(k,V[k],g?gm:pl?bm:rm,D[k],{col:1,mg:20,up:40,shadow:!g&&!/flower|pebble|lily|fern/.test(k),small:g?1:/flower|pebble|fern|reed/.test(k)?2:0})}
  this.gmat=gm}
// ---- постройки
buildings(){const B=this.bld,mats=this.bm=TCOL.map(c=>objMat({team:c,rim:.10,env:.9,fade:.66})),W=[],F={};this.bm.push(objMat({team:0x7b4fc0,env:.9,fade:.66}));const st=(k,x,y,o={})=>{const t=o.t??3;(F[k+'|'+t]=F[k+'|'+t]||[]).push({x,y,s:1,...o})};
  const fl=(x,h,y,w,l,t)=>this.flag(x,h,y,w,l,t);
  for(const tm of[0,1]){const Q=(a,b)=>tm?[b,a]:[a,b],p=(k,a,b,o)=>{const q=Q(a,b);st(k,q[0],q[1],{t:tm,h:.6,...o})};
    // стены по периметру: горизонтальные куски смотрят на игрока, вертикальные повёрнуты
    const run=(x0,x1,y,vert)=>{const n=Math.max(1,Math.round((x1-x0)/44)),l=(x1-x0)/n;for(let i=0;i<n;i++){const c=x0+(i+.5)*l,hor=tm?vert:!vert,q=vert?Q(y,c):Q(c,y);st('wall',q[0],q[1],{t:tm,h:0,r:hor?0:Math.PI/2,sx:l/44*(hor?1:1/SE)*1.02})}};
    run(30,205,2550,0);run(275,450,2550,0);run(30,450,2970,0);run(2550,2970,30,1);run(2550,2607,450,1);run(2677,2970,450,1);
    for(const [a,b] of[[30,2550],[450,2550],[30,2970],[450,2970]])p('turret',a,b,{h:0});for(const [a,b] of[[196,2550],[284,2550],[450,2597],[450,2687]])p('turret2',a,b,{h:0});
    const hs=Q(110,2890);st('tavern',hs[0],hs[1]+4,{t:tm,h:.6,r:tm?-.35:.32});this.smoke(hs[0]+(tm?14:26),hs[1]-6,98);
    for(const [a,b,r] of[[380,2750,-.30],[130,2620,.28]]){const q=Q(a,b),ro=tm?-r:r;st('barracks',q[0],q[1]+4,{t:tm,h:.6,r:ro});for(const s of[-1,1])fl(q[0]+s*41*Math.cos(ro),78,(q[1]+4)-s*41*Math.sin(ro)*SE,17,11,tm)}
    for(const [k,a,b,r,s] of[['well',330,2880,.3,1],['hay',62,2700,.2,1.1],['hay',74,2728,1.6,.8],['cart',66,2790,.5,1],['lamp',180,2700,0,1],['lamp',300,2700,3,1],['lamp',180,2830,0,1],['lamp',300,2830,3,1],['cart',400,2930,2.6,.9],['hay',424,2880,0,.9],['sign',228,2524,.2,1],['sign',478,2640,-.3,1]]){const q=Q(a,b);st(k,q[0],q[1],{r,s,h:this.raw(q[0],q[1])});if(k==='lamp')this.glow(q[0]+7*Math.cos(r),q[1]-7*Math.sin(r)*SE,28,16,1)}
    const m=Q(MER.x,MER.y);st('shop',m[0],m[1]+2,{t:tm?1:4,h:.6});for(const s of[-1,1])this.glow(m[0]+s*36,m[1]+24,34,15,1)}
  for(const [i,[a,b]] of [[120,120],[120,330],[330,120],[330,330]].entries()){st('hut',a,b+6,{t:2,h:0,r:[.25,.12,-.2,-.12][i]});fl(a+27,82,b,15,10,2);this.smoke(a-18,b,66,.6)}
  for(let i=0;i<10;i++){const c=60+i*43;if(Math.abs(c-250)>40){st('palisade',c,40,{t:2,h:-2});st('palisade',c,468,{t:2,h:-2});st('palisade',40,c,{t:2,r:Math.PI/2,h:-2,sx:1/SE});st('palisade',468,c,{t:2,r:Math.PI/2,h:-2,sx:1/SE})}}
  st('camp2',225,225,{t:2,h:-1,s:.9});this.fire(225,225,1.1);
  for(const [x,y,k] of CAMPS){st('camp'+k,x,y,{h:this.raw(x,y)-.4,r:0});this.fire(x,y,k===0?1.35:1)}
  st('church',CH.x,CH.y+6,{h:-1,r:.22});for(const a of ALT){st('altar',a.x,a.y+4,{h:-1});const c=new THREE.Mesh(B.crystal,objMat({team:0x86ccff,glow:.4,env:1.4}));c.position.set(a.x,52,(a.y+4)/SE);c.castShadow=true;this.g.add(c);this.dyn.push(()=>{c.rotation.y+=.012+(a.on?.03:0);c.position.y=54+Math.sin(this.t*1.6+a.x)*3;const g=c.material.userData.glow;g.value=lerp(g.value,a.on?2.6:.25,.06);if(a.on&&Math.random()<.5)this.part(a.x+(Math.random()-.5)*34,20+Math.random()*30,a.y+4,(Math.random()-.5)*4,22,.9,5,0,[.5,.8,1],1)})}
  st('spring',SPR.x,SPR.y+2,{h:-.5});{const c=new THREE.Mesh(B.sprout,objMat({glow:1.3,env:1}));c.position.set(SPR.x,1,(SPR.y+2)/SE);c.castShadow=true;c.scale.setScalar(.001);this.g.add(c);this.dyn.push(()=>{const k=lerp(c.scale.x,SPR.on?1.15:.001,.08);c.scale.setScalar(k);c.visible=k>.02;c.rotation.z=Math.sin(this.t*1.3)*.04;if(SPR.on&&Math.random()<.4)this.part(SPR.x+(Math.random()-.5)*50,4,SPR.y+(Math.random()-.5)*30,0,20,1.4,5,0,[.45,1,.55],1)})}
  this.outF=[];for(const o of OUT){st('outpost',o.x,o.y+4,{h:-1});for(const s of[-1,1])this.glow(o.x+s*13,o.y+22,29,13,1);this.outF.push([o,fl(o.x,94,o.y+4,30,19,3)])}
  this.dyn.push(()=>{for(const [o,f] of this.outF)f.material.uniforms.c.value.setHex(TCOL[o.team<0?3:o.team])});
  // мосты: модель строится в плоской системе карты и сжимается вместе с ней
  for(const [x,y] of BRY){const m=new THREE.Matrix4().makeScale(1,1,1/SE).multiply(new THREE.Matrix4().makeRotationY(Math.PI/4));m.elements[12]=x;m.elements[13]=0;m.elements[14]=y/SE;const o=new THREE.Mesh(B.bridge,mats[3]);o.matrixAutoUpdate=false;o.matrix.copy(m);o.castShadow=o.receiveShadow=true;this.g.add(o);for(const a of[-108,108])for(const b of[-96,96])this.glow(x+(a+b)*.7071,y+(b-a)*.7071,38,17,1)}
  for(const [x,y,r] of[[1330,1650,.4],[1662,1330,-2.4],[650,2560,.1],[2440,560,.3],[1010,1800,.6],[2160,1010,-.3]])if(dPath(x,y)>-20)st('sign',x,y,{r,h:this.raw(x,y)});
  for(const k in F){const [n,t]=k.split('|');this.field(k,B[n],mats[t],F[k],{mg:90,up:220})}
  // башни, ворота, замки — меняются по ходу игры
  this.live=new Map();
  const mk=(n,t)=>{const o=new THREE.Mesh(B[n],mats[t]);o.castShadow=o.receiveShadow=true;this.g.add(o);return o};
  this.sync=()=>{for(const w of TOWERS){let L=this.live.get(w);if(!L){L={o:null,d:null};this.live.set(w,L)}L.seen=this.fr;if(L.d!==w.dead){const was=L.d;L.d=w.dead;if(L.o)this.g.remove(L.o);if(L.f){this.g.remove(L.f);L.f=null}L.o=mk(w.castle?'fort':w.dead?'tower_ruin':'tower',w.team);L.o.position.set(w.x,w.castle?this.h(w.x,w.y)-1:-1,(w.y+(w.castle?4:6))/SE);if(!w.dead&&!w.castle)L.f=fl(w.x,186,w.y+6,24,15,w.team,1);if(was===false&&w.dead)this.boom(w.x,w.y,70)}
      if(!w.dead&&!w.castle&&Math.abs(w.x-this.X)<700){for(const s of[-1,1])if(Math.random()<.22)this.flame(w.x+s*14,34,w.y+26,.55)}}
    for(const a of GATES){let L=this.live.get(a);if(!L)this.live.set(a,L={d:null});L.seen=this.fr;if(L.d!==a.dead){const was=L.d;L.d=a.dead;if(L.o)this.g.remove(L.o);L.o=mk(a.dead?'gate_ruin':'gate',a.team);const v=a.h>a.w;L.o.position.set(a.x,0,a.y/SE);L.o.rotation.y=v?Math.PI/2:0;if(v)L.o.scale.x=1/SE;if(was===false&&a.dead)this.boom(a.x,a.y,40)}}
    for(const a of KC){let L=this.live.get(a);if(!L)this.live.set(a,L={d:null});L.seen=this.fr;if(L.d!==a.dead){const was=L.d;L.d=a.dead;if(L.o)this.g.remove(L.o);if(L.f)for(const f of L.f)this.g.remove(f);L.f=null;L.o=mk(a.dead?'keep_ruin':'keep',a.team);L.o.position.set(a.x,0,(a.y+4)/SE);if(!a.dead)L.f=[fl(a.x+27,196,a.y-14,24,15,a.team,1),fl(a.x-54,141,a.y+24,18,12,a.team,1),fl(a.x+54,141,a.y+24,18,12,a.team,1)];if(was===false&&a.dead)this.boom(a.x,a.y,110)}
      if(!a.dead&&Math.abs(a.x-this.X)<700)for(const s of[-1,1])if(Math.random()<.22)this.flame(a.x+s*17,38,a.y+30,.55)}
    for(const [k,L] of this.live)if(L.seen!==this.fr){if(L.o)this.g.remove(L.o);if(L.f)for(const f of[].concat(L.f))this.g.remove(f);this.live.delete(k)}};this.fr=0}
flag(x,h,y,w,l,t,pole){const g=new THREE.PlaneGeometry(w,l,8,3);g.translate(w/2,-l/2,0);const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uTime:U.time,c:{value:new THREE.Color(TCOL[t])},w:{value:w},ph:{value:x*.1}},vertexShader:'uniform float uTime,w,ph;varying float s;varying vec2 q;void main(){vec3 p=position;float k=p.x/w;float a=k*7.-uTime*6.5+ph+p.y*.12;p.z+=sin(a)*w*.16*k;p.x*=.96;p.y-=k*k*w*.10+cos(a)*k*.6;s=cos(a)*k;q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader:'uniform vec3 c;varying float s;varying vec2 q;void main(){if(q.x>.72&&abs(q.y-.5)<(q.x-.72)*1.5)discard;vec3 k=c*(.78+.38*s);float e=step(q.y,.10)+step(.90,q.y);k=mix(k,vec3(.95,.72,.22)*(.8+.3*s),clamp(e,0.,1.));float d=max(abs(q.x-.34)*2.2,abs(q.y-.5)*1.4);k=mix(k,vec3(1.,.93,.75)*(.8+.3*s),step(d,.2));gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}'});
  const o=new THREE.Mesh(g,m);o.position.set(x,h,y/SE);if(pole){const p=new THREE.Mesh(this.pg||(this.pg=new THREE.CylinderGeometry(.8,1,22,5).translate(0,-9,0)),this.pm||(this.pm=new THREE.MeshStandardMaterial({color:0x3a2616})));o.add(p)}this.g.add(o);return o}
// ---- частицы
fx(){const mk=(n,add)=>{const g=new THREE.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*4),z=new Float32Array(n);g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('col',new THREE.BufferAttribute(c,4));g.setAttribute('sz',new THREE.BufferAttribute(z,1));
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:1}},blending:add?THREE.AdditiveBlending:THREE.NormalBlending,vertexShader:'attribute vec4 col;attribute float sz;varying vec4 v;uniform float k;void main(){v=col;gl_PointSize=sz*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:add?'varying vec4 v;void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-d);gl_FragColor=vec4(v.rgb,v.a*(a*a+pow(a,6.)));}':'varying vec4 v;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;float a=smoothstep(1.,.25,d);gl_FragColor=vec4(v.rgb*(1.1-q.y*.5+q.x*-.25),v.a*a);}'});
    const o=new THREE.Points(g,m);o.frustumCulled=false;o.renderOrder=add?6:5;this.s.add(o);return{o,m,p,c,z,n,L:[]}};this.pa=mk(900,1);this.ps=mk(420,0);this.glows=[];this.smk=[];this.fires=[]}
part(x,h,y,vx,vh,l,s0,s1,c,add,a=1,vy=0){const q=add?this.pa:this.ps;if(q.L.length<q.n-140)q.L.push({x,h,y,vx,vh,vy,l,m:l,s0,s1,c,a})}
glow(x,y,h,s){this.glows.push([x,y,h,s,Math.random()*9])}
smoke(x,y,h,k=1){this.smk.push([x,y,h,k])}
fire(x,y,k){this.fires.push([x,y,k]);this.glows.push([x,y,7,64*k,Math.random()*9])}
flame(x,h,y,k){this.part(x+(Math.random()-.5)*4*k,h,y,(Math.random()-.5)*5*k,20*k+Math.random()*14*k,.35+Math.random()*.3,11*k,1,Math.random()<.5?[1,.62,.2]:[1,.36,.08],1,.9)}
boom(x,y,r){for(let i=0;i<46;i++){const a=Math.random()*6.28,d=Math.random()*r;this.part(x+Math.cos(a)*d*.6,8+Math.random()*60,y+Math.sin(a)*d*.4,Math.cos(a)*30,14+Math.random()*30,1.4+Math.random()*1.4,20,60+Math.random()*40,[.55,.50,.43],0,.55,Math.sin(a)*22)}for(let i=0;i<60;i++){const a=Math.random()*6.28;this.part(x,30,y,Math.cos(a)*90*Math.random(),40+Math.random()*70,.7,9,1,[1,.6,.2],1,1,Math.sin(a)*60*Math.random())}}
stepP(q,dt,k){q.m.uniforms.k.value=k;let n=0;const w=(x,h,y,s,c,a)=>{if(n>=q.n)return;q.p[n*3]=x;q.p[n*3+1]=h;q.p[n*3+2]=y/SE;q.c.set(c,n*4);q.c[n*4+3]=a;q.z[n]=s;n++};
  if(q===this.pa)for(const g of this.glows){if(Math.abs(g[0]-this.X)>this.hw+90||Math.abs(g[1]-this.Y)>this.hh+90)continue;const f=.8+.12*Math.sin(this.t*9+g[4])+.08*Math.sin(this.t*17+g[4]*3);w(g[0],g[2],g[1],g[3]*2.3*f,[1,.62,.24],.42*f)}
  for(let i=q.L.length-1;i>=0;i--){const p=q.L[i];p.l-=dt;if(p.l<=0){q.L[i]=q.L[q.L.length-1];q.L.pop();continue}p.x+=p.vx*dt;p.h+=p.vh*dt;p.y+=p.vy*dt;const t=1-p.l/p.m;w(p.x,p.h,p.y,lerp(p.s0,p.s1,t),p.c,p.a*Math.min(1,t*6)*Math.min(1,(1-t)*1.8))}
  const g=q.o.geometry;g.setDrawRange(0,n);for(const a of['position','col','sz'])g.attributes[a].needsUpdate=true}
quality(q){for(const f of this.fields){f.frac=f.small===1?[.0,.45,1,1][q+1]:f.small===2?[.3,.6,1,1][q+1]:1;if(f.small===1)f.im.visible=q>=0}this.lx=-1e9}
update(dt,X,Z,hw,hh){this.t+=dt;U.time.value=this.t;this.X=X;this.Y=Z*SE;this.hw=hw;this.hh=hh*SE;if(Math.abs(X-this.lx)>36||Math.abs(this.Y-this.ly)>30||this.lw!==hw){this.lx=X;this.ly=this.Y;this.lw=hw;this.refresh(X,this.Y,hw+10,hh*SE+10)}
  this.fr++;this.sync();for(const f of this.dyn)f();const near=(a,b)=>Math.abs(a-X)<hw+120&&Math.abs(b-this.Y)<hh+140;
  for(const s of this.smk)if(near(s[0],s[1])&&Math.random()<dt*5)this.part(s[0]+(Math.random()-.5)*4,s[2],s[1],7+Math.random()*5,17+Math.random()*7,3.4,9*s[3],34*s[3],[.72,.70,.68],0,.34);
  for(const f of this.fires)if(near(f[0],f[1])){if(Math.random()<dt*34)this.flame(f[0]+(Math.random()-.5)*6,6,f[1],1.15*f[2]);if(Math.random()<dt*3)this.part(f[0],22,f[1],5,20,2.6,9,28,[.35,.33,.32],0,.26);if(Math.random()<dt*4)this.part(f[0]+(Math.random()-.5)*10,8,f[1],(Math.random()-.5)*20,44,1.1,2.6,1,[1,.7,.3],1)}
  const k=$('cv').width/(hw*2);this.stepP(this.pa,dt,k);this.stepP(this.ps,dt,k)}
}
