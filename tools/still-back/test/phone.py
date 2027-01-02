# Телефон вертикально, картинка горизонтально: настоящие касания по физическому экрану. python3 tools/still-back/test/phone.py [ios]
# ios — как на айфоне: полного экрана и замка поворота нет, включена ветка iOS в общем блоке nozoom
from playwright.sync_api import sync_playwright
from run import *
fails=[]; IOS='ios' in sys.argv
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
def ok(t,v,x=''): print('✓' if v else '✗',t,x); v or fails.append(t)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); c=b.new_context(viewport={'width':390,'height':664},screen={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1,**({'user_agent':UA} if IOS else {})); p=c.new_page(); watch(p,'телефон')
    p.add_init_script(INI+"window.LK=[];Element.prototype.requestFullscreen=function(){LK.push('экран');return Promise.resolve()};try{Object.defineProperty(ScreenOrientation.prototype,'lock',{value:o=>(LK.push(o),Promise.resolve()),configurable:true})}catch(e){}")
    if IOS: p.add_init_script("delete Element.prototype.requestFullscreen;try{delete ScreenOrientation.prototype.lock}catch(e){};Object.defineProperty(navigator,'platform',{get:()=>'iPhone'})")
    p.goto(URL+'t=1&q=0&b=[1,2,1,1]&k=petl,bridge,back&seed=1'); ready(p); d=c.new_cdp_session(p); J=p.evaluate
    # виртуальная точка → физическая
    def ph(x,y): r,w=J('[VP.rot,VP.pw]'); return (w-y,x) if r else (x,y)
    def tch(k,P): d.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':q[0],'y':q[1],'id':i} for i,q in P]})
    def drag(a,e,n=8,hold=0,i=1):
        tch('touchStart',[(i,ph(*a))])
        for s in range(1,n+1): tch('touchMove',[(i,ph(a[0]+(e[0]-a[0])*s/n,a[1]+(e[1]-a[1])*s/n))]); p.wait_for_timeout(25)
        if hold: p.wait_for_timeout(hold)
        tch('touchEnd',[]); p.wait_for_timeout(120)
    def mid(s): return J("s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}",s)
    def tap(s,w=120): q=mid(s); tch('touchStart',[(1,q)]); p.wait_for_timeout(w); tch('touchEnd',[]); p.wait_for_timeout(260)
    ok('картинка повёрнута',J('[VP.rot,VP.w,VP.h].join()')=='1,664,390',J('[VP.rot,VP.w,VP.h].join()')); ok('ничего не вылезло за край',J('document.documentElement.scrollWidth<=390&&document.documentElement.scrollHeight<=664'))
    r=J("(()=>{const r=document.getElementById('app').getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round).join()})()"); ok('холст закрывает экран',r=='0,0,390,664',r)
    tap('#menu [data-k="cat"]'); ok('каталог открылся касанием',J('SB.UI.pg')=='cat'); ok('полный экран и поворот',J('LK.join()')==('' if IOS else 'экран,landscape'),J('LK.join()') or 'на айфоне нельзя, обошлось'); drag((200,300),(200,120)); y=J("document.querySelector('.cw').scrollTop"); ok('список едет за пальцем',y>120,y); p.wait_for_timeout(500); ok('и катится дальше',J("document.querySelector('.cw').scrollTop")>=y); tap('#menu .bk'); ok('назад',J('SB.UI.pg')=='main')
    tap('#menu [data-k="set"]'); q=J("(()=>{const r=document.querySelector('[data-r=vol]').getBoundingClientRect();return [r.left+r.width/2,r.top,r.height]})()"); tch('touchStart',[(1,(q[0],q[1]+q[2]*.8))]); tch('touchMove',[(1,(q[0],q[1]+q[2]*.25))]); tch('touchEnd',[]); ok('ползунок громкости',abs(J('SB.cfg.vol')-.25)<.08,J('SB.cfg.vol'))
    J("document.querySelector('#nick').focus()"); p.wait_for_timeout(200); ok('для имени картинка встала под клавиатуру',J('VP.rot')==0); J("document.querySelector('#nick').blur()"); p.wait_for_timeout(300); ok('и легла обратно',J('VP.rot')==1)
    tap('#menu [data-k="hz"][data-n="0"]'); ok('«Как держу»: вертикально',J('VP.rot+document.documentElement.className.includes("pt")')==1 and J('SB.cfg.hz')==0); tap('#menu [data-k="hz"][data-n="1"]'); ok('снова горизонтально',J('VP.rot')==1); tap('#menu .bk')
    tap('#menu [data-k="join"]'); p.wait_for_timeout(400); [tap(f'#menu [data-k="{k}"]',40) for k in ('A','B','del','7')]; ok('клавиатура кода',J("document.getElementById('code').value")=='A7',J("document.getElementById('code').value")); tap('#menu .bk')
    tap('#menu [data-a="play"]'); p.wait_for_function("SB.mode==='game'&&!SB.busy&&SB.G",timeout=90000); p.wait_for_timeout(1500); J('tp(0,[0,0,3],Math.PI,0)'); p.wait_for_timeout(300)
    drag((110,300),(110,240),hold=900); z=J('SB.G.P[0].b.p'); ok('левый палец вверх — идёт вперёд',z[2]>3.6 and abs(z[0])<.3,[round(v,2) for v in z]); J('tp(0,[0,0,5],Math.PI,0)'); drag((110,300),(170,300),hold=900); z=J('SB.G.P[0].b.p'); ok('вправо — идёт вправо',z[0]<-.5 and abs(z[2]-5)<.4,[round(v,2) for v in z])
    J('tp(0,[0,0,3],Math.PI,0)'); drag((420,200),(520,200)); y=J('SB.G.P[0].b.yaw'); ok('правый палец вправо — взгляд вправо',3.14159-y>.3,round(y,2)); drag((480,160),(480,220)); ok('вниз — взгляд вниз',J('SB.G.P[0].b.pit')<-.1,round(J('SB.G.P[0].b.pit'),2))
    tch('touchStart',[(1,ph(110,300))]); tch('touchMove',[(1,ph(110,240))]); tch('touchStart',[(1,ph(110,240)),(2,ph(460,200))]); J('tp(0,[0,0,3],Math.PI,0)')
    for s in range(8): tch('touchMove',[(1,ph(110,240)),(2,ph(460+s*8,200))]); p.wait_for_timeout(60)
    z=J('[SB.G.P[0].b.p[2],SB.G.P[0].b.yaw]'); tch('touchEnd',[]); ok('два пальца сразу: идёт и смотрит',z[0]>3.2 and 3.14159-z[1]>.15,[round(v,2) for v in z]); p.wait_for_timeout(300); ok('отпустил — стоит',J('SB.inp.jx===0&&SB.inp.jy===0'))
    J('tp(0,[0,0,3],Math.PI,0)'); q=mid('#bj'); tch('touchStart',[(1,q)]); p.wait_for_timeout(260); h=J('SB.G.P[0].b.p[1]'); tch('touchEnd',[]); ok('прыжок',h>.08,round(h,2)); tap('#tools [data-n="2"]'); ok('выбрал гайку',J("document.querySelector('#tools [data-n=\"2\"]').className").startswith('on')); tap('#ba'); ok('бросил гайку',J('SB.G.bl.length')==1); tap('#bk'); ok('«Обернись!»',J('SB.G.P[0].em')=='back'); tap('#bt'); ok('фразы открылись',J('SB.UI.wheel')==1); tap('#wheel [data-e="yes"]'); ok('сказал «Да»',J('SB.G.P[0].em')=='yes' and J('SB.UI.wheel')==0)
    J('SB.run.t=0;void SB.nextTier(0)'); p.wait_for_function('SB.busy'); p.wait_for_function("SB.W.kind==='tier'&&!SB.busy&&SB.G",timeout=90000); p.wait_for_timeout(2500); J('SB.G.unlock(SB.W.ch[0]);face(SB.W.ch[0].pad,1.4)'); p.wait_for_timeout(600); ok('большая кнопка стала рукой',J("document.getElementById('ba').classList.contains('act')"))
    # экран в игре не должен пересобираться сам: иначе печать на знаке играет по кругу, а касания теряются
    J("window.MU=0;window.AS=0;const o=new MutationObserver(l=>{MU+=l.filter(m=>[...m.addedNodes].some(n=>n.nodeType===1)).length});for(const i of['tl','tr','tools','btn'])o.observe(document.getElementById(i),{childList:true,subtree:true});document.addEventListener('animationstart',e=>{if(e.animationName==='stamp')AS++},true)"); p.wait_for_timeout(1500); ok('экран не пересобирается сам',J('MU')==0,J('MU')); q=mid('#ba'); tch('touchStart',[(1,q)]); v=wait(lambda:J('SB.G.sg')==1,20); tch('touchEnd',[]); ok('держал кнопку — знак повешен',v); p.wait_for_timeout(900); J('void(SB.G.chg=71)'); p.wait_for_timeout(900); J('void(SB.G.chg=64)'); p.wait_for_timeout(900); ok('знак впечатался один раз',J('AS')==1,J('AS')); ok('заряд в полоске',J("document.querySelector('#hch rect').style.transform")=='scaleX(0.64)' and J("document.querySelector('#hch span+span').textContent")=='64%')
    # сквозь проём посреди комнаты издалека видно то же, что и вблизи: ни фальшивой двери, ни бесконечной трубы
    for n,t,a,z in (('из киоска','внутри киоска',5,1),('из трубы','длинная труба',9,1.5)):
        P=[]
        for m in (a,z): J('([n,z])=>{SB.G.chg=90;tp(SB.W.cells.find(c=>c.n===n).i,[0,0,z],0,.05)}',[t,m]); p.wait_for_timeout(700); P.append(J("new Promise(r=>requestAnimationFrame(()=>{const X=SB.X.X,g=X.R.getContext(),a=new Uint8Array(4*36);g.readPixels((X.w>>1)-3,(X.h>>1)-3,6,6,g.RGBA,g.UNSIGNED_BYTE,a);const m=[0,0,0];for(let i=0;i<144;i++)if(i%4<3)m[i%4]+=a[i]/36;r(m.map(Math.round))}))"))
        ok('вид '+n,max(abs(x-y) for x,y in zip(*P))<45 and sum(P[0])>120,P)
    tap('#tr [data-h="plan"]'); ok('план',J('SB.UI.win')=='plan'); tap('#wins .bk'); ok('закрыт',J('SB.UI.win')=='')
    p.set_viewport_size({'width':844,'height':340}); p.wait_for_timeout(700); ok('повернули телефон — поворот снят',J('[VP.rot,VP.w,VP.h].join()')=='0,844,340',J('[VP.rot,VP.w,VP.h,SB.X.X.w,SB.X.X.h].join()')); J('tp(SB.W.hall.i,[2,0,6],0,0)'); drag((460,160),(540,160)); ok('взгляд слушается и так',J('SB.G.P[0].b.yaw')<-.2,round(J('SB.G.P[0].b.yaw'),2)); ok('без ошибок',not p.errs,p.errs[:3]); b.close()
print('ПРОВАЛЫ: '+', '.join(fails) if fails else 'телефон в порядке'); sys.exit(1 if fails else 0)
