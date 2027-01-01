// Still back — материалы. Картинок нет: шестнадцать бесшовных текстур считает видеокарта при запуске
import * as T from '../three.module.min.js?v=160';
/** слои текстур и сколько метров занимает один повтор */
export const LAY = { plaster: 0, rubber: 1, terr: 2, tile: 3, metro: 4, acou: 5, conc: 6, slat: 7, carp: 8, metal: 9, brick: 10, mosa: 11, rib: 12, lino: 13, plan: 14, void: 15 };
export const LSC = [3, .8, 2, .8, .8, 1.2, 2.4, 1.2, .8, 1, 1.2, .6, .8, 2, 1, 1.25];
const V = `out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const F = `precision highp float;in vec2 u;out vec4 o;uniform int L;uniform int P;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.3));}
float vn(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=h1(mod(i,n)),b=h1(mod(i+vec2(1,0),n)),c=h1(mod(i+vec2(0,1),n)),d=h1(mod(i+1.,n));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fb(vec2 p,float n){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p*n,n);n*=2.;a*=.5;p+=.37/n*0.;}return s;}
// ячейки: расстояние до ближайшей точки, до границы и номер
vec4 vo(vec2 p,float n){vec2 i=floor(p),f=fract(p);float d1=9.,d2=9.;vec2 id=vec2(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,n),r=g+.1+.8*h2(c)-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;id=c;}else if(d<d2)d2=d;}return vec4(sqrt(d1),sqrt(d2)-sqrt(d1),id);}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float H(vec2 p){
 if(L==0){float a=fb(p,6.);return a*.35+.12*vn(p*90.,90.)+.3*smoothstep(.45,.75,fb(p+3.1,9.));}
 if(L==1){vec2 g=fract(p*8.)-.5;float d=length(g);return .62*smoothstep(.36,.28,d)+.05*vn(p*120.,120.);}
 if(L==2){return .5+.03*vn(p*60.,60.);}
 if(L==3){vec2 c=floor(p*8.),g=fract(p*8.)-.5;float t=h1(c);return smoothstep(.012,-.02,box(g,vec2(.478),.04))*(.8+.14*t+.05*vn(p*16.,16.));}
 if(L==4){float r=floor(p.y*8.);vec2 q=vec2(p.x*4.+.5*mod(r,2.),p.y*8.);vec2 c=vec2(mod(floor(q.x),4.),r),g=fract(q)-.5;g.x*=2.;return smoothstep(.016,-.1,box(g,vec2(.966,.466),.06))*(.78+.16*h1(c)+.06*vn(p*12.,12.));}
 if(L==5){vec2 g=fract(p*2.)-.5;float e=smoothstep(.49,.475,max(abs(g.x),abs(g.y))),h=length(fract(p*40.)-.5);return e*(.7-.5*smoothstep(.3,.18,h)*step(max(abs(g.x),abs(g.y)),.44));}
 if(L==6){vec2 g=abs(fract(p*vec2(1.,2.)+vec2(0.,.0))-.5);float e=smoothstep(.498,.492,max(g.x,g.y*1.0));float s=vn(p*vec2(3.,80.),80.);vec2 k=abs(abs(fract(p*vec2(1.,2.))-.5)-vec2(.3,.25))*vec2(2.4,1.2);float b=smoothstep(.018,.03,length(k));return e*(.5+.12*s+.25*fb(p,7.))*mix(.35,1.,b);}
 if(L==7){float x=p.x*12.,g=abs(fract(x)-.5);return smoothstep(.46,.36,g)*(.7+.08*vn(vec2(p.x*96.,p.y*4.+floor(x)*7.),96.));}
 if(L==8){return .3+.5*vn(p*96.,96.)+.25*vn(p*48.+5.,48.);}
 if(L==9){return .5+.06*vn(vec2(p.x*4.,p.y*220.),220.);}
 if(L==10){float r=floor(p.y*12.);vec2 q=vec2(p.x*5.+.5*mod(r,2.),p.y*12.);vec2 g=fract(q)-.5;g.x*=2.2;return smoothstep(.03,-.1,box(g,vec2(1.03,.43),.08))*(.7+.2*vn(p*40.,40.)+.1*h1(vec2(mod(floor(q.x),5.),r)));}
 if(L==11){vec2 c=floor(p*20.),g=fract(p*20.)-.5;return smoothstep(.02,-.04,box(g,vec2(.44),.06))*(.75+.25*h1(c));}
 if(L==12){return .5+.45*sin(p.x*6.28318*10.)*.5;}
 if(L==13){return .5+.04*vn(p*80.,80.);}
 if(L==14){return .5+.05*vn(p*130.,130.);}
 return .5;}
void C(vec2 p,out vec3 c,out float r){float f=fb(p+1.7,5.),g=vn(p*70.,70.);c=vec3(1);r=.8;
 if(L==0){c*=.9+.12*f+.03*g;r=.86;}
 else if(L==1){vec2 q=fract(p*8.)-.5;float d=length(q);c*=.84+.1*f+.14*smoothstep(.36,.3,d)*smoothstep(.0,.3,d)+.04*g;r=.42+.16*vn(p*9.,9.)+.1*step(.36,d);}
 else if(L==2){c*=.93+.06*f;r=.2;vec4 a=vo(p*52.,52.),b=vo(p*96.+.5,96.);float k=smoothstep(.06,.15,a.y)*step(.5,h1(a.zw+2.));vec3 t=h1(a.zw+5.)<.34?vec3(.56,.55,.53):h1(a.zw+5.)<.67?vec3(1.12):vec3(.9,.74,.64);c=mix(c,t*(.92+.16*h1(a.zw+9.)),k*.62);float m=smoothstep(.06,.18,b.y)*step(.6,h1(b.zw+1.));c=mix(c,vec3(h1(b.zw+4.)<.5?.68:1.1),m*.45*(1.-k));r+=.05*g;}
 else if(L==3){vec2 q=floor(p*8.),s=fract(p*8.)-.5;float e=smoothstep(.01,-.014,box(s,vec2(.478),.04));c=mix(vec3(.62,.61,.58),vec3(.95+.07*h1(q))*(.97+.05*f),e);r=mix(.85,.1+.06*h1(q+3.),e);}
 else if(L==4){float w=floor(p.y*8.);vec2 q=vec2(p.x*4.+.5*mod(w,2.),p.y*8.);vec2 i=vec2(mod(floor(q.x),4.),w),s=fract(q)-.5;s.x*=2.;float e=smoothstep(.014,-.02,box(s,vec2(.966,.466),.06));c=mix(vec3(.58,.57,.55),vec3(.93+.1*h1(i))*(.98+.04*f),e);r=mix(.85,.09+.07*h1(i+3.),e);}
 else if(L==5){vec2 s=fract(p*2.)-.5;float m=max(abs(s.x),abs(s.y)),h=length(fract(p*40.)-.5);c*=.95+.05*g;c*=1.-.7*smoothstep(.3,.2,h)*step(m,.44);c=mix(vec3(1.05),c,smoothstep(.492,.48,m));r=.92;}
 else if(L==6){c*=.72+.34*f+.07*g;vec2 k=abs(abs(fract(p*vec2(1.,2.))-.5)-vec2(.3,.25))*vec2(2.4,1.2);c*=mix(.5,1.,smoothstep(.016,.03,length(k)));vec2 s=abs(fract(p*vec2(1.,2.))-.5);c*=mix(.72,1.,smoothstep(.499,.49,max(s.x,s.y)));c*=.95+.1*smoothstep(.3,.7,vn(p*vec2(8.,2.),8.));r=.78;}
 else if(L==7){float x=p.x*12.,s=floor(x),q=abs(fract(x)-.5),w=vn(vec2(p.x*96.,p.y*5.+s*3.),96.),t=h1(vec2(s,3.));c*=(.78+.2*t+.2*w)*mix(.22,1.,smoothstep(.47,.4,q));c*=mix(vec3(1),vec3(1.08,.98,.86),t*.6);r=.52;}
 else if(L==8){c*=.72+.4*vn(p*96.,96.)*vn(p*48.+5.,48.)+.16*f;r=.97;}
 else if(L==9){c*=.86+.12*vn(vec2(p.x*4.,p.y*220.),220.)+.04*f;r=.3+.12*vn(vec2(p.x*4.,p.y*220.),220.);}
 else if(L==10){float w=floor(p.y*12.);vec2 q=vec2(p.x*5.+.5*mod(w,2.),p.y*12.),s=fract(q)-.5;s.x*=2.2;float e=smoothstep(.02,-.05,box(s,vec2(1.03,.43),.08));c*=mix(.74,.9+.12*h1(vec2(mod(floor(q.x),5.),w)),e)*(.95+.08*g);r=.7;}
 else if(L==11){vec2 i=floor(p*20.),s=fract(p*20.)-.5;float e=smoothstep(.02,-.02,box(s,vec2(.44),.06)),t=h1(i);c=mix(vec3(.8),vec3(.74+.36*t)*mix(vec3(1),vec3(.84,1.02,1.1),h1(i+7.)),e);r=mix(.8,.07+.1*t,e);}
 else if(L==12){c*=.9+.08*sin(p.x*62.8318)+.04*f;r=.45;}
 else if(L==13){c*=.94+.08*f;vec4 a=vo(p*48.,48.);float k=step(.55,h1(a.zw+2.))*smoothstep(.02,.08,a.y)*step(a.x,.36);c*=mix(1.,h1(a.zw+5.)<.5?.66:1.25,k*.7);r=.34+.1*vn(p*7.,7.);}
 else if(L==14){vec2 a=abs(fract(p*4.-.5)-.5),b=abs(fract(p-.5)-.5);float w=min(a.x,a.y)/4.,W=min(b.x,b.y);c*=.965+.05*f*f+.02*g;c*=1.-.1*smoothstep(.0024,.0012,w);c*=1.-.16*smoothstep(.0042,.0026,W);r=.9;}
 else{vec2 a=abs(fract(p-.5)-.5);float W=min(a.x,a.y);c=vec3(.5+.5*smoothstep(.014,.006,W));r=.25;}}
void main(){vec3 c;float r;if(P==0){C(u,c,r);o=vec4(sqrt(clamp(c*.8,0.,1.)),r);}else{float e=1./512.,h=H(u),x=H(u+vec2(e,0.)),y=H(u+vec2(0.,e));float k=L==1?5.:L==3||L==4||L==11?3.5:L==7||L==12?6.:L==10?5.:L==5?3.:L==8?1.6:2.2;vec2 a=abs(fract(u-.5)-.5);o=vec4(clamp(vec2(h-x,h-y)*k+.5,0.,1.),h,L==15?smoothstep(.014,.006,min(a.x,a.y)):0.);}}`;
/** собрать обе текстуры-стопки: цвет с шероховатостью и рельеф */
export function makeTex(R, size) {
  const S = new T.Scene, c = new T.Camera, mk = P => {
    const rt = new T.WebGLArrayRenderTarget(size, size, 16, { depthBuffer: false }), t = rt.texture; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); t.generateMipmaps = false; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter;
    const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: V, fragmentShader: F, uniforms: { L: { value: 0 }, P: { value: P } }, depthTest: false, depthWrite: false }), q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; S.add(q); for (let i = 0; i < 16; i++) { m.uniforms.L.value = i; R.setRenderTarget(rt, i); R.render(S, c) } S.remove(q); q.geometry.dispose(); m.dispose(); const g = R.getContext(), x = R.properties.get(t).__webglTexture; R.state.bindTexture(g.TEXTURE_2D_ARRAY, x); g.generateMipmap(g.TEXTURE_2D_ARRAY); R.state.unbindTexture(); return t // three умеет строить уменьшенные копии только для плоских целей
  }; const a = mk(0), n = mk(1); R.setRenderTarget(null); return { a, n }
}
/** средний цвет слоя — нужен при запекании отражённого света (цвет хранится с запасом ×0.8) */
export const LAV = [.97, .88, .88, .93, .92, .88, .86, .72, .82, .93, .87, .93, .92, .95, .96, .55];
