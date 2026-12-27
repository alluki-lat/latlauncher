// Юниты Enhanced+: герои, солдаты, монстры. Скелетная анимация считается кодом поверх моделей из models/*.glb
import * as THREE from './three.module.min.js';
import {SE,CE,clamp,lerp,sst,U,objMat} from './util.js?v=361';
import {loadGLB,TCOL} from './world.js?v=361';
const B={};['hips','spine','chest','neck','head','uarmL','larmL','handL','uarmR','larmR','handR','ulegL','llegL','footL','ulegR','llegR','footR','cape1','cape2','cape3','xtra'].forEach((n,i)=>B[n]=i);const NB=21,TILT=.40;
// стойка и тип атаки героя по номеру
const HS=[['ss','slash'],['staff','cast'],['bow','shoot'],['ss','slash'],['gun','gun'],['staff','cast'],['gun','gun'],['orb','throw'],['staff','slash'],['float','claw'],['ss','slash'],['orb','cast'],['cane','throw'],['ss','slash'],['gun','gun'],['staff','cast']];
const MS={bear:['quad','maul',.98],w:['ss','slash',.70],m:['staff','cast',.70],gb:['ss','slash',.72],gs:['staff','cast',.72],og:['club','smash',.86],ogM:['club','smash',1.02],ogB:['club','smash',1.22],sk:['ss','slash',.70],sw:['ss','slash',.70],sa:['bow','shoot',.70],z:['zomb','claw',.66],zs:['ss','slash',.62],sq:['ss','slash',.72]};
const FILE={ogM:'og',ogB:'og',zs:'sk',sw:'w',sa:'h2'};
const kf=(t,...k)=>{for(let i=2;i<k.length;i+=2)if(t<=k[i]){const u=clamp((t-k[i-2])/(k[i]-k[i-2]||1),0,1),s=u*u*(3-2*u);return k[i-1]+(k[i+1]-k[i-1])*s}return k[k.length-1]};
export class Actor{
constructor(S,key,u){this.S=S;this.key=key;this.u=u;const t=S.lib[FILE[key]||key];this.def=key[0]==='h'&&/^h\d/.test(key)?[...HS[+key.slice(1)],1]:MS[key]||['ss','slash',.62];
  this.root=new THREE.Group();const src=t.skeleton.bones,bn=src.map(b=>{const n=new THREE.Bone();n.position.copy(b.position);return n});src.forEach((b,i)=>{const p=src.indexOf(b.parent);if(p>=0)bn[p].add(bn[i]);else this.root.add(bn[i])});this.bn=bn;this.hy=bn[0].position.y;this.hz=bn[0].position.z;
  this.sk=new THREE.Skeleton(bn,t.skeleton.boneInverses);this.m=new THREE.SkinnedMesh(t.geometry,null);this.m.bind(this.sk,new THREE.Matrix4());this.x=new THREE.SkinnedMesh(t.geometry,null);this.x.bind(this.sk,new THREE.Matrix4());for(const o of[this.m,this.x]){o.frustumCulled=false;this.root.add(o)}this.m.castShadow=this.m.receiveShadow=true;this.m.renderOrder=2;this.x.renderOrder=1;
  this.E=new Float32Array(NB*3);this.yaw=null;this.ph=Math.random()*6;this.mv=0;this.at=9;this.atM='';this.t=Math.random()*9;this.lx=null;this.dead=-1;this.lat=0;this.cy=0;this.cs=0;this.hit=0;S.s.add(this.root)}
free(){this.S.s.remove(this.root);this.sk.dispose();if(this.ring)this.S.s.remove(this.ring)}
attack(kind,ang){this.at=0;this.atM=kind;if(ang!=null)this.aim=ang;this.aimT=.55}
pose(dt){const E=this.E,S=this.def[0],t=this.t,m=this.mv,p=this.ph,s=Math.sin(p),c=Math.cos(p),A=(b,x,y=0,z=0)=>{const i=B[b]*3;E[i]+=x;E[i+1]+=y;E[i+2]+=z};E.fill(0);let hy=0,hx=0,hz=0;const br=Math.sin(t*1.9),u=this.u;
  if(S==='quad'){const k=m*.62,g=(P,Q,v,w)=>{A('u'+P+Q,-v*k);A('l'+P+Q,P==='arm'?-Math.max(0,w)*.75*m:Math.max(0,w)*.8*m)};g('arm','L',s,c);g('leg','R',s,c);g('arm','R',-s,-c);g('leg','L',-s,-c);hy+=Math.abs(c)*1.8*m+br*.25-.4;A('hips',Math.sin(p*2)*.035*m);A('neck',.05-br*.03+Math.sin(p*2+1)*.05*m);A('head',.10+br*.02,Math.sin(t*.6)*.22*(1-m));
    if(this.at<.55){const q=this.at/.55,L=this.alt?'R':'L',o=this.alt?-1:1;A('uarm'+L,kf(q,0,-.6,.32,-1.75,.56,-.15,1,0),0,o*kf(q,0,0,.32,.5,.56,-.45,1,0));A('larm'+L,kf(q,0,-.3,.32,-.7,.56,-.1,1,0));A('hips',kf(q,0,-.1,.32,-.30,.56,.08,1,0));A('neck',kf(q,0,0,.32,-.2,.56,.3,1,0));hz+=kf(q,0,0,.32,-2,.56,7,1,0);hy+=kf(q,0,0,.32,2,.56,-1,1,0)}
    if(this.hit>0)A('neck',-.15*this.hit);let ti=.16;if(this.dead>=0){const f=sst(0,.7,this.dead);A('hips',0,0,1.45*f);hy-=17*f;A('neck',.4*f);ti*=1-f}const bn=this.bn;for(let i=0;i<NB;i++)bn[i].rotation.set(E[i*3],E[i*3+1],E[i*3+2]);bn[0].position.set(0,this.hy+hy,(this.hz||0)+hz);return ti}
  // дыхание и стойка
  A('chest',.03+br*.022);A('spine',.04);A('head',.02-br*.02,Math.sin(t*.55)*.16*(1-m));hy+=br*.18-.6;A('ulegL',-.10,0,.05);A('llegL',.20);A('footL',-.10);A('ulegR',.05,0,-.05);A('llegR',.12);A('footR',-.12);
  const w=1-m*.0;
  if(S==='ss'){A('uarmR',-.30,0,-.22);A('larmR',-1.02);A('uarmL',-.35,-.95,.24);A('larmL',-1.12);A('chest',0,-.12)}
  else if(S==='staff'){A('uarmR',-.42,0,-.24);A('larmR',-1.12);A('uarmL',-.10,0,.20);A('larmL',-.42)}
  else if(S==='cane'){A('uarmR',-.24,0,-.22);A('larmR',-.95);A('uarmL',-.35,0,.24);A('larmL',-1.1)}
  else if(S==='orb'){A('uarmR',-.55,.1,-.22);A('larmR',-1.25);A('uarmL',-.45,-.1,.22);A('larmL',-1.05)}
  else if(S==='bow'){A('uarmL',-.55,-.1,.30);A('larmL',-.75);A('uarmR',-.15,0,-.20);A('larmR',-.55)}
  else if(S==='gun'){A('uarmR',-.46,.40,.22);A('larmR',-.78);A('uarmL',-.92,.05,-.62);A('larmL',-.42);A('chest',0,-.46);A('head',0,.42)}
  else if(S==='club'){A('uarmR',-.45,0,-.42);A('larmR',-1.10);A('uarmL',-.12,0,.42);A('larmL',-.55);A('chest',.14);A('head',-.12)}
  else if(S==='zomb'){A('uarmR',-1.15,.1,-.12);A('larmR',-.35+Math.sin(t*2.1)*.1);A('uarmL',-1.32,-.1,.12);A('larmL',-.25+Math.sin(t*1.7)*.1);A('chest',.18);A('head',.05,0,Math.sin(t*1.3)*.22)}
  else if(S==='float'){A('uarmR',-.55,.2,-.35);A('larmR',-.80+br*.08);A('uarmL',-.55,-.2,.35);A('larmL',-.80-br*.08);hy+=9+Math.sin(t*1.7)*2.4;A('hips',.05+m*.30);A('ulegL',.25*m+Math.sin(t*2)*.08);A('ulegR',.25*m-Math.sin(t*2)*.08);A('head',-m*.22)}
  // шаг
  if(m>.01&&S!=='float'){const r=this.run,k=m*(.62+.22*r),lf=s,rt=-s;A('ulegL',-lf*k*1.05-.05*m);A('ulegR',-rt*k*1.05-.15*m);A('llegL',Math.max(0,c)*1.10*m*(.7+.3*r));A('llegR',Math.max(0,-c)*1.10*m*(.7+.3*r));A('footL',lf*.30*m);A('footR',rt*.30*m);
    hy+=(Math.abs(c)*1.9-1.1)*m;A('hips',.05*m+.06*r*m,s*.10*m,c*.045*m);A('spine',.05*m,-s*.10*m);A('chest',.03*m,-s*.12*m);A('head',-.07*m,s*.12*m);const a=.42*m;
    if(S==='ss'){A('uarmR',s*a*.7);A('uarmL',-s*a*.35)}else if(S==='gun'){A('uarmR',s*.10*m);A('uarmL',-s*.10*m);A('chest',0,-s*.05*m)}else if(S==='zomb'){A('hips',0,0,s*.12*m)}else{A('uarmR',s*a*(S==='staff'?.35:.9));A('uarmL',-s*a)}}
  // атака: at — время с начала, p — доля
  const D={smash:.62,shoot:.55,gun:.42,cast:.55,throw:.48,claw:.42}[this.atM]||.44;if(this.at<D){const q=this.at/D,e=Math.min(1,q*7)*(q>.72?1-(q-.72)/.28:1);
    if(this.atM==='slash'){const L=this.alt?1:-1;A('uarmR',kf(q,0,-1.7,.22,-2.35,.46,.15,.72,.05,1,0)+ .0,kf(q,0,0,.22,.3*L,.46,-.7*L,1,0),kf(q,0,-.2,.22,-.65,.46,.55,1,0));A('larmR',kf(q,0,0,.22,.35,.46,.82,.75,.6,1,0));A('chest',kf(q,0,-.05,.22,-.12,.46,.26,1,0),kf(q,0,-.2,.22,-.55,.46,.62,1,0));A('hips',0,kf(q,0,-.1,.22,-.25,.46,.3,1,0));A('ulegR',.22*e);A('ulegL',-.32*e);A('llegL',.25*e);hz+=kf(q,0,0,.22,-1.5,.46,5,1,0)}
    else if(this.atM==='smash'){A('uarmR',kf(q,0,-1.2,.34,-2.6,.56,.1,1,0));A('larmR',kf(q,0,0,.34,.2,.56,.9,1,0));A('uarmL',kf(q,0,-.3,.34,-1.1,.56,-.2,1,0));A('chest',kf(q,0,-.1,.34,-.35,.56,.55,.75,.45,1,0),kf(q,0,0,.34,-.25,.56,.3,1,0));A('hips',kf(q,0,0,.34,-.1,.56,.2,1,0));hy-=kf(q,0,0,.34,-1.5,.56,4,1,0);hz+=kf(q,0,0,.34,-2,.56,5,1,0)}
    else if(this.atM==='cast'){A('uarmR',kf(q,0,-.5,.28,-.95,.5,-1.0,1,0),0,kf(q,0,0,.28,-.35,.5,.1,1,0));A('larmR',kf(q,0,.2,.28,-.3,.5,.75,1,0));A('uarmL',kf(q,0,-.6,.28,-.8,.5,-1.35,1,0),0,.1*e);A('larmL',kf(q,0,-.3,.28,-1.1,.5,.25,1,0));A('chest',kf(q,0,0,.28,-.18,.5,.2,1,0),kf(q,0,0,.28,.25,.5,-.25,1,0));A('head',-.05*e);hz+=kf(q,0,0,.28,-1.5,.5,2.5,1,0)}
    else if(this.atM==='throw'){A('uarmR',kf(q,0,-1.2,.3,-2.2,.52,-.7,1,0),0,-.2*e);A('larmR',kf(q,0,0,.3,-.4,.52,1.05,1,0));A('chest',kf(q,0,0,.3,-.2,.52,.28,1,0),kf(q,0,0,.3,-.5,.52,.5,1,0));hz+=kf(q,0,0,.3,-1.5,.52,3.5,1,0)}
    else if(this.atM==='claw'){const L=this.alt;A(L?'uarmR':'uarmL',kf(q,0,-.8,.3,-1.7,.55,-.2,1,0),0,(L?-1:1)*kf(q,0,.2,.3,.6,.55,-.4,1,0));A('chest',.2*e,(L?1:-1)*kf(q,0,0,.3,-.4,.55,.55,1,0));hz+=kf(q,0,0,.3,-1,.55,5,1,0)}
    else if(this.atM==='shoot'){const a=kf(q,0,.7,.15,1,.62,1,.8,.8,1,0),dr=q<.5?kf(q,0,.2,.45,1):kf(q,.5,1,.56,0);A('uarmL',-1.02*a,-.15*a,-.22*a);A('larmL',.72*a);A('uarmR',(-1.05-.15*dr)*a,.95*a,-.35*a);A('larmR',(-1.0-.75*dr)*a);A('chest',0,-.55*a);A('head',0,.5*a);A('hips',0,-.25*a)}
    else if(this.atM==='gun'){const a=kf(q,0,.8,.12,1,.7,1,1,0),k=kf(q,0,0,.16,0,.24,1,.5,.2,1,0);A('uarmR',(-.78+k*.3)*a);A('larmR',(.52-k*.55)*a);A('uarmL',-.62*a,.12*a);A('larmL',.42*a);A('chest',-.12*k*a,.08*a);hz-=k*3}}
  // удар по себе, сон, оглушение
  if(this.hit>0){A('chest',-.16*this.hit);A('head',-.2*this.hit)}
  if(u&&u.sleep>0){A('head',.65);A('chest',.22);A('uarmR',.4);A('uarmL',.3)}if(u&&(u.stun>0||u.cc>0)){A('head',.3+Math.sin(t*9)*.08,Math.sin(t*6)*.3,Math.cos(t*6)*.25);A('chest',.16,0,Math.sin(t*6)*.1)}
  // плащ
  const lag=clamp(this.cs,0,1);A('cape1',-.0+lag*.42+Math.sin(t*2.1)*.03,this.cy*.25);A('cape2',lag*.32+Math.sin(t*2.6+1)*.05+m*Math.sin(p*2)*.07);A('cape3',lag*.18+Math.sin(t*3+2)*.07+m*Math.sin(p*2+1)*.10);
  // смерть
  let tilt=TILT;if(this.dead>=0){const q=clamp(this.dead/.62,0,1),f=q*q*(3-2*q),b=kf(q,0,0,.8,1.06,1,1);E.forEach((v,i)=>E[i]=v*(1-f*.8));A('hips',-1.50*b);hy-=(this.hy-5)*f;hz-=16*f;A('uarmL',-.5*f,0,1.0*f);A('uarmR',-.4*f,0,-1.1*f);A('ulegL',-.35*f,0,.2*f);A('llegL',.5*f);A('ulegR',.1*f,0,-.2*f);A('head',-.2*f,.5*f);tilt=TILT*(1-f)}
  const bn=this.bn;for(let i=0;i<NB;i++)bn[i].rotation.set(E[i*3],E[i*3+1],E[i*3+2]);bn[0].position.set(hx,this.hy+hy,this.hz+hz);return tilt}
place(x,y,dt,lift,off,k=1){const S=this.S,W=S.w;if(this.lx===null){this.lx=x;this.ly=y}let dx=x-this.lx,dy=(y-this.ly)/SE,d=Math.hypot(dx,dy);this.lx=x;this.ly=y;if(d>70)d=0;const sp=dt>0?d/dt:0;this.sp=lerp(this.sp||0,sp,1-Math.exp(-dt*14));const sc=this.def[2]*k;this.mv=lerp(this.mv,this.dead<0&&this.sp>14?1:0,1-Math.exp(-dt*12));this.run=clamp(this.sp/200-.4,0,1);
  this.ph+=d/(sc*(17+7*this.run))*1.35;this.t+=dt;this.at+=dt;this.hit=Math.max(0,this.hit-dt*5);if(this.aimT>0)this.aimT-=dt;
  let want=this.yaw;if(this.aimT>0&&this.aim!=null)want=this.aim;else if(d>.12)want=Math.atan2(dx,dy);if(this.yaw===null)this.yaw=want=want??((this.u&&this.u.f<0?-1:1)*.75);let e=Math.atan2(Math.sin(want-this.yaw),Math.cos(want-this.yaw));const st=e*(1-Math.exp(-dt*(this.aimT>0?22:13)));this.yaw+=st;this.cy=lerp(this.cy,clamp(-st*6,-1,1),.2);this.cs=lerp(this.cs,this.mv*(.5+.7*this.run),1-Math.exp(-dt*5));
  const ti=this.pose(dt),h=W.h(x,y+off);this.gy=this.gy===undefined?h:lerp(this.gy,h,1-Math.exp(-dt*18));let sink=0;if(this.dead>1.5)sink=(this.dead-1.5)*16;this.root.position.set(x,Math.max(this.gy,-11)+lift/CE-sink,(y+off)/SE);this.root.rotation.set(-ti,this.yaw,0);this.root.scale.setScalar(sc)}
}
export class Actors{
constructor(s,w){this.s=s;this.w=w;this.lib={};this.load={};this.L=new Map();this.dy=[];this.mats={}}
async build(){const g=new THREE.RingGeometry(.80,1,44).rotateX(-Math.PI/2);this.rg=g;this.rm={};for(const [k,c,o] of[['al',0x5fb0ff,.75],['me',0x7dffb0,.70],['en',0xff4a34,.70],['tg',0xff2a1a,1]])this.rm[k]=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6});await Promise.all([this.need('w',1),this.need('m',1),sel>=0?this.need('h'+sel,1):0])}
need(k,wait){const f=FILE[k]||k;if(this.lib[f])return wait?null:true;if(!this.load[f])this.load[f]=loadGLB(f+'.glb').then(g=>{g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(o.isSkinnedMesh)this.lib[f]={geometry:o.geometry,skeleton:o.skeleton}});if(this.onload)this.onload()}).catch(e=>{console.warn('Enhanced+: модель '+f,e);this.bad=(this.bad||new Set).add(f)});return wait?this.load[f]:false}
mat(team,mode){const k=team+mode;if(this.mats[k])return this.mats[k];const c=TCOL[team]??TCOL[3];if(mode==='x'){const m=new THREE.MeshBasicMaterial({color:[0x64b4ff,0xff6a55,0x8fe07a,0xffd27a][team]??0xffd27a,toneMapped:false,depthWrite:false,depthFunc:THREE.GreaterDepth,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,opacity:.42,stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc,stencilZPass:THREE.ReplaceStencilOp});return this.mats[k]=m}
  const m=mode==='v'?objMat({team:c,rim:.85,transparent:true,opacity:.86,glow:1.1,env:1}):mode==='s'?objMat({team:c,rim:.9,transparent:true,opacity:.62,tint:'.55,.95,1.25',glow:1,env:1}):mode==='g'?objMat({team:c,rim:.35,transparent:true,opacity:.42}):objMat({team:c,rim:.30,env:1.05,glow:1});return this.mats[k]=m}
key(c){if(c.k===5&&c.bear>0&&(c.t==='h'||c.t==='il'))return'bear';if(c.t==='p')return c.spirit?null:'sq';if(c.t==='h'||c.t==='il')return c.k>=0&&c.k<16?'h'+c.k:null;if(MS[c.t])return c.t;return null}
// для особых состояний (метла, медведь, зомби, портал) пока остаётся 2D-спрайт
has(c){if(this.sp(c))return false;const k=this.key(c);return !!k&&this.need(k)}
sp(c){return !!(c.bm||c.vw||c.bdraw||c.fly)}
hk(){return sel===5&&K.bear>0?'bear':'h'+sel}
hasHero(){if(sel>15)return false;return !(K.brm||K.vw||hero.fly)&&!!this.need(this.hk())}
foe(u,x,y,team,R=230){let b=null,bd=R;const t=(o,r)=>{const d=Math.hypot(o.x-x,o.y-y)-r;if(d<bd){bd=d;b=o}};for(const c of creeps)if(c!==u&&c.team!==team&&c.hp>0&&!(c.wait>0))t(c,0);if(team!==0&&!hero.dead)t(hero,4);for(const w of TOWERS)if(w.team!==team&&!w.dead)t(w,26);for(const w of KC)if(w.team!==team&&!w.dead)t(w,50);for(const w of GATES)if(w.team!==team&&!w.dead)t(w,26);return b?Math.atan2(b.x-x,(b.y-y)/SE):null}
get(id,key,u){let a=this.L.get(id);if(a&&a.key!==key){a.free();a=null}if(!a){a=new Actor(this,key,u);this.L.set(id,a)}a.u=u;a.fr=this.fr;return a}
ring(a,x,y,k,r){if(!a.ring){a.ring=new THREE.Mesh(this.rg,this.rm[k]);a.ring.renderOrder=4;this.s.add(a.ring)}a.ring.material=this.rm[k];a.ring.visible=true;a.ring.position.set(x,a.gy+1.4,(y)/SE);a.ring.scale.setScalar(r)}
update(dt,hw,hh){this.fr=(this.fr||0)+1;const vis=(x,y)=>Math.abs(x-cam.x)<hw+90&&Math.abs(y-cam.y)<hh+110;
  // свой герой
  if(!hero.dead&&this.hasHero()){const a=this.get('me',this.hk(),hero);if(a.dead>=0){a.dead=-1;a.lx=null}const at=hero.at||0;if(at>a.lat){a.alt=!a.alt;const g=atk&&tgt?Math.atan2(tgt.x-hero.x,(tgt.y-hero.y)/SE):this.foe(hero,hero.x,hero.y,0);a.attack(a.def[1],g)}a.lat=at;
    if(K.cd){if(!a.cd)a.cd=K.cd.slice();for(let i=0;i<K.cd.length;i++)if(K.cd[i]>(a.cd[i]||0)+.4&&a.at>.25)a.attack(a.def[1]==='slash'?(i===3?'smash':'slash'):a.def[1]==='gun'||a.def[1]==='shoot'?a.def[1]:'cast',this.foe(hero,hero.x,hero.y,0,320));a.cd=K.cd.slice()}
    if(a.hp!==undefined&&hero.hp<a.hp-6)a.hit=1;a.hp=hero.hp;const gh=hero.under||K.inv>0||(sel===9&&K.vr);a.m.material=this.mat(0,gh?'g':a.key==='h9'?'v':'n');a.x.material=this.mat(0,'x');a.m.castShadow=!gh;a.place(hero.x,hero.y,dt,(hero.h||0)+lev(hero)+brmLift(hero),11);this.ring(a,hero.x,hero.y+11,'me',19);U.hero.value.set(hero.x,a.gy+26,(hero.y+11)/SE,sel===undefined?0:58)}else U.hero.value.w=0;
  for(const c of creeps){if(c.hp<=0||c.wait>0||c===hero)continue;const k=this.key(c);if(!k||this.sp(c)||!vis(c.x,c.y)||!((c.team===0||sees(c.x,c.y))&&!hid(c)))continue;if(!this.need(k))continue;const h=c.t==='h'||c.t==='il'||c.t==='p',a=this.get(c,k,c);
    const at=c.at||0;if(at>a.lat){a.alt=!a.alt;a.attack(a.def[1],this.foe(c,c.x,c.y,c.team))}a.lat=at;if(a.hp!==undefined&&c.hp<a.hp-3)a.hit=1;a.hp=c.hp;const sp=c.t==='sw'||c.t==='sa',gh=c.inv>0;a.m.material=this.mat(c.team,sp?'s':gh?'g':k==='h9'?'v':'n');a.x.material=this.mat(c.team,'x');a.m.castShadow=!gh;a.place(c.x,c.y,dt,(c.h||0)+(h?lev(c)+brmLift(c):0),h?11:6);
    if(h)this.ring(a,c.x,c.y+11,c.team===0?'al':atk&&tgt===c?'tg':'en',atk&&tgt===c?22:19);else if(a.ring)a.ring.visible=false}
  // кто пропал: погибшие падают, остальные исчезают
  for(const [id,a] of this.L)if(a.fr!==this.fr){this.L.delete(id);const u=a.u,dead=id==='me'?hero.dead>0:u.hp<=0;if(a.ring){this.s.remove(a.ring);a.ring=null}if(dead&&vis(a.lx,a.ly)&&this.dy.length<24){a.dead=0;a.at=9;a.off=id==='me'||u.t==='h'?11:6;this.dy.push(a)}else a.free()}
  for(let i=this.dy.length-1;i>=0;i--){const a=this.dy[i];a.dead+=dt;a.x.visible=false;a.place(a.lx,a.ly,dt,0,a.off);if(a.dead>.5&&!a.dst){a.dst=1;for(let q=0;q<7;q++)this.w.part(a.lx+(Math.random()-.5)*22,3,a.ly+6+(Math.random()-.5)*12,(Math.random()-.5)*26,9,.8,8,24,[.62,.54,.42],0,.4)}if(a.dead>3){a.free();this.dy.splice(i,1)}}}
}
