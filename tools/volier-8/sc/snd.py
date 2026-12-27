# звук: декодируются ли все файлы и нет ли ошибок в живой партии
with sync_playwright() as pw:
    b = chrome(pw); p = page(b, 'q=0&t=1'); ready(p); p.mouse.click(600, 600); p.evaluate("()=>{V8.cfg.seen=1;V8.play()}"); p.wait_for_timeout(3000); print(p.evaluate("async()=>{const A=await import('./js/audio.js?v=1');const r=await A.probe();return r}")); p.evaluate("()=>{const R=V8.X.R;R.render=()=>{};V8.G.setPh('prep')}"); p.wait_for_timeout(1500); p.evaluate("()=>{V8.G.mut=['web'];V8.G.setPh('hunt')}"); p.wait_for_timeout(14000); print(p.evaluate("()=>[V8.G.ph,V8.G.pt]"), p.errs); b.close()
