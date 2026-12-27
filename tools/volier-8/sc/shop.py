with sync_playwright() as pw:
    b = chrome(pw); p = page(b, 'q=1&t=1', touch=W < 1000, dsf=1); ready(p); p.evaluate('()=>{V8.stop=1;V8.cfg.seen=1;V8.play()}'); adv(p, .4)
    for i, t in enumerate('icr'): p.evaluate(f'()=>V8.I.shop("{t}")'); shot(p, 's' + str(i), 400)
    p.evaluate('()=>{V8.I.closeWin();V8.I.openMap()}'); adv(p, .1); shot(p, 's3', 400); p.evaluate('()=>{V8.I.closeMap();V8.I.how()}'); shot(p, 's4', 400); p.evaluate('()=>{V8.I.closeWin();V8.I.joinWin&&V8.I.joinWin("ABCDE")}'); shot(p, 's5', 400); print(p.evaluate('()=>{const o=[];for(const e of document.querySelectorAll("#wins *,#map *")){const r=e.getBoundingClientRect();if(r.width&&r.right>innerWidth+1)o.push(e.className+" "+r.right)}return o.slice(0,8)}')); b.close()
