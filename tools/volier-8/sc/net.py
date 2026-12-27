# две страницы: хост и гость через локальный сервер комнат
import subprocess
srvp = subprocess.Popen(['node', '/home/claude/v8/peer/s.cjs'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
INI = "window.V8_PEER={host:'127.0.0.1',port:9123,path:'/',secure:false,config:{iceServers:[]}};"
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-features=WebRtcHideLocalIpsWithMdns', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'])
    def pg(q):
        c = b.new_context(viewport={'width': 640, 'height': 360}); c.add_init_script(INI); p = c.new_page(); p.errs = []; p.on('pageerror', lambda e: print('  [ОШИБКА]', str(e)[:600], (e.stack or '')[:500])); p.on('console', lambda m: print('  [' + m.type + ']', m.text[:300]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'swiftshader' not in m.text.lower() else None); p.goto(f'http://127.0.0.1:{PORT}/index.html?{q}', wait_until='domcontentloaded'); return p
    h = pg('q=0&t=1'); ready(h); g = pg('q=0&t=1'); ready(g)
    for p in (h, g): p.evaluate("()=>{const R=V8.X.R;V8._r=R.render;R.render=()=>{};V8.cfg.seen=1}")
    print('открываю'); h.click('#menu [data-a="open"]'); 
    for i in range(20):
        time.sleep(.5); s = h.evaluate("()=>[V8.room&&V8.room.st,V8.room&&V8.room.code]")
        if s[0] and 'открыта' in s[0]: break
    print(s); g.evaluate(f"()=>V8.join('{s[1]}')"); 
    for i in range(24):
        time.sleep(.5); q = g.evaluate("()=>[V8.G.host,V8.me,V8.G.P.length,V8.mode,V8.room&&V8.room.st]")
        if q[1] and not q[0]: break
    print('гость', q, 'хост', h.evaluate("()=>[V8.G.P.map(p=>[p.id,p.nick,p.bot]),V8.mode]")); exec(open('/home/claude/v8/sc/net2.py').read()); b.close()
srvp.terminate()
