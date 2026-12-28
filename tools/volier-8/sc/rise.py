# выход из ворот как в игре: python3 t.py rise W H "dict(T=[...],cam=[x,y,z,tx,ty,tz,fov])"
A = eval(sys.argv[4]) if len(sys.argv) > 4 else {}
from PIL import Image
with sync_playwright() as pw:
    b = chrome(pw); p = page(b, 'q=2&t=1'); ready(p); p.evaluate('()=>{V8.stop=1;V8.cfg.seen=1;V8.play();for(const k of ["hud","ov","shut"])document.getElementById(k).style.display="none"}')
    p.evaluate('()=>{const G=V8.G;G.setPh("prep")}'); adv(p, 1.0); p.evaluate('()=>{const G=V8.G;G.mut=[];G.wx="moon";G.setPh("hunt")}'); ims = []; t0 = 0
    for i, t in enumerate(A.get('T', [.6, 1.1, 1.6, 2.2, 2.7, 3.1, 3.5, 3.9, 4.3, 4.8, 5.4, 6.0])):
        adv(p, t - t0); t0 = t
        st = p.evaluate("""([c,ex])=>{const G=V8.G,m=G.M[0],C=V8.X.cam,W=V8.W.light,F=V8.X.PF;C.position.set(c[0],c[1],c[2]);C.up.set(0,1,0);C.lookAt(c[3],c[4],c[5]);C.fov=c[6];C.updateProjectionMatrix();C.updateMatrixWorld();if(W.p1){W.p1.position.set(1.5,3.4,-37);W.p1.intensity=90;W.p1.color.set('#ffe2c0');W.p1.distance=30}F.uVig.value=.5;F.uFear.value=0;F.uGl.value=0;F.uPunch.value=0;F.uFlash.value=0;F.uExp.value=ex;V8.X.render();return m?m.st+' '+m.t.toFixed(2)+' z'+m.z.toFixed(1):'-'}""", [A.get('cam', [3.6, 2.0, -33.5, 0, 2.0, -43.5, 54]), A.get('ex', 1.5)]); print(st, end=' | ')
        p.wait_for_timeout(40); f = f'/home/claude/v8/shots/ri{i}.png'; p.screenshot(path=f); ims.append(Image.open(f).convert('RGB'))
    k = A.get('cols', 4); w, h = ims[0].size; S = Image.new('RGB', (w * k, h * ((len(ims) + k - 1) // k))); [S.paste(m, (i % k * w, i // k * h)) for i, m in enumerate(ims)]; S.save('/home/claude/v8/shots/rise.jpg', quality=88); print('\nкадров', len(ims)); b.close()
