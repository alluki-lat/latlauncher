# Проверка в браузере: поднимает локальный сервер, ждёт меню и выполняет сценарий.
#   python3 tools/placeholdername/test/run.py '<параметры ссылки>' сценарий.py [ширина высота]
#   python3 tools/placeholdername/test/run.py 't=1&q=2' tools/placeholdername/test/tour.py
#   python3 tools/placeholdername/test/run.py 't=1&touch' tools/placeholdername/test/tour.py 390 844   (телефон)
# В сценарии доступны pg (страница Playwright), adv(сек, шаг) — прокрутить время без рисования, snap(имя) — снимок,
# go(js) — код с переменными G (партия), p (игрок), W (планета), K (камера), TP — функция tp(точка, метров, угол).
import functools, http.server, os, sys, threading, time
from playwright.sync_api import sync_playwright
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')); OUT = os.environ.get('SHOTS', '/tmp/ph-shots'); os.makedirs(OUT, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
    def end_headers(s): s.send_header('Cache-Control', 'no-store'); super().end_headers()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=REPO)); threading.Thread(target=srv.serve_forever, daemon=True).start(); PORT = srv.server_address[1]
ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required']
TP = "const tp=(n,d,yaw=0)=>{const M=PH.math,t=M.rot(M.anyT(n),n,yaw);p.n=M.step(n,t,d/W.R);p.r=W.ground(p.n);const f=M.tang([n[0]-p.n[0],n[1]-p.n[1],n[2]-p.n[2]],p.n);p.f=f;K.f=f;p.v=[0,0,0];p.gr=1;p.vr=0;K.r=0;K.eo=null};"
def main():
    page, script = sys.argv[1], open(sys.argv[2], encoding='utf-8').read(); w, h = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1280, 720); touch = 'touch' in page
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); ctx = br.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, device_scale_factor=2 if touch else 1); pg = ctx.new_page()
        pg.on('console', lambda m: print('[' + m.type + ']', m.text[:600]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'Failed to load resource' not in m.text else None); pg.on('pageerror', lambda e: print('ОШИБКА', str(e)[:600], (e.stack or '')[:500]))
        pg.goto(f'http://127.0.0.1:{PORT}/games/placeholdername/index.html?' + page); t = time.time()
        while time.time() - t < 90 and not pg.evaluate("window.PH&&PH.mode==='menu'"): time.sleep(.2)
        def shot(n): pg.screenshot(path=f'{OUT}/{n}.jpg', type='jpeg', quality=90); print('снимок', f'{OUT}/{n}.jpg')
        def adv(sec, dt=.033): return pg.evaluate("([s,d])=>{PH.stop=1;const R=PH.X.R,r=R.render;R.render=()=>{};for(let i=0;i<Math.ceil(s/d);i++)PH.run(d);R.render=r;return PH.mode}", [sec, dt])
        def snap(n): pg.evaluate("()=>{PH.stop=1;PH.run(.016);PH.run(.016)}"); shot(n)
        def go(js): return pg.evaluate("()=>{const G=PH.G,p=G&&G.by(PH.me),W=G&&G.W,K=PH.K;" + js + "}")
        def start(js=''): pg.evaluate("()=>{PH.stop=1;PH.cfg.hint=0;PH.UI.hint=0;" + js + "PH.play()}"); time.sleep(.2); adv(2)
        exec(compile(script, sys.argv[2], 'exec'), dict(globals(), **locals())); br.close()
if __name__ == '__main__': main()
