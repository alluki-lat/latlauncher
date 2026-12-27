with sync_playwright() as pw:
    b = chrome(pw); p = page(b); ready(p); p.evaluate('()=>{V8.stop=1;V8.cfg.seen=1;V8.play();V8.UI.cb.win("close")}'); adv(p, .3); p.evaluate('()=>{const G=V8.G;for(const q of G.P)if(q.bot)G.botShop(q);G.setPh("pad")}'); adv(p, 2.0); shot(p, 'p0')
    for i, (x, z, yaw, pit, t) in enumerate([(-2, 4, 2.9, .05, 2.5), (5, -4, -.7, .0, 1.5), (-4, -5, .9, .2, 1.2), (0, 6, 3.4, -.15, 1.0)]): p.evaluate(f'()=>{{const q=V8.G.by(V8.me);q.x={x};q.z={z};V8.K.yaw={yaw};V8.K.pit={pit}}}'); adv(p, t); shot(p, 'p' + str(i + 1))
    p.evaluate('()=>{V8.G.setPh("fly")}'); adv(p, 3); shot(p, 'p5'); b.close()
