# реплики у краёв экрана: python3 t.py bub W H "dict(touch=0)"
A = eval(sys.argv[4]) if len(sys.argv) > 4 else {}
with sync_playwright() as pw:
    b = chrome(pw); p = page(b, 'q=1&t=1', touch=bool(A.get('touch'))); ready(p)
    p.evaluate('()=>{V8.stop=1;V8.cfg.seen=1;V8.play()}'); adv(p, .4)
    p.evaluate('()=>{const G=V8.G;for(const q of G.P)if(q.bot)G.botShop(q);G.setPh("prep");G.setPh("hunt");G.pt=20}'); adv(p, .5)
    adv(p, 3.5); p.wait_for_timeout(2600)
    p.evaluate("""([a,b2,d])=>{const G=V8.G,m=G.by(V8.me),b=G.M[0],K=V8.K;m.x=0;m.z=20;m.y=0;m.hp=100;K.yaw=0;K.pit=.12;const o=G.P.filter(q=>q.id!==m.id);G.tick=()=>{};const S=Math.sign(Math.cos(K.yaw));
      const put=(q,a,d)=>{q.x=m.x+Math.sin(K.yaw+a)*d;q.z=m.z+Math.cos(K.yaw+a)*d;q.y=0;q.vx=q.vz=q.vy=0;q.st='ok';q.hp=100;q.dead=0};put(o[0],a,d);put(o[1],-b2,d);put(o[2],.1,d+3);b.st='pen'}""", A.get('pos', [.74, .74, 6]))
    adv(p, .4); p.evaluate("""()=>{const G=V8.G,m=G.by(V8.me),o=G.P.filter(q=>q.id!==m.id),B=V8.VW.bub,t=V8.VW.t;B.clear();B.set(o[0].id,{s:'Он за ангаром, идите сюда, быстро!',t:t+9,a:t-1});B.set(o[1].id,{s:'Тут запасной выход!',t:t+9,a:t-1});B.set(o[2].id,{s:'Не шумите. Он слышит шаги через стену, я проверял.',t:t+9,a:t-1})}""")
    p.evaluate('()=>V8.run(.02)'); p.wait_for_timeout(200); p.screenshot(path='/home/claude/v8/shots/bub.png'); b.close()
