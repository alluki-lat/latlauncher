# Ищет кадры-вспышки: человечек медленно проходит проёмы яруса лицом и спиной, каждый кадр сравнивается с соседними.
# Вспышка — кадр, который непохож на оба соседних, хотя они похожи друг на друга. Такие кадры падают в OUT/flash-*.jpg.
#   python3 tools/still-back/test/flash.py [ярус 1–6, 6 — поле] [сколько проёмов] [зерно]
from playwright.sync_api import sync_playwright
import base64, math
from run import *
A=[int(x) for x in sys.argv[1:]]; T=(A[0] if A else 1)-1; N=A[1] if len(A)>1 else 24; SEED=A[2] if len(A)>2 else 1
JS='''([c,p,yaw,pit,dr,sp])=>{const X=SB.X.X,g=X.R.getContext(),w=X.w,h=X.h,F=[],b=()=>SB.G.by(SB.me).b,me=SB.G.by(SB.me);SB.G.chg=95;SB.G.tail=null;tp(c,p,yaw,pit);if(dr>=0)SB.W.ents[dr].o=1;window.SB_STOP=1;SB.setTool(0);for(let i=0;i<24;i++)SB.frame(1/60);
const sm=a=>{const o=[];for(let j=0;j<9;j++)for(let i=0;i<16;i++){const s=[0,0,0];let k=0;for(let y=j*h/9|0;y<((j+1)*h/9|0);y+=6)for(let x=i*w/16|0;x<((i+1)*w/16|0);x+=6){const q=(y*w+x)*4;s[0]+=a[q];s[1]+=a[q+1];s[2]+=a[q+2];k++}o.push(s.map(v=>v/k))}return o};
for(let i=0;i<30&&me.st==='ok';i++){SB.inp.jx=0;SB.inp.jy=sp;SB.frame(1/60);const a=new Uint8Array(4*w*h);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,a);F.push({c:b().c,p:b().p.map(v=>+v.toFixed(3)),a,g:sm(a)})}SB.inp.jy=0;window.SB_STOP=0;
const D=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v[0]-b[i][0])+Math.abs(v[1]-b[i][1])+Math.abs(v[2]-b[i][2]))),pic=a=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),m=x.createImageData(w,h);for(let y=0;y<h;y++)m.data.set(a.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);for(let i=3;i<m.data.length;i+=4)m.data[i]=255;x.putImageData(m,0,0);return c.toDataURL('image/jpeg',.85).split(',')[1]},out=[];
for(let i=1;i+1<F.length;i++){const k=Math.min(D(F[i].g,F[i-1].g),D(F[i].g,F[i+1].g))-D(F[i-1].g,F[i+1].g);if(k>40)out.push([F[i].c,F[i].p,Math.round(k),pic(F[i-1].a),pic(F[i].a),pic(F[i+1].a)])}return {n:new Set(F.map(f=>f.c)).size,out}}'''
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); p=b.new_context(viewport={'width':620,'height':300}).new_page(); watch(p); p.add_init_script(INI); p.goto(URL+f't=1&q=0&b=[2,4,1,1]&seed={SEED}'); ready(p); J=p.evaluate; J('SB.prof.top=4;void SB.play()'); p.wait_for_function("SB.mode==='game'&&!SB.busy&&SB.G",timeout=90000)
    J(f'SB.run.seed={SEED};SB.run.t={T};void SB.nextTier({T})'); p.wait_for_function('SB.busy'); p.wait_for_function("SB.W.kind!=='lobby'&&!SB.busy&&SB.G",timeout=180000)
    L=J('''()=>{const W=SB.W,ok=s=>s.to>=0&&s.ui===2&&s.s===1&&!s.n[1]&&!s.alt&&s.kind!=='win'&&(s.dr<0||!W.ents[s.dr].v[0]),q=W.slots.filter(s=>ok(s)&&W.slots[s.to].ui===2);return q.map(s=>({n:W.cells[s.c].n+' → '+W.cells[W.slots[s.to].c].n,f:!s.f||!W.slots[s.to].f,c:s.c,p:s.p,v:s.n,dr:s.dr}))}''')
    L.sort(key=lambda q:not q['f']); n=sum(q['f'] for q in L); R=L[n:]; k=max(1,len(R)/max(1,N-n)); L=L[:n]+[R[int(i*k)] for i in range(min(len(R),max(0,N-n)))]; bad=0; done=0
    for i,q in enumerate(L):
        v=q['v']; a=math.atan2(-v[0],-v[2]); off=(.18,-.2,.05)[i%3]; P=[q['p'][0]-v[0]*.3+v[2]*off,q['p'][1]+.01,q['p'][2]-v[2]*.3-v[0]*off]
        for back in (0,1):
            r=J(JS,[q['c'],P,a+(.36,-.4,0)[i%3]+back*math.pi,(-.05,.1,-.1)[i%3],q['dr'],.35 if back else -.35]); done+=r['n']>1
            for z in r['out']:
                bad+=1; print('✗ вспышка:',q['n'],'спиной' if back else 'лицом','комната',z[0],z[1],'сила',z[2])
                for j in range(3): open(f'{OUT}/flash-{bad}-{j}.jpg','wb').write(base64.b64decode(z[3+j]))
    print(f'ярус {T+1}: проёмов {len(L)}, проходов {done}, вспышек {bad}',p.errs[:3]); b.close()
sys.exit(1 if bad or p.errs else 0)
