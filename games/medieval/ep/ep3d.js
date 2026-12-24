// Enhanced+ — 3D-графика основной карты Medieval.
// Модуль грузится только при включённой галочке. Читает глобальные переменные игры (hero, creeps, cam, sc, TOWERS…), сам в логику не вмешивается.
// Соответствие 2D и 3D: точка карты (x,y) = (X, 0, y/SE); экранный сдвиг высоты h = h*CE. Поэтому 2D-слой ложится на землю точно.
import * as THREE from './three.module.min.js';
import {World} from './world.js?v=354';
import {Actors} from './actors.js?v=354';
import {Stage,Ports} from './menu.js?v=354';
import {SE,CE} from './util.js?v=354';

const $cv=document.getElementById('cv');
const $mc=document.getElementById('mc');
let R3,scene,camera,sun,hemi,canvas,world,actors,stage,ready=false,shown=false,wp=null;
// core — меню и портреты готовы; ready — построен мир матча
const EP={core:false,ready:false,q:1,stat:{}};

function mkCanvas(){canvas=document.createElement('canvas');canvas.id='ep3';canvas.style.cssText='position:absolute;z-index:-1;pointer-events:none;display:none';$cv.parentNode.insertBefore(canvas,$cv);const st=document.createElement('style');st.textContent='#ep3.intz{animation:inZoom 3s cubic-bezier(.2,.7,.2,1) both}';document.head.appendChild(st)}
function envMap(R3,dusk){// небо для отражений металла и воды
  const s=new THREE.Scene(),m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;void main(){vec3 n=normalize(d);float h=n.y;vec3 c=mix(vec3(.62,.72,.82),vec3(.16,.34,.70),pow(max(h,0.),.6));c=mix(c,vec3(.20,.24,.13),smoothstep(.02,-.18,h));
    float s=max(dot(n,normalize(vec3(-.62,.95,.42))),0.);c+=vec3(1.,.86,.62)*(pow(s,6.)*.55+pow(s,90.)*7.);${dusk?'c=mix(vec3(dot(c,vec3(.33))),c,.55)*vec3(.62,.50,.60);c+=vec3(1.,.42,.14)*pow(max(-n.z,0.),5.)*smoothstep(.5,0.,abs(h-.05))*1.2;':''}gl_FragColor=vec4(c,1.);}`});
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,20),m));const p=new THREE.PMREMGenerator(R3),t=p.fromScene(s,.02).texture;p.dispose();return t}

export const SUND=new THREE.Vector3(-.62,.95,.42).normalize();
function fitShadow(cx,cz,hw,hz){// теневая камера ровно по видимому куску карты, с привязкой к текселю, чтобы тени не дрожали
  const c=sun.shadow.camera,dir=SUND,right=new THREE.Vector3(0,1,0).cross(dir).normalize(),up=dir.clone().cross(right);let a=1e9,b=-1e9,e=1e9,f=-1e9;const P=new THREE.Vector3();
  for(const sx of[-1,1])for(const sz of[-1,1])for(const h of[0,170]){P.set(sx*(hw+20),h,sz*hz+(sz>0?30:-20));const u=P.dot(right),v=P.dot(up);a=Math.min(a,u);b=Math.max(b,u);e=Math.min(e,v);f=Math.max(f,v)}
  const w=b-a,h=f-e,tx=w/sun.shadow.mapSize.x,ty=h/sun.shadow.mapSize.y;P.set(cx,0,cz);let u=P.dot(right)+(a+b)/2,v=P.dot(up)+(e+f)/2;u=Math.round(u/tx)*tx;v=Math.round(v/ty)*ty;const d=P.dot(dir);
  sun.target.position.copy(right).multiplyScalar(u).addScaledVector(up,v).addScaledVector(dir,d);sun.position.copy(sun.target.position).addScaledVector(dir,900);
  if(Math.abs(c.right*2-w)>.5||Math.abs(c.top*2-h)>.5){c.left=-w/2;c.right=w/2;c.top=h/2;c.bottom=-h/2;c.near=100;c.far=1700;c.updateProjectionMatrix()}}

let ft=0,fn=0,fl=0,warm=0,was=0;
function setQ(q){EP.q=q;const ms=q>=2?3072:q>=1?2048:1024;if(sun.shadow.mapSize.x!==ms){sun.shadow.mapSize.set(ms,ms);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}world.quality(q)}
EP.setQ=setQ;
// ядро: рендерер, модели, сцена меню и портреты. Мир матча строится позже (EP.prep) — ему нужны деревья карты
EP.init=async()=>{
  mkCanvas();R3=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,stencil:true,powerPreference:'high-performance'});
  R3.outputColorSpace=THREE.SRGBColorSpace;R3.toneMapping=THREE.CustomToneMapping;R3.toneMappingExposure=1.1;R3.shadowMap.enabled=true;R3.shadowMap.type=THREE.PCFSoftShadowMap;R3.setPixelRatio(1);R3.setClearColor(0x0b120d,1);
  scene=new THREE.Scene();scene.environment=envMap(R3);camera=new THREE.OrthographicCamera(-1,1,1,-1,10,3000);
  sun=new THREE.DirectionalLight(0xffe2b0,3.6);sun.castShadow=true;sun.shadow.bias=-.0004;sun.shadow.normalBias=1.1;sun.shadow.radius=2.2;hemi=new THREE.HemisphereLight(0xa9c8ff,0x5a6236,1.45);scene.add(sun,sun.target,hemi);
  actors=new Actors(scene,null);actors.onload=()=>{if(EP.onmodel)EP.onmodel()};EP.actors=actors;EP.R3=R3;EP.scene=scene;EP.camera=camera;EP.sun=sun;EP.hemi=hemi;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();EP.ready=EP.core=ready=false;EP.lost=1;hide()});
  const touch=EP.touch=matchMedia('(pointer:coarse)').matches;EP.mq=touch?0:1;EP.ports=new Ports(actors,envMap);stage=EP.stage=new Stage(R3,actors,envMap(R3,1));await Promise.all([stage.build(),actors.need('h'+(DASH.feat||11),1)]);EP.core=true;return EP};
// мир матча: зовётся на выборе героя заранее либо при входе в матч
EP.prep=()=>wp||(wp=(async()=>{const w=new World(scene,R3);await w.build();world=actors.w=EP.world=w;await actors.build();setQ(EP.touch?0:1);R3.compile(scene,camera);EP.ready=ready=true})().catch(e=>{console.error('Enhanced+: карта',e);EP.err=1}));

function show(){if(!shown){shown=true;canvas.style.display='block'}}
function hide(){if(shown){shown=false;canvas.style.display='none'}}
EP.hide=hide;
let LW=0,LH=0,LT='',where='g';
// один канвас на всё: в матче лежит под #cv, в меню — фоном страницы под #mc
function dock(w){if(where===w)return;where=w;LW=LH=0;LT='';canvas.className='';if(w==='g'){$cv.parentNode.insertBefore(canvas,$cv);canvas.style.cssText='position:absolute;z-index:-1;pointer-events:none;display:'+(shown?'block':'none')}else{document.body.insertBefore(canvas,$mc);canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;display:'+(shown?'block':'none')}}
let mT=0,mn=0,ma=0,mw=0,mwas=0,mp=0,mk=11;
// кадр меню; o={k,mode:'home'|'hero'|'mob'|'back',px,py,side}
EP.menu=o=>{if(!EP.core)return false;dock('m');show();const now=performance.now(),back=o.mode==='back';if(o.k!=null)mk=o.k;
  if(mT&&!document.hidden&&!EP.lockM){const d=now-mT;if(mw<150)mw++;else if(d<160&&!back){ma+=d;if(++mn>=120){const a=ma/mn;EP.stat.menu=a;if(mwas){if(a>mwas*.9){EP.mq++;EP.lockM=1}mwas=0}if(!EP.lockM&&a>25&&EP.mq>-1){mwas=a;EP.mq--}ma=mn=0;stage.quality(EP.mq)}}}mT=now;
  // за окнами фон размыт: рисуем его редко и мелко; на телефоне — через кадр, чтобы не грелся
  if(LW&&(back?o.t%3:EP.touch&&o.t%2))return true;const W=innerWidth,Hh=innerHeight,dp=Math.min(devicePixelRatio||1,EP.mq>=1?1.5:1),rs=back?.3:EP.mq<0?.7:dp,w=Math.round(W*rs),h=Math.round(Hh*rs);if(LW!==w||LH!==h){LW=w;LH=h;R3.setSize(w,h,false)}
  const dt=o.dt||Math.min(.1,(now-(mp||now))/1000);mp=now;if(!EP.skip)stage.frame({...o,k:mk,dt,w:W,h:Hh,rh:h});EP.stat.mcalls=R3.info.render.calls;EP.stat.mtris=R3.info.render.triangles;return true};
EP.frame=fd=>{if(!ready)return;dock('g');show();mT=0;const w=$cv.width,h=$cv.height;
  const css=$cv.offsetLeft+'|'+$cv.offsetTop+'|'+$cv.offsetWidth+'|'+$cv.offsetHeight+'|'+$cv.className;if(css!==LT){LT=css;Object.assign(canvas.style,{left:$cv.offsetLeft+'px',top:$cv.offsetTop+'px',width:$cv.offsetWidth+'px',height:$cv.offsetHeight+'px'});canvas.className=$cv.className}
  const rs=EP.q<0?.75:1;if(LW!==w*rs||LH!==h*rs){LW=w*rs;LH=h*rs;R3.setSize(LW,LH,false)}
  const now=performance.now(),dt=fd||Math.min(.1,(now-(fl||now))/1000);
  // автокачество: если кадр стабильно дольше 27 мс — ступень вниз; не помогло — вернуть как было и больше не трогать
  if(fl&&!fd&&!document.hidden&&!EP.lockQ){const d=now-fl;if(warm<240)warm++;else if(d<140){ft+=d;if(++fn>=180){const a=ft/fn;EP.stat.ms=a;if(was){if(a>was*.9){setQ(EP.q+1);EP.lockQ=1}was=0}if(!EP.lockQ&&a>27&&EP.q>-1){was=a;setQ(EP.q-1)}ft=fn=0}}}fl=now;
  const hw=w/sc/2,hh=h/sc/2,X=cam.x,Z=cam.y/SE;
  camera.left=-hw;camera.right=hw;camera.top=hh;camera.bottom=-hh;camera.position.set(X,1500*SE,Z+1500*CE);camera.up.set(0,1,0);camera.lookAt(X,0,Z);camera.updateProjectionMatrix();
  fitShadow(X,Z,hw,hh/SE);world.update(dt,X,Z,hw,hh/SE);actors.update(dt,hw,hh);if(!EP.skip)R3.render(scene,camera);EP.stat.calls=R3.info.render.calls;EP.stat.tris=R3.info.render.triangles};
// вид сверху на всю карту — для миникарты
EP.mini=(g,n)=>{if(!ready)return false;const S=Math.min(1024,n*2),z=1500/SE,hid=[];actors.L.forEach(a=>{a.root.visible=false;hid.push(a.root);if(a.ring){a.ring.visible=false;hid.push(a.ring)}});try{world.update(0,1500,z,1500,z);fitShadow(1500,z,1500,z);R3.setSize(S,S,false);camera.left=-1500;camera.right=1500;camera.top=1500;camera.bottom=-1500;camera.position.set(1500,1500*SE,z+1500*CE);camera.up.set(0,1,0);camera.lookAt(1500,0,z);camera.updateProjectionMatrix();R3.render(scene,camera);g.drawImage(canvas,0,0,n,n)}finally{LW=LH=0;hid.forEach(o=>o.visible=true)}return true};
// есть ли у юнита 3D-модель сейчас (если нет — игра рисует обычный 2D-спрайт)
EP.has=c=>ready&&actors.has(c);
EP.hasHero=()=>ready&&actors.hasHero();
export default EP;
