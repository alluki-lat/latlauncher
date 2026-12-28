# что догружается уже после заставки: такого быть не должно
with sync_playwright() as pw:
    b = chrome(pw)
    for q in ('q=2&t=1', 'q=0&t=1'):
        p = page(b, q); net = []; p.on('request', lambda r: net.append(r.url.split('/')[-1][:40])); ready(p); n0 = len(net); t0 = p.evaluate('()=>Object.keys(V8.X.TX)'); p.evaluate('()=>{V8.stop=1;V8.cfg.seen=1;V8.play()}'); adv(p, 2)
        for ph, s in (('pad', 6), ('fly', 3), ('prep', 6), ('hunt', 40), ('evac', 4), ('sum', 1)):
            p.evaluate('(ph)=>{const G=V8.G;for(const q of G.P){q.mhp=q.hp=100;if(ph==="lab"&&q.bot)G.botShop(q)}G.by(V8.me).inv={flash:2,bell:1,cam:1,decoy:1,trap:1,smoke:1,foam:1};V8.G.setPh(ph)}', ph); adv(p, s, draw=False); p.evaluate('()=>V8.run(.02)'); p.wait_for_timeout(250)
        t1 = p.evaluate('()=>Object.keys(V8.X.TX)'); print(q, 'новые текстуры после заставки:', [x for x in t1 if x not in t0], '| запросы:', [x for x in net[n0:] if 'accounts' not in x and 'gsi' not in x]); p.close()
    b.close()
