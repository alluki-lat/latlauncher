with sync_playwright() as pw:
    b = chrome(pw); p = page(b); ready(p); shot(p, 'l0'); p.evaluate('()=>{V8.stop=1;V8.cfg.seen=1;V8.play()}'); adv(p, .5); p.evaluate('()=>{V8.UI.cb.win("close")}'); 
    for i, (x, z, yaw, pit) in enumerate([(-4, 5, 2.6, .1), (4, -3, -.6, .1), (0, 0, 1.4, .05), (3, 4, 3.6, .15), (-5, -4, .3, .08)]): p.evaluate(f'()=>{{const q=V8.G.by(V8.me);q.x={x};q.z={z};V8.K.yaw={yaw};V8.K.pit={pit}}}'); adv(p, .4); shot(p, 'l' + str(i + 1))
    b.close()
