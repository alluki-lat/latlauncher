# рендер листа моделей из glb тем же материалом и углом камеры, что в игре: python3 view.py файл.glb out.jpg [кадр] [имена] [zoom]
import sys,os,json
from playwright.sync_api import sync_playwright
import mimetypes
GD=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../games/medieval/')
H='''<!doctype html><body style="margin:0;background:#4c7a34"><canvas id=c></canvas><script type=module>
import * as THREE from './ep/three.module.min.js';import {GLTFLoader} from './ep/GLTFLoader.js';import {objMat,SE,CE} from './ep/util.js';
const A=__ARGS__;const W=A.w,HH=A.h;const r=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true});r.setSize(W,HH);r.toneMapping=THREE.CustomToneMapping;r.toneMappingExposure=1.0;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
const s=new THREE.Scene();s.background=new THREE.Color(0x4c7a34);const e=new THREE.Scene();e.add(new THREE.Mesh(new THREE.SphereGeometry(50,24,16),new THREE.ShaderMaterial({side:1,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=mix(vec3(.62,.72,.82),vec3(.16,.34,.70),pow(max(n.y,0.),.6));c=mix(c,vec3(.2,.24,.13),smoothstep(.02,-.18,n.y));float s=max(dot(n,normalize(vec3(-.62,.95,.42))),0.);c+=vec3(1.,.86,.62)*(pow(s,6.)*.55+pow(s,90.)*7.);gl_FragColor=vec4(c,1.);}'})));s.environment=new THREE.PMREMGenerator(r).fromScene(e,.02).texture;
const L=[];for(const F of A.f.split(',')){const g=await new GLTFLoader().loadAsync('./'+F+'?'+Math.random());g.scene.traverse(o=>{if(o.isMesh&&(!A.n||A.n.includes(o.name)))L.push(o)})}
const col=A.cols||Math.ceil(Math.sqrt(L.length*W/HH)),row=Math.ceil(L.length/col),cam=new THREE.OrthographicCamera(-1,1,1,-1,1,9000);const m=objMat({team:A.team||0x3b8cff,rim:.25,side:A.ds?2:0,fol:A.ds});
let mx=0;const it=L.map(o=>{const geo=o.geometry;const h=new THREE.Mesh(geo,m);if(o.isSkinnedMesh)h.scale.setScalar(1/320);else h.scale.copy(o.scale);h.updateMatrixWorld();const b=new THREE.Box3().setFromObject(h);const z=b.getSize(new THREE.Vector3());mx=Math.max(mx,z.x,z.z*SE+z.y*CE);return[h,b,o.name]});
const S=A.fit?0:mx*1.12;it.forEach(([h,b],i)=>{h.castShadow=h.receiveShadow=true;h.rotation.set(-(A.tilt||0),(A.ry||0)+(A.spin?i*A.spin:0),0,'XYZ');const c=b.getCenter(new THREE.Vector3());let k=1;if(A.fit){const z=b.getSize(new THREE.Vector3());k=mx/Math.max(z.x,z.z*SE+z.y*CE)}h.scale.multiplyScalar(k);const u=mx*(A.gap||1.12);h.position.set((i%col+.5)*u-(A.ry||A.spin?0:c.x*k),0,((i/col|0)+.62)*u/SE);s.add(h)});
const u=mx*(A.gap||1.12);const sun=new THREE.DirectionalLight(0xffe2b0,3.6);const cx=col*u/2,cz=row*u/2/SE;sun.target.position.set(cx,0,cz);sun.position.set(cx-620*u/100,950*u/100,cz+420*u/100);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);const R=Math.max(col,row)*u*.8;Object.assign(sun.shadow.camera,{left:-R,right:R,top:R,bottom:-R,near:1,far:3000*u/100});sun.shadow.normalBias=.3;s.add(sun,sun.target,new THREE.HemisphereLight(0xa9c8ff,0x4d5a2c,1.15));
const gm=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x4c7a34,roughness:1}));gm.receiveShadow=true;s.add(gm);
const asp=W/HH;let hw=col*u/2,hh=row*u/2;if(hw/hh>asp)hh=hw/asp;else hw=hh*asp;Object.assign(cam,{left:-hw,right:hw,top:hh,bottom:-hh});cam.position.set(cx,3000*SE,cz+3000*CE);cam.lookAt(cx,0,cz);cam.updateProjectionMatrix();r.render(s,cam);window.OK=it.map(q=>q[2]);
</script>'''
def run(f,out,w=1600,h=900,**k):
    a=dict(f=f,w=w,h=h,**k)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_page(viewport=dict(width=w,height=h));lg=[];pg.on('console',lambda m:lg.append(m.text));pg.on('pageerror',lambda e:lg.append(str(e)))
        def r(rt):
            u=rt.request.url[len('http://v.local/'):].split('?')[0]
            if u=='v.html':return rt.fulfill(status=200,body=H.replace('__ARGS__',json.dumps(a)),headers={'content-type':'text/html'})
            q=GD+u
            if os.path.isfile(q):return rt.fulfill(status=200,body=open(q,'rb').read(),headers={'content-type':'text/javascript' if q.endswith('.js') else 'application/octet-stream'})
            rt.fulfill(status=404,body='')
        pg.route('**/*',r);pg.goto('http://v.local/v.html')
        try:pg.wait_for_function('window.OK',timeout=60000);print(pg.evaluate('OK'))
        except Exception as e:print('НЕТ',lg[:6])
        else:
            if lg:print(lg[:4])
        pg.screenshot(path=out,type='jpeg',quality=90);b.close()
if __name__=='__main__':
    k=json.loads(sys.argv[3]) if len(sys.argv)>3 else {};run(sys.argv[1],sys.argv[2],**k)
