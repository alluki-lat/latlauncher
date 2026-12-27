with sync_playwright() as pw:
    b = chrome(pw); p = page(b); ready(p); p.evaluate('()=>{V8.stop=1;V8.cfg.seen=1;V8.play();V8.G.setPh("prep")}'); adv(p, 1); p.evaluate('()=>{const G=V8.G;G.mut=[];G.wx="clear";G.setPh("hunt")}'); adv(p, 16); p.evaluate('()=>{const G=V8.G,q=G.by(V8.me);G.die(q,0,1,"beast");for(const o of G.P)if(o!==q){o.mhp=o.hp=1e6}}'); adv(p, 6); p.evaluate('()=>{const G=V8.G,q=G.by(V8.me);q.x=16;q.z=46;V8.K.yaw=Math.PI;V8.K.pit=.1}'); adv(p, .5); shot(p, 'o0', 300)
    p.evaluate('()=>{const m=V8.G.M[0];m.x=15;m.z=30;m.st="roam";m.stun=0;V8.act("knock")}'); 
    for i in range(12):
        adv(p, .5); s = p.evaluate('()=>[V8.G.M[0].st,+V8.G.M[0].t.toFixed(2),+V8.G.M[0].x.toFixed(1),+V8.G.M[0].z.toFixed(1)]'); print(s)
        if s[0] == 'slam' and s[1] > .5: break
    shot(p, 'o1', 100); adv(p, 1.0); shot(p, 'o2', 100); adv(p, 1.3); shot(p, 'o3', 100); b.close()
