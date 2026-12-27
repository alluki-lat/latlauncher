qs = sys.argv[4] if len(sys.argv) > 4 else '0'
with sync_playwright() as pw:
    b = chrome(pw)
    for q in qs:
        p = page(b, f'q={q}&t=1'); ready(p); shot(p, f'q{q}a', 500); p.evaluate('()=>{V8.stop=1;V8.cfg.seen=1;V8.play();V8.G.setPh("prep")}'); adv(p, 1.5); p.evaluate('()=>{const G=V8.G,m=G.by(V8.me);m.x=-8;m.z=-4;V8.K.yaw=2.6;V8.act("place",{ty:"clone",x:-7,z:-5,yaw:1})}'); adv(p, .5); p.evaluate('()=>V8.I.closeMap()'); adv(p, .2); shot(p, f'q{q}b', 900); print(q, p.evaluate('()=>({calls:V8.X.R.info.render.calls,tris:V8.X.R.info.render.triangles,prog:V8.X.R.info.programs.length,tex:V8.X.R.info.memory.textures})'))
        p.evaluate('()=>{const G=V8.G;G.setPh("hunt");G.P.forEach(q=>{q.mhp=q.hp=1e6})}'); adv(p, 20); p.evaluate('()=>{const G=V8.G,m=G.M[0],q=G.by(V8.me);q.x=0;q.z=4;m.x=1;m.z=-2;m.st="roar";m.t=0;m.tgt=q.id;V8.K.yaw=3.0;V8.K.pit=.02}'); adv(p, .5); shot(p, f'q{q}c', 300); p.evaluate('()=>{V8.K.fp=1;V8.cfg.fp=1}'); adv(p, .1); shot(p, f'q{q}d', 200); print('ошибок', len(p.errs)); p.close()
    b.close()
