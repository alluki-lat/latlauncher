# какие шейдеры собираются уже во время игры (это рывок картинки)
with sync_playwright() as pw:
    b = chrome(pw)
    for q in ('q=2&t=1', 'q=1&t=1'):
        p = page(b, q); ready(p); p.evaluate('()=>{V8.stop=1;V8.cfg.seen=1;V8.run(.02)}'); p.wait_for_timeout(200)
        g = lambda: p.evaluate("()=>V8.X.R.info.programs.map(q=>q.id+' '+q.name+' '+String(q.cacheKey).split(',').filter(s=>s.length>1&&s.length<40).slice(0,3).join(','))"); s0 = g(); print(q, 'в меню', len(s0)); p.evaluate('()=>V8.play()')
        for ph, s in (('lab', 2), ('pad', 6), ('fly', 3), ('prep', 6), ('hunt', 7), ('hunt2', 6), ('evac', 4), ('sum', 1)):
            if ph not in ('lab', 'hunt2'): p.evaluate('(ph)=>{const G=V8.G;for(const q of G.P){q.mhp=q.hp=100}G.by(V8.me).inv={flash:2,bell:1,cam:1,decoy:1,trap:1,smoke:1,foam:1};G.setPh(ph)}', ph)
            if ph == 'hunt2': p.evaluate('()=>{const G=V8.G,m=G.by(V8.me);for(const k of ["bell","cam","decoy","trap"])try{G.placeDev(m,{ty:k,x:m.x+1,z:m.z+Math.random()})}catch(e){}try{G.placeDev(m,{ty:"clone",x:m.x+2,z:m.z})}catch(e){}const b=G.M[0];b.x=m.x+5;b.z=m.z;b.st="chase"}')
            t = 0
            for k in range(max(2, int(s / 1.5))): adv(p, s / max(2, int(s / 1.5))); t = max(t, p.evaluate('()=>{const a=performance.now();V8.run(.02);V8.X.R.getContext().finish();return performance.now()-a}'))
            s1 = g(); new = [x for x in s1 if x not in s0]; print('  ', ph, 'новых', len(new), new, 'самый долгий кадр', round(t), 'мс'); s0 = s1
        p.close()
    b.close()
