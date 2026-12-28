# добивание со стороны и глазами жертвы: python3 t.py eat W H "dict(who='bot'|'me', T=[...])"
A = eval(sys.argv[4]) if len(sys.argv) > 4 else {}
from PIL import Image
with sync_playwright() as pw:
    b = chrome(pw); p = page(b, A.get('q', 'q=2&t=1')); ready(p); p.evaluate('()=>{V8.stop=1;V8.cfg.seen=1;V8.play();document.getElementById("shut").style.display="none";if(%s){document.getElementById("hud").style.display="none";document.getElementById("ov").style.display="none"}}' % ('true' if A.get('who') != 'me' else 'false'))
    p.evaluate('()=>{const G=V8.G;G.setPh("prep")}'); adv(p, 1.0); p.evaluate('()=>{const G=V8.G;G.mut=[];G.wx="moon";G.setPh("hunt")}'); adv(p, 14); p.wait_for_timeout(500)
    p.evaluate("""(who)=>{const G=V8.G,m=G.M[0],me=G.by(V8.me),v=who==='me'?me:G.P.find(q=>q.bot);G.P.forEach((q,i)=>{if(q!==v){q.x=30;q.z=30+i}q.hp=100;q.st='ok'});m.st='chase';m.x=-6;m.z=-2;m.yaw=.5;m.y=G.map.ter(m.x,m.z);m.lay=0;m.stun=0;v.x=m.x+Math.sin(.5)*2.2;v.z=m.z+Math.cos(.5)*2.2;v.y=G.map.ter(v.x,v.z);v.inv={flash:2};if(who!=='me'){me.x=-3;me.z=3.2;me.y=G.map.ter(-3,3.2);me.bot=0}G.snatch(v,m);m.gg=0;window.VV_=v.id}""", A.get('who', 'bot')); ims = []; t0 = 0
    for i, t in enumerate(A.get('T', [.5, 1.05, 1.4, 1.9, 2.5, 2.72, 3.3, 3.85])):
        adv(p, t - t0); t0 = t
        if A.get('who') != 'me': p.evaluate("""([c,L])=>{const m=V8.X.cam,W=V8.W.light,b=V8.G.M[0],s=Math.sin(b.yaw),k=Math.cos(b.yaw),X=(x,z)=>[b.x+x*k+z*s,b.z+z*k-x*s];let q=X(c[0],c[2]);m.position.set(q[0],b.y+c[1],q[1]);m.up.set(0,1,0);q=X(c[3],c[5]);m.lookAt(q[0],b.y+c[4],q[1]);m.fov=c[6];m.updateProjectionMatrix();m.updateMatrixWorld();q=X(2.6,3.6);W.p1.position.set(q[0],b.y+3.2,q[1]);W.p1.intensity=60;W.p1.color.set('#ffe2b8');W.p1.distance=26;q=X(-3,1);W.p2.position.set(q[0],b.y+1.4,q[1]);W.p2.intensity=16;W.p2.color.set('#8fb4ff');W.p2.distance=26;V8.X.PF.uVig.value=.8;V8.X.PF.uFear.value=0;V8.X.PF.uExp.value=1.5;V8.X.PF.uGl.value=0;V8.X.render()}""", [A.get('cam', [3.0, 2.0, 3.6, .1, 1.55, 1.1, 46]), 0])
        else: p.evaluate('()=>V8.run(.012)')
        p.wait_for_timeout(60); f = f'/home/claude/v8/shots/ea{i}.png'; p.screenshot(path=f); ims.append(Image.open(f).convert('RGB'))
    k = A.get('cols', 4); w, h = ims[0].size; S = Image.new('RGB', (w * k, h * ((len(ims) + k - 1) // k))); [S.paste(m, (i % k * w, i // k * h)) for i, m in enumerate(ims)]; S.save(f'/home/claude/v8/shots/{A.get("out", "eat")}.jpg', quality=88); print('кадров', len(ims), p.evaluate('()=>[V8.G.M[0].st,V8.G.by(VV_).st,V8.G.hs.join()]')); b.close()
