# экраны интерфейса: python3 t.py ui W H "dict(touch=1,L=['menu','shop',...])"
A = eval(sys.argv[4]) if len(sys.argv) > 4 else {}
from PIL import Image
with sync_playwright() as pw:
    b = chrome(pw); p = page(b, A.get('q', 'q=0&t=1'), touch=bool(A.get('touch')), dsf=A.get('dsf', 1)); ims = []
    def sn(n): f = f'/home/claude/v8/shots/u_{n}.png'; p.screenshot(path=f); ims.append(Image.open(f).convert('RGB'))
    L = A.get('L', ['load', 'menu', 'lab', 'shop', 'shopc', 'cfg', 'how', 'join'])
    if 'load' in L: p.wait_for_timeout(700); sn('load')
    ready(p); p.evaluate('()=>{V8.stop=1;V8.cfg.seen=1}'); p.evaluate('()=>{V8.run(.03)}'); p.wait_for_timeout(2300)
    for n in L:
        if n == 'load': continue
        if n == 'menu': p.evaluate('()=>V8.run(.03)'); p.wait_for_timeout(300); sn(n); continue
        if n == 'room': p.evaluate('()=>{V8.I.menu({nick:"null_zxc",col:0,bots:1,host:1,room:1,code:"K7M2Q",st:"Комната открыта",save:4,home:1})}'); p.wait_for_timeout(700); sn(n); continue
        p.evaluate('()=>{if(V8.mode!=="game"){V8.play()}}'); p.wait_for_timeout(450)
        if n == 'lab': adv(p, .3); p.wait_for_timeout(500); p.evaluate('()=>V8.run(.03)'); sn(n)
        elif n == 'shop': p.evaluate('()=>{const m=V8.G.by(V8.me);m.money=260;m.inv={flash:2,bell:1};V8.I.shop("i")}'); p.wait_for_timeout(1300); sn(n)
        elif n == 'shopc': p.evaluate('()=>{const m=V8.G.by(V8.me);m.ups={ca:2,cb:1};m.money=400;V8.I.shop("c")}'); p.wait_for_timeout(900); sn(n)
        elif n == 'shopr': p.evaluate('()=>{V8.I.shop("r")}'); p.wait_for_timeout(900); sn(n)
        elif n == 'cfg': p.evaluate('()=>{V8.I.closeWin();V8.I.cfgWin(1)}'); p.wait_for_timeout(1000); sn(n)
        elif n == 'how': p.evaluate('()=>{V8.I.closeWin();V8.I.how()}'); p.wait_for_timeout(1400); sn(n)
        elif n == 'join': p.evaluate('()=>{V8.I.closeWin();V8.I.joinWin("K7M")}'); p.wait_for_timeout(1000); sn(n)
        elif n in ('sum', 'sumbad'): p.evaluate('''(bad)=>{V8.I.closeWin();const G=V8.G;G.P.forEach((q,i)=>{q.day_={live:G.T*(i==2?.6:1),loot:[3,1,0,2][i],dodge:[2,0,1,0][i],tease:0,box:i==0?1:0,sv:i==0?1:0};q.dead=bad?1:i==2?1:0;q.saved=0});G.quest.done=1;G.day=3;G.settle();G.ph='sum';V8.I.sum(G)}''', n == 'sumbad'); p.wait_for_timeout(5200); sn(n)
        elif n in ('hud', 'map', 'mapp', 'wheel', 'grab', 'lost', 'big', 'obs'):
            p.evaluate('()=>{V8.I.closeWin();V8.I.closeWheel();V8.I.closeMap();const G=V8.G;if(G.ph!=="prep"&&G.ph!=="hunt"){for(const q of G.P)if(q.bot)G.botShop(q);const m=G.by(V8.me);m.inv={flash:2,bell:1,cam:1};m.S.clones=2;G.setPh("prep")}}'); adv(p, 6 if n != 'obs' else 1); p.wait_for_timeout(900)
            if n == 'hud': p.evaluate('()=>{const G=V8.G;G.setPh("hunt")}'); adv(p, 16); p.evaluate('()=>{const G=V8.G,m=G.by(V8.me),b=G.M[0];m.hp=62;b.st="roam";b.x=m.x+7;b.z=m.z-6;G.P[2].hp=40;V8.I.toast("Гайка увернулся: +$15","");V8.I.toast("Датчик: монстр рядом!","bad");V8.UI.hsel="flash"}'); adv(p, .5)
            if n == 'map': p.evaluate('()=>{const G=V8.G,m=G.by(V8.me),c=G.C.find(q=>q.own===V8.me)||G.placeDev(m,{ty:"clone",x:m.x+1,z:m.z});V8.UI.sel=c.id;V8.I.openMap()}'); adv(p, .3); p.wait_for_timeout(700)
            if n == 'mapp': p.evaluate('()=>{const G=V8.G,m=G.by(V8.me),c=G.C.find(q=>q.own===V8.me)||G.placeDev(m,{ty:"clone",x:m.x+1,z:m.z});V8.UI.sel=c.id;c.prog=[{c:"lis"},{c:"run",x:20,z:10},{c:"noise"},{c:"wait",t:5},{c:"go",x:-14,z:20}];V8.I.openMap()}'); adv(p, .9); p.wait_for_timeout(700)
            if n == 'wheel': p.evaluate('()=>V8.I.openWheel()'); p.wait_for_timeout(500)
            if n == 'big': p.evaluate('()=>V8.I.big("ОБЪЕКТ 8 ВЫПУЩЕН","Продержись до вертолёта","bad")'); p.wait_for_timeout(1000)
            if n == 'grab': p.evaluate('()=>{const G=V8.G,m=G.by(V8.me);if(G.ph!=="hunt"){G.setPh("hunt");G.pt=20;G.M[0].st="roam"}const b=G.M[0];b.x=m.x+1.9;b.z=m.z;b.yaw=-1.57;m.inv.flash=2;m.st="ok";m.dead=0;b.stun=0;G.snatch(m,b)}'); adv(p, A.get('gt', 1.9), draw=False)
            if n == 'lost': p.evaluate('()=>V8.I.hooks.died({why:"eat"})'); p.wait_for_timeout(1150)
            if n == 'obs': p.evaluate('()=>{const G=V8.G,m=G.by(V8.me);G.setPh("hunt");G.pt=20;m.dead=1;m.st="obs";G.toObs(m)}'); adv(p, .6)
            p.evaluate('()=>V8.run(.02)'); p.wait_for_timeout(120); sn(n)
    k = A.get('cols', 2); w, h = ims[0].size; S = Image.new('RGB', (w * k + 6 * (k - 1), (h + 6) * ((len(ims) + k - 1) // k)), '#f0f'); [S.paste(m, (i % k * (w + 6), i // k * (h + 6))) for i, m in enumerate(ims)]; S.save(f'/home/claude/v8/shots/{A.get("out", "ui")}.jpg', quality=86); print('экранов', len(ims), S.size); b.close()
