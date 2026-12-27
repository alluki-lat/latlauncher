# проверка в Chrome: python3 t.py сценарий [ширина высота]
import sys, time, threading, http.server, functools, json
from playwright.sync_api import sync_playwright
W, H = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1280, 720); PORT = 8123
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
    def end_headers(s): s.send_header('Cache-Control', 'no-store'); super().end_headers()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Q, directory='/home/claude/v8/game')); threading.Thread(target=srv.serve_forever, daemon=True).start()
def page(b, q='q=2&t=1', touch=False, **k):
    c = b.new_context(viewport={'width': W, 'height': H}, has_touch=touch, is_mobile=touch, device_scale_factor=k.get('dsf', 1)); p = c.new_page(); p.errs = []; p.on('console', lambda m: (p.errs.append(m.text), print('  [' + m.type + ']', m.text[:400])) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'swiftshader' not in m.text.lower() else None); p.on('pageerror', lambda e: (p.errs.append(str(e)), print('  [ОШИБКА]', str(e)[:600], (e.stack or '')[:500]))); p.goto(f'http://127.0.0.1:{PORT}/index.html?{q}', wait_until='domcontentloaded'); return p
def ready(p, t=240):
    t0 = time.time()
    while time.time() - t0 < t:
        if p.evaluate('window.V8 && V8.mode') == 'menu': print('готово за', round(time.time() - t0, 1)); return
        time.sleep(.5)
    print('НЕ ЗАГРУЗИЛОСЬ', p.evaluate("document.getElementById('lt') && document.getElementById('lt').textContent"))
STOP = 'V8.stop=1;'
def adv(p, sec, dt=.033, draw=False):
    """прокручивает игру без отрисовки"""
    return p.evaluate(f"""()=>{{V8.stop=1;const R=V8.X.R,r=R.render;if(!{str(draw).lower()})R.render=()=>{{}};const n=Math.ceil({sec}/{dt});for(let i=0;i<n;i++)V8.run({dt});R.render=r;return [V8.G.ph,+V8.G.pt.toFixed(1)]}}""")
def shot(p, name, k_ms=900): p.wait_for_timeout(k_ms); p.evaluate('()=>{V8.run(.016)}'); p.wait_for_timeout(60); p.screenshot(path=f'/home/claude/v8/shots/{name}.jpg', type='jpeg', quality=85); print('снимок', name)
def chrome(pw): return pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'])
if __name__ == '__main__':
    exec(open('/home/claude/v8/sc/' + sys.argv[1] + '.py').read())
