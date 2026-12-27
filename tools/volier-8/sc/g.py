with sync_playwright() as pw:
    b = chrome(pw); p = page(b); ready(p); p.evaluate('()=>{V8.stop=1;V8.cfg.seen=1;V8.play()}'); p.evaluate('()=>{const G=V8.G;for(const q of G.P)if(q.bot)G.botShop(q);const m=G.by(V8.me);m.grudge=1;G.setPh("prep");for(const q of G.P)q.day_={dodge:1,loot:1,live:80,tease:0,box:0}}'); adv(p, 1.5); p.evaluate('()=>{const G=V8.G;G.setPh("hunt");G.lz=0}'); adv(p, 14); p.evaluate('()=>{const G=V8.G;G.pt=G.T-9;const z=G.map.d.lz[0];const q=G.by(V8.me);q.mhp=q.hp=5000;q.x=z[0]-4;q.z=z[1]+5.5;V8.K.yaw=2.55;V8.K.pit=-.12}'); print(adv(p, 13.5)); shot(p, 'g0', 200)
    p.evaluate('()=>{const G=V8.G,z=G.map.d.lz[0],q=G.by(V8.me);q.x=z[0]+G.rope.ox-1;q.z=z[1]+G.rope.oz+1.4;V8.K.yaw=2.6;V8.K.pit=-.15}'); adv(p, .1); p.evaluate('()=>V8.act("rope")'); print(p.evaluate('()=>JSON.stringify(V8.G.rope)')); adv(p, .9); shot(p, 'g1', 200); adv(p, 2.4)
    p.evaluate('()=>{const G=V8.G,q=G.by(V8.me);q.x=G.rope.x+G.rope.ox-.8;q.z=G.rope.z+G.rope.oz+.6}'); adv(p, .05); p.evaluate('()=>V8.act("rope")'); adv(p, 1.3); print(p.evaluate('()=>V8.G.by(V8.me).st')); shot(p, 'g2', 200)
    for i in range(30):
        r = adv(p, 2)
        if r[0] == 'sum': break
    print(r); adv(p, 1); p.wait_for_timeout(1100); shot(p, 'g3', 200); p.click('[data-a=next]'); print(adv(p, .3)); shot(p, 'g4'); b.close()
