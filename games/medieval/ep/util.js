import * as THREE from './three.module.min.js';
// тональная кривая Khronos Neutral: сочные цвета без «выбеливания»
THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 CustomToneMapping(vec3 c){c*=toneMappingExposure;const float S=.76,D=.18;float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<S)return c;float d=1.-S,n=1.-d*d/(p+d-S);c*=n/p;return mix(c,vec3(n),1.-1./(D*(p-n)+1.));}`);
export const PITCH=56*Math.PI/180,SE=Math.sin(PITCH),CE=Math.cos(PITCH);
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const rng=s=>()=>(s=s*16807%2147483647)/2147483647;
const PN=(()=>{const r=rng(91),a=new Float32Array(65536);for(let i=0;i<65536;i++)a[i]=r();return a})();
export function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),u0=x-xi,v0=y-yi,u=u0*u0*(3-2*u0),v=v0*v0*(3-2*v0),g=(a,b)=>PN[(a&255)+((b&255)<<8)];return lerp(lerp(g(xi,yi),g(xi+1,yi),u),lerp(g(xi,yi+1),g(xi+1,yi+1),u),v)}
export const fbm=(x,y,o=4)=>{let s=0,a=1,t=0;for(let i=0;i<o;i++){s+=vn(x,y)*a;t+=a;a*=.5;x=x*2.03+17.1;y=y*2.03+9.7}return s/t};
export const seg=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)};
export const U={time:{value:0},hero:{value:new THREE.Vector4(0,0,0,0)}};
// общий материал моделей: цвет в вершинах (sRGB), a = AO, _ex = (металл, шероховатость, свечение, цвет команды)
export function objMat(o={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,envMapIntensity:o.env??1,side:o.side||THREE.FrontSide,transparent:!!o.transparent,opacity:o.opacity??1});
  const team={value:new THREE.Color(o.team??0xffffff)},glow={value:o.glow??1},rim={value:new THREE.Vector4(1,.93,.78,o.rim??.0)},flash={value:0};m.userData={team,glow,rim,flash};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uTime:U.time,uHero:U.hero,uTeam:team,uGlow:glow,uRim:rim});
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 _ex;varying vec4 vEx;varying vec3 vWp;varying float vBz;uniform float uTime;
${o.sway?'uniform vec4 uHero;':''}`).replace('#include <begin_vertex>',`#include <begin_vertex>
vEx=_ex;
#ifdef USE_INSTANCING
vec3 ip=instanceMatrix[3].xyz;vBz=ip.z;
${o.sway?`{float h=max(position.y,0.);float w=sin(uTime*1.5+ip.x*.013+ip.z*.017)+.5*sin(uTime*2.7+ip.x*.031);float a=${o.sway.toFixed(5)}*h*h;transformed.x+=w*a;transformed.z+=cos(uTime*1.2+ip.z*.02)*a*.5;
transformed+=normal*sin(uTime*3.1+position.x*.35+position.y*.22+ip.x)*${(o.flut||0).toFixed(3)};}`:''}
#else
vBz=modelMatrix[3].z;
#endif`).replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
{vec4 wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;
#endif
vWp=(modelMatrix*wp).xyz;}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vEx;varying vec3 vWp;varying float vBz;uniform vec3 uTeam;uniform float uGlow;uniform vec4 uRim;uniform vec4 uHero;`)
    .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
${o.fade?`if(vBz>uHero.z+4.&&uHero.w>0.){vec2 q=vec2(vWp.x-uHero.x,(vWp.z-uHero.z)*${SE.toFixed(5)}-(vWp.y-uHero.y)*${CE.toFixed(5)});float f=smoothstep(uHero.w*${(.62*o.fade).toFixed(3)},uHero.w*${(1.25*o.fade).toFixed(3)},length(q));
float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(f<n*.96+.02&&f<.985)discard;}`:''}`)
    .replace('#include <color_fragment>',`vec3 vc=pow(vColor.rgb,vec3(2.2));float lum=dot(vc,vec3(.3,.55,.15));diffuseColor.rgb*=mix(vc,uTeam*(.25+lum*1.5),vEx.w);${o.tint?'diffuseColor.rgb*=vec3('+o.tint+');':''}
#ifdef USE_INSTANCING_COLOR
#endif`)
    .replace('#include <normal_fragment_begin>',o.fol?'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;':'#include <normal_fragment_begin>')
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=max(vEx.y,.06);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vEx.x;')
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vEx.z*uGlow*1.5;')
    .replace('#include <aomap_fragment>',`{float ao=vColor.a;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao;reflectedLight.directDiffuse*=mix(.55,1.,ao);}`)
    .replace('#include <opaque_fragment>',`{float rf=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=uRim.rgb*uRim.w*rf*(.35+.65*saturate(normal.y+.2));}
#include <opaque_fragment>`);
    };
  m.customProgramCacheKey=()=>'obj'+JSON.stringify([o.sway,o.flut,o.fade,o.tint,o.side,o.fol]);return m}
