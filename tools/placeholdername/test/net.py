# Онлайн втроём через свой сервер комнат. Один раз рядом: npm i peer@1 (в любой папке), потом
#   PEER=/папка/с/node_modules python3 tools/placeholdername/test/net.py
import os, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright
from run import srv, PORT, OUT, ARGS
peer=os.environ.get('PEER') or sys.exit('укажи PEER: папку, где установлен peer@1'); js=os.path.join(tempfile.mkdtemp(),'s.cjs'); open(js,'w').write("const{PeerServer}=require('peer');PeerServer({port:9123,path:'/',host:'127.0.0.1'})"); sp=subprocess.Popen(['node',js],env={**os.environ,'NODE_PATH':os.path.join(peer,'node_modules') if os.path.isdir(os.path.join(peer,'node_modules')) else peer},stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT); time.sleep(1.2)
INI="window.PH_PEER={host:'127.0.0.1',port:9123,path:'/',secure:false,config:{iceServers:[]}};"
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS+['--disable-features=WebRtcHideLocalIpsWithMdns','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling'])
def page(name,q='t=1&q=0',nick='',ls=None,w=640,h=360):
    c=b.new_context(viewport={'width':w,'height':h}); c.add_init_script(INI+(f"if(!localStorage.getItem('ph.cfg'))localStorage.setItem('ph.cfg',JSON.stringify({{nick:'{nick}',hint:0}}));" if nick else '')); p=c.new_page(); p.nm=name
    p.on('pageerror',lambda e:print('  [ERR '+name+']',str(e)[:600],(e.stack or '')[:500])); p.on('console',lambda m:print('  ['+name+' '+m.type+']',m.text[:300]) if m.type in('error','warning') and 'GPU stall' not in m.text and '404' not in m.text and 'Failed to load resource' not in m.text else None)
    p.goto('http://127.0.0.1:'+str(PORT)+'/games/placeholdername/index.html?'+q); t=time.time()
    while time.time()-t<60 and not p.evaluate("window.PH&&PH.mode!=='load'"): time.sleep(.2)
    # рисуем редко: проверяем связь, а не картинку
    p.evaluate("()=>{const R=PH.X.R,r=R.render;PH._r=r;R.render=()=>{};PH.vis=()=>{R.render=r;PH.run(.016);R.render=()=>{}}}"); return p
def ev(p,js): return p.evaluate("()=>{const G=PH.G,p=G&&G.by(PH.me),W=G&&G.W,K=PH.K;"+js+"}")
def wait(f,t=12,s=.2):
    a=time.time()
    while time.time()-a<t:
        r=f()
        if r: return r
        time.sleep(s)
    return None
def shot(p,n): p.evaluate("()=>PH.vis()"); p.screenshot(path=f'{OUT}/{n}.jpg',type='jpeg',quality=90)
def done(): 
    b.close(); pw.stop(); sp.terminate()
h=page('host',nick='Хозяин'); g=page('guest',nick='Гость')
h.click('#menu [data-a="tab"][data-k="f"]'); h.click('#menu [data-a="open"]'); code=wait(lambda:h.evaluate("()=>PH.room&&PH.room.on&&PH.room.code"))
g.evaluate("(c)=>{PH.join(c)}",code); wait(lambda:g.evaluate("()=>PH.crew().length===2")); print('цвета',h.evaluate("()=>PH.crew().map(c=>c.look.col)"))
h.evaluate("()=>PH.play()"); wait(lambda:g.evaluate("()=>PH.mode==='game'"))
ev(h,"Object.assign(G.wh.mat,{m:20,w:20,s:20,k:3,a:3});G.wh.sp.b=60;G.wh.el.l=G.wh.el.g=G.wh.el.v=80;G.dt_.wh=1;const n=PH.math.step(W.lotC[0],PH.math.anyT(W.lotC[0]),10/W.R);G.act(PH.me,'build',{k:'seed',n,yaw:0});for(let i=0;i<W.I.nc;i++)if(G.dist(W.cn(i),W.lotC[0])<16){G.g[i]=1;G.gc.add(i)}"); time.sleep(2.5)
print('--- поздний вход по ссылке'); q=page('late','t=1&q=0&r='+code,nick='Опоздавший'); print(wait(lambda:q.evaluate("()=>PH.mode==='game'&&[PH.me,PH.G.P.map(p=>p.nick+':'+p.look.col),PH.G.B.map(b=>b.k)]"))); time.sleep(1.5)
print('зелень хост/гость/поздний',[ev(x,"return G.g.reduce((a,b)=>a+b,0).toFixed(1)") for x in (h,g,q)],'время',[ev(x,"return G.t.toFixed(1)") for x in (h,g,q)])
print('--- опасный груз: гость берёт, передаёт хосту'); ev(h,"G.I.push({id:900,k:'k',n:window.QQ=PH.math.step(W.lotC[0],PH.math.anyT(W.lotC[0]),-22/W.R),r:W.ground(window.QQ),sb:100,by:0});G.dt_.it=1;p.n=PH.math.step(window.QQ,PH.math.anyT(window.QQ),.9/W.R);p.r=W.ground(p.n)"); ev(g,"const q=PH.math.step(W.lotC[0],PH.math.anyT(W.lotC[0]),-22/W.R);p.n=PH.math.step(q,PH.math.anyT(q),-1.2/W.R);p.r=W.ground(p.n)"); time.sleep(.8)
print('гость видит',ev(g,"return [G.I.map(i=>i.k),PH.ctx&&PH.ctx.t]")); ev(g,"PH.ctx&&PH.ctx.go()"); time.sleep(.7); print('несёт',ev(h,"return [G.P.map(p=>p.carry),G.I.map(i=>i.by)]"),ev(g,"return [p.carry,PH.ctx&&PH.ctx.t,p.rad]")); ev(g,"PH.ctx.go()"); time.sleep(.7); print('передал',ev(h,"return G.P.map(p=>p.carry)"),ev(g,"return [G.P.map(p=>p.carry),p.carry]"))
print('--- упал и подняли'); ev(h,"G.act(PH.me,'drop',{});G.I=[];G.dt_.it=1;const q=G.P[1];p.n=PH.math.step(q.n,PH.math.anyT(q.n),1.6/W.R);p.r=W.ground(p.n);G.hurt(q,500,'air')"); time.sleep(.6); print('гость',ev(g,"return [p.st,p.t]"),'хост',ev(h,"return [PH.ctx&&PH.ctx.t]")); shot(g,'nc1'); h.evaluate("()=>{PH.key.KeyE=1;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))}"); time.sleep(3.2); print('после',ev(h,"return G.P.map(p=>p.st)"),ev(g,"return [p.st,p.hp]")); h.evaluate("()=>dispatchEvent(new KeyboardEvent('keyup',{code:'KeyE'}))")
print('--- гость погиб и возродился'); ev(h,"G.hurt(G.P[1],500,'air');G.P[1].t=.3"); time.sleep(1); print(ev(g,"return p.st")); ev(h,"G.P[1].t=.3"); time.sleep(1.2); print(ev(g,"return [p.st,p.hp,G.dist(p.n,W.lotC[0]).toFixed(1)]"),ev(h,"return G.dist(G.P[1].n,W.lotC[0]).toFixed(1)"))
print('--- поздний ушёл'); q.evaluate("()=>PH.room.close()"); time.sleep(1.2); print(ev(h,"return G.P.map(p=>p.nick)"),ev(g,"return G.P.map(p=>p.nick)"))
print('--- победа: все на борту'); ev(h,"for(const x of G.H)x.st=0;G.block();for(let i=0;i<W.I.nc;i++){G.g[i]=1;G.gc.add(i)}G.rk=4;W.tower(1);G.dt_.gm=1"); time.sleep(3.5); print('зелень',ev(g,"return [G.pc,G.done,G.rk]"))
for x in (h,g): ev(x,"p.n=PH.math.step(W.pad,PH.math.anyT(W.pad),4/W.R);p.r=W.ground(p.n)")
time.sleep(.6); print([ev(x,"return [PH.ctx&&PH.ctx.t,PH.UI.win,PH.UI.wheel,p.st,G.ph,G.rk,G.done,G.dist(p.n,W.pad).toFixed(1),PH.K.om,PH.UI.pl,p.carry,G.on]") for x in (h,g)]); ev(g,"PH.ctx.go()"); time.sleep(.6); print('на борту',ev(h,"return [G.on,G.ph]")); shot(g,'nc2'); ev(h,"PH.ctx.go()"); time.sleep(1); print('фаза',ev(h,"return G.ph"),ev(g,"return G.ph")); time.sleep(4); shot(g,'nc3')
print('конец',wait(lambda:g.evaluate("()=>PH.G.ph==='end'&&PH.UI.win"),40),h.evaluate("()=>[PH.G.ph,PH.UI.win]")); time.sleep(3); shot(g,'nc4'); print('деньги',[x.evaluate("()=>[PH.prof.cr,PH.prof.st.wins,Object.keys(PH.prof.badges)]") for x in (h,g)])
print('--- хост вернулся в лобби'); h.click('#wins [data-a="home"]'); time.sleep(1); print('хост',h.evaluate("()=>[PH.mode,PH.crew().length]"),'гость',g.evaluate("()=>[PH.mode,PH.UI.win,PH.crew().length]")); g.click('#wins [data-a="home"]'); time.sleep(.8); print('гость',g.evaluate("()=>[PH.mode,PH.crew().map(c=>c.nick)]")); shot(g,'nc5')
print('--- второй контракт'); h.evaluate("()=>PH.play()"); print(wait(lambda:g.evaluate("()=>PH.mode==='game'&&[PH.me,PH.G.P.map(p=>p.nick),PH.G.t.toFixed(1),PH.G.pc]"))); time.sleep(1)
print('--- хост вышел в меню посреди контракта'); h.evaluate("()=>PH.save()"); ev(h,"PH.key.Escape=0;dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}))"); time.sleep(.4); print(h.evaluate("()=>PH.UI.win")); h.click('#wins [data-a="quit"]'); time.sleep(1); print('хост',h.evaluate("()=>[PH.mode,PH.crew().map(c=>c.nick)]"),'гость',g.evaluate("()=>[PH.mode,PH.crew().map(c=>c.nick)]")); h.evaluate("()=>PH.play(1)"); print('третий заход',wait(lambda:g.evaluate("()=>PH.mode==='game'&&[PH.me,PH.G.P.map(p=>p.nick)]")))
print('--- хост ушёл'); h.close(); t=time.time(); print(wait(lambda:g.evaluate("()=>PH.mode==='menu'"),22,.5),round(time.time()-t,1),g.evaluate("()=>document.getElementById('je')&&document.getElementById('je').textContent")); shot(g,'nc6')
done()
