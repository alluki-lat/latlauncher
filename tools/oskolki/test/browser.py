# Осколки — страница игры в Chrome для проверок. Папка игры — ../../../games/oskolki или переменная GAME
import functools, http.server, os, pathlib, threading
from playwright.sync_api import sync_playwright
ROOT = os.environ.get('GAME') or str(pathlib.Path(__file__).resolve().parents[3] / 'games/oskolki'); PORT = 8123; URL = f'http://127.0.0.1:{PORT}/games/oskolki/index.html'
ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-features=WebRtcHideLocalIpsWithMdns', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding']
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
    def translate_path(s, p): return super().translate_path(p.removeprefix('/games/oskolki'))  # адрес как в лаунчере
    def copyfile(s, a, b):
        try: super().copyfile(a, b)
        except (BrokenPipeError, ConnectionResetError): pass
    def end_headers(s): s.send_header('Cache-Control', 'no-store'); super().end_headers()
def serve(): http.server.ThreadingHTTPServer.allow_reuse_address = True; s = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(H, directory=ROOT)); threading.Thread(target=s.serve_forever, daemon=True).start(); return s
def chrome(): p = sync_playwright().start(); return p, p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=ARGS)
def local(c): c.route(lambda u: not u.startswith(f'http://127.0.0.1:'), lambda r: r.abort())  # проверки не ходят в настоящую базу
class Page:  # одна открытая игра: g — страница, err — ошибки в консоли
    def __init__(s, w=390, h=844, dpr=1, touch=True, init=''):
        s.srv = serve(); s.p, s.b = chrome(); s.c = s.b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, has_touch=touch, is_mobile=touch); local(s.c); s.c.add_init_script('window.OSK_TEST=1;' + init); s.g = s.c.new_page(); s.err = []
        s.g.on('console', lambda m: s.err.append(m.text) if m.type == 'error' and not any(x in m.text for x in ('GL', '404', 'favicon', 'ERR_')) else None); s.g.on('pageerror', lambda e: s.err.append(str(e))); s.g.goto(URL); s.g.wait_for_function('window.OSK_OK', timeout=120000); s.g.wait_for_timeout(1200)
    def close(s): s.b.close(); s.p.stop(); s.srv.shutdown(); s.srv.server_close()
