with sync_playwright() as pw:
    b = chrome(pw); p = page(b, 'q=2&t=1')
    ready(p); p.evaluate('()=>{V8.stop=1;V8.cfg.seen=1;V8.play()}')
    for i, (wx, mut) in enumerate((('storm', 'web'), ('dark', 'ears'), ('moon', 'brood'))):
        p.evaluate(f'()=>{{const G=V8.G;G.setPh("lab");G.day=5;G.mut=["{mut}"];G.wx="{wx}";G.setPh("prep")}}'); adv(p, 1); p.evaluate('()=>{const G=V8.G;G.setPh("hunt");G.P.forEach(q=>{q.mhp=q.hp=1e6})}'); adv(p, 17); p.evaluate('()=>{const G=V8.G,q=G.by(V8.me);q.x=-3;q.z=3;G.M.forEach((m,i)=>{m.x=[1,-3,4][i]||0;m.z=[-5,-3,-2][i]||0;m.st="chase";m.t=0;m.tgt=q.id;m.lay=0;m.y=0});V8.K.yaw=2.75;V8.K.pit=.04}'); adv(p, .55); print(wx, p.evaluate('()=>V8.G.M.map(m=>m.st+" "+m.sc)')); shot(p, f'x{i}', 2600)
    b.close()
