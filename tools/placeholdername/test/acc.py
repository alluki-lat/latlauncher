# Доступ и аккаунт: адрес сайта подменяется локальными файлами, ответы Firestore выдуманы. Сеть не нужна
#   python3 tools/placeholdername/test/acc.py
import json, os, time
from playwright.sync_api import sync_playwright
from run import REPO as RP, OUT, ARGS
REPO=RP+'/'; BASE='https://alluki-lat.github.io/latlauncher/'; GATE='0a83526b99233badb09205a2b6ad0edbb40fb22596bf6523a9b08c74d1843042'; CT={'.js':'text/javascript','.jpg':'image/jpeg','.html':'text/html; charset=utf-8','.json':'application/json','.woff2':'font/woff2'}; OK={'Access-Control-Allow-Origin':'*'}
def run1(b,name,acc,gate=True,only=['null_zxc'],grant=False,pub=False,login=None,cloud=None,act=None,deny=False,touch=False):
    c=b.new_context(viewport={'width':390,'height':844} if touch else {'width':1000,'height':600},has_touch=touch,is_mobile=touch); log=[]; box={'phn':cloud}
    def h(r):
        u=r.request.url.split('?')[0]
        if u.startswith(BASE):
            f=u[len(BASE):]
            if f=='games.json': return r.fulfill(status=200,content_type='application/json',body=json.dumps({'games':[{'id':'placeholdername',**({'only':only} if only else {})}]}))
            q=REPO+f
            if os.path.isfile(q): return r.fulfill(status=200,content_type=CT.get(os.path.splitext(q)[1],'application/octet-stream'),body=open(q,'rb').read())
            return r.fulfill(status=404,body='')
        if 'firestore' in u:
            log.append(r.request.method+' '+u.split('/documents')[1]); d=lambda **k:r.fulfill(status=200,content_type='application/json',headers=OK,body=json.dumps({'fields':{a:{'stringValue':v} for a,v in k.items() if v is not None}}))
            if r.request.method=='OPTIONS': return r.fulfill(status=204,headers={**OK,'Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'})
            if '/games/' in u: return d(acc='pub') if pub else r.fulfill(status=404,headers=OK,body='{}')
            if '/grants/' in u: return d(uid=acc['uid']) if grant else r.fulfill(status=404,headers=OK,body='{}')
            if '/users/' in u:
                if r.request.method=='PATCH':
                    log.append(r.request.url.split('?')[1]); 
                    if deny: return r.fulfill(status=403,headers=OK,body='{}')
                    box['phn']=json.loads(r.request.post_data)['fields']['phn']['stringValue']; return d()
                return d(login=login or acc['login'],phn=box['phn'])
            return r.fulfill(status=200,headers=OK,body='{}')
        return r.abort()
    c.route('**/*',h); c.add_init_script("try{%s%s}catch(e){}"%(("localStorage.setItem('medieval-acc',%s);"%json.dumps(json.dumps(acc))) if acc else '',"localStorage.setItem('lat.gate','%s');"%GATE if gate else '')); p=c.new_page(); er=[]; p.on('pageerror',lambda e:er.append(str(e)[:200])); p.goto(BASE+'games/placeholdername/index.html?q=0&t=1',wait_until='domcontentloaded'); t0=time.time(); res='?'
    while time.time()-t0<60:
        s=p.evaluate("()=>[window.PH&&PH.mode,document.getElementById('gate').classList.contains('hide')?'':document.getElementById('gate').innerText.slice(0,160)]")
        if s[1]: res='ГЕЙТ: '+s[1].replace('\n',' / '); break
        if s[0]=='menu': p.wait_for_timeout(1500); g=p.evaluate("()=>document.getElementById('gate').classList.contains('hide')?'':document.getElementById('gate').innerText.slice(0,160)"); res='ИГРА' if not g else 'ПОЗЖЕ ГЕЙТ: '+g.replace('\n',' / '); break
        time.sleep(.3)
    print(name,'→',res,log,er)
    if act: act(p,box,log)
    if 'без приглашения' in name or 'без входа' in name: p.screenshot(path=OUT+'/gate%d.jpg'%(1 if 'входа' in name else 2),type='jpeg')
    c.close()
now=int(time.time()*1000)+3000000; A=lambda l,**k:dict(uid='u_'+l,login=l,nick=l,it='tok',rt='r',exp=now,verified=True,**k)
def cloudtest(p,box,log):
    print('   из облака:',p.evaluate("()=>[PH.prof.cr,PH.prof.own.col,PH.prof.own.hat,Object.keys(PH.prof.badges),PH.prof.st.wins,PH.cfg.nick]")); p.evaluate("()=>document.querySelector('#menu [data-a=\"tab\"][data-k=\"s\"]').click()"); p.wait_for_timeout(300); p.click('#menu [data-a="buy"][data-g="col"][data-k="mnt"]'); p.wait_for_timeout(2500); print('   купил мяту:',p.evaluate("()=>[PH.prof.cr,PH.prof.own.col,PH.prof.eq.col]"),'в облаке:',{k:v for k,v in json.loads(box['phn']).items() if k in('cr','own','eq')},log[-3:])
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
    run1(b,'без входа',None,False); run1(b,'null_zxc',A('null_zxc')); run1(b,'чужой без приглашения',A('petya'),touch=True); run1(b,'чужой с приглашением',A('petya'),grant=True); run1(b,'открыта всем',A('petya'),pub=True); run1(b,'подменил логин',A('null_zxc'),login='petya')
    C=json.dumps({'v':1,'cr':500,'own':{'col':['pnk'],'hat':['cat','fake']},'eq':{'col':'pnk'},'badges':{'win':5,'nope':1},'st':{'runs':3,'wins':2},'ts':123}); run1(b,'прогресс из аккаунта',A('null_zxc'),cloud=C,act=cloudtest); run1(b,'битый прогресс',A('null_zxc'),cloud='{"cr":"много","own":5',act=lambda p,x,l:print('   ',p.evaluate("()=>[PH.prof.cr,PH.prof.own.col]"))); run1(b,'запись запрещена',A('null_zxc'),deny=True,act=lambda p,x,l:(p.evaluate("()=>{PH.prof.cr=700;PH.saveProf()}"),p.wait_for_timeout(2200),print('   ',p.evaluate("()=>[PH.prof.cr,JSON.parse(localStorage.getItem('ph.prof')).cr]"),l[-2:]))); b.close()
