# захват гостя по сети: вспышка в пасть, потом съедает
exec(open('/home/claude/v8/sc/net.py').read().split("exec(open('/home/claude/v8/sc/net2.py')")[0].rstrip().rstrip(';').rsplit("print('гость'", 1)[0] + "\n    " + r'''
    print('гость', q)
    for p in (h, g): p.evaluate("()=>{V8.stop=1;if(V8.mode!=='game')V8.play()}")
    def go(sec):
        for i in range(int(sec / .1)):
            for p in (h, g): p.evaluate("()=>{for(let i=0;i<3;i++)V8.run(.0334)}")
            time.sleep(.02)
    S = lambda p: p.evaluate("()=>{const G=V8.G,m=G.by(%d),b=G.M[0];return [m.st,+m.x.toFixed(1),+m.z.toFixed(1),Math.round(m.hp),m.inv.flash||0,b?b.st:'-',b&&b.vic,document.getElementById('grab').className,(G.hs||[]).join()]}" % gid); gid = g.evaluate('()=>V8.me')
    go(1); h.evaluate("()=>{const G=V8.G;for(const q of G.P)if(q.bot)G.botShop(q);G.by(%d).inv={flash:2};G.dirty('pl');G.setPh('prep')}" % gid); go(2); h.evaluate("()=>{const G=V8.G;G.mut=[];G.setPh('hunt')}"); go(2); h.evaluate("()=>{const G=V8.G;G.pt=30;G.gate=0;const b=G.M[0],p=G.by(%d);G.P.forEach(q=>{if(q!==p){q.x=30;q.z=30+q.id}});b.st='roam';b.x=p.x+2;b.z=p.z;b.yaw=-1.57;G.snatch(p,b)}" % gid); go(1.2)
    print('схвачен: хост', S(h), 'гость', S(g)); g.evaluate("()=>V8.act('gag')"); go(.6); print('вырвался: хост', S(h), 'гость', S(g)); go(1.4); print('позже: хост', S(h), 'гость', S(g))
    h.evaluate("()=>{const G=V8.G;const b=G.M[0],p=G.by(%d);b.stun=0;b.st='roam';b.x=p.x+2;b.z=p.z;p.inv={};p.tum=0;p.inv_=0;G.snatch(p,b)}" % gid); go(1.5); print('второй раз: хост', S(h), 'гость', S(g)); go(1.6); print('съеден: хост', S(h), 'гость', S(g), 'экран', g.evaluate("()=>document.getElementById('lost').className")); go(3.6); print('за стеклом: хост', S(h), 'гость', S(g)); b.close()
srvp.terminate()
''')
