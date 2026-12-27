with sync_playwright() as pw:
    b = chrome(pw); p = page(b); ready(p); p.evaluate('()=>{V8.stop=1;V8.cfg.seen=1;V8.play();V8.G.setPh("prep")}'); adv(p, 1.2); p.evaluate('()=>{V8.G.act=()=>{}}'); n = 0
    def go(x, z, yaw, pit=.1, t=3):
        global n
        p.evaluate(f'()=>{{const q=V8.G.by(V8.me);q.x={x};q.z={z};q.y=V8.G.map.floor({x},{z},.3);V8.K.yaw={yaw};V8.K.pit={pit}}}'); adv(p, t); p.evaluate(f'()=>{{V8.K.yaw={yaw}}}'); adv(p, .2); shot(p, 'i' + str(n), 700); n += 1
    go(-27, -23, 2.2); go(-35, 21.5, 1.2); go(30, -18, -2.4); go(24, -25, .6)
    p.evaluate('()=>{const G=V8.G;G.mut=[];G.wx="clear";G.setPh("hunt");G.P.forEach(q=>{q.mhp=q.hp=1e6})}'); adv(p, 22); p.evaluate('()=>{V8.G.M.length=0}'); go(-27, -23, 2.2); go(-35, 21.5, 1.2); go(30, -18, -2.4); go(24, -25, .6); b.close()
