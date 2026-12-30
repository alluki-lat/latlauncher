# Осколки — партия по сети между двумя окнами: python3 net.py room|link|random|friend [reload draw rematch late nortc deny]
# Один раз поставь сервер: npm install в этой папке. nortc — без прямого канала, ходы идут через сервер приглашений. deny — база не даёт записать рейтинг
import sys,time,subprocess,json,pathlib,urllib.request; from browser import serve,chrome,local,URL
mode=sys.argv[1] if len(sys.argv)>1 else 'room'
fake=subprocess.Popen(['node',str(pathlib.Path(__file__).with_name('fake.cjs'))],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
srv=serve(); GATE='0a83526b99233badb09205a2b6ad0edbb40fb22596bf6523a9b08c74d1843042'
ICE = "{iceServers:[],iceTransportPolicy:'relay'}" if 'nortc' in sys.argv else '{iceServers:[]}'
def ini(uid,login,acc=1): return f"""window.OSK_TEST=1;window.OSK_PEER={{host:'127.0.0.1',port:9123,path:'/',secure:false,config:{ICE}}};window.OSK_DOC='http://127.0.0.1:9200/docs';window.OSK_HOSTED=1;
if(!localStorage.getItem('lat.gate')){{localStorage.setItem('lat.gate','{GATE}');localStorage.setItem('medieval-acc',JSON.stringify({{uid:'{uid}',login:'{login}',nick:'{login}',verified:true,it:'T',rt:'R',exp:Date.now()+9e8}}))}}"""
pw,b=chrome()
errs=[]
def page(uid,login,q=''):
    c=b.new_context(viewport={'width':420,'height':720}); local(c); c.add_init_script(ini(uid,login)); p=c.new_page(); p.on('pageerror',lambda e:(print('  [ОШИБКА]',login,str(e)[:500]),errs.append(str(e)))); p.on('console',lambda m:print('  ['+m.type+']',login,m.text[:300]) if m.type in('error','warning') and not any(x in m.text for x in('GPU','swiftshader','404','GL','favicon','409','ERR_')) else None); p.goto(URL+q); p.wait_for_function('window.OSK_OK',timeout=120000); p.evaluate("()=>{const G=OSK.gfx; G.draw=()=>{}; G.st.render=()=>{}; G.speed=6; const t=G.tick.bind(G); }"); return p
A=page('U1','null_zxc'); B=page('U2','stariy_bog'); ok=lambda n,v:print(('✓ ' if v else '✗ ')+n) or v
def until(p,j,t=20):
    e=time.time()+t
    while time.time()<e:
        try:
            v=p.evaluate(j)
            if v: return v
        except Exception as x: pass
        time.sleep(.15)
    return None
def play(p,mv,buy=None):  # ход через настоящий интерфейс партии
    until(p,"()=>OSK.match&&OSK.match.act()",25)
    if buy: p.evaluate("([i,k])=>{const M=OSK.match;M.pickup(i);M.choose(k);return M.buy(k)}",buy); until(p,"()=>OSK.match.act()",15)
    r=p.evaluate("""([f,t])=>{const M=OSK.match,s='abcdefgh',q=n=>s.indexOf(n[0])+(+n[1]-1)*8;if(!M.act())return 'busy '+JSON.stringify([M.busy,!!M.res,M.g.s,M.me]);M.pickup(q(f));if(!M.tg.has(q(t)))return 'no target';M.tap(q(t),-1);return ''}""",mv.split('-'))
    if r: print('   ход',mv,r); 
same=lambda:A.evaluate("()=>OSK.match.g.key()")==B.evaluate("()=>OSK.match.g.key()")
elo=lambda p:p.evaluate("()=>[OSK.cloud.me.r,OSK.cloud.me.g,OSK.cloud.me.w,OSK.cloud.me.l]")
if mode=='room':
    A.evaluate("()=>{OSK.cfg.rated=1;OSK.cfg.tc=1;OSK.net.room()}"); ok('комната открыта',until(A,"()=>document.getElementById('rst')?.textContent.includes('открыта')")); code=A.evaluate("()=>document.querySelector('.code').textContent"); print('  код',code)
    B.evaluate(f"()=>OSK.net.join('{code}')")
elif mode=='link':
    A.evaluate("()=>{OSK.cfg.rated=1;OSK.cfg.tc=1;OSK.net.room()}"); until(A,"()=>document.getElementById('rst')?.textContent.includes('открыта')"); code=A.evaluate("()=>document.querySelector('.code').textContent"); B.goto('http://127.0.0.1:8123/index.html?r='+code); B.wait_for_function('window.OSK_OK',timeout=120000); B.evaluate("()=>{OSK.gfx.st.render=()=>{};OSK.gfx.speed=6}")
elif mode=='random':
    A.evaluate("()=>OSK.A.random()"); time.sleep(4 if 'late' in sys.argv else 0); B.evaluate("()=>OSK.A.random()")
elif mode=='friend':
    A.evaluate("()=>OSK.A.friend()"); ok('список друзей',until(A,"()=>document.querySelectorAll('#frl .it').length===2")); print('  ',A.evaluate("()=>document.getElementById('frl').innerText.replace(/\\n+/g,' | ')")); until(B,"()=>OSK.net.peer&&OSK.net.peer.open"); A.evaluate("()=>document.querySelector('[data-a=invite]').click()"); ok('приглашение пришло',until(B,"()=>document.getElementById('toast').innerText.includes('зовёт')")); B.evaluate("()=>document.querySelector('[data-a=invok]').click()")
v=until(A,"()=>OSK.match&&OSK.match.o.mode==='net'",30); w=until(B,"()=>OSK.match&&OSK.match.o.mode==='net'",30); ok('партия началась у обоих',v and w)
if not (v and w): print(A.evaluate("()=>document.getElementById('dlg').innerText"),'|',B.evaluate("()=>document.getElementById('dlg').innerText")); sys.exit()
me=A.evaluate("()=>OSK.match.me"); W,Z=(A,B) if me==0 else (B,A); print('  белые:', 'A' if me==0 else 'B', '| на рейтинг', A.evaluate("()=>OSK.net.L.info.rt"))
t0=time.time(); play(W,'e2-e4'); play(Z,'d7-d5'); play(W,'e4-d5'); play(Z,'d8-d5'); play(W,'b1-c3'); 
ok('ходы дошли',until(Z,"()=>OSK.match.log.length===5",25)); print('  канал прямой:',A.evaluate("()=>!!(OSK.net.L.c&&OSK.net.L.c.open)"),B.evaluate("()=>!!(OSK.net.L.c&&OSK.net.L.c.open)"),'за',round(time.time()-t0,1),'с'); ok('позиции совпали',same()); print('  банк',A.evaluate("()=>[...OSK.match.g.bank]"))
play(Z,'d5-a5'); play(W,'a2-a3',[8+1,0]); ok('прокачка дошла',until(Z,"()=>OSK.match.log.length===7&&!OSK.match.busy",25)); ok('позиции совпали после прокачки',same()); 
if 'deny' in sys.argv: urllib.request.urlopen('http://127.0.0.1:9200/_deny?p=nicks,users').read()
if 'reload' in sys.argv:
    Z.reload(); Z.wait_for_function('window.OSK_OK',timeout=120000); Z.evaluate("()=>{OSK.gfx.st.render=()=>{};OSK.gfx.speed=6}"); ok('после перезагрузки вернулся в партию',until(Z,"()=>OSK.match&&OSK.match.log.length===7",25)); time.sleep(1); ok('позиции совпали',same()); play(Z,'e7-e5'); ok('ход после возврата дошёл',until(W,"()=>OSK.match.log.length===8",30)); play(W,'d2-d4'); ok('и обратно',until(Z,"()=>OSK.match.log.length===9",30)); print('  часы',W.evaluate("()=>OSK.match.clk.map(Math.round)"),Z.evaluate("()=>OSK.match.clk.map(Math.round)"))
if 'draw' in sys.argv: W.evaluate("()=>OSK.net.offerDraw()"); ok('ничья предложена',until(Z,"()=>document.getElementById('toast').innerText.includes('ничью')",20)); Z.evaluate("()=>document.querySelector('[data-a=drawok]').click()")
else: Z.evaluate("()=>OSK.net.resign()")
ok('итог у обоих',until(A,"()=>document.querySelector('.res')?.innerText",25) and until(B,"()=>document.querySelector('.res')?.innerText",25)); print('  A:',A.evaluate("()=>document.getElementById('dlg').innerText.replace(/\\n+/g,' | ')")); print('  B:',B.evaluate("()=>document.getElementById('dlg').innerText.replace(/\\n+/g,' | ')")); print('  Эло',elo(A),elo(B)); time.sleep(1.2)
D=json.loads(urllib.request.urlopen('http://127.0.0.1:9200/_dump').read()); g=lambda n:{k:list(v.values())[0] for k,v in D['nicks/'+n]['fields'].get('osk',{}).get('mapValue',{}).get('fields',{}).items() if k in 'rgwld'}; print('  в аккаунте:',g('null_zxc'),g('stariy_bog')); ok('чужие поля целы',D['nicks/null_zxc']['fields']['nick']['stringValue']=='null_zxc' and 'seen' in D['nicks/null_zxc']['fields'])
if 'deny' in sys.argv:
    ok('игра честно сказала, что рейтинг не записался',until(A,"()=>document.getElementById('toast').innerText.includes('не записался')",15)); A.evaluate("()=>OSK.A.rating()"); ok('и в окне рейтинга тоже',until(A,"()=>document.getElementById('dlg').innerText.includes('только на этом устройстве')")); urllib.request.urlopen('http://127.0.0.1:9200/_deny?p=').read(); A.reload(); A.wait_for_function('window.OSK_OK',timeout=120000); A.wait_for_timeout(4000); D=json.loads(urllib.request.urlopen('http://127.0.0.1:9200/_dump').read()); ok('при следующем запуске записался',g('null_zxc').get('g')=='1'); print('  ',g('null_zxc'))
if 'rematch' in sys.argv: A.evaluate("()=>document.querySelector('[data-a=again]').click()"); time.sleep(1.5); B.evaluate("()=>document.querySelector('[data-a=again]').click()"); ok('реванш начался',until(A,"()=>OSK.match&&!OSK.match.res&&OSK.match.log.length===0",25) and until(B,"()=>OSK.match&&!OSK.match.res&&OSK.match.log.length===0",25)); ok('цвета сменились',A.evaluate("()=>OSK.match.me")!=me); print('  Эло в шапке',A.evaluate("()=>OSK.match.o.sub"),B.evaluate("()=>OSK.match.o.sub"))
print('ошибок:',len(errs)); b.close(); pw.stop(); srv.shutdown(); fake.terminate()
