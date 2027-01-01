# Обложка: кадр из игры в двойном размере, потом уменьшаем до 960 на 594. python3 tools/still-back/test/cover.py [черновик]
from playwright.sync_api import sync_playwright
from PIL import Image
from run import *
DR=len(sys.argv)>1
JS="""()=>{window.SB_STOP=1;const S=SB,G=S.G,W=S.W,V=S.V,X=S.X,h=W.ch.find(c=>c.k==='back'),c=h.e.wav.c;
const P=[[2,'Лёва',{col:1,hat:'cone'},-1.02,21.35,6.2,-.1],[3,'Ося',{col:4,hat:'helm'},.95,20.5,5.4,.1],[4,'Мия',{col:2,hat:'phones'},-2.35,19.3,5.8,-.2]];
for(const [id,nick,look,x,z,v,y] of P){if(!G.by(id))G.add({id,nick,look});const q=G.by(id);G.free(q);Object.assign(q.b,{c,p:[x,0,z],yaw:Math.PI+y,pit:0,u:2,s:1,vx:0,vy:0,vz:v,gr:1,sp:v})}
const me=G.by(1);G.free(me);Object.assign(me.b,{c,p:[2.35,0,18.9],yaw:Math.PI+.16,vx:0,vy:0,vz:5,gr:1});me.look={col:0,hat:'no'};
const w=h.e.wav;w.v[0]=15.9;w.v[1]=1;w.v[2]=2;
const sg=V.quadSign('start',2.7,.425,{uEm:.62}),g=new X.T.Group;g.matrixAutoUpdate=false;g.matrix.makeTranslation(.12,2.86,18.1);const bk=V.glyphQ('arrow',.01,.01,'#0b7a4b');g.add(sg);V.add(c,g);for(const k of[-1,1]){}
for(let i=0;i<70;i++){w.v[0]=15.9;w.v[1]=1;if(i===30)G.by(3).b.vz=3.1;if(i===44)G.by(3).b.vz=5.4;if(i===36)G.by(4).b.vz=8;if(i===46)G.by(4).b.vz=5.8;V.update(1/30,G,0)}
X.fovSet(58);const cam=S.camM({u:2,yaw:-.06,pit:.045,s:1,p:[0,0,0],c},[-.3,1.12,24.3]);const a=.035,C=Math.cos(a),D=Math.sin(a),m=cam.slice();for(let i=0;i<3;i++){m[i]=cam[i]*C+cam[4+i]*D;m[4+i]=-cam[i]*D+cam[4+i]*C}
X.U.uT.value=3.2;const r=S.tree(W,c,m,X.X.tx,X.X.ty,S.open,{max:30});Object.assign(X.X.fx,{flat:0,warp:0,dark:0,ch:0,fade:1});X.render(r)}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); W,H=(960,594) if DR else (1920,1188); p=b.new_page(viewport={'width':W,'height':H}); watch(p); p.add_init_script(INI); p.goto(URL+'t=1&q=2&seed=12&k=back,petl,bridge'+('&b=[8,24,3,2]' if DR else '')); ready(p); p.evaluate('()=>{SB.play()}'); p.wait_for_function("SB.mode==='game'&&!SB.busy&&SB.G",timeout=300000); p.evaluate('()=>{SB.nextTier(0)}'); p.wait_for_function('SB.busy'); p.wait_for_function("SB.W.kind==='tier'&&!SB.busy&&SB.G",timeout=560000)
    p.evaluate("()=>{document.getElementById('hud').style.display='none'}"); p.evaluate(JS); f=f'{OUT}/cover.png'; p.screenshot(path=f); b.close()
i=Image.open(f).convert('RGB'); i=i if DR else i.resize((960,594),Image.LANCZOS); i.save(f'{OUT}/cover.jpg' if DR else os.path.join(ROOT,'games/still-back/icon.jpg'),quality=90); print('готово',i.size)
