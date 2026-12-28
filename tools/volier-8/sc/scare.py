from PIL import Image
with sync_playwright() as pw:
    b = chrome(pw); p = page(b, 'q=2&t=1'); ready(p); p.evaluate('()=>{V8.stop=1;V8.cfg.seen=1;V8.run(.03)}'); p.wait_for_timeout(1500); ims = []; adv(p, 1); p.evaluate('()=>V8.scare(20.95)')
    for i, t in enumerate([.2, .7, .8, .7, .55, .5]): adv(p, t); p.evaluate('()=>V8.run(.016)'); p.wait_for_timeout(80); f = f'/home/claude/v8/shots/sc{i}.png'; p.screenshot(path=f); ims.append(Image.open(f).convert('RGB'))
    w, h = ims[0].size; S = Image.new('RGB', (w * 2, h * 3)); [S.paste(m, (i % 2 * w, i // 2 * h)) for i, m in enumerate(ims)]; S.save('/home/claude/v8/shots/scare.jpg', quality=88); b.close()
